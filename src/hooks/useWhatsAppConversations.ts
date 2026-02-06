import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';
import type { Tables } from '@/integrations/supabase/types';
import { useAuth } from './useAuth';
import { useUserProfile } from './useUserProfile';

export type Conversation = Tables<'whatsapp_conversations'> & {
  patient?: { full_name: string; id: string } | null;
  internal_notes?: string | null;
  instructions?: string | null;
  assigned_user?: { full_name: string; id: string; role: string; avatar_url: string | null } | null;
  last_message?: { 
    content: string; 
    direction: string; 
    message_type: string;
    thumbnail_url?: string | null;
    media_url?: string | null;
  } | null;
  tracking_link?: { id: string; name: string; source: string; code: string } | null;
  lead_analysis?: {
    funnel_stage: string;
    procedure_interest: string | null;
    objection_type: string | null;
    reactivation_score: number | null;
    suggested_action: string | null;
  } | null;
  inbound_count?: number;
  outbound_count?: number;
  urgency_level?: string;
  hours_without_response?: number;
};

export type Message = Tables<'whatsapp_messages'> & {
  sender?: { full_name: string; id: string; role: string } | null;
};
export function useWhatsAppConversations() {
  const queryClient = useQueryClient();

  const { data: conversations, isLoading, error } = useQuery({
    queryKey: ['whatsapp-conversations'],
    queryFn: async () => {
      // First, get conversations with their relationships
      const { data: convData, error: convError } = await supabase
        .from('whatsapp_conversations')
        .select(`
          *,
          patient:patients(id, full_name),
          assigned_user:profiles!whatsapp_conversations_assigned_to_fkey(id, full_name, role, avatar_url),
          tracking_link:tracking_links(id, name, source, code),
          lead_analysis:lead_analysis(funnel_stage, procedure_interest, objection_type, reactivation_score, suggested_action),
          messages:whatsapp_messages(direction, content, message_type, created_at, thumbnail_url, media_url)
        `)
        .order('last_message_at', { ascending: false, nullsFirst: false });

      if (convError) throw convError;

      // Process conversations to extract message counts and last message
      const processedConversations = (convData || []).map((conv) => {
        const messages = (conv as any).messages || [];
        
        // Count inbound and outbound messages
        const inbound_count = messages.filter((m: any) => m.direction === 'inbound').length;
        const outbound_count = messages.filter((m: any) => m.direction === 'outbound').length;
        
        // Get last message (most recent by created_at)
        const sortedMessages = [...messages].sort((a: any, b: any) => 
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        const lastMsg = sortedMessages[0] || null;
        
        // Extract lead_analysis (it comes as an array with one item due to the one-to-one relationship)
        const leadAnalysisData = (conv as any).lead_analysis;
        const leadAnalysis = Array.isArray(leadAnalysisData) 
          ? leadAnalysisData[0] || null 
          : leadAnalysisData || null;
        
        // Remove messages array from result and add processed fields
        const { messages: _, lead_analysis: __, ...convWithoutMessages } = conv as any;
        
        return {
          ...convWithoutMessages,
          last_message: lastMsg ? {
            content: lastMsg.content,
            direction: lastMsg.direction,
            message_type: lastMsg.message_type,
            thumbnail_url: lastMsg.thumbnail_url || null,
            media_url: lastMsg.media_url || null,
          } : null,
          lead_analysis: leadAnalysis,
          inbound_count,
          outbound_count,
        } as Conversation;
      });

      return processedConversations;
    },
  });

  // Realtime subscription for conversations
  useEffect(() => {
    const channel = supabase
      .channel('whatsapp-conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_conversations',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return { conversations, isLoading, error };
}

export function useWhatsAppMessages(conversationId: string | null) {
  const queryClient = useQueryClient();

  const { data: messages, isLoading, error } = useQuery({
    queryKey: ['whatsapp-messages', conversationId],
    queryFn: async () => {
      if (!conversationId) return [];

      const { data, error } = await supabase
        .from('whatsapp_messages')
        .select(`
          *,
          sender:profiles!whatsapp_messages_sent_by_fkey(id, full_name, role)
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data as Message[];
    },
    enabled: !!conversationId,
  });

  // Realtime subscription for messages
  useEffect(() => {
    if (!conversationId) return;

    const channel = supabase
      .channel(`whatsapp-messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['whatsapp-messages', conversationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  return { messages, isLoading, error };
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { profile } = useUserProfile();

  return useMutation({
    mutationFn: async ({ 
      conversationId, 
      phone, 
      content, 
      type = 'text',
      mediaUrl,
    }: { 
      conversationId: string; 
      phone: string; 
      content: string;
      type?: string;
      mediaUrl?: string;
    }) => {
      // Build signature for the message based on user preferences
      let signature = '';
      if (profile) {
        // Check signature preference
        if (profile.whatsapp_signature === '') {
          // Empty string means disabled
          signature = '';
        } else if (profile.whatsapp_signature) {
          // Custom signature - bold format
          signature = `*${profile.whatsapp_signature}*\n\n`;
        } else {
          // Null means use default (title + name) - bold format
          const displayName = profile.professional_title 
            ? `${profile.professional_title} ${profile.full_name}`
            : profile.full_name;
          signature = `*${displayName}*\n\n`;
        }
      }

      // Add signature BEFORE content for text messages
      const contentWithSignature = type === 'text' && signature 
        ? `${signature}${content}` 
        : content;

      // Save message to database (without signature for internal view)
      const { data: message, error: dbError } = await supabase
        .from('whatsapp_messages')
        .insert({
          conversation_id: conversationId,
          content, // Save original content without signature
          direction: 'outbound',
          message_type: type,
          media_url: mediaUrl,
          status: 'pending',
          sent_by: user?.id || null,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      // Send via Z-API with signature
      const { data: sendResult, error: sendError } = await supabase.functions.invoke('zapi-send-message', {
        body: {
          phone,
          type,
          content: contentWithSignature, // Send with signature to patient
          mediaUrl,
        },
      });

      if (sendError) {
        // Update message status to failed
        await supabase
          .from('whatsapp_messages')
          .update({ status: 'failed' })
          .eq('id', message.id);
        throw sendError;
      }

      // Update message status to sent
      const { error: updateError } = await supabase
        .from('whatsapp_messages')
        .update({ 
          status: 'sent',
          wa_message_id: sendResult?.messageId || sendResult?.id,
        })
        .eq('id', message.id);

      if (updateError) {
        console.error('Failed to update message status:', updateError);
      }

      // Update conversation last_message_at
      await supabase
        .from('whatsapp_conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversationId);

      return message;
    },
    onSuccess: async (_, variables) => {
      // Wait a bit for DB to propagate updates
      await new Promise(resolve => setTimeout(resolve, 200));
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-messages', variables.conversationId] });
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}

export function useToggleAI() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, enabled }: { conversationId: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ ai_enabled: enabled })
        .eq('id', conversationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}

export function useUpdateConversationStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, status }: { conversationId: string; status: string }) => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ status: status as any })
        .eq('id', conversationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}

export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ unread_count: 0 })
        .eq('id', conversationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}

export function useExecuteFlow() {
  return useMutation({
    mutationFn: async ({ 
      flowId, 
      phone, 
      conversationId 
    }: { 
      flowId: string; 
      phone: string; 
      conversationId: string;
    }) => {
      const { data, error } = await supabase.functions.invoke('execute-flow', {
        body: { flowId, phone, conversationId },
      });

      if (error) throw error;
      return data;
    },
  });
}

export function useBulkArchiveConversations() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationIds: string[]) => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ status: 'arquivado' as any })
        .in('id', conversationIds);

      if (error) throw error;
      return conversationIds.length;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}

export function useBulkDeleteConversations() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationIds: string[]) => {
      // First delete messages
      const { error: msgError } = await supabase
        .from('whatsapp_messages')
        .delete()
        .in('conversation_id', conversationIds);

      if (msgError) throw msgError;

      // Then delete conversations
      const { error } = await supabase
        .from('whatsapp_conversations')
        .delete()
        .in('id', conversationIds);

      if (error) throw error;
      return conversationIds.length;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}

export function useForwardMessage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      message,
      targetConversationId,
      targetPhone,
    }: {
      message: {
        content: string;
        message_type?: string | null;
        media_url?: string | null;
      };
      targetConversationId: string;
      targetPhone: string;
    }) => {
      const messageType = message.message_type || 'text';
      const content = message.content;
      const mediaUrl = message.media_url;

      // Send original content without modification
      const forwardedContent = content;

      // Save forwarded message to database
      const { data: newMessage, error: dbError } = await supabase
        .from('whatsapp_messages')
        .insert({
          conversation_id: targetConversationId,
          content: forwardedContent,
          direction: 'outbound',
          message_type: messageType,
          media_url: mediaUrl,
          status: 'pending',
          sent_by: user?.id || null,
        })
        .select()
        .single();

      if (dbError) throw dbError;

      // Send via Z-API
      const zapiPayload: Record<string, unknown> = {
        phone: targetPhone,
        type: messageType,
      };

      // Add content or mediaUrl based on message type
      if (messageType === 'text') {
        zapiPayload.content = forwardedContent;
      } else if (mediaUrl) {
        zapiPayload.mediaUrl = mediaUrl;
        if (messageType === 'image' || messageType === 'video') {
          zapiPayload.caption = forwardedContent !== '[Mídia]' && forwardedContent !== '[Mensagem sem conteúdo]' 
            ? `[Encaminhado]\n${content}` 
            : '';
        }
      }

      const { data: sendResult, error: sendError } = await supabase.functions.invoke('zapi-send-message', {
        body: zapiPayload,
      });

      if (sendError) {
        // Update message status to failed
        await supabase
          .from('whatsapp_messages')
          .update({ status: 'failed' })
          .eq('id', newMessage.id);
        throw sendError;
      }

      // Update message status to sent
      await supabase
        .from('whatsapp_messages')
        .update({
          status: 'sent',
          wa_message_id: sendResult?.messageId || sendResult?.id,
        })
        .eq('id', newMessage.id);

      // Update target conversation last_message_at
      await supabase
        .from('whatsapp_conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', targetConversationId);

      return newMessage;
    },
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-messages', variables.targetConversationId] });
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
  });
}
