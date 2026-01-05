import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';
import { useAuth } from './useAuth';

export interface AssistanceRequest {
  id: string;
  conversation_id: string;
  requested_by: string;
  requested_to: string;
  reason: string | null;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  created_at: string;
  resolved_at: string | null;
  requester?: { id: string; full_name: string; role: string } | null;
  recipient?: { id: string; full_name: string; role: string } | null;
  conversation?: { 
    id: string; 
    phone: string; 
    profile_name: string | null;
    patient?: { id: string; full_name: string } | null;
  } | null;
}

export function useAssistanceRequests() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: requests, isLoading, error } = useQuery({
    queryKey: ['assistance-requests', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from('conversation_assistance_requests')
        .select(`
          *,
          requester:profiles!conversation_assistance_requests_requested_by_fkey(id, full_name, role),
          recipient:profiles!conversation_assistance_requests_requested_to_fkey(id, full_name, role),
          conversation:whatsapp_conversations(
            id, 
            phone, 
            profile_name,
            patient:patients(id, full_name)
          )
        `)
        .or(`requested_by.eq.${user.id},requested_to.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as AssistanceRequest[];
    },
    enabled: !!user?.id,
  });

  // Realtime subscription for assistance requests
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('assistance-requests-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversation_assistance_requests',
        },
        (payload) => {
          // Only invalidate if the change involves the current user
          const newData = payload.new as any;
          const oldData = payload.old as any;
          
          if (
            newData?.requested_by === user.id ||
            newData?.requested_to === user.id ||
            oldData?.requested_by === user.id ||
            oldData?.requested_to === user.id
          ) {
            queryClient.invalidateQueries({ queryKey: ['assistance-requests', user.id] });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, user?.id]);

  const pendingRequests = requests?.filter(r => r.status === 'pending' && r.requested_to === user?.id) || [];

  return { requests, pendingRequests, isLoading, error };
}

export function useCreateAssistanceRequest() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ 
      conversationId, 
      requestedToId, 
      reason 
    }: { 
      conversationId: string; 
      requestedToId: string; 
      reason?: string;
    }) => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('conversation_assistance_requests')
        .insert({
          conversation_id: conversationId,
          requested_by: user.id,
          requested_to: requestedToId,
          reason,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assistance-requests'] });
    },
  });
}

export function useRespondAssistanceRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      requestId, 
      response,
      conversationId,
    }: { 
      requestId: string; 
      response: 'accepted' | 'declined';
      conversationId?: string;
    }) => {
      // Update request status
      const { error: updateError } = await supabase
        .from('conversation_assistance_requests')
        .update({
          status: response,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (updateError) throw updateError;

      // If accepted, get user info and assign conversation
      if (response === 'accepted' && conversationId) {
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          // Assign conversation to the accepting user
          await supabase
            .from('whatsapp_conversations')
            .update({ assigned_to: userData.user.id })
            .eq('id', conversationId);

          // Get user profile for system message
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, role')
            .eq('id', userData.user.id)
            .single();

          if (profile) {
            // Insert system message indicating user entered the conversation
            const roleLabel = profile.role === 'medico' ? 'Dr.' : '';
            const displayName = roleLabel ? `${roleLabel} ${profile.full_name}` : profile.full_name;
            
            await supabase
              .from('whatsapp_messages')
              .insert({
                conversation_id: conversationId,
                content: `${displayName} entrou na conversa`,
                direction: 'outbound',
                message_type: 'text',
                status: 'sent',
                is_system_message: true,
                sent_by: userData.user.id,
              });
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assistance-requests'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-messages'] });
    },
  });
}

export function useDoctorsAndStaff() {
  return useQuery({
    queryKey: ['doctors-and-staff'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, avatar_url')
        .eq('active', true)
        .in('role', ['master', 'admin', 'medico', 'secretaria', 'enfermagem'])
        .order('role')
        .order('full_name');

      if (error) throw error;
      return data;
    },
  });
}
