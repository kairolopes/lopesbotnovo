import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface FinancialCategory {
  id: string;
  name: string;
  type: 'receita' | 'despesa';
  active: boolean;
}

export function useFinancialCategories(type?: 'receita' | 'despesa') {
  return useQuery({
    queryKey: ['financial-categories', type],
    queryFn: async () => {
      let query = supabase
        .from('financial_categories')
        .select('*')
        .eq('active', true)
        .order('name');

      if (type) {
        query = query.eq('type', type);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as FinancialCategory[];
    },
  });
}
