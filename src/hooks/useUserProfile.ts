import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

export type Profile = Tables<'profiles'> & {
  professional_title?: string | null;
  whatsapp_signature?: string | null;
  roles?: string[];
};

export function useUserProfile() {
  const { user } = useAuth();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) throw profileError;

      // Fetch ALL roles from user_roles table
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id);

      // Get all roles as array
      const roles: string[] = rolesData?.map(r => r.role) || ['leitura'];
      
      // Determine primary role by priority (most privileged first)
      const priorityOrder: string[] = ['master', 'admin', 'medico', 'secretaria', 'enfermagem', 'financeiro', 'marketing', 'leitura'];
      const primaryRole = priorityOrder.find(r => roles.includes(r)) || 'leitura';

      return {
        ...profileData,
        role: primaryRole,
        roles: roles,
      } as Profile;
    },
    enabled: !!user?.id,
  });

  return { profile, isLoading, error };
}

export function useUpdateProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: Partial<Profile>) => {
      if (!user?.id) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
    },
  });
}

export function useProfiles() {
  const { data: profiles, isLoading, error } = useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('active', true)
        .order('full_name');

      if (error) throw error;
      return data as Profile[];
    },
  });

  return { profiles, isLoading, error };
}
