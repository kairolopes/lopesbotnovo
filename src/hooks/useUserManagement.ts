import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type UserRole = 'master' | 'admin' | 'secretaria' | 'enfermagem' | 'financeiro' | 'medico' | 'marketing' | 'leitura';

export interface UserWithRoles {
  id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  professional_title: string | null;
  active: boolean;
  created_at: string | null;
  roles: UserRole[];
}

export const roleLabels: Record<UserRole, string> = {
  master: 'Master',
  admin: 'Administrador',
  secretaria: 'Secretária',
  enfermagem: 'Enfermagem',
  financeiro: 'Financeiro',
  medico: 'Médico',
  marketing: 'Marketing',
  leitura: 'Somente Leitura',
};

export const allRoles: UserRole[] = [
  'master',
  'admin',
  'secretaria',
  'enfermagem',
  'financeiro',
  'medico',
  'marketing',
  'leitura',
];

export function useUsersWithRoles() {
  return useQuery({
    queryKey: ['users-with-roles'],
    queryFn: async () => {
      // Fetch all profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name');

      if (profilesError) throw profilesError;

      // Fetch all user roles
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');

      if (rolesError) throw rolesError;

      // Combine profiles with their roles
      const usersWithRoles: UserWithRoles[] = profiles.map((profile) => {
        const roles = userRoles
          .filter((ur) => ur.user_id === profile.id)
          .map((ur) => ur.role as UserRole);

        return {
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          phone: profile.phone,
          professional_title: profile.professional_title,
          active: profile.active ?? true,
          created_at: profile.created_at,
          roles: roles.length > 0 ? roles : ['leitura' as UserRole],
        };
      });

      return usersWithRoles;
    },
  });
}

export function useUpdateUserRoles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, roles }: { userId: string; roles: UserRole[] }) => {
      // Delete existing roles for this user
      const { error: deleteError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      // Insert new roles
      if (roles.length > 0) {
        const { error: insertError } = await supabase
          .from('user_roles')
          .insert(roles.map((role) => ({ user_id: userId, role })));

        if (insertError) throw insertError;
      }

      return { userId, roles };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
  });
}

export function useToggleUserActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, active }: { userId: string; active: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ active })
        .eq('id', userId);

      if (error) throw error;
      return { userId, active };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
    },
  });
}
