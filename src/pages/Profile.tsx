import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PawIcon } from "@/components/icons/PawIcon";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ProfilePhotoUpload } from "@/components/ProfilePhotoUpload";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { ChangeEmailDialog } from "@/components/ChangeEmailDialog";
import { TwoFactorSetup } from "@/components/TwoFactorSetup";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DeleteAccountDialog } from "@/components/DeleteAccountDialog";
import { SessionManagement } from "@/components/SessionManagement";
import { LoginActivityLog } from "@/components/LoginActivityLog";
import { BiometricAuth } from "@/components/BiometricAuth";
import {
  User,
  Mail,
  MapPin,
  Save,
  Shield,
  Bell,
  Trash2,
  LogOut,
  Palette,
  Fingerprint,
  History,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface ProfileData {
  full_name: string | null;
  location: string | null;
  avatar_url: string | null;
}

export default function Profile() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [profileData, setProfileData] = useState<ProfileData>({
    full_name: "",
    location: "",
    avatar_url: "",
  });
  const [saving, setSaving] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [reminderNotifications, setReminderNotifications] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);

  const checkMfaStatus = async () => {
    try {
      const { data } = await supabase.auth.mfa.listFactors();
      const hasVerifiedTotp = data?.totp?.some(f => f.status === "verified") || false;
      setMfaEnabled(hasVerifiedTotp);
    } catch (error) {
      console.error("Error checking MFA status:", error);
    }
  };

  useEffect(() => {
    if (user) {
      checkMfaStatus();
    }
  }, [user]);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, location, avatar_url")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setProfileData({
          full_name: data.full_name || user?.user_metadata?.full_name || "",
          location: data.location || "",
          avatar_url: data.avatar_url || user?.user_metadata?.avatar_url || "",
        });
      } else {
        setProfileData({
          full_name: user?.user_metadata?.full_name || "",
          location: "",
          avatar_url: user?.user_metadata?.avatar_url || "",
        });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setDataLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("profiles")
          .update({
            full_name: profileData.full_name,
            location: profileData.location,
            avatar_url: profileData.avatar_url,
          })
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("profiles").insert({
          user_id: user.id,
          full_name: profileData.full_name,
          location: profileData.location,
          avatar_url: profileData.avatar_url,
        });

        if (error) throw error;
      }

      await supabase.auth.updateUser({
        data: { full_name: profileData.full_name },
      });

      toast.success(t('profile.profileUpdated'));
    } catch (error: any) {
      console.error("Error saving profile:", error);
      toast.error(t('profile.failedSave'));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">{t('profile.loadingProfile')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-quicksand mb-2">{t('profile.title')}</h1>
          <p className="text-muted-foreground">
            {t('profile.manageAccount')}
          </p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="text-primary" size={20} />
                {t('profile.personalInfo')}
              </CardTitle>
              <CardDescription>
                {t('profile.updateDetails')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <ProfilePhotoUpload
                currentUrl={profileData.avatar_url}
                fallbackText={profileData.full_name?.[0]?.toUpperCase() || user.email?.[0].toUpperCase() || "U"}
                userId={user.id}
                onUploadComplete={(url) => setProfileData({ ...profileData, avatar_url: url })}
              />

              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <User size={14} />
                  {t('profile.fullName')}
                </Label>
                <Input
                  id="name"
                  placeholder={t('profile.yourName')}
                  value={profileData.full_name || ""}
                  onChange={(e) =>
                    setProfileData({ ...profileData, full_name: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail size={14} />
                  {t('profile.emailAddress')}
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="email"
                    type="email"
                    value={user.email || ""}
                    disabled
                    className="bg-muted flex-1"
                  />
                  <ChangeEmailDialog currentEmail={user.email || ""} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location" className="flex items-center gap-2">
                  <MapPin size={14} />
                  {t('profile.location')}
                </Label>
                <Input
                  id="location"
                  placeholder={t('profile.cityCountry')}
                  value={profileData.location || ""}
                  onChange={(e) =>
                    setProfileData({ ...profileData, location: e.target.value })
                  }
                />
              </div>

              <Button onClick={handleSaveProfile} disabled={saving} className="w-full sm:w-auto">
                <Save size={16} />
                {saving ? t('common.saving') : t('profile.saveChanges')}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="text-mint" size={20} />
                {t('profile.notifications')}
              </CardTitle>
              <CardDescription>
                {t('profile.manageUpdates')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('profile.emailNotifications')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.emailNotificationsDesc')}
                  </p>
                </div>
                <Switch
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>{t('profile.reminderAlerts')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.reminderAlertsDesc')}
                  </p>
                </div>
                <Switch
                  checked={reminderNotifications}
                  onCheckedChange={setReminderNotifications}
                />
              </div>
              <p className="text-xs text-muted-foreground pt-2">
                {t('profile.pushNote')}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="text-peach" size={20} />
                {t('profile.appearance')}
              </CardTitle>
              <CardDescription>
                {t('profile.customizeAppearance')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="text-lavender" size={20} />
                {t('profile.security')}
              </CardTitle>
              <CardDescription>
                {t('profile.securityDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium">{t('profile.password')}</p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.passwordDesc')}
                  </p>
                </div>
                <ChangePasswordDialog />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium">{t('profile.twoFactor')}</p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.twoFactorDesc')}
                  </p>
                </div>
                <TwoFactorSetup isEnabled={mfaEnabled} onStatusChange={checkMfaStatus} />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium">{t('profile.sessions')}</p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.activeSessionsDesc')}
                  </p>
                </div>
                <SessionManagement />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium flex items-center gap-2">
                    <Fingerprint size={16} />
                    {t('profile.biometric')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.biometricDesc')}
                  </p>
                </div>
                <BiometricAuth userId={user.id} />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium flex items-center gap-2">
                    <History size={16} />
                    {t('profile.loginActivity')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.loginActivityDesc')}
                  </p>
                </div>
                <LoginActivityLog />
              </div>
            </CardContent>
          </Card>

          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Trash2 size={20} />
                {t('profile.dangerZone')}
              </CardTitle>
              <CardDescription>
                {t('profile.dangerZoneDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-destructive/5">
                <div>
                  <p className="font-medium">{t('common.signOut')}</p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.signOutDesc')}
                  </p>
                </div>
                <Button variant="outline" onClick={handleSignOut}>
                  <LogOut size={16} />
                  {t('common.signOut')}
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-destructive/5">
                <div>
                  <p className="font-medium text-destructive">{t('profile.deleteAccount')}</p>
                  <p className="text-sm text-muted-foreground">
                    {t('profile.deleteAccountDesc')}
                  </p>
                </div>
                <DeleteAccountDialog />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}