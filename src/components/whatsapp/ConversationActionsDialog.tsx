import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  LayoutGrid,
  MessageSquareOff,
  StickyNote,
  ArrowRightLeft,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProfiles } from '@/hooks/useUserProfile';
import { useKanbanColumns } from '@/hooks/useKanban';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { Conversation } from '@/hooks/useWhatsAppConversations';

interface ConversationActionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: Conversation;
  onActionComplete?: () => void;
}

export function ConversationActionsDialog({
  open,
  onOpenChange,
  conversation,
  onActionComplete,
}: ConversationActionsDialogProps) {
  const [activeTab, setActiveTab] = useState('transfer');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedColumnId, setSelectedColumnId] = useState<string>('');
  const [notes, setNotes] = useState(conversation.internal_notes || '');
  const [instructions, setInstructions] = useState(conversation.instructions || '');
  
  const { profiles, isLoading: isLoadingProfiles } = useProfiles();
  const { data: kanbanColumns, isLoading: isLoadingColumns } = useKanbanColumns();
  const queryClient = useQueryClient();

  // Transfer conversation mutation
  const transferMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ assigned_to: userId })
        .eq('id', conversation.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Conversa transferida com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
      onActionComplete?.();
      onOpenChange(false);
    },
    onError: () => toast.error('Erro ao transferir conversa'),
  });

  // Create kanban card mutation
  const createCardMutation = useMutation({
    mutationFn: async (columnId: string) => {
      // Get max position in column
      const { data: existingCards } = await supabase
        .from('kanban_cards')
        .select('position')
        .eq('column_id', columnId)
        .order('position', { ascending: false })
        .limit(1);

      const position = existingCards && existingCards.length > 0 ? existingCards[0].position + 1 : 0;

      const { error } = await supabase
        .from('kanban_cards')
        .insert({
          column_id: columnId,
          title: conversation.profile_name || conversation.patient?.full_name || conversation.phone,
          description: `Conversa WhatsApp: ${conversation.phone}`,
          patient_id: conversation.patient_id,
          position,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Card criado no Kanban!');
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      onActionComplete?.();
      onOpenChange(false);
    },
    onError: () => toast.error('Erro ao criar card'),
  });

  // Finalize conversation mutation
  const finalizeMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ 
          status: 'finalizado' as any,
          internal_notes: notes,
        })
        .eq('id', conversation.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Atendimento finalizado!');
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
      onActionComplete?.();
      onOpenChange(false);
    },
    onError: () => toast.error('Erro ao finalizar atendimento'),
  });

  // Save notes/instructions mutation
  const saveNotesMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('whatsapp_conversations')
        .update({ 
          internal_notes: notes,
          instructions: instructions,
        })
        .eq('id', conversation.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Notas salvas com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
    },
    onError: () => toast.error('Erro ao salvar notas'),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-card/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle>Ações da Conversa</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="transfer" className="gap-1.5 text-xs">
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Transferir</span>
            </TabsTrigger>
            <TabsTrigger value="kanban" className="gap-1.5 text-xs">
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kanban</span>
            </TabsTrigger>
            <TabsTrigger value="finalize" className="gap-1.5 text-xs">
              <MessageSquareOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Finalizar</span>
            </TabsTrigger>
            <TabsTrigger value="notes" className="gap-1.5 text-xs">
              <StickyNote className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Notas</span>
            </TabsTrigger>
          </TabsList>

          {/* Transfer Tab */}
          <TabsContent value="transfer" className="space-y-4">
            <div className="space-y-2">
              <Label>Transferir para</Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um usuário" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingProfiles ? (
                    <div className="p-2 text-center">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    </div>
                  ) : (
                    profiles?.map(profile => (
                      <SelectItem key={profile.id} value={profile.id}>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          {profile.full_name}
                          <span className="text-xs text-muted-foreground">({profile.role})</span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button 
              className="w-full" 
              disabled={!selectedUserId || transferMutation.isPending}
              onClick={() => transferMutation.mutate(selectedUserId)}
            >
              {transferMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <ArrowRightLeft className="w-4 h-4 mr-2" />
              )}
              Transferir Conversa
            </Button>
          </TabsContent>

          {/* Kanban Tab */}
          <TabsContent value="kanban" className="space-y-4">
            <div className="space-y-2">
              <Label>Criar card na coluna</Label>
              <Select value={selectedColumnId} onValueChange={setSelectedColumnId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma coluna" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingColumns ? (
                    <div className="p-2 text-center">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    </div>
                  ) : (
                    kanbanColumns?.map(column => (
                      <SelectItem key={column.id} value={column.id}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: column.color || '#3b82f6' }}
                          />
                          {column.name}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button 
              className="w-full" 
              disabled={!selectedColumnId || createCardMutation.isPending}
              onClick={() => createCardMutation.mutate(selectedColumnId)}
            >
              {createCardMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <LayoutGrid className="w-4 h-4 mr-2" />
              )}
              Criar Card no Kanban
            </Button>
          </TabsContent>

          {/* Finalize Tab */}
          <TabsContent value="finalize" className="space-y-4">
            <div className="space-y-2">
              <Label>Observações finais</Label>
              <Textarea
                placeholder="Adicione um resumo ou observações sobre este atendimento..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
            <Button 
              className="w-full" 
              variant="destructive"
              disabled={finalizeMutation.isPending}
              onClick={() => finalizeMutation.mutate()}
            >
              {finalizeMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Finalizar Atendimento
            </Button>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="space-y-4">
            <div className="space-y-2">
              <Label>Notas internas</Label>
              <Textarea
                placeholder="Notas visíveis apenas para a equipe..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label>Instruções para atendimento</Label>
              <Textarea
                placeholder="Instruções especiais para quem for atender..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={3}
              />
            </div>
            <Button 
              className="w-full" 
              disabled={saveNotesMutation.isPending}
              onClick={() => saveNotesMutation.mutate()}
            >
              {saveNotesMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <StickyNote className="w-4 h-4 mr-2" />
              )}
              Salvar Notas
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
