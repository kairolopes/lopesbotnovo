import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export interface MarketingLead {
  id: string;
  patient_id: string | null;
  conversation_id: string | null;
  source: string;
  campaign_name: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  procedure_interest_id: string | null;
  status: string;
  first_contact_at: string | null;
  qualified_at: string | null;
  converted_at: string | null;
  lost_at: string | null;
  lost_reason: string | null;
  estimated_value: number | null;
  actual_value: number | null;
  notes: string | null;
  assigned_to: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface MarketingColumn {
  id: string;
  name: string;
  color: string | null;
  position: number;
  created_at: string | null;
}

export interface MarketingCard {
  id: string;
  column_id: string;
  lead_id: string | null;
  title: string;
  description: string | null;
  position: number;
  priority: string | null;
  assigned_to: string | null;
  due_date: string | null;
  tags: string[] | null;
  engagement_score: number | null;
  response_time_avg: number | null;
  message_count: number | null;
  last_activity_at: string | null;
  archived: boolean;
  archived_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  lead?: MarketingLead | null;
  assigned_user?: { full_name: string; id: string } | null;
}

export interface MarketingColumnWithCards extends MarketingColumn {
  cards: MarketingCard[];
}

export function useMarketingColumns() {
  const queryClient = useQueryClient();

  const { data: columns, isLoading, error } = useQuery({
    queryKey: ['marketing-columns'],
    queryFn: async () => {
      const { data: columnsData, error: columnsError } = await supabase
        .from('marketing_columns')
        .select('*')
        .order('position');

      if (columnsError) throw columnsError;

      const { data: cardsData, error: cardsError } = await supabase
        .from('marketing_cards')
        .select(`
          *,
          assigned_user:profiles!marketing_cards_assigned_to_fkey(id, full_name)
        `)
        .eq('archived', false)
        .order('position');

      if (cardsError) throw cardsError;

      const columnsWithCards: MarketingColumnWithCards[] = (columnsData || []).map(col => ({
        ...col,
        cards: (cardsData || []).filter(card => card.column_id === col.id) as MarketingCard[],
      }));

      return columnsWithCards;
    },
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('marketing-cards-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'marketing_cards' },
        () => queryClient.invalidateQueries({ queryKey: ['marketing-columns'] })
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return { columns, isLoading, error };
}

export function useMarketingLeads() {
  const { data: leads, isLoading, error } = useQuery({
    queryKey: ['marketing-leads'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('marketing_leads')
        .select(`
          *,
          patient:patients(id, full_name, phone),
          conversation:whatsapp_conversations(id, profile_name, phone),
          procedure:procedures(id, name),
          assigned_user:profiles!marketing_leads_assigned_to_fkey(id, full_name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  return { leads, isLoading, error };
}

export function useMarketingStats() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['marketing-stats'],
    queryFn: async () => {
      const { data: leads, error } = await supabase
        .from('marketing_leads')
        .select('source, status, estimated_value, actual_value, created_at');

      if (error) throw error;

      // Calculate stats
      const bySource: Record<string, number> = {};
      const byStatus: Record<string, number> = {};
      let totalEstimated = 0;
      let totalActual = 0;
      let totalLeads = 0;
      let convertedLeads = 0;

      (leads || []).forEach(lead => {
        bySource[lead.source] = (bySource[lead.source] || 0) + 1;
        byStatus[lead.status] = (byStatus[lead.status] || 0) + 1;
        totalEstimated += lead.estimated_value || 0;
        totalActual += lead.actual_value || 0;
        totalLeads++;
        if (lead.status === 'convertido') convertedLeads++;
      });

      return {
        bySource,
        byStatus,
        totalEstimated,
        totalActual,
        totalLeads,
        convertedLeads,
        conversionRate: totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0,
      };
    },
  });

  return { stats, isLoading, error };
}

export function useCreateMarketingCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (card: Partial<MarketingCard>) => {
      const { data, error } = await supabase
        .from('marketing_cards')
        .insert(card as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
    },
  });
}

export function useMoveMarketingCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cardId, columnId, position }: { cardId: string; columnId: string; position: number }) => {
      const { error } = await supabase
        .from('marketing_cards')
        .update({ column_id: columnId, position })
        .eq('id', cardId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
    },
  });
}

export function useUpdateMarketingCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cardId, updates }: { cardId: string; updates: Partial<MarketingCard> }) => {
      const { error } = await supabase
        .from('marketing_cards')
        .update(updates as any)
        .eq('id', cardId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
    },
  });
}

export function useCreateMarketingLead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lead: Partial<MarketingLead>) => {
      const { data, error } = await supabase
        .from('marketing_leads')
        .insert(lead as any)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
    },
  });
}
