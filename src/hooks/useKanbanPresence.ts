import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface OnlineUser {
  id: string;
  full_name: string;
  avatar_url: string | null;
  online_at: string;
}

export function useKanbanPresence() {
  const { user } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<{
    full_name: string;
    avatar_url: string | null;
  } | null>(null);

  // Fetch current user profile
  useEffect(() => {
    if (!user?.id) return;

    const fetchProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', user.id)
        .single();
      
      if (data) {
        setCurrentUserProfile(data);
      }
    };

    fetchProfile();
  }, [user?.id]);

  // Setup presence channel
  useEffect(() => {
    if (!user?.id || !currentUserProfile) return;

    const channel = supabase.channel('kanban-presence', {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const users: OnlineUser[] = [];
        
        Object.entries(state).forEach(([userId, presences]) => {
          const presence = presences[0] as any;
          if (presence) {
            users.push({
              id: userId,
              full_name: presence.full_name,
              avatar_url: presence.avatar_url,
              online_at: presence.online_at,
            });
          }
        });
        
        setOnlineUsers(users);
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('User joined:', key, newPresences);
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('User left:', key, leftPresences);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            full_name: currentUserProfile.full_name,
            avatar_url: currentUserProfile.avatar_url,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, currentUserProfile]);

  return { onlineUsers, currentUserId: user?.id };
}
