import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface UrgentConversation {
  id: string;
  phone: string;
  profile_name: string | null;
  last_message_at: string | null;
  hours_without_response: number | null;
  unread_count: number | null;
  status: string | null;
  patient?: {
    full_name: string;
  } | null;
}

export function useUrgentConversations() {
  return useQuery({
    queryKey: ['urgent-conversations'],
    queryFn: async () => {
      // Buscar conversas que precisam de resposta (última mensagem foi do paciente e não houve resposta)
      const { data: conversations, error } = await supabase
        .from('whatsapp_conversations')
        .select(`
          id,
          phone,
          profile_name,
          last_message_at,
          hours_without_response,
          unread_count,
          status,
          patient:patients(full_name)
        `)
        .not('status', 'in', '("finalizado","arquivado")')
        .gt('unread_count', 0)
        .order('last_message_at', { ascending: true })
        .limit(10);

      if (error) throw error;

      // Calcular horas sem resposta manualmente
      const now = new Date();
      return (conversations || []).map(conv => {
        const lastMsgTime = conv.last_message_at ? new Date(conv.last_message_at) : null;
        const hoursWithout = lastMsgTime 
          ? Math.floor((now.getTime() - lastMsgTime.getTime()) / (1000 * 60 * 60))
          : 0;
        
        return {
          ...conv,
          hours_without_response: hoursWithout,
        };
      }).filter(c => c.hours_without_response >= 1) // Apenas conversas com 1h+ sem resposta
        .sort((a, b) => (b.hours_without_response || 0) - (a.hours_without_response || 0)) // Mais urgentes primeiro
        .slice(0, 5);
    },
    refetchInterval: 60000, // Atualizar a cada minuto
  });
}

export function useDashboardConversationStats() {
  return useQuery({
    queryKey: ['dashboard-conversation-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('whatsapp_conversations')
        .select('id, status, unread_count, last_message_at, hours_without_response')
        .not('status', 'in', '("finalizado","arquivado")');

      if (error) throw error;

      const now = new Date();
      let urgentCount = 0;
      let pendingCount = 0;
      let activeCount = 0;

      (data || []).forEach(conv => {
        // Contar conversas ativas
        if (conv.status !== 'finalizado' && conv.status !== 'arquivado') {
          activeCount++;
        }

        // Contar conversas com mensagens não lidas
        if ((conv.unread_count || 0) > 0) {
          pendingCount++;
          
          // Calcular se é urgente (mais de 2 horas sem resposta)
          if (conv.last_message_at) {
            const lastMsgTime = new Date(conv.last_message_at);
            const hoursWithout = Math.floor((now.getTime() - lastMsgTime.getTime()) / (1000 * 60 * 60));
            if (hoursWithout >= 2) {
              urgentCount++;
            }
          }
        }
      });

      return {
        urgentCount,
        pendingCount,
        activeCount,
        totalConversations: data?.length || 0,
      };
    },
    refetchInterval: 60000,
  });
}
