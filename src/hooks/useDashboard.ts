import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { startOfMonth, endOfMonth, startOfDay, endOfDay, subMonths } from 'date-fns';

export function useDashboardKPIs() {
  return useQuery({
    queryKey: ['dashboard-kpis'],
    queryFn: async () => {
      const now = new Date();
      const monthStart = startOfMonth(now).toISOString();
      const monthEnd = endOfMonth(now).toISOString();
      const lastMonthStart = startOfMonth(subMonths(now, 1)).toISOString();
      const lastMonthEnd = endOfMonth(subMonths(now, 1)).toISOString();

      // Get leads this month
      const { data: leadsThisMonth } = await supabase
        .from('patients')
        .select('id')
        .eq('status', 'lead')
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      const { data: leadsLastMonth } = await supabase
        .from('patients')
        .select('id')
        .eq('status', 'lead')
        .gte('created_at', lastMonthStart)
        .lte('created_at', lastMonthEnd);

      // Get evaluations this month
      const { data: evaluationsThisMonth } = await supabase
        .from('appointments')
        .select('id')
        .eq('type', 'avaliacao')
        .gte('scheduled_at', monthStart)
        .lte('scheduled_at', monthEnd);

      const { data: evaluationsLastMonth } = await supabase
        .from('appointments')
        .select('id')
        .eq('type', 'avaliacao')
        .gte('scheduled_at', lastMonthStart)
        .lte('scheduled_at', lastMonthEnd);

      // Get revenue this month
      const { data: revenueThisMonth } = await supabase
        .from('financial_transactions')
        .select('amount')
        .eq('type', 'receita')
        .eq('status', 'pago')
        .gte('paid_date', monthStart)
        .lte('paid_date', monthEnd);

      const { data: revenueLastMonth } = await supabase
        .from('financial_transactions')
        .select('amount')
        .eq('type', 'receita')
        .eq('status', 'pago')
        .gte('paid_date', lastMonthStart)
        .lte('paid_date', lastMonthEnd);

      const totalRevenueThisMonth = revenueThisMonth?.reduce((acc, t) => acc + t.amount, 0) || 0;
      const totalRevenueLastMonth = revenueLastMonth?.reduce((acc, t) => acc + t.amount, 0) || 0;

      // Calculate conversion rate
      const { data: closedDeals } = await supabase
        .from('kanban_cards')
        .select('id, column:kanban_columns!inner(name)')
        .gte('created_at', monthStart)
        .lte('created_at', monthEnd);

      const closed = closedDeals?.filter((c: any) => 
        c.column?.name?.toLowerCase().includes('fechado')
      ).length || 0;
      
      const totalCards = closedDeals?.length || 1;
      const conversionRate = Math.round((closed / totalCards) * 100);

      // Helper to calculate percentage change
      const calcChange = (current: number, previous: number) => {
        if (previous === 0) return current > 0 ? '+100%' : '0%';
        const change = Math.round(((current - previous) / previous) * 100);
        return change >= 0 ? `+${change}%` : `${change}%`;
      };

      return {
        leads: {
          value: leadsThisMonth?.length || 0,
          change: calcChange(leadsThisMonth?.length || 0, leadsLastMonth?.length || 0),
          trend: (leadsThisMonth?.length || 0) >= (leadsLastMonth?.length || 0) ? 'up' : 'down',
        },
        evaluations: {
          value: evaluationsThisMonth?.length || 0,
          change: calcChange(evaluationsThisMonth?.length || 0, evaluationsLastMonth?.length || 0),
          trend: (evaluationsThisMonth?.length || 0) >= (evaluationsLastMonth?.length || 0) ? 'up' : 'down',
        },
        conversionRate: {
          value: conversionRate,
          change: '+5%', // Would need historical data to calculate
          trend: 'up',
        },
        revenue: {
          value: totalRevenueThisMonth,
          change: calcChange(totalRevenueThisMonth, totalRevenueLastMonth),
          trend: totalRevenueThisMonth >= totalRevenueLastMonth ? 'up' : 'down',
        },
      };
    },
  });
}

