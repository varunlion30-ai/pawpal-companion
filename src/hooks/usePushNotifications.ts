import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { firebaseService } from '@/integrations/firebase/client';

interface NotificationPreferences {
  emailNotifications: boolean;
  pushNotifications: boolean;
  feedingReminders: boolean;
  medicationReminders: boolean;
  vetAppointments: boolean;
  healthUpdates: boolean;
  weeklyDigest: boolean;
}

interface Reminder {
  id: string;
  title: string;
  reminder_type: string;
  reminder_time: string;
  days_of_week: number[] | null;
  is_active: boolean | null;
  last_triggered_at: string | null;
  pets?: { name: string } | null;
}

interface HealthRecord {
  id: string;
  pet_id: string;
  pet_name: string;
  record_type: string;
  last_updated: string;
  next_due?: string;
}

function getPreferences(metadata?: Record<string, unknown>): NotificationPreferences {
  const saved = metadata?.notification_preferences;
  return saved && typeof saved === 'object'
    ? { emailNotifications: true, pushNotifications: true, feedingReminders: true, medicationReminders: true, vetAppointments: true, healthUpdates: true, weeklyDigest: false, ...(saved as Partial<NotificationPreferences>) }
    : { emailNotifications: true, pushNotifications: true, feedingReminders: true, medicationReminders: true, vetAppointments: true, healthUpdates: true, weeklyDigest: false };
}

const reminderTypeToPreference: Record<string, keyof NotificationPreferences> = {
  feeding: 'feedingReminders',
  medication: 'medicationReminders',
  vet_visit: 'vetAppointments',
};

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    const checkSupport = async () => {
      const supported = 'Notification' in window && 'serviceWorker' in navigator;
      setIsSupported(supported);
      
      if (supported) {
        setPermission(Notification.permission);
        try {
          const reg = await navigator.serviceWorker.register('/sw.js');
          setRegistration(reg);
        } catch (error) {
          console.error('Service Worker registration failed:', error);
        }
      }
    };
    checkSupport();
  }, []);

  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      toast({
        title: t('notifications.notSupported'),
        description: t('notifications.blockedDesc'),
        variant: 'destructive',
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast({
          title: `${t('notifications.enabled')} 🔔`,
          description: t('notifications.enabledDesc'),
        });
        return true;
      } else if (result === 'denied') {
        toast({
          title: t('notifications.blocked'),
          description: t('notifications.blockedDesc'),
          variant: 'destructive',
        });
        return false;
      }
      return false;
    } catch (error) {
      console.error('Error requesting permission:', error);
      return false;
    }
  }, [isSupported, toast, t]);

  const showNotification = useCallback(async (title: string, options?: NotificationOptions) => {
    if (permission !== 'granted') return;
    const { data } = await firebaseService.auth.getUser();
    if (!getPreferences(data.user?.user_metadata).pushNotifications) return;
    if (registration) await registration.showNotification(title, { icon: '/favicon.ico', badge: '/favicon.ico', ...options });
    else new Notification(title, options);
  }, [permission, registration]);


  const checkAndNotify = useCallback(
    async (reminders: Reminder[]) => {
      if (permission !== 'granted') return;
      const { data } = await firebaseService.auth.getUser();
      const prefs = getPreferences(data.user?.user_metadata);
      if (!prefs.pushNotifications) return;
      const now = new Date();
      const currentDay = now.getDay();
      const currentTime = now.toTimeString().slice(0, 5);
      for (const reminder of reminders) {
        if (!reminder.is_active) continue;
        const prefKey = reminderTypeToPreference[reminder.reminder_type];
        if (prefKey && !prefs[prefKey]) continue;
        if (!(reminder.days_of_week || [0,1,2,3,4,5,6]).includes(currentDay) || reminder.reminder_time !== currentTime) continue;
        const last = reminder.last_triggered_at ? new Date(reminder.last_triggered_at).getTime() : 0;
        if (now.getTime() - last < 60_000) continue;
        await showNotification(`🐾 ${reminder.title}`, { body: `Time for ${reminder.pets?.name || 'your pet'}'s ${reminder.reminder_type}!`, tag: `reminder-${reminder.id}`, requireInteraction: true, data: { url: '/reminders' } });
        await firebaseService.from('reminders').update({ last_triggered_at: now.toISOString() }).eq('id', reminder.id);
      }
    },
    [permission, showNotification]
  );

  const checkHealthRecords = useCallback(
    async (records: HealthRecord[]) => {
      if (permission !== 'granted') return;
      const { data } = await firebaseService.auth.getUser();
      const prefs = getPreferences(data.user?.user_metadata);
      if (!prefs.pushNotifications || !prefs.healthUpdates) return;

      const now = new Date();
      
      records.forEach((record) => {
        if (!record.next_due) return;
        
        const dueDate = new Date(record.next_due);
        const daysDiff = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysDiff <= 7) {
          const isOverdue = daysDiff < 0;
          showNotification(
            isOverdue ? `⚠️ ${t('notifications.healthUpdate')}` : `📋 ${t('notifications.healthUpdate')}`,
            {
              body: isOverdue 
                ? `${record.pet_name}'s ${record.record_type} is overdue by ${Math.abs(daysDiff)} days!`
                : `${record.pet_name}'s ${record.record_type} is due in ${daysDiff} days.`,
              tag: `health-${record.id}`,
              requireInteraction: true,
            }
          );
        }
      });
    },
    [permission, showNotification, t]
  );

  const notifyReminderDue = useCallback(
    async (reminder: Reminder) => {
      if (permission !== 'granted') return;
      const { data } = await firebaseService.auth.getUser();
      const prefs = getPreferences(data.user?.user_metadata);
      if (!prefs.pushNotifications) return;

      const prefKey = reminderTypeToPreference[reminder.reminder_type];
      if (prefKey && !prefs[prefKey]) return;

      showNotification(`🔔 ${t('notifications.reminderDue')}`, {
        body: `${reminder.title} for ${reminder.pets?.name || 'your pet'}`,
        tag: `reminder-due-${reminder.id}`,
        requireInteraction: true,
      });
    },
    [permission, showNotification, t]
  );

  return {
    permission,
    isSupported,
    requestPermission,
    showNotification,
    checkAndNotify,
    checkHealthRecords,
    notifyReminderDue,
  };
}
