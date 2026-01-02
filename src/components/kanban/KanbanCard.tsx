import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'framer-motion';
import {
  MoreHorizontal,
  User,
  Calendar,
  DollarSign,
  MessageCircle,
  CheckSquare,
  GripVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { KanbanCardWithRelations } from '@/hooks/useKanban';
import { format } from 'date-fns';

const priorityColors: Record<string, string> = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-warning/20 text-warning',
  high: 'bg-destructive/20 text-destructive',
};

const priorityLabels: Record<string, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase();
}

function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

interface KanbanCardProps {
  card: KanbanCardWithRelations;
}

export function KanbanCard({ card }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const checklistTotal = card.checklist_items?.length || 0;
  const checklistDone = card.checklist_items?.filter(i => i.completed).length || 0;
  const priority = card.priority || 'medium';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "kanban-card group",
        isDragging && "opacity-50 shadow-lg ring-2 ring-primary"
      )}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="w-4 h-4 text-muted-foreground" />
      </div>

      {/* Card Header */}
      <div className="flex items-start justify-between mb-2 pl-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-accent flex items-center justify-center">
            <span className="text-xs font-semibold text-primary">
              {card.patient?.full_name ? getInitials(card.patient.full_name) : 'N/A'}
            </span>
          </div>
          <div>
            <p className="font-medium text-sm text-foreground">
              {card.patient?.full_name || card.title}
            </p>
            <p className="text-xs text-muted-foreground">
              {card.procedure?.name || card.description || 'Sem procedimento'}
            </p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Ver detalhes</DropdownMenuItem>
            <DropdownMenuItem>Editar</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive">
              Arquivar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Value */}
      {card.estimated_value && (
        <div className="flex items-center gap-1.5 mb-3 pl-4">
          <DollarSign className="w-4 h-4 text-success" />
          <span className="font-semibold text-success">
            {formatCurrency(card.estimated_value)}
          </span>
        </div>
      )}

      {/* Meta */}
      <div className="flex items-center justify-between text-xs text-muted-foreground pl-4">
        <div className="flex items-center gap-3">
          {card.due_date && (
            <div className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {format(new Date(card.due_date), 'dd/MM')}
            </div>
          )}
          {checklistTotal > 0 && (
            <div className="flex items-center gap-1">
              <CheckSquare className="w-3.5 h-3.5" />
              {checklistDone}/{checklistTotal}
            </div>
          )}
          {(card.comments_count || 0) > 0 && (
            <div className="flex items-center gap-1">
              <MessageCircle className="w-3.5 h-3.5" />
              {card.comments_count}
            </div>
          )}
        </div>
        <Badge
          variant="secondary"
          className={cn("text-[10px] px-1.5 py-0", priorityColors[priority])}
        >
          {priorityLabels[priority] || 'Média'}
        </Badge>
      </div>

      {/* Responsible */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border pl-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <User className="w-3.5 h-3.5" />
          {card.assigned?.full_name || 'Não atribuído'}
        </div>
        {checklistTotal > 0 && checklistDone === checklistTotal && (
          <Badge className="bg-success/20 text-success text-[10px]">
            Completo
          </Badge>
        )}
      </div>
    </div>
  );
}
