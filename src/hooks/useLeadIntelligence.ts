import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface LeadAnalysis {
  id: string;
  conversation_id: string;
  funnel_stage: string;
  procedure_interest: string | null;
  objection_type: string | null;
  reactivation_score: number;
  days_inactive: number;
  message_count: number;
  last_message_direction: string | null;
  suggested_action: string | null;
  analysis_summary: string | null;
  last_analyzed_at: string;
  created_at: string;
  updated_at: string;
  // Joined data
  conversation?: {
    id: string;
    phone: string;
    profile_name: string | null;
    status: string;
    patient?: {
      id: string;
      full_name: string;
    } | null;
  };
}

export interface LeadIntelligenceStats {
  total: number;
  byFunnelStage: Record<string, number>;
  byProcedure: Record<string, number>;
  byObjection: Record<string, number>;
  avgReactivationScore: number;
  hotLeads: number;
  coldLeads: number;
}

const FUNNEL_STAGE_LABELS: Record<string, string> = {
  primeiro_contato: 'Primeiro Contato',
  interesse_demonstrado: 'Interesse Demonstrado',
  objecao_levantada: 'Objeção Levantada',
  agendamento_tentado: 'Agendamento Tentado',
  perdido_concorrencia: 'Perdido p/ Concorrência',
  adiado: 'Adiado',
  inativo: 'Inativo',
};

const OBJECTION_LABELS: Record<string, string> = {
  preco: 'Preço',
  tempo: 'Tempo',
  distancia: 'Distância',
  medo: 'Medo',
  concorrencia: 'Concorrência',
  familia: 'Família',
  nenhuma: 'Nenhuma',
};

export function getFunnelStageLabel(stage: string): string {
  return FUNNEL_STAGE_LABELS[stage] || stage;
}

export function getObjectionLabel(objection: string): string {
  return OBJECTION_LABELS[objection] || objection;
}

export function useLeadAnalysisList(filters?: {
  funnelStage?: string;
  procedureInterest?: string;
  minScore?: number;
  maxScore?: number;
}) {
  return useQuery({
    queryKey: ['lead-analysis', filters],
    queryFn: async () => {
      let query = supabase
        .from('lead_analysis')
        .select(`
          *,
          conversation:whatsapp_conversations (
            id,
            phone,
            profile_name,
            status,
            patient:patients (
              id,
              full_name
            )
          )
        `)
        .order('reactivation_score', { ascending: false });

      if (filters?.funnelStage) {
        query = query.eq('funnel_stage', filters.funnelStage);
      }

      if (filters?.procedureInterest) {
        query = query.eq('procedure_interest', filters.procedureInterest);
      }

      if (filters?.minScore !== undefined) {
        query = query.gte('reactivation_score', filters.minScore);
      }

      if (filters?.maxScore !== undefined) {
        query = query.lte('reactivation_score', filters.maxScore);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as LeadAnalysis[];
    },
  });
}

export function useLeadIntelligenceStats() {
  return useQuery({
    queryKey: ['lead-intelligence-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lead_analysis')
        .select('*');

      if (error) throw error;

      const stats: LeadIntelligenceStats = {
        total: data?.length || 0,
        byFunnelStage: {},
        byProcedure: {},
        byObjection: {},
        avgReactivationScore: 0,
        hotLeads: 0,
        coldLeads: 0,
      };

      let totalScore = 0;

      data?.forEach((item) => {
        stats.byFunnelStage[item.funnel_stage] = (stats.byFunnelStage[item.funnel_stage] || 0) + 1;
        
        if (item.procedure_interest) {
          stats.byProcedure[item.procedure_interest] = (stats.byProcedure[item.procedure_interest] || 0) + 1;
        }
        
        if (item.objection_type && item.objection_type !== 'nenhuma') {
          stats.byObjection[item.objection_type] = (stats.byObjection[item.objection_type] || 0) + 1;
        }
        
        totalScore += item.reactivation_score || 0;
        
        if (item.reactivation_score >= 70) stats.hotLeads++;
        if (item.reactivation_score < 30) stats.coldLeads++;
      });

      stats.avgReactivationScore = stats.total > 0 ? Math.round(totalScore / stats.total) : 0;

      return stats;
    },
  });
}

export interface ScenarioFilters {
  scenarioId?: string;
}

export function useAnalyzeLeads() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (options?: { 
      limit?: number; 
      clearPrevious?: boolean;
      scenarioId?: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('angell-lead-intelligence', {
        body: { 
          action: 'analyze_all',
          limit: options?.limit || 200,
          clearPrevious: options?.clearPrevious || false,
          scenarioId: options?.scenarioId,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-analysis'] });
      queryClient.invalidateQueries({ queryKey: ['lead-intelligence-stats'] });
      queryClient.invalidateQueries({ queryKey: ['matching-leads'] });
      toast.success(`Análise concluída: ${data.processed} conversas analisadas`);
    },
    onError: (error) => {
      console.error('Error analyzing leads:', error);
      toast.error('Erro ao analisar leads');
    },
  });
}

export function useAnalyzeSingleLead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data, error } = await supabase.functions.invoke('angell-lead-intelligence', {
        body: { 
          action: 'analyze_single',
          conversationId,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead-analysis'] });
      queryClient.invalidateQueries({ queryKey: ['lead-intelligence-stats'] });
      toast.success('Lead analisado com sucesso');
    },
    onError: (error) => {
      console.error('Error analyzing lead:', error);
      toast.error('Erro ao analisar lead');
    },
  });
}
