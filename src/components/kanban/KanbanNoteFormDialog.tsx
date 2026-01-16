import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useCreateCardNote } from '@/hooks/useKanbanNotes';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface KanbanNoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cardId: string;
}

const noteColors = [
  { value: 'yellow', label: 'Amarelo', class: 'bg-yellow-200 hover:bg-yellow-300 border-yellow-400' },
  { value: 'blue', label: 'Azul', class: 'bg-blue-200 hover:bg-blue-300 border-blue-400' },
  { value: 'green', label: 'Verde', class: 'bg-green-200 hover:bg-green-300 border-green-400' },
  { value: 'pink', label: 'Rosa', class: 'bg-pink-200 hover:bg-pink-300 border-pink-400' },
  { value: 'orange', label: 'Laranja', class: 'bg-orange-200 hover:bg-orange-300 border-orange-400' },
];

export function KanbanNoteFormDialog({ open, onOpenChange, cardId }: KanbanNoteFormDialogProps) {
  const [content, setContent] = useState('');
  const [color, setColor] = useState('yellow');
  const { user } = useAuth();
  const createNoteMutation = useCreateCardNote();

  const handleSubmit = async () => {
    if (!content.trim() || !user) return;

    await createNoteMutation.mutateAsync({
      card_id: cardId,
      user_id: user.id,
      content: content.trim(),
      color,
    });

    setContent('');
    setColor('yellow');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Anotação</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Cor da anotação</Label>
            <div className="flex gap-2">
              {noteColors.map((noteColor) => (
                <button
                  key={noteColor.value}
                  type="button"
                  className={cn(
                    'w-8 h-8 rounded-full border-2 transition-transform',
                    noteColor.class,
                    color === noteColor.value && 'scale-110 ring-2 ring-offset-2 ring-primary'
                  )}
                  onClick={() => setColor(noteColor.value)}
                  title={noteColor.label}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="note-content">Conteúdo</Label>
            <Textarea
              id="note-content"
              placeholder="Digite sua anotação aqui..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className={cn(
                'min-h-[120px] resize-none',
                color === 'yellow' && 'bg-yellow-50 border-yellow-300',
                color === 'blue' && 'bg-blue-50 border-blue-300',
                color === 'green' && 'bg-green-50 border-green-300',
                color === 'pink' && 'bg-pink-50 border-pink-300',
                color === 'orange' && 'bg-orange-50 border-orange-300',
              )}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!content.trim() || createNoteMutation.isPending}
          >
            {createNoteMutation.isPending ? 'Salvando...' : 'Adicionar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
