import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useProcedures() {
  return useQuery({
    queryKey: ['procedures'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('procedures')
        .select('id, name, category')
        .eq('active', true)
        .order('category')
        .order('name');

      if (error) throw error;
      return data;
    },
  });
}
