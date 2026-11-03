import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { firebaseService } from "@/integrations/firebase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PawIcon, PawPrintPattern } from "@/components/icons/PawIcon";
import { toast } from "sonner";
import { Eye, EyeOff, Mail, Lock, User, ArrowRight, ArrowLeft, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { useTranslation } from "react-i18next";

const authSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().optional(),
});

const resetSchema = z.object({
  email: z.string().email("Please enter a valid email"),
});

type AuthMode = "login" | "signup" | "forgot" | "reset";

export default function Auth() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(
    searchParams.get("mode") === "signup" ? "signup" : searchParams.get("mode") === "reset" ? "reset" : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string }>({});
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const validateForm = () => {
    try {
      if (mode === "forgot") {
        resetSchema.parse({ email });
      } else if (mode === "reset") {
        z.object({ password: z.string().min(6, "Password must be at least 6 characters") }).parse({ password });
      } else {
        authSchema.parse({ email, password, fullName: mode === "login" ? undefined : fullName });
      }
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: { email?: string; password?: string; fullName?: string } = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0] as keyof typeof fieldErrors] = err.message;
          }
        });
        setErrors(fieldErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);

    try {
      if (mode === "forgot") {
        const { error } = await firebaseService.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth?mode=reset`,
        });
        
        if (error) throw error;
        
        toast.success("Password reset email sent! Check your inbox.");
        setMode("login");
      } else if (mode === "reset") {
        const { error } = await firebaseService.auth.updateUser({ password });
        if (error) throw error;
        toast.success("Password updated. You can now sign in.");
        await firebaseService.auth.signOut();
        setPassword("");
        setMode("login");
      } else if (mode === "login") {
        const { error } = await signIn(email, password);
        if (error) {
          if (error.message.includes("Invalid login")) toast.error("Invalid email or password");
          else toast.error(error.message);
        } else {
          const { data: assurance } = await firebaseService.auth.mfa.getAuthenticatorAssuranceLevel();
          if (assurance?.nextLevel === "aal2" && assurance.currentLevel !== "aal2") {
            const { data: factors, error: factorError } = await firebaseService.auth.mfa.listFactors();
            const factor = factors?.totp?.find(f => f.status === "verified");
            if (factorError || !factor) throw factorError || new Error("No verified authenticator factor found.");
            setMfaFactorId(factor.id);
            toast.info("Enter your authenticator code to finish signing in.");
          } else {
            toast.success("Welcome back! 🐾");
            navigate("/dashboard");
          }
        }
      } else {
        const { error } = await signUp(email, password, fullName);
        if (error) {
          if (error.message.includes("already registered")) {
            toast.error("This email is already registered. Try signing in instead.");
          } else {
            toast.error(error.message);
          }
        } else {
          const { data: sessionData } = await firebaseService.auth.getSession();
          if (sessionData.session) {
            toast.success("Account created! Welcome to PawPal 🐾");
            navigate("/dashboard");
          } else {
            toast.success("Account created. Check your email to confirm your address, then sign in.");
            setMode("login");
          }
        }
      }
    } catch (error: any) {
      toast.error(error.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (mode) {
      case "signup": return t("auth.joinPawPal");
      case "forgot": return t("auth.resetPassword");
      case "reset": return "Choose a new password";
      default: return t("auth.welcomeBack");
    }
  };

  const getDescription = () => {
    switch (mode) {
      case "signup": return t("auth.signUpDesc");
      case "forgot": return t("auth.resetDesc");
      case "reset": return "Enter and save your new password.";
      default: return t("auth.signInDesc");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-hero opacity-10" />
      <PawPrintPattern className="text-primary opacity-[0.03]" />
      
      {/* Decorative Elements */}
      <div className="absolute top-20 left-10 w-32 h-32 bg-coral-light rounded-full blur-3xl opacity-50" />
      <div className="absolute bottom-20 right-10 w-40 h-40 bg-mint-light rounded-full blur-3xl opacity-50" />
      
      <Card className="w-full max-w-md relative z-10 bg-card/80 backdrop-blur-sm border-border/50">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl gradient-hero flex items-center justify-center shadow-glow">
                <PawIcon className="text-primary-foreground" size={32} />
              </div>
              <div className="absolute -inset-2 bg-primary/20 rounded-3xl blur-xl -z-10" />
            </div>
          </div>
          <CardTitle className="text-2xl font-quicksand">{getTitle()}</CardTitle>
          <CardDescription>{getDescription()}</CardDescription>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
          {mfaFactorId ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-muted/50">
                <div className="flex items-center gap-2 font-medium"><ShieldCheck size={18} /> Two-factor verification</div>
                <p className="text-sm text-muted-foreground mt-1">Enter the 6-digit code from your authenticator app.</p>
              </div>
              <Input
                inputMode="numeric"
                autoComplete="one-time-code"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="text-center text-2xl tracking-widest font-mono"
                maxLength={6}
              />
              <Button type="button" variant="hero" className="w-full" disabled={loading || mfaCode.length !== 6} onClick={async () => {
                setLoading(true);
                try {
                  const { data: challenge, error: challengeError } = await firebaseService.auth.mfa.challenge({ factorId: mfaFactorId });
                  if (challengeError) throw challengeError;
                  const { error: verifyError } = await firebaseService.auth.mfa.verify({ factorId: mfaFactorId, challengeId: challenge.id, code: mfaCode });
                  if (verifyError) throw verifyError;
                  toast.success("Welcome back! 🐾");
                  navigate("/dashboard");
                } catch (error: any) {
                  toast.error(error?.message || "Invalid authenticator code");
                } finally { setLoading(false); }
              }}>Verify & Sign In</Button>
              <button type="button" onClick={() => { setMfaFactorId(null); setMfaCode(""); }} className="text-sm text-primary hover:underline w-full">Back</button>
            </div>
          ) : (<>

            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="fullName">{t("auth.fullName")}</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    placeholder={t("auth.yourName")}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                  />
                </div>
                {errors.fullName && (
                  <p className="text-xs text-destructive">{errors.fullName}</p>
                )}
              </div>
            )}
            
            {mode !== "reset" && (
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>
            )}

            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label htmlFor="password">{t("auth.password")}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={mode === "reset" ? "New password" : "••••••••"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password}</p>
                )}
              </div>
            )}

            {mode === "login" && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setMode("forgot")}
                  className="text-sm text-primary hover:underline"
                >
                  {t("auth.forgotPassword")}
                </button>
              </div>
            )}

            <Button
              type="submit"
              variant="hero"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin">🐾</span>
                  {mode === "forgot" ? t("auth.sending") : mode === "reset" ? "Updating password…" : mode === "login" ? t("auth.signingIn") : t("auth.creatingAccount")}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {mode === "forgot" ? t("auth.sendResetLink") : mode === "reset" ? "Update password" : mode === "login" ? t("auth.signIn") : t("auth.createAccount")}
                  <ArrowRight size={18} />
                </span>
              )}
            </Button>
          </>)}
          </form>

          <div className="mt-6 text-center space-y-2">
            {mode === "forgot" || mode === "reset" ? (
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-sm text-primary font-semibold hover:underline flex items-center justify-center gap-1 mx-auto"
              >
                <ArrowLeft size={14} />
                {t("auth.backToSignIn")}
              </button>
            ) : (
              <p className="text-sm text-muted-foreground">
                {mode === "login" ? t("auth.noAccount") : t("auth.hasAccount")}{" "}
                <button
                  type="button"
                  onClick={() => setMode(mode === "login" ? "signup" : "login")}
                  className="text-primary font-semibold hover:underline"
                >
                  {mode === "login" ? t("auth.signUp") : t("auth.signIn")}
                </button>
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
