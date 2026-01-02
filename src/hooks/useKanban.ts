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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: (error) => {
      toast.error('Erro ao mover card: ' + error.message);
    },
  });
}

export function useKanbanStats() {
  return useQuery({
    queryKey: ['kanban-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_cards')
        .select('estimated_value');

      if (error) throw error;

      const totalCards = data.length;
      const pipelineValue = data.reduce((acc, card) => acc + (card.estimated_value || 0), 0);

      return { totalCards, pipelineValue };
    },
  });
}
