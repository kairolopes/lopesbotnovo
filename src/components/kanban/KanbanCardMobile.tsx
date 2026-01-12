import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { Calendar, CheckSquare, MessageCircle, GripVertical, Archive, ArrowRight, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { KanbanCardWithRelations, useArchiveKanbanCard, useUpdateKanbanCard, useMoveKanbanCard } from '@/hooks/useKanban';
import { KanbanCardDetailDialog } from './KanbanCardDetailDialog';
import { toast } from 'sonner';

interface KanbanCardMobileProps {
  card: KanbanCardWithRelations;
  nextColumnId?: string | null;
  nextColumnName?: string | null;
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

const priorityOrder = ['baixa', 'media', 'alta', 'urgente'] as const;

const SWIPE_THRESHOLD = 80;
const SWIPE_THRESHOLD_LARGE = 150; // For moving to next column (longer swipe)

export function KanbanCardMobile({ card, nextColumnId, nextColumnName }: KanbanCardMobileProps) {
  const [showDetail, setShowDetail] = useState(false);
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  
  const archiveMutation = useArchiveKanbanCard();
  const updateMutation = useUpdateKanbanCard();
  const moveMutation = useMoveKanbanCard();

  const x = useMotionValue(0);
  
  // Transform for background actions visibility
  const leftActionOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1]);
  const leftActionLargeOpacity = useTransform(x, [SWIPE_THRESHOLD, SWIPE_THRESHOLD_LARGE], [0, 1]);
  const rightActionOpacity = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0]);
  const leftActionScale = useTransform(x, [0, SWIPE_THRESHOLD], [0.5, 1]);
  const rightActionScale = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0.5]);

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

  const handleArchive = () => {
    setIsAnimatingOut(true);
    archiveMutation.mutate(
      { cardId: card.id, archive: true },
      {
        onSuccess: () => {
          // Toast is handled by the hook
        },
        onError: () => {
          setIsAnimatingOut(false);
        },
      }
    );
  };

  const handleIncreasePriority = () => {
    const currentIndex = priorityOrder.indexOf(priority || 'baixa');
    const nextPriority = priorityOrder[Math.min(currentIndex + 1, priorityOrder.length - 1)];
    
    if (nextPriority === priority) {
      toast.info('Já está na prioridade máxima');
      return;
    }

    updateMutation.mutate(
      { id: card.id, priority: nextPriority },
      {
        onSuccess: () => {
          toast.success(`Prioridade alterada para ${priorityConfig[nextPriority].label}`);
        },
      }
    );
  };

  const handleMoveToNextColumn = () => {
    if (!nextColumnId) {
      toast.info('Este card já está na última coluna');
      return;
    }

    setIsAnimatingOut(true);
    moveMutation.mutate(
      { cardId: card.id, columnId: nextColumnId, position: 0 },
      {
        onSuccess: () => {
          toast.success(`Card movido para ${nextColumnName || 'próxima coluna'}`);
        },
        onError: () => {
          setIsAnimatingOut(false);
        },
      }
    );
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    
    if (offset > SWIPE_THRESHOLD_LARGE && nextColumnId) {
      // Long swipe right - Move to next column
      handleMoveToNextColumn();
    } else if (offset > SWIPE_THRESHOLD) {
      // Short swipe right - Increase priority
      handleIncreasePriority();
    } else if (offset < -SWIPE_THRESHOLD) {
      // Swipe left - Archive
      handleArchive();
    }
  };

  if (isAnimatingOut) {
    return (
      <motion.div
        initial={{ opacity: 1, height: 'auto' }}
        animate={{ opacity: 0, height: 0, marginBottom: 0 }}
        transition={{ duration: 0.3 }}
        className="overflow-hidden"
      />
    );
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`relative ${isDragging ? 'opacity-50' : ''}`}
      >
        {/* Background Actions */}
        <div className="absolute inset-0 flex items-stretch rounded-lg overflow-hidden">
          {/* Left Action - Increase Priority (Orange) / Move to Next Column (Blue) */}
          <div className="flex-1 relative">
            {/* Priority action (short swipe) */}
            <motion.div
              style={{ opacity: leftActionOpacity, scale: leftActionScale }}
              className="absolute inset-0 bg-gradient-to-r from-orange-500 to-orange-400 flex items-center justify-start pl-4"
            >
              <div className="flex items-center gap-2 text-white">
                <AlertTriangle className="h-5 w-5" />
                <span className="text-sm font-medium">Prioridade</span>
              </div>
            </motion.div>

            {/* Move to next column (long swipe) */}
            {nextColumnId && (
              <motion.div
                style={{ opacity: leftActionLargeOpacity }}
                className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-500 flex items-center justify-start pl-4"
              >
                <div className="flex items-center gap-2 text-white">
                  <ArrowRight className="h-5 w-5" />
                  <span className="text-sm font-medium">Mover → {nextColumnName}</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Right Action - Archive (Red) */}
          <motion.div
            style={{ opacity: rightActionOpacity, scale: rightActionScale }}
            className="flex-1 bg-gradient-to-l from-red-500 to-red-400 flex items-center justify-end pr-4"
          >
            <div className="flex items-center gap-2 text-white">
              <span className="text-sm font-medium">Arquivar</span>
              <Archive className="h-5 w-5" />
            </div>
          </motion.div>
        </div>

        {/* Swipeable Card */}
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.1}
          onDragEnd={handleDragEnd}
          style={{ x }}
          whileTap={{ cursor: 'grabbing' }}
          className={`
            relative bg-card rounded-lg border shadow-sm p-3
            touch-pan-y
          `}
          onClick={() => setShowDetail(true)}
        >
          <div className="flex items-start gap-2">
            {/* Drag Handle for DnD */}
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
                  {(card.comments_count ?? 0) > 0 && (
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

            {/* Swipe Hint - show next column indicator if available */}
            <div className="flex-shrink-0 flex items-center">
              {nextColumnId ? (
                <ArrowRight className="h-4 w-4 text-muted-foreground/30" />
              ) : (
                <div className="h-4 w-4" />
              )}
            </div>
          </div>
        </motion.div>
      </div>

      <KanbanCardDetailDialog
        card={card}
        open={showDetail}
        onOpenChange={setShowDetail}
      />
    </>
  );
}
