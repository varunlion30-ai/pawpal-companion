import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Shield, ShieldCheck, Copy, Loader2, Key, Download, RefreshCw } from "lucide-react";

interface TwoFactorSetupProps {
  isEnabled: boolean;
  onStatusChange: () => void;
}

export function TwoFactorSetup({ isEnabled, onStatusChange }: TwoFactorSetupProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"start" | "verify" | "backup" | "regenerate-auth" | "regenerate-codes">("start");
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string>("");
  const [secret, setSecret] = useState<string>("");
  const [factorId, setFactorId] = useState<string>("");
  const [verifyCode, setVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [reauthPassword, setReauthPassword] = useState("");

  const generateBackupCodes = (): string[] => {
    const codes: string[] = [];
    for (let i = 0; i < 8; i++) {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      codes.push(code);
    }
    return codes;
  };

  const handleEnroll = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Authenticator App",
      });

      if (error) throw error;

      if (data) {
        setQrCode(data.totp.qr_code);
        setSecret(data.totp.secret);
        setFactorId(data.id);
        setStep("verify");
      }
    } catch (error: any) {
      console.error("Error enrolling MFA:", error);
      toast.error(error.message || "Failed to set up 2FA");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (verifyCode.length !== 6) {
      toast.error("Please enter a 6-digit code");
      return;
    }

    setLoading(true);
    try {
      const { data: challengeData, error: challengeError } = 
        await supabase.auth.mfa.challenge({ factorId });

      if (challengeError) throw challengeError;

      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: verifyCode,
      });

      if (verifyError) throw verifyError;

      // Generate and store backup codes
      const codes = generateBackupCodes();
      setBackupCodes(codes);
      
      await supabase.auth.updateUser({
        data: { backup_codes: codes.map(c => ({ code: c, used: false })) }
      });

      toast.success("Two-factor authentication enabled!");
      setStep("backup");
    } catch (error: any) {
      console.error("Error verifying MFA:", error);
      toast.error(error.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    setLoading(true);
    try {
      const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
      
      if (listError) throw listError;

      const totpFactor = factors?.totp?.find(f => f.status === "verified");
      
      if (totpFactor) {
        const { error } = await supabase.auth.mfa.unenroll({ factorId: totpFactor.id });
        if (error) throw error;
      }

      // Clear backup codes
      await supabase.auth.updateUser({
        data: { backup_codes: null }
      });

      toast.success("Two-factor authentication disabled");
      setOpen(false);
      onStatusChange();
      resetState();
    } catch (error: any) {
      console.error("Error disabling MFA:", error);
      toast.error(error.message || "Failed to disable 2FA");
    } finally {
      setLoading(false);
    }
  };

  const handleReauthenticate = async () => {
    if (!reauthPassword) {
      toast.error("Please enter your password");
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error("User not found");

      // Re-authenticate by signing in again
      const { error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: reauthPassword,
      });

      if (error) throw error;

      // Generate new backup codes
      const codes = generateBackupCodes();
      setBackupCodes(codes);
      
      await supabase.auth.updateUser({
        data: { backup_codes: codes.map(c => ({ code: c, used: false })) }
      });

      toast.success("Backup codes regenerated!");
      setStep("regenerate-codes");
      setReauthPassword("");
    } catch (error: any) {
      console.error("Error regenerating backup codes:", error);
      toast.error(error.message || "Invalid password");
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setStep("start");
    setQrCode("");
    setSecret("");
    setFactorId("");
    setVerifyCode("");
    setBackupCodes([]);
    setReauthPassword("");
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secret);
    toast.success("Secret copied to clipboard");
  };

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join("\n"));
    toast.success("Backup codes copied!");
  };

  const downloadBackupCodes = () => {
    const content = `PawPal 2FA Backup Codes\n${"=".repeat(30)}\n\nKeep these codes safe. Each can only be used once.\n\n${backupCodes.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nGenerated: ${new Date().toLocaleDateString()}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pawpal-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup codes downloaded!");
  };

  const handleBackupComplete = () => {
    setOpen(false);
    onStatusChange();
    resetState();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetState();
    }}>
      <DialogTrigger asChild>
        <Button variant={isEnabled ? "outline" : "default"} size="sm">
          {isEnabled ? (
            <>
              <ShieldCheck size={16} />
              Manage 2FA
            </>
          ) : (
            <>
              <Shield size={16} />
              Enable 2FA
            </>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="text-primary" size={20} />
            {step === "regenerate-auth" || step === "regenerate-codes" 
              ? "Regenerate Backup Codes" 
              : isEnabled 
                ? "Manage Two-Factor Authentication" 
                : "Set Up Two-Factor Authentication"}
          </DialogTitle>
          <DialogDescription>
            {step === "regenerate-auth" 
              ? "Verify your identity to generate new backup codes"
              : step === "regenerate-codes"
                ? "Save your new backup codes"
                : isEnabled
                  ? "Manage your two-factor authentication settings"
                  : "Add an extra layer of security to your account"}
          </DialogDescription>
        </DialogHeader>

        {isEnabled && step === "start" ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-mint-light/50 dark:bg-mint/20">
              <div className="flex items-center gap-2 text-secondary-foreground">
                <ShieldCheck size={20} />
                <span className="font-medium">2FA is enabled</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Your account is protected with two-factor authentication.
              </p>
            </div>

            <Button
              variant="outline"
              onClick={() => setStep("regenerate-auth")}
              className="w-full"
            >
              <RefreshCw size={16} />
              Regenerate Backup Codes
            </Button>

            <Button
              variant="destructive"
              onClick={handleDisable}
              disabled={loading}
              className="w-full"
            >
              {loading ? <Loader2 className="animate-spin" size={16} /> : null}
              Disable Two-Factor Authentication
            </Button>
          </div>
        ) : step === "start" ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Two-factor authentication adds an extra layer of security by requiring a 
              verification code from your authenticator app when signing in.
            </p>
            <div className="space-y-2 text-sm">
              <p className="font-medium">You'll need:</p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1">
                <li>An authenticator app (Google Authenticator, Authy, etc.)</li>
                <li>Access to your phone</li>
              </ul>
            </div>
            <Button onClick={handleEnroll} disabled={loading} className="w-full">
              {loading ? <Loader2 className="animate-spin" size={16} /> : <Shield size={16} />}
              Set Up 2FA
            </Button>
          </div>
        ) : step === "verify" ? (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-4">
                Scan this QR code with your authenticator app:
              </p>
              {qrCode && (
                <img
                  src={qrCode}
                  alt="2FA QR Code"
                  className="mx-auto rounded-lg border bg-white p-2"
                  width={200}
                  height={200}
                />
              )}
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">
                Or enter this code manually:
              </Label>
              <div className="flex gap-2">
                <Input
                  value={secret}
                  readOnly
                  className="font-mono text-xs"
                />
                <Button variant="outline" size="icon" onClick={copySecret}>
                  <Copy size={16} />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="verify-code">Enter verification code</Label>
              <Input
                id="verify-code"
                placeholder="000000"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="text-center text-2xl tracking-widest font-mono"
                maxLength={6}
              />
            </div>

            <Button onClick={handleVerify} disabled={loading || verifyCode.length !== 6} className="w-full">
              {loading ? <Loader2 className="animate-spin" size={16} /> : null}
              Verify & Enable
            </Button>
          </div>
        ) : step === "backup" || step === "regenerate-codes" ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 mb-2">
                <Key size={18} />
                <span className="font-medium">Save Your Backup Codes</span>
              </div>
              <p className="text-sm text-amber-600 dark:text-amber-400">
                Store these codes safely. You can use them to sign in if you lose access to your authenticator app.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-4 bg-muted rounded-lg font-mono text-sm">
              {backupCodes.map((code, i) => (
                <div key={i} className="text-center py-1">
                  {code}
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={copyBackupCodes} className="flex-1">
                <Copy size={16} />
                Copy
              </Button>
              <Button variant="outline" onClick={downloadBackupCodes} className="flex-1">
                <Download size={16} />
                Download
              </Button>
            </div>

            <Button onClick={handleBackupComplete} className="w-full">
              I've Saved My Codes
            </Button>
          </div>
        ) : step === "regenerate-auth" ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
              <p className="text-sm text-amber-600 dark:text-amber-400">
                For security, please re-enter your password to generate new backup codes. 
                Your old backup codes will be invalidated.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reauth-password">Current Password</Label>
              <Input
                id="reauth-password"
                type="password"
                placeholder="Enter your password"
                value={reauthPassword}
                onChange={(e) => setReauthPassword(e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("start")} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleReauthenticate} disabled={loading || !reauthPassword} className="flex-1">
                {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Regenerate
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
