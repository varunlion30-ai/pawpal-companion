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
import { ProfilePhotoUpload } from "@/components/ProfilePhotoUpload";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { ChangeEmailDialog } from "@/components/ChangeEmailDialog";
import { TwoFactorSetup } from "@/components/TwoFactorSetup";
import { ThemeToggle } from "@/components/ThemeToggle";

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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ProfileData {
  full_name: string | null;
  location: string | null;
  avatar_url: string | null;
}

export default function Profile() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState<ProfileData>({
    full_name: "",
    location: "",
    avatar_url: "",
  });
  const [saving, setSaving] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Notification preferences (placeholder for future implementation)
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
        // Use user metadata if no profile exists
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
      // Check if profile exists
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (existing) {
        // Update existing profile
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
        // Create new profile
        const { error } = await supabase.from("profiles").insert({
          user_id: user.id,
          full_name: profileData.full_name,
          location: profileData.location,
          avatar_url: profileData.avatar_url,
        });

        if (error) throw error;
      }

      // Also update user metadata
      await supabase.auth.updateUser({
        data: {
          full_name: profileData.full_name,
          avatar_url: profileData.avatar_url || null,
        },
      });

      toast.success("Profile updated successfully!");
    } catch (error: any) {
      console.error("Error saving profile:", error);
      toast.error("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleDeleteAccount = async () => {
    if (!user || deleteConfirmation !== user.email) return;

    setDeletingAccount(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account");
      if (error) throw error;

      await signOut();
      toast.success("Your PawPal account and associated data have been deleted.");
      navigate("/", { replace: true });
    } catch (error: any) {
      console.error("Account deletion failed:", error);
      toast.error(error.message || "We couldn't delete your account. Please try again.");
    } finally {
      setDeletingAccount(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container py-8 max-w-3xl">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-quicksand mb-2">Profile Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings and preferences
          </p>
        </div>

        <div className="space-y-6">
          {/* Profile Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="text-primary" size={20} />
                Personal Information
              </CardTitle>
              <CardDescription>
                Update your personal details and profile picture
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar Upload */}
              <ProfilePhotoUpload
                currentUrl={profileData.avatar_url}
                fallbackText={profileData.full_name?.[0]?.toUpperCase() || user.email?.[0].toUpperCase() || "U"}
                userId={user.id}
                onUploadComplete={(url) => setProfileData({ ...profileData, avatar_url: url })}
              />

              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name" className="flex items-center gap-2">
                  <User size={14} />
                  Full Name
                </Label>
                <Input
                  id="name"
                  placeholder="Your name"
                  value={profileData.full_name || ""}
                  onChange={(e) =>
                    setProfileData({ ...profileData, full_name: e.target.value })
                  }
                />
              </div>

              {/* Email */}
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail size={14} />
                  Email Address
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

              {/* Location */}
              <div className="space-y-2">
                <Label htmlFor="location" className="flex items-center gap-2">
                  <MapPin size={14} />
                  Location
                </Label>
                <Input
                  id="location"
                  placeholder="City, Country"
                  value={profileData.location || ""}
                  onChange={(e) =>
                    setProfileData({ ...profileData, location: e.target.value })
                  }
                />
              </div>

              <Button onClick={handleSaveProfile} disabled={saving} className="w-full sm:w-auto">
                <Save size={16} />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="text-mint" size={20} />
                Notifications
              </CardTitle>
              <CardDescription>
                Manage how you receive updates about your pets
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive updates and reminders via email
                  </p>
                </div>
                <Switch
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Reminder Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Get notified about upcoming pet care tasks
                  </p>
                </div>
                <Switch
                  checked={reminderNotifications}
                  onCheckedChange={setReminderNotifications}
                />
              </div>
              <p className="text-xs text-muted-foreground pt-2">
                Note: Push notifications are available on the Reminders page!
              </p>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="text-peach" size={20} />
                Appearance
              </CardTitle>
              <CardDescription>
                Customize how the app looks
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle />
            </CardContent>
          </Card>

          {/* Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="text-lavender" size={20} />
                Security
              </CardTitle>
              <CardDescription>
                Manage your account security settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium">Password</p>
                  <p className="text-sm text-muted-foreground">
                    Update your password to keep your account secure
                  </p>
                </div>
                <ChangePasswordDialog />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-muted-foreground">
                    Add an extra layer of security with 2FA
                  </p>
                </div>
                <TwoFactorSetup isEnabled={mfaEnabled} onStatusChange={checkMfaStatus} />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium">Active Sessions</p>
                  <p className="text-sm text-muted-foreground">
                    View and manage your active login sessions
                  </p>
                </div>
                <SessionManagement />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium flex items-center gap-2">
                    <Fingerprint size={16} />
                    Biometric Authentication
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Use fingerprint or face recognition for quick login
                  </p>
                </div>
                <BiometricAuth userId={user.id} />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                <div>
                  <p className="font-medium flex items-center gap-2">
                    <History size={16} />
                    Login Activity
                  </p>
                  <p className="text-sm text-muted-foreground">
                    View recent sign-in attempts and locations
                  </p>
                </div>
                <LoginActivityLog />
              </div>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Trash2 size={20} />
                Danger Zone
              </CardTitle>
              <CardDescription>
                Irreversible actions for your account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-destructive/5">
                <div>
                  <p className="font-medium">Sign Out</p>
                  <p className="text-sm text-muted-foreground">
                    Sign out of your account on this device
                  </p>
                </div>
                <Button variant="outline" onClick={handleSignOut}>
                  <LogOut size={16} />
                  Sign Out
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-destructive/5">
                <div>
                  <p className="font-medium">Delete account</p>
                  <p className="text-sm text-muted-foreground">
                    Permanently delete your profile, pets, care history, reminders, and chats.
                  </p>
                </div>
                <AlertDialog onOpenChange={(open) => !open && setDeleteConfirmation("")}>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                      <Trash2 size={16} />
                      Delete Account
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete your PawPal account?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes your account and all associated pet-care data. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-2">
                      <Label htmlFor="delete-confirmation">
                        Type <span className="font-semibold">{user.email}</span> to confirm
                      </Label>
                      <Input
                        id="delete-confirmation"
                        type="email"
                        value={deleteConfirmation}
                        onChange={(event) => setDeleteConfirmation(event.target.value)}
                        placeholder={user.email}
                        autoComplete="off"
                      />
                    </div>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        disabled={deleteConfirmation !== user.email || deletingAccount}
                        onClick={(event) => {
                          event.preventDefault();
                          void handleDeleteAccount();
                        }}
                      >
                        {deletingAccount ? "Deleting..." : "Permanently Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
