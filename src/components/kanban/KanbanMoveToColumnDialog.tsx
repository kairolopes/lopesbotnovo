import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useMoveKanbanCard, useKanbanColumns } from '@/hooks/useKanban';
import { cn } from '@/lib/utils';
import { Check, Columns } from 'lucide-react';

interface KanbanMoveToColumnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cardId: string;
  currentColumnId: string;
}

export function KanbanMoveToColumnDialog({ 
  open, 
  onOpenChange, 
  cardId,
  currentColumnId,
}: KanbanMoveToColumnDialogProps) {
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);
  const { data: columns } = useKanbanColumns();
  const moveMutation = useMoveKanbanCard();

  const handleMove = async () => {
    if (!selectedColumnId) return;

    await moveMutation.mutateAsync({
      cardId,
      columnId: selectedColumnId,
      position: 0, // Add to top of column
    });

    setSelectedColumnId(null);
    onOpenChange(false);
  };

  // Filter out current column
  const availableColumns = columns?.filter(c => c.id !== currentColumnId) || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Columns className="h-5 w-5" />
            Mover para Coluna
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-4">
          <ScrollArea className="h-[250px]">
            <div className="space-y-2 pr-4">
              {availableColumns.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhuma outra coluna disponível
                </p>
              ) : (
                availableColumns.map((column) => (
                  <button
                    key={column.id}
                    type="button"
                    className={cn(
                      'w-full flex items-center gap-3 p-3 rounded-md text-left transition-colors border',
                      selectedColumnId === column.id 
                        ? 'bg-primary/10 border-primary' 
                        : 'hover:bg-muted border-transparent'
                    )}
                    onClick={() => setSelectedColumnId(column.id)}
                  >
                    <div 
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: column.color || '#3b82f6' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{column.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {column.cards.length} {column.cards.length === 1 ? 'card' : 'cards'}
                      </p>
                    </div>
                    {selectedColumnId === column.id && (
                      <Check className="h-4 w-4 text-primary shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleMove} 
            disabled={!selectedColumnId || moveMutation.isPending}
          >
            {moveMutation.isPending ? 'Movendo...' : 'Mover'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
