import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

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

function getPreferences(): NotificationPreferences {
  const saved = localStorage.getItem('pawpal-notification-preferences');
  return saved ? JSON.parse(saved) : {
    emailNotifications: true,
    pushNotifications: true,
    feedingReminders: true,
    medicationReminders: true,
    vetAppointments: true,
    healthUpdates: true,
    weeklyDigest: false,
  };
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

  const showNotification = useCallback(
    async (title: string, options?: NotificationOptions) => {
      if (permission !== 'granted') return;

      const prefs = getPreferences();
      if (!prefs.pushNotifications) return;

      if (registration) {
        await registration.showNotification(title, {
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          ...options,
        });
      } else {
        new Notification(title, options);
      }
    },
    [permission, registration]
  );

  const scheduleReminderCheck = useCallback(
    (reminders: Reminder[]) => {
      if (!registration || permission !== 'granted') return;
      if (navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'CHECK_REMINDERS',
          reminders,
        });
      }
    },
    [registration, permission]
  );

  const checkAndNotify = useCallback(
    (reminders: Reminder[]) => {
      if (permission !== 'granted') return;

      const prefs = getPreferences();
      if (!prefs.pushNotifications) return;

      const now = new Date();
      const currentDay = now.getDay();
      const currentTime = now.toTimeString().slice(0, 5);

      reminders.forEach((reminder) => {
        if (!reminder.is_active) return;

        // Check if this reminder type is enabled in preferences
        const prefKey = reminderTypeToPreference[reminder.reminder_type];
        if (prefKey && !prefs[prefKey]) return;

        const reminderDays = reminder.days_of_week || [0, 1, 2, 3, 4, 5, 6];
        if (!reminderDays.includes(currentDay)) return;

        if (reminder.reminder_time === currentTime) {
          showNotification(`🐾 ${reminder.title}`, {
            body: `Time for ${reminder.pets?.name || 'your pet'}'s ${reminder.reminder_type}!`,
            tag: `reminder-${reminder.id}`,
            requireInteraction: true,
          });
        }
      });
    },
    [permission, showNotification]
  );

  const checkHealthRecords = useCallback(
    (records: HealthRecord[]) => {
      if (permission !== 'granted') return;

      const prefs = getPreferences();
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
    (reminder: Reminder) => {
      if (permission !== 'granted') return;

      const prefs = getPreferences();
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
    scheduleReminderCheck,
    checkAndNotify,
    checkHealthRecords,
    notifyReminderDue,
  };
}
