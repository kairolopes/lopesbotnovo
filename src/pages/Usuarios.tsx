import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useUsersWithRoles, useUpdateUserRoles, useToggleUserActive, roleLabels, allRoles, UserRole, UserWithRoles } from '@/hooks/useUserManagement';
import { useUserProfile } from '@/hooks/useUserProfile';
import { Users, Shield, Pencil, UserCheck, UserX } from 'lucide-react';

export default function Usuarios() {
  const { toast } = useToast();
  const { data: users, isLoading } = useUsersWithRoles();
  const { profile: currentUser } = useUserProfile();
  const updateRoles = useUpdateUserRoles();
  const toggleActive = useToggleUserActive();

  const [editingUser, setEditingUser] = useState<UserWithRoles | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);

  // Check if current user can manage users (master or admin)
  const canManageUsers = currentUser?.role === 'master' || currentUser?.role === 'admin';
  const isMaster = currentUser?.role === 'master';

  const handleEditRoles = (user: UserWithRoles) => {
    setEditingUser(user);
    setSelectedRoles([...user.roles]);
  };

  const handleRoleToggle = (role: UserRole) => {
    setSelectedRoles((prev) =>
      prev.includes(role)
        ? prev.filter((r) => r !== role)
        : [...prev, role]
    );
  };

  const handleSaveRoles = async () => {
    if (!editingUser) return;

    // Ensure at least one role is selected
    if (selectedRoles.length === 0) {
      toast({
        title: 'Erro',
        description: 'O usuário deve ter pelo menos um cargo.',
        variant: 'destructive',
      });
      return;
    }

    try {
      await updateRoles.mutateAsync({ userId: editingUser.id, roles: selectedRoles });
      toast({
        title: 'Sucesso',
        description: 'Cargos atualizados com sucesso.',
      });
      setEditingUser(null);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível atualizar os cargos.',
        variant: 'destructive',
      });
    }
  };

  const handleToggleActive = async (user: UserWithRoles) => {
    try {
      await toggleActive.mutateAsync({ userId: user.id, active: !user.active });
      toast({
        title: 'Sucesso',
        description: user.active ? 'Usuário desativado.' : 'Usuário ativado.',
      });
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Não foi possível alterar o status do usuário.',
        variant: 'destructive',
      });
    }
  };

  const getRoleBadgeVariant = (role: UserRole) => {
    switch (role) {
      case 'master':
        return 'default';
      case 'admin':
        return 'secondary';
      case 'medico':
        return 'outline';
      default:
        return 'outline';
    }
  };

  if (!canManageUsers) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Card className="max-w-md">
          <CardHeader className="text-center">
            <Shield className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <CardTitle>Acesso Restrito</CardTitle>
            <CardDescription>
              Você não tem permissão para acessar esta página. 
              Apenas usuários Master e Admin podem gerenciar usuários.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gerenciamento de Usuários</h1>
        <p className="text-muted-foreground">
          Gerencie os cargos e permissões dos usuários do sistema.
        </p>
      </div>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Usuários ({users?.length || 0})
          </CardTitle>
          <CardDescription>
            Clique em editar para alterar os cargos de um usuário.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 p-4 border rounded-lg">
                  <Skeleton className="w-12 h-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {users?.map((user) => (
                <div
                  key={user.id}
                  className={`flex items-center gap-4 p-4 border rounded-lg transition-colors ${
                    !user.active ? 'opacity-60 bg-muted/50' : 'hover:bg-muted/30'
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-lg font-semibold text-primary">
                      {user.full_name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'U'}
                    </span>
                  </div>

                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">
                        {user.professional_title && `${user.professional_title} `}
                        {user.full_name}
                      </p>
                      {user.id === currentUser?.id && (
                        <Badge variant="outline" className="text-xs">Você</Badge>
                      )}
                      {!user.active && (
                        <Badge variant="destructive" className="text-xs">Inativo</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {user.roles.map((role) => (
                        <Badge key={role} variant={getRoleBadgeVariant(role)} className="text-xs">
                          {roleLabels[role]}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {/* Only master can toggle active status, and not for themselves */}
                    {isMaster && user.id !== currentUser?.id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleActive(user)}
                        title={user.active ? 'Desativar usuário' : 'Ativar usuário'}
                      >
                        {user.active ? (
                          <UserX className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <UserCheck className="w-4 h-4 text-green-500" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditRoles(user)}
                      className="gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Roles Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Cargos</DialogTitle>
            <DialogDescription>
              Selecione os cargos para{' '}
              <strong>
                {editingUser?.professional_title && `${editingUser.professional_title} `}
                {editingUser?.full_name}
              </strong>
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {allRoles.map((role) => {
              // Only master can assign master role
              const canAssign = role !== 'master' || isMaster;
              // Prevent removing own master role
              const isOwnMasterRole = role === 'master' && editingUser?.id === currentUser?.id;

              return (
                <div key={role} className="flex items-center space-x-3">
                  <Checkbox
                    id={role}
                    checked={selectedRoles.includes(role)}
                    onCheckedChange={() => handleRoleToggle(role)}
                    disabled={!canAssign || isOwnMasterRole}
                  />
                  <Label
                    htmlFor={role}
                    className={`flex-1 ${(!canAssign || isOwnMasterRole) ? 'text-muted-foreground' : ''}`}
                  >
                    {roleLabels[role]}
                    {isOwnMasterRole && (
                      <span className="text-xs text-muted-foreground ml-2">
                        (não pode remover próprio cargo master)
                      </span>
                    )}
                    {!canAssign && !isOwnMasterRole && (
                      <span className="text-xs text-muted-foreground ml-2">
                        (apenas master pode atribuir)
                      </span>
                    )}
                  </Label>
                </div>
              );
            })}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveRoles} disabled={updateRoles.isPending}>
              {updateRoles.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
