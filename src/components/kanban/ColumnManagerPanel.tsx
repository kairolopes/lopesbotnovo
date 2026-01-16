import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { useKanbanColumns } from '@/hooks/useKanban';
import { useCreateColumn, useUpdateColumn, useDeleteColumn } from '@/hooks/useKanbanColumnManager';
import { cn } from '@/lib/utils';
import { Plus, Pencil, Trash2, GripVertical } from 'lucide-react';

interface ColumnManagerPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const presetColors = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
  '#f97316', // orange
  '#6366f1', // indigo
];

export function ColumnManagerPanel({ open, onOpenChange }: ColumnManagerPanelProps) {
  const { data: columns } = useKanbanColumns();
  const createMutation = useCreateColumn();
  const updateMutation = useUpdateColumn();
  const deleteMutation = useDeleteColumn();

  const [editingColumn, setEditingColumn] = useState<{ id: string; name: string; color: string } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newColumnName, setNewColumnName] = useState('');
  const [newColumnColor, setNewColumnColor] = useState('#3b82f6');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!newColumnName.trim()) return;

    const maxPosition = columns?.reduce((max, col) => Math.max(max, col.position), 0) ?? 0;

    await createMutation.mutateAsync({
      name: newColumnName.trim(),
      color: newColumnColor,
      position: maxPosition + 1,
    });

    setNewColumnName('');
    setNewColumnColor('#3b82f6');
    setIsCreating(false);
  };

  const handleUpdate = async () => {
    if (!editingColumn || !editingColumn.name.trim()) return;

    await updateMutation.mutateAsync({
      id: editingColumn.id,
      name: editingColumn.name.trim(),
      color: editingColumn.color,
    });

    setEditingColumn(null);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
    setDeleteConfirm(null);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Gerenciar Colunas</SheetTitle>
          </SheetHeader>
          
          <div className="py-6 space-y-4">
            <Button 
              onClick={() => setIsCreating(true)} 
              className="w-full"
              variant="outline"
            >
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Nova Coluna
            </Button>

            <ScrollArea className="h-[calc(100vh-200px)]">
              <div className="space-y-2 pr-4">
                {columns?.map((column) => (
                  <div
                    key={column.id}
                    className="flex items-center gap-2 p-3 rounded-lg border bg-card"
                  >
                    <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                    <div 
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{ backgroundColor: column.color || '#3b82f6' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{column.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {column.cards.length} {column.cards.length === 1 ? 'card' : 'cards'}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setEditingColumn({ 
                        id: column.id, 
                        name: column.name, 
                        color: column.color || '#3b82f6' 
                      })}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteConfirm(column.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      {/* Create Column Dialog */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Coluna</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="column-name">Nome da coluna</Label>
              <Input
                id="column-name"
                placeholder="Ex: Em Andamento"
                value={newColumnName}
                onChange={(e) => setNewColumnName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Cor</Label>
              <div className="flex gap-2 flex-wrap">
                {presetColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={cn(
                      'w-8 h-8 rounded-full transition-transform',
                      newColumnColor === color && 'scale-110 ring-2 ring-offset-2 ring-primary'
                    )}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewColumnColor(color)}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreating(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={!newColumnName.trim() || createMutation.isPending}>
              {createMutation.isPending ? 'Criando...' : 'Criar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Column Dialog */}
      <Dialog open={!!editingColumn} onOpenChange={() => setEditingColumn(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Coluna</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-column-name">Nome da coluna</Label>
              <Input
                id="edit-column-name"
                value={editingColumn?.name || ''}
                onChange={(e) => setEditingColumn(prev => prev ? { ...prev, name: e.target.value } : null)}
              />
            </div>
            <div className="space-y-2">
              <Label>Cor</Label>
              <div className="flex gap-2 flex-wrap">
                {presetColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={cn(
                      'w-8 h-8 rounded-full transition-transform',
                      editingColumn?.color === color && 'scale-110 ring-2 ring-offset-2 ring-primary'
                    )}
                    style={{ backgroundColor: color }}
                    onClick={() => setEditingColumn(prev => prev ? { ...prev, color } : null)}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingColumn(null)}>
              Cancelar
            </Button>
            <Button onClick={handleUpdate} disabled={!editingColumn?.name.trim() || updateMutation.isPending}>
              {updateMutation.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir Coluna</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir esta coluna? Esta ação não pode ser desfeita.
              Colunas com cards não podem ser excluídas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
