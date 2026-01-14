import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

export function useUnreadConversationsCount() {
  const queryClient = useQueryClient();

  const { data: unreadCount = 0, isLoading } = useQuery({
    queryKey: ['unread-conversations-count'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('whatsapp_conversations')
        .select('unread_count');

      if (error) throw error;
      
      return (data || []).reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
    },
    refetchInterval: 30000,
  });

  useEffect(() => {
    const channel = supabase
      .channel('unread-count-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'whatsapp_conversations',
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['unread-conversations-count'] });
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'whatsapp_messages',
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['unread-conversations-count'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return { unreadCount, isLoading };
}
