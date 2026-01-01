import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

interface Reminder {
  id: string;
  title: string;
  reminder_type: string;
  reminder_time: string;
  days_of_week: number[] | null;
  is_active: boolean | null;
  pets?: { name: string } | null;
}

export function usePushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const checkSupport = async () => {
      const supported = 'Notification' in window && 'serviceWorker' in navigator;
      setIsSupported(supported);
      
      if (supported) {
        setPermission(Notification.permission);
        
        // Register service worker
        try {
          const reg = await navigator.serviceWorker.register('/sw.js');
          setRegistration(reg);
          console.log('Service Worker registered:', reg);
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
        title: 'Notifications not supported',
        description: 'Your browser does not support push notifications.',
        variant: 'destructive',
      });
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast({
          title: 'Notifications enabled! 🔔',
          description: 'You will now receive reminders for your pets.',
        });
        return true;
      } else if (result === 'denied') {
        toast({
          title: 'Notifications blocked',
          description: 'Please enable notifications in your browser settings.',
          variant: 'destructive',
        });
        return false;
      }
      return false;
    } catch (error) {
      console.error('Error requesting permission:', error);
      return false;
    }
  }, [isSupported, toast]);

  const showNotification = useCallback(
    async (title: string, options?: NotificationOptions) => {
      if (permission !== 'granted') {
        console.log('Notification permission not granted');
        return;
      }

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

      // Send reminders to service worker for checking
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

      const now = new Date();
      const currentDay = now.getDay();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format

      reminders.forEach((reminder) => {
        if (!reminder.is_active) return;

        const reminderDays = reminder.days_of_week || [0, 1, 2, 3, 4, 5, 6];
        if (!reminderDays.includes(currentDay)) return;

        // Check if time matches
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

  return {
    permission,
    isSupported,
    requestPermission,
    showNotification,
    scheduleReminderCheck,
    checkAndNotify,
  };
}
