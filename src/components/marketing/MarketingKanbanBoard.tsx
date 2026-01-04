import { useState, useCallback } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'framer-motion';
import { MessageSquare, Clock, GripVertical, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  MarketingCard,
  MarketingColumnWithCards,
  useMoveMarketingCard,
} from '@/hooks/useMarketingKanban';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';

interface MarketingKanbanBoardProps {
  columns: MarketingColumnWithCards[];
  onCardClick?: (card: MarketingCard) => void;
}

interface SortableCardProps {
  card: MarketingCard;
  onCardClick?: (card: MarketingCard) => void;
}

function SortableCard({ card, onCardClick }: SortableCardProps) {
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

  const handleClick = (e: React.MouseEvent) => {
    // Only trigger click if not dragging
    if (!isDragging && onCardClick) {
      onCardClick(card);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "p-3 bg-card rounded-lg border border-border/50 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow",
        isDragging && "opacity-50 shadow-lg ring-2 ring-primary"
      )}
      onClick={handleClick}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start gap-2">
        <GripVertical className="w-4 h-4 text-muted-foreground/50 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{card.title}</p>
          {card.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {card.description}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {card.priority && (
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  card.priority === 'alta' && "border-destructive/50 text-destructive",
                  card.priority === 'media' && "border-warning/50 text-warning",
                  card.priority === 'baixa' && "border-muted-foreground/50 text-muted-foreground"
                )}
              >
                {card.priority}
              </Badge>
            )}
            {card.engagement_score !== null && (
              <Badge variant="outline" className="text-xs gap-1">
                <MessageSquare className="w-3 h-3" />
                {card.engagement_score}%
              </Badge>
            )}
            {card.response_time_avg !== null && (
              <Badge variant="outline" className="text-xs gap-1">
                <Clock className="w-3 h-3" />
                {card.response_time_avg}min
              </Badge>
            )}
          </div>
          {card.assigned_user && (
            <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
              <User className="w-3 h-3" />
              <span className="truncate">{card.assigned_user.full_name}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DroppableColumn({
  column,
  children,
}: {
  column: MarketingColumnWithCards;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useSortable({
    id: column.id,
    data: { type: 'column' },
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex-shrink-0 w-72 bg-secondary/30 rounded-xl p-3 transition-colors",
        isOver && "bg-primary/10 ring-2 ring-primary/30"
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: column.color || '#3b82f6' }}
          />
          <h3 className="font-medium text-sm">{column.name}</h3>
        </div>
        <Badge variant="secondary" className="text-xs">
          {column.cards.length}
        </Badge>
      </div>
      <ScrollArea className="h-[400px]">
        <div className="space-y-2 min-h-[50px]">{children}</div>
      </ScrollArea>
    </div>
  );
}

function DragOverlayCard({ card }: { card: MarketingCard }) {
  return (
    <div className="p-3 bg-card rounded-lg border-2 border-primary shadow-xl cursor-grabbing w-[280px]">
      <div className="flex items-start gap-2">
        <GripVertical className="w-4 h-4 text-muted-foreground/50 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm">{card.title}</p>
          {card.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {card.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function MarketingKanbanBoard({ columns, onCardClick }: MarketingKanbanBoardProps) {
  const [activeCard, setActiveCard] = useState<MarketingCard | null>(null);
  const moveMutation = useMoveMarketingCard();
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const findCard = useCallback(
    (id: string): MarketingCard | null => {
      for (const column of columns) {
        const card = column.cards.find((c) => c.id === id);
        if (card) return card;
      }
      return null;
    },
    [columns]
  );

  const findColumnByCardId = useCallback(
    (cardId: string): string | null => {
      for (const column of columns) {
        if (column.cards.some((c) => c.id === cardId)) {
          return column.id;
        }
      }
      return null;
    },
    [columns]
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const card = findCard(active.id as string);
    if (card) {
      setActiveCard(card);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Check if dropped on a column or a card
    const targetColumn = columns.find((col) => col.id === overId);
    const targetColumnId = targetColumn
      ? targetColumn.id
      : findColumnByCardId(overId);

    if (!targetColumnId) return;

    const sourceColumnId = findColumnByCardId(activeId);

    if (sourceColumnId === targetColumnId && activeId === overId) return;

    // Calculate new position
    const targetColumnCards =
      columns.find((c) => c.id === targetColumnId)?.cards || [];
    let newPosition = 0;

    if (targetColumn) {
      // Dropped directly on column - add to end
      newPosition = targetColumnCards.length;
    } else {
      // Dropped on a card - insert at card's position
      const overCardIndex = targetColumnCards.findIndex((c) => c.id === overId);
      newPosition = overCardIndex >= 0 ? overCardIndex : targetColumnCards.length;
    }

    // Optimistic update
    queryClient.setQueryData(
      ['marketing-columns'],
      (oldData: MarketingColumnWithCards[] | undefined) => {
        if (!oldData) return oldData;

        const newColumns = oldData.map((col) => ({
          ...col,
          cards: col.cards.filter((c) => c.id !== activeId),
        }));

        const movedCard = findCard(activeId);
        if (movedCard) {
          const targetCol = newColumns.find((c) => c.id === targetColumnId);
          if (targetCol) {
            const updatedCard = { ...movedCard, column_id: targetColumnId };
            targetCol.cards.splice(newPosition, 0, updatedCard);
            targetCol.cards = targetCol.cards.map((c, i) => ({
              ...c,
              position: i,
            }));
          }
        }

        return newColumns;
      }
    );

    moveMutation.mutate(
      { cardId: activeId, columnId: targetColumnId, position: newPosition },
      {
        onError: () => {
          queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
        },
      }
    );
  };

  const allCardIds = columns.flatMap((col) => col.cards.map((c) => c.id));
  const allIds = [...columns.map((c) => c.id), ...allCardIds];

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={allIds} strategy={verticalListSortingStrategy}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {columns.map((column) => (
            <DroppableColumn key={column.id} column={column}>
              <SortableContext
                items={column.cards.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {column.cards.map((card) => (
                  <SortableCard key={card.id} card={card} onCardClick={onCardClick} />
                ))}
                {column.cards.length === 0 && (
                  <p className="text-center text-muted-foreground text-sm py-4">
                    Arraste cards aqui
                  </p>
                )}
              </SortableContext>
            </DroppableColumn>
          ))}
        </div>
      </SortableContext>

      <DragOverlay>
        {activeCard ? <DragOverlayCard card={activeCard} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
