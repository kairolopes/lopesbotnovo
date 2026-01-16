import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useResolveCard } from '@/hooks/useKanbanColumnManager';
import { useAuth } from '@/hooks/useAuth';
import { CheckCircle, Archive, ArrowRight } from 'lucide-react';

interface KanbanResolveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cardId: string;
  cardTitle: string;
}

export function KanbanResolveDialog({ 
  open, 
  onOpenChange, 
  cardId,
  cardTitle,
}: KanbanResolveDialogProps) {
  const [action, setAction] = useState<'resolve' | 'archive'>('resolve');
  const [resolutionNote, setResolutionNote] = useState('');
  const { user } = useAuth();
  const resolveMutation = useResolveCard();

  const handleResolve = async () => {
    if (!user) return;

    await resolveMutation.mutateAsync({
      cardId,
      resolvedBy: user.id,
      resolutionNote: resolutionNote.trim() || undefined,
      archive: action === 'archive',
    });

    setResolutionNote('');
    setAction('resolve');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Resolver Tarefa
          </DialogTitle>
          <DialogDescription className="line-clamp-2">
            {cardTitle}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <Label>O que fazer após resolver?</Label>
            <RadioGroup value={action} onValueChange={(v) => setAction(v as 'resolve' | 'archive')}>
              <div className="flex items-center space-x-3 p-3 rounded-md border hover:bg-muted/50 cursor-pointer">
                <RadioGroupItem value="resolve" id="resolve" />
                <Label htmlFor="resolve" className="flex items-center gap-2 cursor-pointer flex-1">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="font-medium">Apenas marcar como resolvido</p>
                    <p className="text-xs text-muted-foreground">Manter o card visível no quadro</p>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-3 rounded-md border hover:bg-muted/50 cursor-pointer">
                <RadioGroupItem value="archive" id="archive" />
                <Label htmlFor="archive" className="flex items-center gap-2 cursor-pointer flex-1">
                  <Archive className="h-4 w-4 text-orange-500" />
                  <div>
                    <p className="font-medium">Resolver e arquivar</p>
                    <p className="text-xs text-muted-foreground">Mover para os cards arquivados</p>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="resolution-note">Nota de resolução (opcional)</Label>
            <Textarea
              id="resolution-note"
              placeholder="Descreva como a tarefa foi resolvida..."
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              className="min-h-[80px] resize-none"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleResolve} 
            disabled={resolveMutation.isPending}
            className="bg-green-600 hover:bg-green-700"
          >
            {resolveMutation.isPending ? 'Resolvendo...' : 'Resolver'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
