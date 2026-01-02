import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { KanbanColumnWithCards } from '@/hooks/useKanban';
import { KanbanCard } from './KanbanCard';

interface KanbanColumnProps {
  column: KanbanColumnWithCards;
}

export function KanbanColumn({ column }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <div className="w-80 flex-shrink-0">
      {/* Column Header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: column.color || '#3b82f6' }}
          />
          <h3 className="font-medium text-foreground">{column.name}</h3>
          <Badge variant="secondary" className="text-xs">
            {column.cards.length}
          </Badge>
        </div>
        <Button variant="ghost" size="icon" className="h-7 w-7">
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Cards Container */}
      <div
        ref={setNodeRef}
        className={cn(
          "kanban-column space-y-3 min-h-[200px] transition-colors",
          isOver && "bg-primary/5 ring-2 ring-primary/20 ring-dashed rounded-lg"
        )}
      >
        <SortableContext
          items={column.cards.map(c => c.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.cards.map((card) => (
            <KanbanCard key={card.id} card={card} />
          ))}
        </SortableContext>

        {column.cards.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-sm">
            Arraste cards para cá
          </div>
        )}
      </div>
    </div>
  );
}
