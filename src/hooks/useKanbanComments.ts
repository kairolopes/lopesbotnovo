import { useEffect, useState, useCallback } from 'react';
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
  const queryClient = useQueryClient();
  
  const query = useQuery({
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

  // Subscribe to realtime updates
  useEffect(() => {
    if (!cardId) return;

    const channel = supabase
      .channel(`card-comments-${cardId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'kanban_card_comments',
          filter: `card_id=eq.${cardId}`,
        },
        async (payload) => {
          // Fetch the full comment with user data
          const { data: newComment } = await supabase
            .from('kanban_card_comments')
            .select(`
              *,
              user:profiles!kanban_card_comments_user_id_fkey(full_name, avatar_url)
            `)
            .eq('id', payload.new.id)
            .single();

          if (newComment) {
            queryClient.setQueryData<CommentWithUser[]>(
              ['card-comments', cardId],
              (old) => {
                if (!old) return [newComment as CommentWithUser];
                // Avoid duplicates
                if (old.some(c => c.id === newComment.id)) return old;
                return [...old, newComment as CommentWithUser];
              }
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [cardId, queryClient]);

  return query;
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
      // The realtime subscription will handle adding to the list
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
        .select('id, full_name, avatar_url, professional_title, active')
        .eq('active', true)
        .order('full_name');

      if (error) throw error;
      return data;
    },
  });
}

// Parse mentions from comment content
export function parseMentions(content: string): string[] {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const mentions: string[] = [];
  let match;
  
  while ((match = mentionRegex.exec(content)) !== null) {
    mentions.push(match[2]); // Push user ID
  }
  
  return mentions;
}

// Format content for display (replace mention syntax with styled names)
export function formatMentionsForDisplay(content: string): string {
  return content.replace(
    /@\[([^\]]+)\]\(([^)]+)\)/g,
    '@$1'
  );
}
