import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfWeek, endOfWeek, subWeeks, format, eachDayOfInterval, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TrendDataPoint {
  date: string;
  label: string;
  leads: number;
  conversions: number;
  revenue: number;
}

export function useWeeklyTrends() {
  return useQuery({
    queryKey: ['weekly-trends'],
    queryFn: async (): Promise<TrendDataPoint[]> => {
      const now = new Date();
      const weekStart = startOfWeek(now, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
      
      const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
      
      // Fetch leads per day
      const { data: patients } = await supabase
        .from('patients')
        .select('created_at')
        .gte('created_at', weekStart.toISOString())
        .lte('created_at', weekEnd.toISOString());

      // Fetch appointments (conversions) per day
      const { data: appointments } = await supabase
        .from('appointments')
        .select('scheduled_at, type')
        .gte('scheduled_at', weekStart.toISOString())
        .lte('scheduled_at', weekEnd.toISOString());

      // Fetch revenue per day
      const { data: transactions } = await supabase
        .from('financial_transactions')
        .select('amount, created_at')
        .eq('type', 'receita')
        .eq('status', 'pago')
        .gte('created_at', weekStart.toISOString())
        .lte('created_at', weekEnd.toISOString());

      return days.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        
        const leadsCount = (patients || []).filter(p => 
          format(new Date(p.created_at!), 'yyyy-MM-dd') === dayStr
        ).length;

        const conversionsCount = (appointments || []).filter(a => 
          format(new Date(a.scheduled_at), 'yyyy-MM-dd') === dayStr &&
          a.type === 'procedimento'
        ).length;

        const dayRevenue = (transactions || [])
          .filter(t => format(new Date(t.created_at!), 'yyyy-MM-dd') === dayStr)
          .reduce((sum, t) => sum + Number(t.amount), 0);

        return {
          date: dayStr,
          label: format(day, 'EEE', { locale: ptBR }),
          leads: leadsCount,
          conversions: conversionsCount,
          revenue: dayRevenue,
        };
      });
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useMonthlyTrends() {
  return useQuery({
    queryKey: ['monthly-trends'],
    queryFn: async (): Promise<TrendDataPoint[]> => {
      const now = new Date();
      const months = Array.from({ length: 6 }, (_, i) => {
        const date = subMonths(now, 5 - i);
        return {
          start: startOfMonth(date),
          end: endOfMonth(date),
          label: format(date, 'MMM', { locale: ptBR }),
        };
      });

      const firstMonth = months[0].start;
      const lastMonth = months[months.length - 1].end;

      // Fetch all data for the period
      const { data: patients } = await supabase
        .from('patients')
        .select('created_at')
        .gte('created_at', firstMonth.toISOString())
        .lte('created_at', lastMonth.toISOString());

      const { data: appointments } = await supabase
        .from('appointments')
        .select('scheduled_at, type')
        .gte('scheduled_at', firstMonth.toISOString())
        .lte('scheduled_at', lastMonth.toISOString());

      const { data: transactions } = await supabase
        .from('financial_transactions')
        .select('amount, created_at')
        .eq('type', 'receita')
        .eq('status', 'pago')
        .gte('created_at', firstMonth.toISOString())
        .lte('created_at', lastMonth.toISOString());

      return months.map(({ start, end, label }) => {
        const leadsCount = (patients || []).filter(p => {
          const date = new Date(p.created_at!);
          return date >= start && date <= end;
        }).length;

        const conversionsCount = (appointments || []).filter(a => {
          const date = new Date(a.scheduled_at);
          return date >= start && date <= end && a.type === 'procedimento';
        }).length;

        const monthRevenue = (transactions || [])
          .filter(t => {
            const date = new Date(t.created_at!);
            return date >= start && date <= end;
          })
          .reduce((sum, t) => sum + Number(t.amount), 0);

        return {
          date: format(start, 'yyyy-MM'),
          label,
          leads: leadsCount,
          conversions: conversionsCount,
          revenue: monthRevenue,
        };
      });
    },
    staleTime: 5 * 60 * 1000,
  });
}
