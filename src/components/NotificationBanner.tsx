import { Bell, BellOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function NotificationBanner() {
  const { permission, isSupported, requestPermission } = usePushNotifications();
  const [dismissed, setDismissed] = useState(false);
  const { t } = useTranslation();

  // Don't show if not supported, already granted, or dismissed
  if (!isSupported || permission === 'granted' || dismissed) {
    return null;
  }

  // Don't show if previously denied (user must enable in browser settings)
  if (permission === 'denied') {
    return null;
  }

  return (
    <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 mb-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
          <Bell className="text-primary" size={20} />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-sm">{t('reminders.enableNotifications')}</h4>
          <p className="text-sm text-muted-foreground mt-1">
            {t('notifications.enabledDesc')}
          </p>
          <div className="flex gap-2 mt-3">
            <Button variant="hero" size="sm" onClick={requestPermission}>
              <Bell size={14} />
              {t('notifications.enable')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDismissed(true)}>
              {t('notifications.maybeLater')}
            </Button>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          onClick={() => setDismissed(true)}
        >
          <X size={14} />
        </Button>
      </div>
    </div>
  );
}

export function NotificationStatus() {
  const { permission, isSupported, requestPermission } = usePushNotifications();
  const { t } = useTranslation();

  if (!isSupported) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff size={16} />
        <span>{t('notifications.notSupported')}</span>
      </div>
    );
  }

  if (permission === 'granted') {
    return (
      <div className="flex items-center gap-2 text-sm text-primary">
        <Bell size={16} />
        <span>{t('notifications.enabled')}</span>
      </div>
    );
  }

  if (permission === 'denied') {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff size={16} />
        <span>{t('notifications.blockedDesc')}</span>
      </div>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={requestPermission}>
      <Bell size={14} />
      {t('reminders.enableNotifications')}
    </Button>
  );
}
