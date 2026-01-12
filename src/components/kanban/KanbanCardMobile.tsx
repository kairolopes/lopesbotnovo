import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, CheckSquare, MessageCircle, GripVertical } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { KanbanCardWithRelations } from '@/hooks/useKanban';
import { KanbanCardDetailDialog } from './KanbanCardDetailDialog';

interface KanbanCardMobileProps {
  card: KanbanCardWithRelations;
}

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const priorityConfig = {
  baixa: { label: 'Baixa', className: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' },
  media: { label: 'Média', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' },
  alta: { label: 'Alta', className: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300' },
  urgente: { label: 'Urgente', className: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' },
};

export function KanbanCardMobile({ card }: KanbanCardMobileProps) {
  const [showDetail, setShowDetail] = useState(false);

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

  const completedItems = card.checklist_items?.filter(item => item.completed).length || 0;
  const totalItems = card.checklist_items?.length || 0;

  const isOverdue = card.due_date && new Date(card.due_date) < new Date();
  const priority = card.priority as keyof typeof priorityConfig;

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`
          bg-card rounded-lg border shadow-sm p-3
          ${isDragging ? 'opacity-50 shadow-lg ring-2 ring-primary' : ''}
          active:scale-[0.98] transition-transform touch-manipulation
        `}
        onClick={() => setShowDetail(true)}
      >
        <div className="flex items-start gap-2">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="flex-shrink-0 p-1 -ml-1 cursor-grab active:cursor-grabbing touch-none"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>

          {/* Card Content */}
          <div className="flex-1 min-w-0">
            {/* Title & Priority */}
            <div className="flex items-start justify-between gap-2 mb-1">
              <h4 className="font-medium text-sm text-foreground truncate">
                {card.patient?.full_name || card.title}
              </h4>
              {priority && priorityConfig[priority] && (
                <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 flex-shrink-0 ${priorityConfig[priority].className}`}>
                  {priorityConfig[priority].label}
                </Badge>
              )}
            </div>

            {/* Procedure */}
            {card.procedure?.name && (
              <p className="text-xs text-muted-foreground truncate mb-2">
                {card.procedure.name}
              </p>
            )}

            {/* Meta Row */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {/* Value */}
                {card.estimated_value && (
                  <span className="font-medium text-primary">
                    {formatCurrency(card.estimated_value)}
                  </span>
                )}

                {/* Due Date */}
                {card.due_date && (
                  <span className={`flex items-center gap-0.5 ${isOverdue ? 'text-destructive' : 'text-muted-foreground'}`}>
                    <Calendar className="h-3 w-3" />
                    {format(new Date(card.due_date), 'dd/MM', { locale: ptBR })}
                  </span>
                )}

                {/* Checklist */}
                {totalItems > 0 && (
                  <span className={`flex items-center gap-0.5 ${completedItems === totalItems ? 'text-green-600' : 'text-muted-foreground'}`}>
                    <CheckSquare className="h-3 w-3" />
                    {completedItems}/{totalItems}
                  </span>
                )}

                {/* Comments */}
                {card.comments_count > 0 && (
                  <span className="flex items-center gap-0.5 text-muted-foreground">
                    <MessageCircle className="h-3 w-3" />
                    {card.comments_count}
                  </span>
                )}
              </div>

              {/* Assigned User */}
              {card.assigned && (
                <Avatar className="h-5 w-5 flex-shrink-0">
                  <AvatarFallback className="text-[8px] bg-primary/10 text-primary">
                    {getInitials(card.assigned.full_name)}
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          </div>
        </div>
      </div>

      <KanbanCardDetailDialog
        card={card}
        open={showDetail}
        onOpenChange={setShowDetail}
      />
    </>
  );
}
