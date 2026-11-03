import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PawIcon } from "@/components/icons/PawIcon";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTranslation } from "react-i18next";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Bell,
  Mail,
  Smartphone,
  Calendar,
  Heart,
  Pill,
  Stethoscope,
  Globe,
  Palette,
  Settings as SettingsIcon,
} from "lucide-react";
import { toast } from "sonner";
import { firebaseService } from "@/integrations/firebase/client";

interface NotificationPreferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  feedingReminders: boolean;
  medicationReminders: boolean;
  vetAppointments: boolean;
  healthUpdates: boolean;
  weeklyDigest: boolean;
}

export default function Settings() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    emailNotifications: true, pushNotifications: true, feedingReminders: true,
    medicationReminders: true, vetAppointments: true, healthUpdates: true, weeklyDigest: false,
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user?.user_metadata?.notification_preferences) {
      setPreferences({
        emailNotifications: true, pushNotifications: true, feedingReminders: true,
        medicationReminders: true, vetAppointments: true, healthUpdates: true, weeklyDigest: false,
        ...user.user_metadata.notification_preferences,
      });
    }
  }, [user]);

  const updatePreference = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!user) return;
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    const { error } = await firebaseService.auth.updateUser({
      data: { notification_preferences: updated },
    });
    if (error) {
      setPreferences(preferences);
      toast.error(t('common.error'));
      return;
    }
    toast.success(t('settings.preferencesSaved'));
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <PawIcon className="text-primary animate-paw-bounce mx-auto mb-4" size={48} />
          <p className="text-muted-foreground">{t('common.loading')}</p>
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
          <h1 className="text-3xl font-bold font-quicksand mb-2 flex items-center gap-3">
            <SettingsIcon className="text-primary" size={32} />
            {t('settings.title')}
          </h1>
          <p className="text-muted-foreground">
            {t('settings.subtitle')}
          </p>
        </div>

        <div className="space-y-6">
          {/* Notification Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="text-mint" size={20} />
                {t('settings.notificationPreferences')}
              </CardTitle>
              <CardDescription>
                {t('settings.notificationDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Notification Channels */}
              <div className="space-y-4">
                <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">
                  {t('settings.channels')}
                </h4>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Mail className="text-primary" size={20} />
                    <div>
                      <Label>{t('settings.emailNotifications')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.emailNotificationsDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.emailNotifications}
                    onCheckedChange={(v) => updatePreference('emailNotifications', v)}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Smartphone className="text-lavender" size={20} />
                    <div>
                      <Label>{t('settings.pushNotifications')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.pushNotificationsDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.pushNotifications}
                    onCheckedChange={(v) => updatePreference('pushNotifications', v)}
                  />
                </div>
              </div>

              {/* Alert Types */}
              <div className="space-y-4">
                <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">
                  {t('settings.alertTypes')}
                </h4>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Heart className="text-primary" size={20} />
                    <div>
                      <Label>{t('settings.feedingReminders')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.feedingRemindersDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.feedingReminders}
                    onCheckedChange={(v) => updatePreference('feedingReminders', v)}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Pill className="text-lavender" size={20} />
                    <div>
                      <Label>{t('settings.medicationReminders')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.medicationRemindersDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.medicationReminders}
                    onCheckedChange={(v) => updatePreference('medicationReminders', v)}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Stethoscope className="text-sky" size={20} />
                    <div>
                      <Label>{t('settings.vetAppointments')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.vetAppointmentsDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.vetAppointments}
                    onCheckedChange={(v) => updatePreference('vetAppointments', v)}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Calendar className="text-mint" size={20} />
                    <div>
                      <Label>{t('settings.healthUpdates')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.healthUpdatesDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.healthUpdates}
                    onCheckedChange={(v) => updatePreference('healthUpdates', v)}
                  />
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Mail className="text-peach" size={20} />
                    <div>
                      <Label>{t('settings.weeklyDigest')}</Label>
                      <p className="text-sm text-muted-foreground">
                        {t('settings.weeklyDigestDesc')}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={preferences.weeklyDigest}
                    onCheckedChange={(v) => updatePreference('weeklyDigest', v)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Language Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="text-sky" size={20} />
                {t('settings.languageSettings')}
              </CardTitle>
              <CardDescription>
                {t('settings.languageDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <Label>{t('language.title')}</Label>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.selectLanguage')}
                  </p>
                </div>
                <LanguageSelector />
              </div>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="text-peach" size={20} />
                {t('settings.appearance')}
              </CardTitle>
              <CardDescription>
                {t('settings.appearanceDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
