import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface KanbanCardTransfer {
  id: string;
  card_id: string;
  from_user_id: string | null;
  to_user_id: string;
  message: string | null;
  created_at: string;
  from_user?: {
    full_name: string;
    avatar_url: string | null;
  } | null;
  to_user?: {
    full_name: string;
    avatar_url: string | null;
  };
}

export interface KanbanCardTransferInsert {
  card_id: string;
  from_user_id: string | null;
  to_user_id: string;
  message?: string;
}

export function useCardTransfers(cardId: string) {
  return useQuery({
    queryKey: ['kanban-card-transfers', cardId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_card_transfers')
        .select(`
          *,
          from_user:profiles!kanban_card_transfers_from_user_id_fkey(full_name, avatar_url),
          to_user:profiles!kanban_card_transfers_to_user_id_fkey(full_name, avatar_url)
        `)
        .eq('card_id', cardId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as KanbanCardTransfer[];
    },
    enabled: !!cardId,
  });
}

export function useTransferCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cardId, toUserId, message, fromUserId }: { cardId: string; toUserId: string; message?: string; fromUserId: string | null }) => {
      // Create transfer record
      const { error: transferError } = await supabase
        .from('kanban_card_transfers')
        .insert({
          card_id: cardId,
          from_user_id: fromUserId,
          to_user_id: toUserId,
          message,
        });

      if (transferError) throw transferError;

      // Update card assigned_to
      const { error: updateError } = await supabase
        .from('kanban_cards')
        .update({ assigned_to: toUserId })
        .eq('id', cardId);

      if (updateError) throw updateError;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['kanban-card-transfers', variables.cardId] });
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      toast.success('Tarefa transferida com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao transferir tarefa');
    },
  });
}
