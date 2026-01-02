import { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  X,
  Calendar,
  User,
  DollarSign,
  CheckSquare,
  Plus,
  Trash2,
  MessageCircle,
  Send,
  MoreHorizontal,
  Flag,
  Stethoscope,
  Wifi,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { KanbanCardWithRelations, useUpdateKanbanCard } from '@/hooks/useKanban';
import {
  useChecklistItems,
  useCreateChecklistItem,
  useToggleChecklistItem,
  useDeleteChecklistItem,
} from '@/hooks/useKanbanChecklist';
import {
  useCardComments,
  useCreateComment,
  useProfiles,
  parseMentions,
} from '@/hooks/useKanbanComments';
import { usePatients } from '@/hooks/usePatients';
import { useProcedures } from '@/hooks/useProcedures';
import { useAuth } from '@/hooks/useAuth';
import { MentionInput } from './MentionInput';

const priorityOptions = [
  { value: 'low', label: 'Baixa', color: 'bg-muted text-muted-foreground' },
  { value: 'medium', label: 'Média', color: 'bg-warning/20 text-warning' },
  { value: 'high', label: 'Alta', color: 'bg-destructive/20 text-destructive' },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase();
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// Component to render comment content with highlighted mentions
interface CommentContentProps {
  content: string;
  profiles: { id: string; full_name: string; avatar_url: string | null }[] | undefined;
}

function CommentContent({ content, profiles }: CommentContentProps) {
  // Parse mentions: @[Name](userId)
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: (string | JSX.Element)[] = [];
  let lastIndex = 0;
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    // Add text before the mention
    if (match.index > lastIndex) {
      parts.push(content.slice(lastIndex, match.index));
    }
    
    const [, name, userId] = match;
    const profile = profiles?.find(p => p.id === userId);
    
    parts.push(
      <span
        key={`mention-${match.index}`}
        className="inline-flex items-center gap-1 px-1 py-0.5 rounded bg-primary/20 text-primary font-medium"
      >
        @{profile?.full_name || name}
      </span>
    );
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < content.length) {
    parts.push(content.slice(lastIndex));
  }
  
  return <>{parts.length > 0 ? parts : content}</>;
}

interface KanbanCardDetailDialogProps {
  card: KanbanCardWithRelations;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KanbanCardDetailDialog({
  card,
  open,
  onOpenChange,
}: KanbanCardDetailDialogProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description || '');
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [newComment, setNewComment] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [dueDateOpen, setDueDateOpen] = useState(false);
  
  const titleInputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const commentsEndRef = useRef<HTMLDivElement>(null);
  
  const updateCard = useUpdateKanbanCard();
  const { data: checklistItems = [] } = useChecklistItems(card.id);
  const { data: comments = [] } = useCardComments(card.id);
  const { data: profiles = [] } = useProfiles();
  const { data: patients = [] } = usePatients();
  const { data: procedures = [] } = useProcedures();
  
  const createChecklistItem = useCreateChecklistItem();
  const toggleChecklistItem = useToggleChecklistItem();
  const deleteChecklistItem = useDeleteChecklistItem();
  const createComment = useCreateComment();

  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [isEditingTitle]);

  useEffect(() => {
    if (isEditingDescription && descriptionRef.current) {
      descriptionRef.current.focus();
    }
  }, [isEditingDescription]);

  useEffect(() => {
    if (commentsEndRef.current) {
      commentsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [comments.length]);

  const handleTitleSave = () => {
    if (title.trim() && title !== card.title) {
      updateCard.mutate({ id: card.id, title: title.trim() });
    }
    setIsEditingTitle(false);
  };

  const handleDescriptionSave = () => {
    if (description !== card.description) {
      updateCard.mutate({ id: card.id, description: description.trim() || null });
    }
    setIsEditingDescription(false);
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    
    createChecklistItem.mutate({
      card_id: card.id,
      title: newChecklistItem.trim(),
      position: checklistItems.length,
      completed: false,
    });
    setNewChecklistItem('');
  };

  const handleSendComment = () => {
    if (!newComment.trim() || !user?.id) return;
    
    createComment.mutate({
      card_id: card.id,
      user_id: user.id,
      content: newComment.trim(),
    });
    setNewComment('');
  };

  const handleUpdateField = (field: string, value: any) => {
    updateCard.mutate({ id: card.id, [field]: value });
  };

  const checklistProgress = checklistItems.length > 0
    ? Math.round((checklistItems.filter(i => i.completed).length / checklistItems.length) * 100)
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0 gap-0 overflow-hidden">
        <div className="flex flex-col h-full max-h-[90vh]">
          {/* Header */}
          <DialogHeader className="p-6 pb-4 border-b border-border flex-shrink-0">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-accent flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-primary">
                  {card.patient?.full_name ? getInitials(card.patient.full_name) : 'N/A'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                {isEditingTitle ? (
                  <Input
                    ref={titleInputRef}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleTitleSave}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleTitleSave();
                      if (e.key === 'Escape') {
                        setTitle(card.title);
                        setIsEditingTitle(false);
                      }
                    }}
                    className="text-xl font-semibold border-none p-0 h-auto focus-visible:ring-0"
                  />
                ) : (
                  <h2
                    className="text-xl font-semibold text-foreground cursor-pointer hover:text-primary transition-colors truncate"
                    onClick={() => setIsEditingTitle(true)}
                  >
                    {card.patient?.full_name || card.title}
                  </h2>
                )}
                <p className="text-sm text-muted-foreground mt-1">
                  {card.procedure?.name || 'Sem procedimento definido'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="flex-shrink-0"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </DialogHeader>

          {/* Content */}
          <div className="flex flex-1 overflow-hidden">
            {/* Main Content */}
            <ScrollArea className="flex-1 p-6">
              <div className="space-y-6">
                {/* Description */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">Descrição</span>
                  </div>
                  {isEditingDescription ? (
                    <Textarea
                      ref={descriptionRef}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      onBlur={handleDescriptionSave}
                      placeholder="Adicione uma descrição mais detalhada..."
                      className="min-h-[100px] resize-none"
                    />
                  ) : (
                    <div
                      className={cn(
                        "min-h-[60px] p-3 rounded-lg cursor-pointer transition-colors",
                        description
                          ? "bg-transparent hover:bg-muted/50"
                          : "bg-muted/50 hover:bg-muted"
                      )}
                      onClick={() => setIsEditingDescription(true)}
                    >
                      <p className={cn(
                        "text-sm whitespace-pre-wrap",
                        description ? "text-foreground" : "text-muted-foreground"
                      )}>
                        {description || 'Clique para adicionar uma descrição...'}
                      </p>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Checklist */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">
                        Checklist
                      </span>
                      {checklistItems.length > 0 && (
                        <span className="text-xs text-muted-foreground">
                          {checklistProgress}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  {checklistItems.length > 0 && (
                    <div className="w-full h-2 bg-muted rounded-full mb-3 overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${checklistProgress}%` }}
                      />
                    </div>
                  )}

                  {/* Checklist items */}
                  <div className="space-y-2 mb-3">
                    {checklistItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 group p-2 rounded-lg hover:bg-muted/50"
                      >
                        <Checkbox
                          checked={item.completed || false}
                          onCheckedChange={(checked) =>
                            toggleChecklistItem.mutate({
                              id: item.id,
                              cardId: card.id,
                              completed: !!checked,
                            })
                          }
                        />
                        <span
                          className={cn(
                            "flex-1 text-sm",
                            item.completed && "line-through text-muted-foreground"
                          )}
                        >
                          {item.title}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() =>
                            deleteChecklistItem.mutate({
                              id: item.id,
                              cardId: card.id,
                            })
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* Add item */}
                  <div className="flex items-center gap-2">
                    <Input
                      value={newChecklistItem}
                      onChange={(e) => setNewChecklistItem(e.target.value)}
                      placeholder="Adicionar item..."
                      className="flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddChecklistItem();
                      }}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={handleAddChecklistItem}
                      disabled={!newChecklistItem.trim()}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <Separator />

                {/* Comments */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">
                        Comentários ({comments.length})
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-success">
                      <Wifi className="w-3 h-3" />
                      <span>Tempo real</span>
                    </div>
                  </div>

                  <div className="space-y-4 max-h-[200px] overflow-y-auto mb-4">
                    {comments.map((comment) => (
                      <div key={comment.id} className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <Avatar className="w-8 h-8 flex-shrink-0">
                          <AvatarImage src={comment.user?.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">
                            {comment.user?.full_name
                              ? getInitials(comment.user.full_name)
                              : '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-foreground">
                              {comment.user?.full_name || 'Usuário'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {comment.created_at && format(
                                new Date(comment.created_at),
                                "dd MMM 'às' HH:mm",
                                { locale: ptBR }
                              )}
                            </span>
                          </div>
                          <div className="text-sm text-foreground bg-muted/50 p-2 rounded-lg">
                            <CommentContent content={comment.content} profiles={profiles} />
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={commentsEndRef} />
                  </div>

                  {/* Add comment with mentions */}
                  <div className="flex items-start gap-3">
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarFallback className="text-xs">
                        {user?.email ? getInitials(user.email) : '?'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 flex gap-2">
                      <MentionInput
                        value={newComment}
                        onChange={setNewComment}
                        onSubmit={handleSendComment}
                        users={profiles?.map(p => ({
                          id: p.id,
                          full_name: p.full_name,
                          avatar_url: p.avatar_url,
                        })) || []}
                        placeholder="Escreva um comentário... Use @ para mencionar"
                        disabled={createComment.isPending}
                      />
                      <Button
                        size="icon"
                        onClick={handleSendComment}
                        disabled={!newComment.trim() || createComment.isPending}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>

            {/* Sidebar */}
            <div className="w-64 border-l border-border p-4 flex-shrink-0 bg-muted/30">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                Propriedades
              </h3>
              
              <div className="space-y-4">
                {/* Patient */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Paciente</span>
                  </div>
                  <Select
                    value={card.patient_id || ''}
                    onValueChange={(value) => handleUpdateField('patient_id', value || null)}
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="Selecionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {patients?.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Procedure */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Stethoscope className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Procedimento</span>
                  </div>
                  <Select
                    value={card.procedure_id || ''}
                    onValueChange={(value) => handleUpdateField('procedure_id', value || null)}
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="Selecionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {procedures?.map((proc) => (
                        <SelectItem key={proc.id} value={proc.id}>
                          {proc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Assigned to */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Responsável</span>
                  </div>
                  <Select
                    value={card.assigned_to || ''}
                    onValueChange={(value) => handleUpdateField('assigned_to', value || null)}
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue placeholder="Atribuir..." />
                    </SelectTrigger>
                    <SelectContent>
                      {profiles?.map((profile) => (
                        <SelectItem key={profile.id} value={profile.id}>
                          {profile.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Priority */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Flag className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Prioridade</span>
                  </div>
                  <Select
                    value={card.priority || 'medium'}
                    onValueChange={(value) => handleUpdateField('priority', value)}
                  >
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {priorityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Badge className={cn("text-xs", option.color)}>
                              {option.label}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Due date */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Data limite</span>
                  </div>
                  <Popover open={dueDateOpen} onOpenChange={setDueDateOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal h-9 text-sm",
                          !card.due_date && "text-muted-foreground"
                        )}
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {card.due_date
                          ? format(new Date(card.due_date), "dd/MM/yyyy")
                          : "Definir data"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={card.due_date ? new Date(card.due_date) : undefined}
                        onSelect={(date) => {
                          handleUpdateField('due_date', date?.toISOString().split('T')[0] || null);
                          setDueDateOpen(false);
                        }}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Estimated value */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <DollarSign className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">Valor estimado</span>
                  </div>
                  <Input
                    type="number"
                    value={card.estimated_value || ''}
                    onChange={(e) => handleUpdateField('estimated_value', e.target.value ? Number(e.target.value) : null)}
                    placeholder="0,00"
                    className="h-9 text-sm"
                  />
                  {card.estimated_value && (
                    <p className="text-xs text-success mt-1">
                      {formatCurrency(card.estimated_value)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
