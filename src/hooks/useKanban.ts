import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import { toast } from 'sonner';

export type KanbanColumn = Tables<'kanban_columns'>;
export type KanbanCard = Tables<'kanban_cards'>;
export type KanbanCardInsert = TablesInsert<'kanban_cards'>;
export type KanbanCardUpdate = TablesUpdate<'kanban_cards'>;

export interface KanbanCardWithRelations extends KanbanCard {
  patient?: { full_name: string } | null;
  procedure?: { name: string } | null;
  assigned?: { full_name: string } | null;
  checklist_items?: { id: string; completed: boolean }[];
  comments_count?: number;
}

export interface KanbanColumnWithCards extends KanbanColumn {
  cards: KanbanCardWithRelations[];
}

export function useKanbanColumns() {
  return useQuery({
    queryKey: ['kanban-columns'],
    queryFn: async () => {
      const { data: columns, error: columnsError } = await supabase
        .from('kanban_columns')
        .select('*')
        .order('position', { ascending: true });

      if (columnsError) throw columnsError;

      const { data: cards, error: cardsError } = await supabase
        .from('kanban_cards')
        .select(`
          *,
          patient:patients(full_name),
          procedure:procedures(name),
          assigned:profiles!kanban_cards_assigned_to_fkey(full_name)
        `)
        .eq('archived', false)
        .order('position', { ascending: true });

      if (cardsError) throw cardsError;

      // Fetch checklist items for all cards
      const cardIds = cards?.map(c => c.id) || [];
      const { data: checklistItems } = await supabase
        .from('kanban_checklist_items')
        .select('id, card_id, completed')
        .in('card_id', cardIds);

      // Fetch comments count
      const { data: comments } = await supabase
        .from('kanban_card_comments')
        .select('card_id')
        .in('card_id', cardIds);

      const commentsCount = comments?.reduce((acc, c) => {
        acc[c.card_id] = (acc[c.card_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const checklistByCard = checklistItems?.reduce((acc, item) => {
        if (!acc[item.card_id]) acc[item.card_id] = [];
        acc[item.card_id].push(item);
        return acc;
      }, {} as Record<string, typeof checklistItems>) || {};

      const columnsWithCards: KanbanColumnWithCards[] = columns?.map(column => ({
        ...column,
        cards: (cards || [])
          .filter(card => card.column_id === column.id)
          .map(card => ({
            ...card,
            checklist_items: checklistByCard[card.id] || [],
            comments_count: commentsCount[card.id] || 0,
          })),
      })) || [];

      return columnsWithCards;
    },
  });
}

export function useCreateKanbanCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (card: KanbanCardInsert) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .insert(card)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      toast.success('Card criado com sucesso!');
    },
    onError: (error) => {
      toast.error('Erro ao criar card: ' + error.message);
    },
  });
}

export function useUpdateKanbanCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...card }: KanbanCardUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .update(card)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: (error) => {
      toast.error('Erro ao atualizar card: ' + error.message);
    },
  });
}

export function useMoveKanbanCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cardId, columnId, position }: { cardId: string; columnId: string; position: number }) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .update({ 
          column_id: columnId,
          position: position
        })
        .eq('id', cardId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onMutate: async ({ cardId, columnId, position }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['kanban-columns'] });

      // Snapshot the previous value
      const previousColumns = queryClient.getQueryData<KanbanColumnWithCards[]>(['kanban-columns']);

      // Optimistically update the cache
      if (previousColumns) {
        const newColumns = previousColumns.map(column => {
          // Remove card from its current column
          const filteredCards = column.cards.filter(card => card.id !== cardId);
          
          if (column.id === columnId) {
            // Find the card being moved
            let movedCard: KanbanCardWithRelations | undefined;
            for (const col of previousColumns) {
              movedCard = col.cards.find(c => c.id === cardId);
              if (movedCard) break;
            }
            
            if (movedCard) {
              // Insert card at new position
              const updatedCard = { ...movedCard, column_id: columnId, position };
              const newCards = [...filteredCards];
              newCards.splice(position, 0, updatedCard);
              return { ...column, cards: newCards };
            }
          }
          
          return { ...column, cards: filteredCards };
        });

        queryClient.setQueryData(['kanban-columns'], newColumns);
      }

      return { previousColumns };
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (context?.previousColumns) {
        queryClient.setQueryData(['kanban-columns'], context.previousColumns);
      }
      toast.error('Erro ao mover card: ' + err.message);
    },
    onSettled: () => {
      // Refetch to ensure sync with server
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
  });
}

export function useKanbanStats() {
  return useQuery({
    queryKey: ['kanban-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .select('estimated_value, archived')
        .eq('archived', false);

      if (error) throw error;

      const totalCards = data.length;
      const pipelineValue = data.reduce((acc, card) => acc + (card.estimated_value || 0), 0);

      return { totalCards, pipelineValue };
    },
  });
}

// Archive/Restore cards
export function useArchiveKanbanCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cardId, archive }: { cardId: string; archive: boolean }) => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .update({ 
          archived: archive,
          archived_at: archive ? new Date().toISOString() : null 
        })
        .eq('id', cardId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, { archive }) => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      queryClient.invalidateQueries({ queryKey: ['kanban-stats'] });
      queryClient.invalidateQueries({ queryKey: ['kanban-archived'] });
      toast.success(archive ? 'Card arquivado!' : 'Card restaurado!');
    },
    onError: (error) => {
      toast.error('Erro: ' + error.message);
    },
  });
}

// Fetch archived cards
export function useArchivedCards() {
  return useQuery({
    queryKey: ['kanban-archived'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .select(`
          *,
          patient:patients(full_name),
          procedure:procedures(name),
          assigned:profiles!kanban_cards_assigned_to_fkey(full_name),
          column:kanban_columns(name, color)
        `)
        .eq('archived', true)
        .order('archived_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}
