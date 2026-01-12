import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { KanbanColumnWithCards } from '@/hooks/useKanban';
import { KanbanCardMobile } from './KanbanCardMobile';
import { ScrollArea } from '@/components/ui/scroll-area';

interface KanbanColumnMobileProps {
  column: KanbanColumnWithCards;
  isActive?: boolean;
  nextColumnId?: string | null;
  nextColumnName?: string | null;
}

export function KanbanColumnMobile({ column, isActive = true, nextColumnId, nextColumnName }: KanbanColumnMobileProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        flex flex-col h-full w-full
        ${isOver ? 'bg-primary/5 rounded-lg' : ''}
        transition-colors duration-200
      `}
    >
      {/* Cards Container */}
      <ScrollArea className="flex-1 px-1">
        <SortableContext
          items={column.cards.map(c => c.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2 pb-4">
            {column.cards.map((card) => (
              <KanbanCardMobile 
                key={card.id} 
                card={card} 
                nextColumnId={nextColumnId}
                nextColumnName={nextColumnName}
              />
            ))}

            {column.cards.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="text-muted-foreground text-sm">
                  Nenhum card nesta coluna
                </div>
                <div className="text-muted-foreground/50 text-xs mt-1">
                  Arraste cards para cá
                </div>
              </div>
            )}
          </div>
        </SortableContext>
      </ScrollArea>

      {/* Drop Zone Indicator */}
      {isOver && (
        <div className="mx-2 mb-2 p-3 border-2 border-dashed border-primary/50 rounded-lg bg-primary/5 text-center">
          <span className="text-xs text-primary font-medium">
            Solte aqui
          </span>
        </div>
      )}
    </div>
  );
}