export function useRecentLeads() {
  return useQuery({
    queryKey: ['recent-leads'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('patients')
        .select(`
          id,
          full_name,
          status,
          created_at,
          procedure_interest:procedures(name)
        `)
        .in('status', ['lead', 'avaliacao'])
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;

      return data.map(lead => ({
        id: lead.id,
        name: lead.full_name,
        procedure: lead.procedure_interest?.name || 'Não especificado',
        status: lead.status === 'lead' ? 'Novo' : 'Avaliação',
        time: getTimeAgo(new Date(lead.created_at!)),
        avatar: getInitials(lead.full_name),
      }));
    },
  });
}

export function useTodayAppointments() {
  return useQuery({
    queryKey: ['today-appointments'],
    queryFn: async () => {
      const today = new Date();
      const start = startOfDay(today).toISOString();
      const end = endOfDay(today).toISOString();

      const { data, error } = await supabase
        .from('appointments')
        .select(`
          id,
          scheduled_at,
          type,
          patient:patients(full_name),
          doctor:profiles!appointments_doctor_id_fkey(full_name)
        `)
        .gte('scheduled_at', start)
        .lte('scheduled_at', end)
        .order('scheduled_at', { ascending: true })
        .limit(5);

      if (error) throw error;

      const typeLabels: Record<string, string> = {
        avaliacao: 'Avaliação',
        retorno: 'Retorno',
        procedimento: 'Procedimento',
        pos_op: 'Pós-op',
        revisao: 'Revisão',
      };

      return data.map(apt => ({
        id: apt.id,
        patient: apt.patient?.full_name || 'Paciente',
        type: typeLabels[apt.type] || apt.type,
        time: new Date(apt.scheduled_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        doctor: apt.doctor?.full_name || 'Médico',
      }));
    },
  });
}

export function useFunnelData() {
  return useQuery({
    queryKey: ['funnel-data'],
    queryFn: async () => {
      const { data: columns, error: columnsError } = await supabase
        .from('kanban_columns')
        .select('id, name, color')
        .order('position', { ascending: true });

      if (columnsError) throw columnsError;

      const { data: cards, error: cardsError } = await supabase
        .from('kanban_cards')
        .select('column_id');

      if (cardsError) throw cardsError;

      const cardsByColumn = cards?.reduce((acc, card) => {
        acc[card.column_id] = (acc[card.column_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      return columns?.map(col => ({
        stage: col.name,
        value: cardsByColumn[col.id] || 0,
        color: col.color || 'bg-primary',
      })) || [];
    },
  });
}

export function useQuickStats() {
  return useQuery({
    queryKey: ['quick-stats'],
    queryFn: async () => {
      // Average response time (mock for now - would need WhatsApp data)
      const avgResponseTime = '2m 34s';

      // Active patients
      const { data: activePatients } = await supabase
        .from('patients')
        .select('id')
        .not('status', 'eq', 'arquivado');

      // Attendance rate (confirmed / total)
      const { data: appointments } = await supabase
        .from('appointments')
        .select('status')
        .gte('scheduled_at', startOfMonth(new Date()).toISOString());

      const total = appointments?.length || 0;
      const attended = appointments?.filter(a => 
        a.status === 'concluido' || a.status === 'confirmado'
      ).length || 0;
      const attendanceRate = total > 0 ? Math.round((attended / total) * 100) : 0;

      // Average ticket
      const { data: revenue } = await supabase
        .from('financial_transactions')
        .select('amount')
        .eq('type', 'receita')
        .eq('status', 'pago')
        .gte('paid_date', startOfMonth(new Date()).toISOString());

      const totalRevenue = revenue?.reduce((acc, t) => acc + t.amount, 0) || 0;
      const avgTicket = revenue?.length ? totalRevenue / revenue.length : 0;

      return {
        avgResponseTime,
        activePatients: activePatients?.length || 0,
        attendanceRate,
        avgTicket,
      };
    },
  });
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 60) return `${diffMins} min`;
  if (diffHours < 24) return `${diffHours}h`;
  return `${diffDays}d`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase();
}
