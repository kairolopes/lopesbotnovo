import { useState, useEffect } from 'react';
import { Archive, Trash2, Send, AlertTriangle, Loader2, Check, Square, CheckSquare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { 
  useBulkArchiveConversations, 
  useBulkDeleteConversations,
  useExecuteFlow,
  type Conversation,
} from '@/hooks/useWhatsAppConversations';
import { useWhatsAppFlows } from '@/hooks/useWhatsAppFlows';
import { cn } from '@/lib/utils';

interface BulkActionsPanelProps {
  conversations: Conversation[];
  filterType: 'sem_mensagens' | 'sem_resposta' | 'aguardando_cliente' | string;
  onActionComplete?: () => void;
  selectedIds: Set<string>;
  onSelectionChange: (ids: Set<string>) => void;
}

export function BulkActionsPanel({ 
  conversations, 
  filterType,
  onActionComplete,
  selectedIds,
  onSelectionChange,
}: BulkActionsPanelProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [flowDialogOpen, setFlowDialogOpen] = useState(false);
  const [sendingFlow, setSendingFlow] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  
  const bulkArchive = useBulkArchiveConversations();
  const bulkDelete = useBulkDeleteConversations();
  const executeFlow = useExecuteFlow();
  const { data: flows } = useWhatsAppFlows();
  
  const activeFlows = flows?.filter(f => f.is_active) || [];
  const totalCount = conversations.length;
  const selectedCount = selectedIds.size;
  const hasSelection = selectedCount > 0;
  const allSelected = selectedCount === totalCount && totalCount > 0;

  const filterLabels: Record<string, string> = {
    'sem_mensagens': 'sem interação',
    'sem_resposta': 'aguardando resposta',
    'aguardando_cliente': 'aguardando cliente',
  };

  // Clear selection when exiting selection mode
  useEffect(() => {
    if (!selectionMode) {
      onSelectionChange(new Set());
    }
  }, [selectionMode]);

  const handleSelectAll = () => {
    if (allSelected) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(conversations.map(c => c.id)));
    }
  };

  const getTargetConversations = () => {
    if (selectionMode && hasSelection) {
      return conversations.filter(c => selectedIds.has(c.id));
    }
    return conversations;
  };

  const getTargetCount = () => {
    if (selectionMode && hasSelection) {
      return selectedCount;
    }
    return totalCount;
  };

  const handleArchive = async () => {
    const target = getTargetConversations();
    const ids = target.map(c => c.id);
    try {
      const archived = await bulkArchive.mutateAsync(ids);
      toast.success(`${archived} conversas arquivadas`);
      setArchiveDialogOpen(false);
      setSelectionMode(false);
      onActionComplete?.();
    } catch (error) {
      toast.error('Erro ao arquivar conversas');
    }
  };

  const handleDelete = async () => {
    const target = getTargetConversations();
    const ids = target.map(c => c.id);
    try {
      const deleted = await bulkDelete.mutateAsync(ids);
      toast.success(`${deleted} conversas deletadas`);
      setDeleteDialogOpen(false);
      setSelectionMode(false);
      onActionComplete?.();
    } catch (error) {
      toast.error('Erro ao deletar conversas');
    }
  };

  const handleSendFlow = async (flowId: string) => {
    const target = getTargetConversations();
    setSendingFlow(true);
    let successCount = 0;
    let errorCount = 0;

    for (const conv of target) {
      try {
        await executeFlow.mutateAsync({
          flowId,
          phone: conv.phone,
          conversationId: conv.id,
        });
        successCount++;
      } catch (error) {
        errorCount++;
      }
    }

    setSendingFlow(false);
    setFlowDialogOpen(false);
    setSelectionMode(false);

    if (successCount > 0) {
      toast.success(`Fluxo enviado para ${successCount} conversas`);
    }
    if (errorCount > 0) {
      toast.error(`Falha em ${errorCount} envios`);
    }
    onActionComplete?.();
  };

  if (totalCount === 0) return null;

  return (
    <>
      <div className="bg-muted/50 border border-border rounded-lg p-3 mb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            {selectionMode ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 gap-1.5"
                  onClick={handleSelectAll}
                >
                  {allSelected ? (
                    <CheckSquare className="w-4 h-4 text-primary" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                  <span className="text-xs">
                    {allSelected ? 'Desmarcar' : 'Todas'}
                  </span>
                </Button>
                <Badge variant="secondary" className={cn(
                  "bg-primary/20 text-primary",
                  !hasSelection && "bg-muted-foreground/20 text-muted-foreground"
                )}>
                  {selectedCount} / {totalCount}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => setSelectionMode(false)}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </>
            ) : (
              <>
                <Badge variant="secondary" className="bg-muted-foreground/20 text-muted-foreground">
                  {totalCount}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  conversas {filterLabels[filterType] || 'filtradas'}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs text-primary hover:text-primary"
                  onClick={() => setSelectionMode(true)}
                >
                  Selecionar
                </Button>
              </>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={() => setFlowDialogOpen(true)}
              disabled={activeFlows.length === 0 || (selectionMode && !hasSelection)}
            >
              <Send className="w-3 h-3" />
              Enviar fluxo
              {selectionMode && hasSelection && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {selectedCount}
                </Badge>
              )}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5"
              onClick={() => setArchiveDialogOpen(true)}
              disabled={selectionMode && !hasSelection}
            >
              <Archive className="w-3 h-3" />
              Arquivar
              {selectionMode && hasSelection && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                  {selectedCount}
                </Badge>
              )}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => setDeleteDialogOpen(true)}
              disabled={selectionMode && !hasSelection}
            >
              <Trash2 className="w-3 h-3" />
              Deletar
              {selectionMode && hasSelection && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px] bg-destructive/20 text-destructive">
                  {selectedCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Archive Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Arquivar {getTargetCount()} conversas?</AlertDialogTitle>
            <AlertDialogDescription>
              As conversas serão movidas para o status "Arquivado" e não aparecerão na lista principal.
              Você pode encontrá-las posteriormente filtrando por status.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleArchive}
              disabled={bulkArchive.isPending}
            >
              {bulkArchive.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Arquivando...
                </>
              ) : (
                'Arquivar'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Deletar {getTargetCount()} conversas permanentemente?
            </AlertDialogTitle>
            <AlertDialogDescription>
              <strong>Esta ação não pode ser desfeita.</strong> Todas as mensagens e dados das conversas serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              disabled={bulkDelete.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {bulkDelete.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deletando...
                </>
              ) : (
                'Deletar permanentemente'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Flow Selection Dialog */}
      <Dialog open={flowDialogOpen} onOpenChange={setFlowDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Selecionar fluxo para enviar</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[300px]">
            <div className="space-y-2">
              {activeFlows.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum fluxo ativo disponível
                </p>
              ) : (
                activeFlows.map(flow => (
                  <button
                    key={flow.id}
                    onClick={() => handleSendFlow(flow.id)}
                    disabled={sendingFlow}
                    className={cn(
                      "w-full text-left p-3 rounded-lg border transition-colors",
                      "hover:bg-muted/50 hover:border-primary/50",
                      sendingFlow && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">{flow.name}</p>
                        {flow.description && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {flow.description}
                          </p>
                        )}
                      </div>
                      {sendingFlow && <Loader2 className="w-4 h-4 animate-spin" />}
                    </div>
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
          {activeFlows.length > 0 && (
            <p className="text-xs text-muted-foreground">
              O fluxo será enviado para {getTargetCount()} conversas. Isso pode levar alguns minutos.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

// Export selection mode state getter
export function useConversationSelection() {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  return {
    selectedIds,
    setSelectedIds,
    selectionMode,
    setSelectionMode,
    toggleSelection,
    clearSelection,
  };
}