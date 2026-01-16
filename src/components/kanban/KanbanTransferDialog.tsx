import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTransferCard } from '@/hooks/useKanbanTransfers';
import { useProfiles } from '@/hooks/useKanbanComments';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Check, User } from 'lucide-react';

interface KanbanTransferDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cardId: string;
  currentAssignedTo?: string | null;
}

export function KanbanTransferDialog({ 
  open, 
  onOpenChange, 
  cardId,
  currentAssignedTo,
}: KanbanTransferDialogProps) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const { user } = useAuth();
  const { data: profiles } = useProfiles();
  const transferMutation = useTransferCard();

  const handleTransfer = async () => {
    if (!selectedUserId || !user) return;

    await transferMutation.mutateAsync({
      cardId,
      toUserId: selectedUserId,
      fromUserId: user.id,
      message: message.trim() || undefined,
    });

    setSelectedUserId(null);
    setMessage('');
    onOpenChange(false);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Filter out current user from list
  const availableUsers = profiles?.filter(p => p.id !== currentAssignedTo && p.active !== false) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transferir Tarefa</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Selecione o novo responsável</Label>
            <ScrollArea className="h-[200px] border rounded-md">
              <div className="p-2 space-y-1">
                {availableUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Nenhum usuário disponível
                  </p>
                ) : (
                  availableUsers.map((profile) => (
                    <button
                      key={profile.id}
                      type="button"
                      className={cn(
                        'w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors',
                        selectedUserId === profile.id 
                          ? 'bg-primary/10 border border-primary' 
                          : 'hover:bg-muted'
                      )}
                      onClick={() => setSelectedUserId(profile.id)}
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={profile.avatar_url || undefined} />
                        <AvatarFallback>
                          {getInitials(profile.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{profile.full_name}</p>
                        {profile.professional_title && (
                          <p className="text-xs text-muted-foreground truncate">
                            {profile.professional_title}
                          </p>
                        )}
                      </div>
                      {selectedUserId === profile.id && (
                        <Check className="h-4 w-4 text-primary shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-message">Mensagem (opcional)</Label>
            <Textarea
              id="transfer-message"
              placeholder="Adicione uma mensagem para o novo responsável..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[80px] resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleTransfer} 
            disabled={!selectedUserId || transferMutation.isPending}
          >
            {transferMutation.isPending ? 'Transferindo...' : 'Transferir'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
