import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface CampaignFilters {
  stages?: string[];
  objections?: string[];
  minScore?: number;
  maxScore?: number;
  minDaysInactive?: number;
  maxDaysInactive?: number;
  onlyWaitingResponse?: boolean;
  scenarioId?: string;
}

interface CampaignData {
  name: string;
  description?: string;
  messageTemplate?: string;
  createdBy?: string;
  filters?: CampaignFilters;
  // Legacy fields kept for compatibility
  targetFunnelStages?: string[];
  targetObjectionTypes?: string[];
  targetProcedureInterests?: string[];
  minScore?: number;
  maxScore?: number;
  minDaysInactive?: number;
  maxDaysInactive?: number;
}

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: string;
  target_funnel_stages: string[];
  target_objection_types: string[];
  target_procedure_interests: string[];
  min_score: number;
  max_score: number;
  min_days_inactive: number;
  max_days_inactive: number;
  message_template: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignMessage {
  id: string;
  campaign_id: string;
  lead_analysis_id: string;
  conversation_id: string;
  generated_message: string;
  status: string;
  sent_at: string | null;
  response_received_at: string | null;
  error_message: string | null;
  created_at: string;
  lead_analysis?: {
    funnel_stage: string;
    procedure_interest: string | null;
    reactivation_score: number;
    conversation?: {
      profile_name: string | null;
      phone: string;
      patient?: {
        full_name: string;
      } | null;
    };
  };
}

export function useCampaigns() {
  return useQuery({
    queryKey: ['reactivation-campaigns'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reactivation_campaigns')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as Campaign[];
    },
  });
}

export function useCampaign(id: string | null) {
  return useQuery({
    queryKey: ['reactivation-campaign', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('reactivation_campaigns')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data as Campaign;
    },
    enabled: !!id,
  });
}

export function useCampaignMessages(campaignId: string | null) {
  return useQuery({
    queryKey: ['campaign-messages', campaignId],
    queryFn: async () => {
      if (!campaignId) return [];
      const { data, error } = await supabase
        .from('reactivation_messages')
        .select(`
          *,
          lead_analysis (
            funnel_stage, procedure_interest, reactivation_score,
            conversation:whatsapp_conversations (
              profile_name, phone,
              patient:patients (full_name)
            )
          )
        `)
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as CampaignMessage[];
    },
    enabled: !!campaignId,
  });
}

export function useMatchingLeads(filters?: CampaignFilters) {
  return useQuery({
    queryKey: ['matching-leads', filters],
    queryFn: async () => {
      if (!filters) return [];
      
      const response = await supabase.functions.invoke('angell-reactivation-campaign', {
        body: {
          action: 'get_matching_leads',
          campaignData: filters,
        },
      });

      if (response.error) throw response.error;
      return response.data.leads || [];
    },
    enabled: !!filters && Object.values(filters).some(v => v !== undefined && (Array.isArray(v) ? v.length > 0 : true)),
  });
}

export function useCreateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (campaignData: CampaignData) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const response = await supabase.functions.invoke('angell-reactivation-campaign', {
        body: {
          action: 'create_campaign',
          campaignData: {
            ...campaignData,
            createdBy: user?.id,
          },
        },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reactivation-campaigns'] });
      toast.success('Campanha criada com sucesso!');
    },
    onError: (error) => {
      console.error('Error creating campaign:', error);
      toast.error('Erro ao criar campanha');
    },
  });
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Campaign> }) => {
      const { error } = await supabase
        .from('reactivation_campaigns')
        .update(data)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['reactivation-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['reactivation-campaign', id] });
      toast.success('Campanha atualizada!');
    },
    onError: (error) => {
      console.error('Error updating campaign:', error);
      toast.error('Erro ao atualizar campanha');
    },
  });
}

export function useGenerateMessages() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ campaignId, leadIds }: { campaignId: string; leadIds: string[] }) => {
      const response = await supabase.functions.invoke('angell-reactivation-campaign', {
        body: {
          action: 'generate_messages',
          campaignId,
          leadIds,
        },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: (data, { campaignId }) => {
      queryClient.invalidateQueries({ queryKey: ['campaign-messages', campaignId] });
      toast.success(`${data.generated} mensagens geradas com sucesso!`);
    },
    onError: (error) => {
      console.error('Error generating messages:', error);
      toast.error('Erro ao gerar mensagens');
    },
  });
}

export function usePreviewMessage() {
  return useMutation({
    mutationFn: async ({ lead, template }: { lead: any; template?: string }) => {
      const response = await supabase.functions.invoke('angell-reactivation-campaign', {
        body: {
          action: 'generate_single',
          lead,
          template,
        },
      });

      if (response.error) throw response.error;
      return response.data.message;
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (messageId: string) => {
      const response = await supabase.functions.invoke('angell-reactivation-campaign', {
        body: {
          action: 'send_message',
          messageId,
        },
      });

      if (response.error) throw response.error;
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-messages'] });
      toast.success('Mensagem enviada!');
    },
    onError: (error) => {
      console.error('Error sending message:', error);
      toast.error('Erro ao enviar mensagem');
    },
  });
}

export function useUpdateMessageStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ messageId, status }: { messageId: string; status: string }) => {
      const { error } = await supabase
        .from('reactivation_messages')
        .update({ status })
        .eq('id', messageId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-messages'] });
    },
  });
}
