import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Notification {
  id: string;
  title: string;
  description: string;
  time: string;
  unread: boolean;
  type: 'lead' | 'appointment_confirmed' | 'appointment_new';
  createdAt: Date;
}

const MAX_NOTIFICATIONS = 10;

export const useHeaderNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'agora';
    if (diffMinutes < 60) return `${diffMinutes} min`;
    if (diffHours < 24) return `${diffHours}h`;
    return `${diffDays}d`;
  };

  const addNotification = useCallback((notification: Omit<Notification, 'time'>) => {
    setNotifications((prev) => {
      const newNotification = {
        ...notification,
        time: formatTimeAgo(notification.createdAt),
      };
      
      // Check if notification with same id already exists
      if (prev.some(n => n.id === notification.id)) {
        return prev;
      }
      
      const updated = [newNotification, ...prev].slice(0, MAX_NOTIFICATIONS);
      return updated;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => 
      prev.map((n) => ({ ...n, unread: false }))
    );
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  }, []);

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Update time ago periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setNotifications((prev) =>
        prev.map((n) => ({
          ...n,
          time: formatTimeAgo(n.createdAt),
        }))
      );
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Subscribe to realtime events
  useEffect(() => {
    // Subscribe to new patients (leads)
    const patientsChannel = supabase
      .channel('header-patients')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'patients',
        },
        (payload) => {
          const patient = payload.new as { id: string; full_name: string; created_at: string };
          addNotification({
            id: `lead-${patient.id}`,
            title: '🎉 Novo Lead!',
            description: `${patient.full_name} acabou de se cadastrar`,
            unread: true,
            type: 'lead',
            createdAt: new Date(patient.created_at || new Date()),
          });
        }
      )
      .subscribe();

    // Subscribe to appointment changes
    const appointmentsChannel = supabase
      .channel('header-appointments')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'appointments',
        },
        async (payload) => {
          const updated = payload.new as { id: string; status: string; patient_id: string; scheduled_at: string };
          const old = payload.old as { status: string };

          if (updated.status === 'confirmado' && old.status !== 'confirmado') {
            const { data: patient } = await supabase
              .from('patients')
              .select('full_name')
              .eq('id', updated.patient_id)
              .single();

            const scheduledDate = new Date(updated.scheduled_at);
            const formattedDate = scheduledDate.toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });

            addNotification({
              id: `confirm-${updated.id}-${Date.now()}`,
              title: '✅ Consulta Confirmada!',
              description: `${patient?.full_name || 'Paciente'} confirmou para ${formattedDate}`,
              unread: true,
              type: 'appointment_confirmed',
              createdAt: new Date(),
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'appointments',
        },
        async (payload) => {
          const appointment = payload.new as { id: string; patient_id: string; scheduled_at: string };

          const { data: patient } = await supabase
            .from('patients')
            .select('full_name')
            .eq('id', appointment.patient_id)
            .single();

          const scheduledDate = new Date(appointment.scheduled_at);
          const formattedDate = scheduledDate.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });

          addNotification({
            id: `new-appointment-${appointment.id}`,
            title: '📅 Nova Consulta Agendada!',
            description: `${patient?.full_name || 'Paciente'} - ${formattedDate}`,
            unread: true,
            type: 'appointment_new',
            createdAt: new Date(),
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(patientsChannel);
      supabase.removeChannel(appointmentsChannel);
    };
  }, [addNotification]);

  return {
    notifications,
    unreadCount,
    markAllAsRead,
    markAsRead,
  };
};
