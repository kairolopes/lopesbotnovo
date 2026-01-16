import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';

export type Patient = Tables<'patients'>;
export type PatientInsert = TablesInsert<'patients'>;
export type PatientUpdate = TablesUpdate<'patients'>;

type PatientStatus = 'lead' | 'avaliacao' | 'pre_op' | 'pos_op' | 'recuperacao' | 'finalizado' | 'arquivado';

export function usePatients(status?: PatientStatus | 'all') {
  return useQuery({
    queryKey: ['patients', status],
    queryFn: async () => {
      let query = supabase
        .from('patients')
        .select(`
          *,
          profile_photo_url,
          procedure_interest:procedures(name),
          assigned_user:profiles!patients_assigned_to_fkey(full_name)
        `)
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status as PatientStatus);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: ['patient', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('patients')
        .select(`
          *,
          profile_photo_url,
          procedure_interest:procedures(name),
          assigned_user:profiles!patients_assigned_to_fkey(full_name),
          appointments(*),
          exams(*)
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });
}

export function useCreatePatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patient: PatientInsert) => {
      const { data, error } = await supabase
        .from('patients')
        .insert(patient)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      toast.success('Paciente cadastrado com sucesso!');
    },
    onError: (error) => {
      toast.error('Erro ao cadastrar paciente: ' + error.message);
    },
  });
}

export function useUpdatePatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...patient }: PatientUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from('patients')
        .update(patient)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['patient', data.id] });
      toast.success('Paciente atualizado com sucesso!');
    },
    onError: (error) => {
      toast.error('Erro ao atualizar paciente: ' + error.message);
    },
  });
}

export function usePatientsStats() {
  return useQuery({
    queryKey: ['patients-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('patients')
        .select('status');

      if (error) throw error;

      const total = data.length;
      const byStatus = data.reduce((acc, p) => {
        acc[p.status || 'lead'] = (acc[p.status || 'lead'] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        total,
        leads: byStatus['lead'] || 0,
        preOp: byStatus['pre_op'] || 0,
        postOp: byStatus['pos_op'] || 0,
        avaliacao: byStatus['avaliacao'] || 0,
        recuperacao: byStatus['recuperacao'] || 0,
        finalizado: byStatus['finalizado'] || 0,
        arquivado: byStatus['arquivado'] || 0,
      };
    },
  });
}
