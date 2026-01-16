import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface KanbanCardNote {
  id: string;
  card_id: string;
  user_id: string;
  content: string;
  color: string;
  is_pinned: boolean;
  created_at: string;
  user?: {
    full_name: string;
    avatar_url: string | null;
  };
}

export interface KanbanCardNoteInsert {
  card_id: string;
  user_id: string;
  content: string;
  color?: string;
  is_pinned?: boolean;
}

export function useCardNotes(cardId: string) {
  return useQuery({
    queryKey: ['kanban-card-notes', cardId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_card_notes')
        .select(`
          *,
          user:profiles!kanban_card_notes_user_id_fkey(full_name, avatar_url)
        `)
        .eq('card_id', cardId)
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as KanbanCardNote[];
    },
    enabled: !!cardId,
  });
}

export function useCreateCardNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (note: KanbanCardNoteInsert) => {
      const { data, error } = await supabase
        .from('kanban_card_notes')
        .insert(note)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['kanban-card-notes', variables.card_id] });
      toast.success('Anotação adicionada!');
    },
    onError: () => {
      toast.error('Erro ao adicionar anotação');
    },
  });
}

export function useUpdateCardNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, cardId, ...updates }: { id: string; cardId: string; content?: string; color?: string; is_pinned?: boolean }) => {
      const { data, error } = await supabase
        .from('kanban_card_notes')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['kanban-card-notes', variables.cardId] });
    },
    onError: () => {
      toast.error('Erro ao atualizar anotação');
    },
  });
}

export function useDeleteCardNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, cardId }: { id: string; cardId: string }) => {
      const { error } = await supabase
        .from('kanban_card_notes')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['kanban-card-notes', variables.cardId] });
      toast.success('Anotação removida');
    },
    onError: () => {
      toast.error('Erro ao remover anotação');
    },
  });
}
