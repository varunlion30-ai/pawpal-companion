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
import { Shield, ShieldCheck, Copy, Loader2 } from "lucide-react";

interface TwoFactorSetupProps {
  isEnabled: boolean;
  onStatusChange: () => void;
}

export function TwoFactorSetup({ isEnabled, onStatusChange }: TwoFactorSetupProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"start" | "verify" | "disable">("start");
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string>("");
  const [secret, setSecret] = useState<string>("");
  const [factorId, setFactorId] = useState<string>("");
  const [verifyCode, setVerifyCode] = useState("");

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

      toast.success("Two-factor authentication enabled!");
      setOpen(false);
      onStatusChange();
      resetState();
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

  const resetState = () => {
    setStep("start");
    setQrCode("");
    setSecret("");
    setFactorId("");
    setVerifyCode("");
  };

  const copySecret = () => {
    navigator.clipboard.writeText(secret);
    toast.success("Secret copied to clipboard");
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
            {isEnabled ? "Manage Two-Factor Authentication" : "Set Up Two-Factor Authentication"}
          </DialogTitle>
          <DialogDescription>
            {isEnabled
              ? "Manage your two-factor authentication settings"
              : "Add an extra layer of security to your account"}
          </DialogDescription>
        </DialogHeader>

        {isEnabled ? (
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
        ) : (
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
        )}
      </DialogContent>
    </Dialog>
  );
}
