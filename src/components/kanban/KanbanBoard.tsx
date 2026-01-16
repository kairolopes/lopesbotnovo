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
} from '@dnd-kit/core';
import { KanbanColumnWithCards, KanbanCardWithRelations, useMoveKanbanCard } from '@/hooks/useKanban';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';
import { KanbanBoardMobile } from './KanbanBoardMobile';
import { checkAndExecuteAutomations } from '@/services/kanbanAutomationService';
import { useDeviceType } from '@/hooks/useDeviceType';
import { useProfiles } from '@/hooks/useKanbanComments';
import { useAuth } from '@/hooks/useAuth';

interface KanbanBoardProps {
  columns: KanbanColumnWithCards[];
}

export function KanbanBoard({ columns }: KanbanBoardProps) {
  const [activeCard, setActiveCard] = useState<KanbanCardWithRelations | null>(null);
  const moveMutation = useMoveKanbanCard();
  const deviceType = useDeviceType();
  const { data: profiles } = useProfiles();
  const { user } = useAuth();

  // Use mobile layout for mobile and tablet-portrait
  const useMobileLayout = deviceType === 'mobile' || deviceType === 'tablet-portrait';

  // Render mobile/tablet-portrait version
  if (useMobileLayout) {
    return (
      <KanbanBoardMobile 
        columns={columns} 
        profiles={profiles || []}
        currentUserId={user?.id}
      />
    );
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const findCard = useCallback((id: string): KanbanCardWithRelations | null => {
    for (const column of columns) {
      const card = column.cards.find(c => c.id === id);
      if (card) return card;
    }
    return null;
  }, [columns]);

  const findColumnByCardId = useCallback((cardId: string): string | null => {
    for (const column of columns) {
      if (column.cards.some(c => c.id === cardId)) {
        return column.id;
      }
    }
    return null;
  }, [columns]);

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
    const targetColumn = columns.find(col => col.id === overId);
    const targetColumnId = targetColumn 
      ? targetColumn.id 
      : findColumnByCardId(overId);

    if (!targetColumnId) return;

    const sourceColumnId = findColumnByCardId(activeId);
    
    if (sourceColumnId === targetColumnId && activeId === overId) return;

    // Calculate new position
    const targetColumnCards = columns.find(c => c.id === targetColumnId)?.cards || [];
    let newPosition = 0;

    if (targetColumn) {
      // Dropped on column itself - add to end
      newPosition = targetColumnCards.length;
    } else {
      // Dropped on another card - insert at that position
      const overIndex = targetColumnCards.findIndex(c => c.id === overId);
      newPosition = overIndex >= 0 ? overIndex : targetColumnCards.length;
    }

    moveMutation.mutate({
      cardId: activeId,
      columnId: targetColumnId,
      position: newPosition,
    }, {
      onSuccess: () => {
        // Trigger card_moved_to_column automation
        if (sourceColumnId !== targetColumnId) {
          checkAndExecuteAutomations({
            trigger_type: 'card_moved_to_column',
            card_id: activeId,
            column_id: targetColumnId,
            from_column_id: sourceColumnId,
          });
        }
      }
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {columns.map((column) => (
            <KanbanColumn key={column.id} column={column} />
          ))}
        </div>
      </div>

      <DragOverlay>
        {activeCard ? (
          <div className="rotate-3 opacity-90">
            <KanbanCard card={activeCard} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
