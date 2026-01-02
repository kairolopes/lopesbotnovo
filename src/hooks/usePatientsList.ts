import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function usePatientsList() {
  return useQuery({
    queryKey: ['patients-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('patients')
        .select('id, full_name, phone')
        .neq('status', 'arquivado')
        .order('full_name');

      if (error) throw error;
      return data;
    },
  });
}
