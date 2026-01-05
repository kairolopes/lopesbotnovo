import { useState } from 'react';
import { Loader2, Tag, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Database } from '@/integrations/supabase/types';

type ConversationStatus = Database['public']['Enums']['conversation_status'];

interface StatusSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  currentStatus: string | null;
  onStatusChange?: () => void;
}

const statusOptions: { value: ConversationStatus; label: string; color: string }[] = [
  { value: 'novo', label: 'Novo', color: 'bg-info text-info-foreground' },
  { value: 'em_atendimento', label: 'Em Atendimento', color: 'bg-accent text-accent-foreground' },
  { value: 'avaliacao_agendada', label: 'Avaliação Agendada', color: 'bg-success text-success-foreground' },
  { value: 'pre_op', label: 'Pré-operatório', color: 'bg-warning text-warning-foreground' },
  { value: 'pos_op', label: 'Pós-operatório', color: 'bg-primary text-primary-foreground' },
  { value: 'finalizado', label: 'Finalizado', color: 'bg-muted text-muted-foreground' },
  { value: 'arquivado', label: 'Arquivado', color: 'bg-muted text-muted-foreground' },
];

export function StatusSelectorDialog({
  open,
  onOpenChange,
  conversationId,
  currentStatus,
  onStatusChange,
}: StatusSelectorDialogProps) {
  const [selectedStatus, setSelectedStatus] = useState<ConversationStatus | null>(
    currentStatus as ConversationStatus | null
  );
  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: async (status: ConversationStatus) => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ status })
        .eq('id', conversationId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Status atualizado!');
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
      onStatusChange?.();
      onOpenChange(false);
    },
    onError: () => toast.error('Erro ao atualizar status'),
  });

  const handleConfirm = () => {
    if (selectedStatus) {
      updateStatusMutation.mutate(selectedStatus);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm bg-card/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            Alterar Status
          </DialogTitle>
          <DialogDescription>
            Selecione o novo status da conversa
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {statusOptions.map((status) => (
            <button
              key={status.value}
              onClick={() => setSelectedStatus(status.value)}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-lg border transition-all",
                selectedStatus === status.value
                  ? "border-primary bg-primary/5"
                  : "border-border/50 hover:bg-secondary/50"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn("w-3 h-3 rounded-full", status.color)} />
                <span className="font-medium text-sm">{status.label}</span>
              </div>
              {selectedStatus === status.value && (
                <Check className="w-4 h-4 text-primary" />
              )}
            </button>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedStatus || selectedStatus === currentStatus || updateStatusMutation.isPending}
          >
            {updateStatusMutation.isPending && (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            )}
            Confirmar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
