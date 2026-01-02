import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { startOfMonth, endOfMonth } from 'date-fns';

export type FinancialTransaction = Tables<'financial_transactions'>;
export type TransactionInsert = TablesInsert<'financial_transactions'>;
export type TransactionUpdate = TablesUpdate<'financial_transactions'>;

export function useTransactions(type?: 'receita' | 'despesa', month?: Date) {
  return useQuery({
    queryKey: ['transactions', type, month?.toISOString()],
    queryFn: async () => {
      let query = supabase
        .from('financial_transactions')
        .select(`
          *,
          patient:patients(full_name),
          category:financial_categories(name)
        `)
        .order('created_at', { ascending: false });

      if (type) {
        query = query.eq('type', type);
      }

      if (month) {
        const start = startOfMonth(month).toISOString();
        const end = endOfMonth(month).toISOString();
        query = query.gte('created_at', start).lte('created_at', end);
      }

      const { data, error } = await query.limit(50);
      if (error) throw error;
      return data;
    },
  });
}

export function usePendingPayments() {
  return useQuery({
    queryKey: ['pending-payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('financial_transactions')
        .select(`
          *,
          patient:patients(full_name)
        `)
        .eq('type', 'receita')
        .eq('status', 'pendente')
        .order('due_date', { ascending: true })
        .limit(10);

      if (error) throw error;
      return data;
    },
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transaction: TransactionInsert) => {
      const { data, error } = await supabase
        .from('financial_transactions')
        .insert(transaction)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-stats'] });
      toast.success('Lançamento criado com sucesso!');
    },
    onError: (error) => {
      toast.error('Erro ao criar lançamento: ' + error.message);
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...transaction }: TransactionUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from('financial_transactions')
        .update(transaction)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-stats'] });
      toast.success('Lançamento atualizado!');
    },
    onError: (error) => {
      toast.error('Erro ao atualizar lançamento: ' + error.message);
    },
  });
}

export function useFinancialStats(month?: Date) {
  return useQuery({
    queryKey: ['financial-stats', month?.toISOString()],
    queryFn: async () => {
      const targetMonth = month || new Date();
      const start = startOfMonth(targetMonth).toISOString();
      const end = endOfMonth(targetMonth).toISOString();

      const { data, error } = await supabase
        .from('financial_transactions')
        .select('type, amount, status')
        .gte('created_at', start)
        .lte('created_at', end);

      if (error) throw error;

      const stats = data.reduce((acc, tx) => {
        if (tx.type === 'receita') {
          if (tx.status === 'pago') {
            acc.receivedIncome += tx.amount;
          } else if (tx.status === 'pendente') {
            acc.pendingIncome += tx.amount;
            acc.pendingIncomeCount++;
          }
          acc.totalIncome += tx.amount;
        } else {
          if (tx.status === 'pago') {
            acc.paidExpenses += tx.amount;
          } else if (tx.status === 'pendente') {
            acc.pendingExpenses += tx.amount;
            acc.pendingExpensesCount++;
          }
          acc.totalExpenses += tx.amount;
        }
        return acc;
      }, {
        totalIncome: 0,
        receivedIncome: 0,
        pendingIncome: 0,
        pendingIncomeCount: 0,
        totalExpenses: 0,
        paidExpenses: 0,
        pendingExpenses: 0,
        pendingExpensesCount: 0,
      });

      return {
        ...stats,
        netProfit: stats.receivedIncome - stats.paidExpenses,
      };
    },
  });
}

export function useProcedureRevenue() {
  return useQuery({
    queryKey: ['procedure-revenue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('financial_transactions')
        .select(`
          amount,
          appointment:appointments(
            procedure:procedures(name)
          )
        `)
        .eq('type', 'receita')
        .eq('status', 'pago');

      if (error) throw error;

      const byProcedure = data.reduce((acc, tx) => {
        const procedureName = tx.appointment?.procedure?.name || 'Outros';
        if (!acc[procedureName]) {
          acc[procedureName] = { count: 0, revenue: 0 };
        }
        acc[procedureName].count++;
        acc[procedureName].revenue += tx.amount;
        return acc;
      }, {} as Record<string, { count: number; revenue: number }>);

      const totalRevenue = Object.values(byProcedure).reduce((acc, p) => acc + p.revenue, 0);

      return Object.entries(byProcedure)
        .map(([name, data]) => ({
          name,
          count: data.count,
          revenue: data.revenue,
          percentage: totalRevenue > 0 ? Math.round((data.revenue / totalRevenue) * 100) : 0,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);
    },
  });
}
