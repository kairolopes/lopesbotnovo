import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Phone, Loader2, User, Stethoscope } from 'lucide-react';
import { useCreateAssistanceRequest, useDoctorsAndStaff } from '@/hooks/useAssistanceRequests';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface CallAssistanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  patientName?: string;
}

const roleLabels: Record<string, string> = {
  'master': 'Master',
  'admin': 'Admin',
  'secretaria': 'Secretária',
  'enfermagem': 'Enfermagem',
  'medico': 'Médico',
};

const roleIcons: Record<string, typeof User> = {
  'medico': Stethoscope,
  'default': User,
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function CallAssistanceDialog({
  open,
  onOpenChange,
  conversationId,
  patientName,
}: CallAssistanceDialogProps) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  
  const { user } = useAuth();
  const { data: staff, isLoading: isLoadingStaff } = useDoctorsAndStaff();
  const createRequest = useCreateAssistanceRequest();

  // Filter out current user
  const availableStaff = staff?.filter(s => s.id !== user?.id) || [];

  // Group by role - doctors first
  const doctors = availableStaff.filter(s => s.role === 'medico');
  const others = availableStaff.filter(s => s.role !== 'medico');

  const handleSubmit = async () => {
    if (!selectedUserId) {
      toast.error('Selecione um usuário');
      return;
    }

    try {
      await createRequest.mutateAsync({
        conversationId,
        requestedToId: selectedUserId,
        reason: reason.trim() || undefined,
      });
      toast.success('Solicitação enviada!');
      onOpenChange(false);
      setSelectedUserId(null);
      setReason('');
    } catch (error) {
      toast.error('Erro ao enviar solicitação');
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setSelectedUserId(null);
    setReason('');
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-primary" />
            Solicitar Ajuda
          </DialogTitle>
          <DialogDescription>
            Escolha um colega para ajudar na conversa
            {patientName && <span className="font-medium"> com {patientName}</span>}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <ScrollArea className="h-64 pr-3">
            {isLoadingStaff ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Doctors Section */}
                {doctors.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                      Médicos
                    </p>
                    <div className="space-y-1.5">
                      {doctors.map((member) => {
                        const Icon = roleIcons[member.role] || roleIcons.default;
                        return (
                          <button
                            key={member.id}
                            onClick={() => setSelectedUserId(member.id)}
                            className={cn(
                              "w-full flex items-center gap-3 p-3 rounded-lg border transition-all",
                              selectedUserId === member.id
                                ? "border-primary bg-primary/5"
                                : "border-border/60 hover:bg-secondary/50"
                            )}
                          >
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={member.avatar_url || undefined} />
                              <AvatarFallback className="bg-primary/10 text-primary">
                                {getInitials(member.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 text-left">
                              <p className="font-medium text-sm">{member.full_name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <Icon className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {roleLabels[member.role] || member.role}
                                </span>
                              </div>
                            </div>
                            {selectedUserId === member.id && (
                              <Badge variant="default" className="text-xs">
                                Selecionado
                              </Badge>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Other Staff Section */}
                {others.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">
                      Equipe
                    </p>
                    <div className="space-y-1.5">
                      {others.map((member) => {
                        const Icon = roleIcons[member.role] || roleIcons.default;
                        return (
                          <button
                            key={member.id}
                            onClick={() => setSelectedUserId(member.id)}
                            className={cn(
                              "w-full flex items-center gap-3 p-3 rounded-lg border transition-all",
                              selectedUserId === member.id
                                ? "border-primary bg-primary/5"
                                : "border-border/60 hover:bg-secondary/50"
                            )}
                          >
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={member.avatar_url || undefined} />
                              <AvatarFallback className="bg-secondary text-secondary-foreground">
                                {getInitials(member.full_name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 text-left">
                              <p className="font-medium text-sm">{member.full_name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <Icon className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {roleLabels[member.role] || member.role}
                                </span>
                              </div>
                            </div>
                            {selectedUserId === member.id && (
                              <Badge variant="default" className="text-xs">
                                Selecionado
                              </Badge>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {availableStaff.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <User className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Nenhum usuário disponível</p>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Motivo (opcional)
            </label>
            <Textarea
              placeholder="Ex: Paciente com dúvidas sobre procedimento"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-20 resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!selectedUserId || createRequest.isPending}
          >
            {createRequest.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              'Solicitar Ajuda'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
