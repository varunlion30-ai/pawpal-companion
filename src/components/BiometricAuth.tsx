import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Fingerprint, Scan, Check, X, Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface BiometricAuthProps {
  userId: string;
}

export function BiometricAuth({ userId }: BiometricAuthProps) {
  const [open, setOpen] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if WebAuthn is supported
    const checkSupport = async () => {
      if (window.PublicKeyCredential) {
        try {
          const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          setIsSupported(available);
        } catch {
          setIsSupported(false);
        }
      }
    };
    
    checkSupport();
    checkIfEnabled();
  }, [userId]);

  const checkIfEnabled = async () => {
    try {
      const { data } = await supabase.auth.getUser();
      setIsEnabled(data.user?.user_metadata?.biometric_enabled || false);
    } catch (error) {
      console.error("Error checking biometric status:", error);
    }
  };

  const generateChallenge = (): Uint8Array => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return array;
  };

  const handleEnableBiometric = async () => {
    if (!isSupported) {
      toast.error("Biometric authentication is not supported on this device");
      return;
    }

    setLoading(true);
    try {
      const challenge = generateChallenge();
      
      // Create ArrayBuffer from userId
      const userIdBuffer = new ArrayBuffer(userId.length);
      const userIdArray = new Uint8Array(userIdBuffer);
      for (let i = 0; i < userId.length; i++) {
        userIdArray[i] = userId.charCodeAt(i);
      }
      
      const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
        challenge: challenge.buffer as ArrayBuffer,
        rp: {
          name: "KIZUNA",
          id: window.location.hostname,
        },
        user: {
          id: userIdBuffer,
          name: "user@kizuna.app",
          displayName: "KIZUNA User",
        },
        pubKeyCredParams: [
          { alg: -7, type: "public-key" },  // ES256
          { alg: -257, type: "public-key" }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "required",
        },
        timeout: 60000,
        attestation: "none",
      };

      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions,
      });

      if (credential) {
        // Store biometric preference in user metadata
        await supabase.auth.updateUser({
          data: { 
            biometric_enabled: true,
            biometric_credential_id: (credential as PublicKeyCredential).id,
          },
        });
        
        setIsEnabled(true);
        toast.success("Biometric authentication enabled!");
      }
    } catch (error: any) {
      console.error("Error enabling biometric:", error);
      if (error.name === "NotAllowedError") {
        toast.error("Biometric authentication was cancelled");
      } else {
        toast.error("Failed to enable biometric authentication");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDisableBiometric = async () => {
    setLoading(true);
    try {
      await supabase.auth.updateUser({
        data: { 
          biometric_enabled: false,
          biometric_credential_id: null,
        },
      });
      
      setIsEnabled(false);
      toast.success("Biometric authentication disabled");
    } catch (error) {
      console.error("Error disabling biometric:", error);
      toast.error("Failed to disable biometric authentication");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Fingerprint size={16} />
          {isEnabled ? "Manage" : "Setup"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Fingerprint className="text-primary" size={20} />
            Biometric Authentication
          </DialogTitle>
          <DialogDescription>
            Use fingerprint or face recognition for quick, secure login
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {!isSupported ? (
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900">
              <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="font-medium text-amber-800 dark:text-amber-200">
                  Not Supported
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                  Biometric authentication is not available on this device or browser. 
                  Try using a mobile device with fingerprint or face recognition.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center py-6">
                <div className={`p-6 rounded-full ${isEnabled ? "bg-primary/10" : "bg-muted"}`}>
                  {isEnabled ? (
                    <Check className="text-primary" size={48} />
                  ) : (
                    <Scan className="text-muted-foreground" size={48} />
                  )}
                </div>
              </div>

              <div className="text-center">
                {isEnabled ? (
                  <>
                    <p className="font-medium text-primary">Biometric Login Enabled</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      You can use fingerprint or face recognition to sign in
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-medium">Enable Biometric Login</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Use your device's fingerprint or face recognition for faster, more secure login
                    </p>
                  </>
                )}
              </div>

              <div className="flex justify-center">
                {isEnabled ? (
                  <Button
                    variant="destructive"
                    onClick={handleDisableBiometric}
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <X size={16} />
                    )}
                    Disable Biometric
                  </Button>
                ) : (
                  <Button onClick={handleEnableBiometric} disabled={loading}>
                    {loading ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <Fingerprint size={16} />
                    )}
                    Enable Biometric
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
