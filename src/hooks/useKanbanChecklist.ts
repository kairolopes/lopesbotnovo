import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { checkAndExecuteAutomations } from '@/services/kanbanAutomationService';

export type ChecklistItem = Tables<'kanban_checklist_items'>;
export type ChecklistItemInsert = TablesInsert<'kanban_checklist_items'>;
export type ChecklistItemUpdate = TablesUpdate<'kanban_checklist_items'>;

// Helper to check if all checklist items are completed
async function checkChecklistComplete(cardId: string): Promise<boolean> {
  const { data: items } = await supabase
    .from('kanban_checklist_items')
    .select('completed')
    .eq('card_id', cardId);

  if (!items?.length) return false;
  return items.every(item => item.completed);
}

export function useChecklistItems(cardId: string) {
  return useQuery({
    queryKey: ['checklist-items', cardId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_checklist_items')
        .select('*')
        .eq('card_id', cardId)
        .order('position', { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!cardId,
  });
}

export function useCreateChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (item: ChecklistItemInsert) => {
      const { data, error } = await supabase
        .from('kanban_checklist_items')
        .insert(item)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['checklist-items', data.card_id] });
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: (error) => {
      toast.error('Erro ao criar item: ' + error.message);
    },
  });
}

export function useUpdateChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, cardId, ...item }: ChecklistItemUpdate & { id: string; cardId: string }) => {
      const { data, error } = await supabase
        .from('kanban_checklist_items')
        .update(item)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { ...data, cardId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['checklist-items', data.cardId] });
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: (error) => {
      toast.error('Erro ao atualizar item: ' + error.message);
    },
  });
}

export function useDeleteChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, cardId }: { id: string; cardId: string }) => {
      const { error } = await supabase
        .from('kanban_checklist_items')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { cardId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['checklist-items', data.cardId] });
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: (error) => {
      toast.error('Erro ao deletar item: ' + error.message);
    },
  });
}

export function useToggleChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, cardId, completed }: { id: string; cardId: string; completed: boolean }) => {
      const { data, error } = await supabase
        .from('kanban_checklist_items')
        .update({ completed })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { ...data, cardId };
    },
    onMutate: async ({ id, cardId, completed }) => {
      await queryClient.cancelQueries({ queryKey: ['checklist-items', cardId] });
      
      const previousItems = queryClient.getQueryData<ChecklistItem[]>(['checklist-items', cardId]);
      
      if (previousItems) {
        queryClient.setQueryData<ChecklistItem[]>(
          ['checklist-items', cardId],
          previousItems.map(item => 
            item.id === id ? { ...item, completed } : item
          )
        );
      }
      
      return { previousItems, cardId };
    },
    onError: (err, variables, context) => {
      if (context?.previousItems) {
        queryClient.setQueryData(['checklist-items', context.cardId], context.previousItems);
      }
      toast.error('Erro ao atualizar item');
    },
    onSuccess: async (data) => {
      // Check if all items are now completed
      if (data.completed) {
        const isComplete = await checkChecklistComplete(data.cardId);
        if (isComplete) {
          // Get card column info
          const { data: card } = await supabase
            .from('kanban_cards')
            .select('column_id')
            .eq('id', data.cardId)
            .single();

          // Trigger checklist_complete automation
          await checkAndExecuteAutomations({
            trigger_type: 'checklist_complete',
            card_id: data.cardId,
            column_id: card?.column_id,
          });

          // Invalidate to reflect any automation changes
          queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
        }
      }
    },
    onSettled: (data) => {
      if (data) {
        queryClient.invalidateQueries({ queryKey: ['checklist-items', data.cardId] });
        queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      }
    },
  });
}
