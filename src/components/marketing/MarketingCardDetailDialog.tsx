import { useState } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Calendar,
  Clock,
  MessageSquare,
  User,
  Tag,
  Save,
  X,
  Loader2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import {
  MarketingCard,
  MarketingColumnWithCards,
  useUpdateMarketingCard,
  useMoveMarketingCard,
} from '@/hooks/useMarketingKanban';
import { cn } from '@/lib/utils';

interface MarketingCardDetailDialogProps {
  card: MarketingCard | null;
  columns: MarketingColumnWithCards[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MarketingCardDetailDialog({
  card,
  columns,
  open,
  onOpenChange,
}: MarketingCardDetailDialogProps) {
  const { toast } = useToast();
  const updateCard = useUpdateMarketingCard();
  const moveCard = useMoveMarketingCard();

  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [editedPriority, setEditedPriority] = useState<string>('');
  const [editedDueDate, setEditedDueDate] = useState('');
  const [editedColumnId, setEditedColumnId] = useState('');

  const startEditing = () => {
    if (!card) return;
    setEditedTitle(card.title);
    setEditedDescription(card.description || '');
    setEditedPriority(card.priority || '_none');
    setEditedDueDate(card.due_date ? card.due_date.split('T')[0] : '');
    setEditedColumnId(card.column_id);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
  };

  const saveChanges = async () => {
    if (!card) return;

    const updates: Partial<MarketingCard> = {
      title: editedTitle.trim(),
      description: editedDescription.trim() || null,
      priority: editedPriority === '_none' ? null : editedPriority,
      due_date: editedDueDate || null,
    };

    try {
      // If column changed, move card
      if (editedColumnId !== card.column_id) {
        await moveCard.mutateAsync({
          cardId: card.id,
          columnId: editedColumnId,
          position: 0,
        });
      }

      await updateCard.mutateAsync({ cardId: card.id, updates });

      toast({
        title: 'Card atualizado',
        description: 'As alterações foram salvas com sucesso.',
      });

      setIsEditing(false);
    } catch (error) {
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível salvar as alterações.',
        variant: 'destructive',
      });
    }
  };

  const isSaving = updateCard.isPending || moveCard.isPending;

  if (!card) return null;

  const currentColumn = columns.find((c) => c.id === card.column_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: currentColumn?.color || '#3b82f6' }}
              />
              {isEditing ? (
                <Input
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  className="text-lg font-semibold"
                  placeholder="Título do card"
                />
              ) : (
                <span className="truncate">{card.title}</span>
              )}
            </div>
            {!isEditing && (
              <Button variant="outline" size="sm" onClick={startEditing}>
                Editar
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Column Selector (edit mode) */}
          {isEditing && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Coluna</Label>
              <Select value={editedColumnId} onValueChange={setEditedColumnId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {columns.map((col) => (
                    <SelectItem key={col.id} value={col.id}>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: col.color || '#3b82f6' }}
                        />
                        {col.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Descrição</Label>
            {isEditing ? (
              <Textarea
                value={editedDescription}
                onChange={(e) => setEditedDescription(e.target.value)}
                placeholder="Adicione uma descrição..."
                rows={3}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {card.description || 'Sem descrição'}
              </p>
            )}
          </div>

          <Separator />

          {/* Priority & Due Date */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Prioridade
              </Label>
              {isEditing ? (
                <Select value={editedPriority} onValueChange={setEditedPriority}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">Nenhuma</SelectItem>
                    <SelectItem value="baixa">Baixa</SelectItem>
                    <SelectItem value="media">Média</SelectItem>
                    <SelectItem value="alta">Alta</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Badge
                  variant="outline"
                  className={cn(
                    card.priority === 'alta' && 'border-destructive/50 text-destructive',
                    card.priority === 'media' && 'border-warning/50 text-warning',
                    card.priority === 'baixa' && 'border-muted-foreground/50',
                    !card.priority && 'text-muted-foreground'
                  )}
                >
                  {card.priority || 'Sem prioridade'}
                </Badge>
              )}
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Data Limite
              </Label>
              {isEditing ? (
                <Input
                  type="date"
                  value={editedDueDate}
                  onChange={(e) => setEditedDueDate(e.target.value)}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {card.due_date
                    ? format(new Date(card.due_date), "dd 'de' MMMM", { locale: ptBR })
                    : 'Sem data limite'}
                </p>
              )}
            </div>
          </div>

          <Separator />

          {/* Metrics (read-only) */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 rounded-lg bg-secondary/30">
              <MessageSquare className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
              <p className="text-lg font-semibold">
                {card.engagement_score ?? '-'}%
              </p>
              <p className="text-xs text-muted-foreground">Engajamento</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-secondary/30">
              <Clock className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
              <p className="text-lg font-semibold">
                {card.response_time_avg ?? '-'}
              </p>
              <p className="text-xs text-muted-foreground">Tempo Resp. (min)</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-secondary/30">
              <MessageSquare className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
              <p className="text-lg font-semibold">{card.message_count ?? '-'}</p>
              <p className="text-xs text-muted-foreground">Mensagens</p>
            </div>
          </div>

          {/* Assigned User */}
          {card.assigned_user && (
            <>
              <Separator />
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">
                  Atribuído a: <strong>{card.assigned_user.full_name}</strong>
                </span>
              </div>
            </>
          )}

          {/* Tags */}
          {card.tags && card.tags.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Tags
                </Label>
                <div className="flex flex-wrap gap-2">
                  {card.tags.map((tag, idx) => (
                    <Badge key={idx} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Timestamps */}
          <div className="text-xs text-muted-foreground pt-2">
            Criado em:{' '}
            {card.created_at
              ? format(new Date(card.created_at), "dd/MM/yyyy 'às' HH:mm", {
                  locale: ptBR,
                })
              : '-'}
            {card.last_activity_at && (
              <>
                {' • '}
                Última atividade:{' '}
                {format(new Date(card.last_activity_at), "dd/MM/yyyy 'às' HH:mm", {
                  locale: ptBR,
                })}
              </>
            )}
          </div>

          {/* Edit Actions */}
          {isEditing && (
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={cancelEditing} disabled={isSaving}>
                <X className="w-4 h-4 mr-2" />
                Cancelar
              </Button>
              <Button onClick={saveChanges} disabled={isSaving || !editedTitle.trim()}>
                {isSaving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Salvar
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
