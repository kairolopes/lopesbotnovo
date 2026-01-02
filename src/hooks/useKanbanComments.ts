import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Tables, TablesInsert } from '@/integrations/supabase/types';
import { toast } from 'sonner';

export type CardComment = Tables<'kanban_card_comments'>;
export type CardCommentInsert = TablesInsert<'kanban_card_comments'>;

export interface CommentWithUser extends CardComment {
  user?: {
    full_name: string;
    avatar_url: string | null;
  } | null;
}

export function useCardComments(cardId: string) {
  return useQuery({
    queryKey: ['card-comments', cardId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kanban_card_comments')
        .select(`
          *,
          user:profiles!kanban_card_comments_user_id_fkey(full_name, avatar_url)
        `)
        .eq('card_id', cardId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data as CommentWithUser[];
    },
    enabled: !!cardId,
  });
}

export function useCreateComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (comment: CardCommentInsert) => {
      const { data, error } = await supabase
        .from('kanban_card_comments')
        .insert(comment)
        .select(`
          *,
          user:profiles!kanban_card_comments_user_id_fkey(full_name, avatar_url)
        `)
        .single();

      if (error) throw error;
      return data as CommentWithUser;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['card-comments', data.card_id] });
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    },
    onError: (error) => {
      toast.error('Erro ao enviar comentário: ' + error.message);
    },
  });
}

export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .eq('active', true)
        .order('full_name');

      if (error) throw error;
      return data;
    },
  });
}
