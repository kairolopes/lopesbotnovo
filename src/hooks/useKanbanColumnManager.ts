import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface KanbanColumnInsert {
  name: string;
  color?: string;
  position: number;
}

export interface KanbanColumnUpdate {
  name?: string;
  color?: string;
  position?: number;
}

export function useCreateColumn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (column: KanbanColumnInsert) => {
      const { data, error } = await supabase
        .from('kanban_columns')
        .insert(column)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      toast.success('Coluna criada com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao criar coluna');
    },
  });
}

export function useUpdateColumn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & KanbanColumnUpdate) => {
      const { data, error } = await supabase
        .from('kanban_columns')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      toast.success('Coluna atualizada!');
    },
    onError: () => {
      toast.error('Erro ao atualizar coluna');
    },
  });
}

export function useDeleteColumn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Check if column has cards
      const { data: cards, error: cardsError } = await supabase
        .from('kanban_cards')
        .select('id')
        .eq('column_id', id)
        .eq('archived', false)
        .limit(1);

      if (cardsError) throw cardsError;

      if (cards && cards.length > 0) {
        throw new Error('Não é possível excluir uma coluna com cards. Mova ou arquive os cards primeiro.');
      }

      const { error } = await supabase
        .from('kanban_columns')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      toast.success('Coluna excluída!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao excluir coluna');
    },
  });
}

export function useReorderColumns() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (columns: { id: string; position: number }[]) => {
      const promises = columns.map(({ id, position }) =>
        supabase
          .from('kanban_columns')
          .update({ position })
          .eq('id', id)
      );

      const results = await Promise.all(promises);
      const errors = results.filter(r => r.error);
      if (errors.length > 0) throw errors[0].error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: () => {
      toast.error('Erro ao reordenar colunas');
    },
  });
}

export function useResolveCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cardId, resolvedBy, resolutionNote, archive }: { 
      cardId: string; 
      resolvedBy: string; 
      resolutionNote?: string;
      archive?: boolean;
    }) => {
      const updates: Record<string, unknown> = {
        resolved_at: new Date().toISOString(),
        resolved_by: resolvedBy,
        resolution_note: resolutionNote,
      };

      if (archive) {
        updates.archived = true;
        updates.archived_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('kanban_cards')
        .update(updates)
        .eq('id', cardId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      queryClient.invalidateQueries({ queryKey: ['archived-cards'] });
      toast.success('Tarefa marcada como resolvida!');
    },
    onError: () => {
      toast.error('Erro ao resolver tarefa');
    },
  });
}
