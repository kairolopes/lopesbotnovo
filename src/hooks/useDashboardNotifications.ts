import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface NewPatient {
  id: string;
  full_name: string;
  phone: string;
  status: string;
  created_at: string;
}

interface AppointmentUpdate {
  id: string;
  status: string;
  confirmed_at: string | null;
  patient_id: string;
  scheduled_at: string;
}

export const useDashboardNotifications = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Subscribe to new patients (leads)
    const patientsChannel = supabase
      .channel('dashboard-patients')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'patients',
        },
        async (payload) => {
          const newPatient = payload.new as NewPatient;
          
          toast({
            title: '🎉 Novo Lead!',
            description: `${newPatient.full_name} acabou de se cadastrar`,
            duration: 5000,
          });

          // Invalidate dashboard queries to refresh data
          queryClient.invalidateQueries({ queryKey: ['dashboard'] });
          queryClient.invalidateQueries({ queryKey: ['weekly-trends'] });
          queryClient.invalidateQueries({ queryKey: ['monthly-trends'] });
        }
      )
      .subscribe();

    // Subscribe to appointment confirmations
    const appointmentsChannel = supabase
      .channel('dashboard-appointments')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'appointments',
        },
        async (payload) => {
          const updatedAppointment = payload.new as AppointmentUpdate;
          const oldAppointment = payload.old as AppointmentUpdate;

          // Check if appointment was just confirmed
          if (
            updatedAppointment.status === 'confirmado' &&
            oldAppointment.status !== 'confirmado'
          ) {
            // Fetch patient name
            const { data: patient } = await supabase
              .from('patients')
              .select('full_name')
              .eq('id', updatedAppointment.patient_id)
              .single();

            const scheduledDate = new Date(updatedAppointment.scheduled_at);
            const formattedDate = scheduledDate.toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            });

            toast({
              title: '✅ Consulta Confirmada!',
              description: `${patient?.full_name || 'Paciente'} confirmou para ${formattedDate}`,
              duration: 5000,
            });

            // Invalidate dashboard queries
            queryClient.invalidateQueries({ queryKey: ['dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['appointments'] });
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
          const newAppointment = payload.new as AppointmentUpdate;

          // Fetch patient name
          const { data: patient } = await supabase
            .from('patients')
            .select('full_name')
            .eq('id', newAppointment.patient_id)
            .single();

          const scheduledDate = new Date(newAppointment.scheduled_at);
          const formattedDate = scheduledDate.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          });

          toast({
            title: '📅 Nova Consulta Agendada!',
            description: `${patient?.full_name || 'Paciente'} - ${formattedDate}`,
            duration: 5000,
          });

          // Invalidate dashboard queries
          queryClient.invalidateQueries({ queryKey: ['dashboard'] });
          queryClient.invalidateQueries({ queryKey: ['appointments'] });
        }
      )
      .subscribe();

    // Cleanup subscriptions
    return () => {
      supabase.removeChannel(patientsChannel);
      supabase.removeChannel(appointmentsChannel);
    };
  }, [queryClient]);
};
