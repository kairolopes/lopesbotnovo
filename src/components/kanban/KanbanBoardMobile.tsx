import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselApi,
} from '@/components/ui/carousel';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { Layers, LayoutGrid, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { KanbanColumnWithCards, KanbanCardWithRelations, useMoveKanbanCard } from '@/hooks/useKanban';
import { KanbanColumnMobile } from './KanbanColumnMobile';
import { KanbanCardMobile } from './KanbanCardMobile';
import { KanbanCardFormDialog } from './KanbanCardFormDialog';
import { KanbanMobileFilters } from './KanbanMobileFilters';
import { checkAndExecuteAutomations } from '@/services/kanbanAutomationService';
import { motion, AnimatePresence } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface Profile {
  id: string;
  full_name: string;
  avatar_url?: string | null;
}

interface KanbanBoardMobileProps {
  columns: KanbanColumnWithCards[];
  profiles?: Profile[];
  currentUserId?: string;
}

type ViewMode = 'swipe' | 'accordion';

export function KanbanBoardMobile({ columns, profiles = [], currentUserId }: KanbanBoardMobileProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('swipe');
  const [activeCard, setActiveCard] = useState<KanbanCardWithRelations | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [showNewCardDialog, setShowNewCardDialog] = useState(false);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string | null>(null);
  const [assignedToFilter, setAssignedToFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState('position');
  
  const moveMutation = useMoveKanbanCard();
  const queryClient = useQueryClient();

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
    toast.success('Dados atualizados');
  }, [queryClient]);

  // Filter and sort cards
  const filteredColumns = useMemo(() => {
    return columns.map(column => {
      let cards = [...column.cards];
      
      // Filter by search
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        cards = cards.filter(card => 
          card.title.toLowerCase().includes(term) ||
          card.description?.toLowerCase().includes(term) ||
          card.patient?.full_name?.toLowerCase().includes(term)
        );
      }
      
      // Filter by priority
      if (priorityFilter) {
        cards = cards.filter(card => card.priority === priorityFilter);
      }
      
      // Filter by assigned to
      if (assignedToFilter) {
        cards = cards.filter(card => card.assigned_to === assignedToFilter);
      }
      
      // Sort cards
      if (sortBy !== 'position') {
        cards.sort((a, b) => {
          switch (sortBy) {
            case 'due_date':
              if (!a.due_date) return 1;
              if (!b.due_date) return -1;
              return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
            case 'estimated_value':
              return (b.estimated_value || 0) - (a.estimated_value || 0);
            case 'created_at':
              return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            default:
              return 0;
          }
        });
      }
      
      return { ...column, cards };
    });
  }, [columns, searchTerm, priorityFilter, assignedToFilter, sortBy]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    })
  );

  // Update current index when carousel changes
  useEffect(() => {
    if (!carouselApi) return;

    const onSelect = () => {
      setCurrentIndex(carouselApi.selectedScrollSnap());
    };

    carouselApi.on('select', onSelect);
    return () => {
      carouselApi.off('select', onSelect);
    };
  }, [carouselApi]);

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
    const card = findCard(event.active.id as string);
    if (card) setActiveCard(card);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCard(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const targetColumn = columns.find(col => col.id === overId);
    const targetColumnId = targetColumn ? targetColumn.id : findColumnByCardId(overId);

    if (!targetColumnId) return;

    const sourceColumnId = findColumnByCardId(activeId);
    if (sourceColumnId === targetColumnId && activeId === overId) return;

    const targetColumnCards = columns.find(c => c.id === targetColumnId)?.cards || [];
    let newPosition = 0;

    if (targetColumn) {
      newPosition = targetColumnCards.length;
    } else {
      const overIndex = targetColumnCards.findIndex(c => c.id === overId);
      newPosition = overIndex >= 0 ? overIndex : targetColumnCards.length;
    }

    moveMutation.mutate({
      cardId: activeId,
      columnId: targetColumnId,
      position: newPosition,
    }, {
      onSuccess: () => {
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

  const goToColumn = (index: number) => {
    carouselApi?.scrollTo(index);
  };

  const currentColumn = filteredColumns[currentIndex];
  const currentColumnOriginal = columns[currentIndex];

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex flex-col h-[calc(100vh-12rem)] relative">
          {/* View Mode Toggle */}
          <div className="flex items-center justify-center gap-1 mb-2 px-2">
            <Button
              variant={viewMode === 'swipe' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => setViewMode('swipe')}
            >
              <LayoutGrid className="h-3.5 w-3.5 mr-1.5" />
              Swipe
            </Button>
            <Button
              variant={viewMode === 'accordion' ? 'default' : 'ghost'}
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => setViewMode('accordion')}
            >
              <Layers className="h-3.5 w-3.5 mr-1.5" />
              Accordion
            </Button>
          </div>

          {/* Quick Filters */}
          <KanbanMobileFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            priorityFilter={priorityFilter}
            onPriorityChange={setPriorityFilter}
            assignedToFilter={assignedToFilter}
            onAssignedToChange={setAssignedToFilter}
            profiles={profiles}
            currentUserId={currentUserId}
            sortBy={sortBy}
            onSortChange={setSortBy}
          />

          {viewMode === 'swipe' ? (
            <>
              {/* Column Header with Navigation */}
              <div className="flex items-center justify-between px-2 mb-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => goToColumn(currentIndex - 1)}
                  disabled={currentIndex === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: currentColumnOriginal?.color || '#6b7280' }}
                  />
                  <span className="font-medium text-sm">{currentColumnOriginal?.name}</span>
                  <Badge variant="secondary" className="text-xs">
                    {currentColumn?.cards.length || 0}
                  </Badge>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => goToColumn(currentIndex + 1)}
                  disabled={currentIndex === filteredColumns.length - 1}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Carousel with Pull to Refresh */}
              <PullToRefresh 
                onRefresh={handleRefresh} 
                className="flex-1 overflow-hidden"
                disabled={!!activeCard}
              >
                <Carousel
                  setApi={setCarouselApi}
                  className="h-full"
                  opts={{
                    align: 'start',
                    containScroll: 'trimSnaps',
                  }}
                >
                  <CarouselContent className="h-full -ml-2">
                    {filteredColumns.map((column, index) => {
                      const nextColumn = filteredColumns[index + 1] || null;
                      return (
                        <CarouselItem key={column.id} className="h-full pl-2">
                          <KanbanColumnMobile 
                            column={column} 
                            nextColumnId={nextColumn?.id || null}
                            nextColumnName={nextColumn?.name || null}
                          />
                        </CarouselItem>
                      );
                    })}
                  </CarouselContent>
                </Carousel>
              </PullToRefresh>

              {/* Dot Indicators */}
              <div className="flex items-center justify-center gap-1.5 py-2">
                {filteredColumns.map((column, index) => (
                  <button
                    key={column.id}
                    onClick={() => goToColumn(index)}
                    className={`
                      transition-all duration-200 rounded-full
                      ${index === currentIndex 
                        ? 'w-6 h-2' 
                        : 'w-2 h-2 opacity-50 hover:opacity-75'
                      }
                    `}
                    style={{ backgroundColor: columns[index]?.color || '#6b7280' }}
                    aria-label={`Ir para ${columns[index]?.name}`}
                  />
                ))}
              </div>
            </>
          ) : (
            /* Accordion View with Pull to Refresh */
            <PullToRefresh 
              onRefresh={handleRefresh} 
              className="flex-1 overflow-auto px-2 pb-20"
              disabled={!!activeCard}
            >
              <Accordion type="single" collapsible defaultValue={filteredColumns[0]?.id} className="space-y-2">
                {filteredColumns.map((column, index) => {
                  const nextColumn = filteredColumns[index + 1] || null;
                  const originalColumn = columns[index];
                  return (
                    <AccordionItem
                      key={column.id}
                      value={column.id}
                      className="border rounded-lg overflow-hidden"
                    >
                      <AccordionTrigger className="px-3 py-2 hover:no-underline hover:bg-muted/50">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: originalColumn?.color || '#6b7280' }}
                          />
                          <span className="font-medium text-sm">{originalColumn?.name}</span>
                          <Badge variant="secondary" className="text-xs ml-auto mr-2">
                            {column.cards.length}
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-2 pb-2">
                        <KanbanColumnMobile 
                          column={column} 
                          nextColumnId={nextColumn?.id || null}
                          nextColumnName={nextColumn?.name || null}
                        />
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </PullToRefresh>
          )}

          {/* Floating Action Button */}
          <AnimatePresence>
            {!activeCard && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="fixed bottom-6 right-6 z-50"
              >
                <Button
                  size="lg"
                  onClick={() => setShowNewCardDialog(true)}
                  className="h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-shadow"
                  style={{ 
                    backgroundColor: currentColumn?.color || 'hsl(var(--primary))',
                  }}
                >
                  <Plus className="h-6 w-6" />
                  <span className="sr-only">Novo Card</span>
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DragOverlay>
          {activeCard ? (
            <div className="rotate-2 opacity-90 w-[calc(100vw-2rem)]">
              <KanbanCardMobile card={activeCard} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* New Card Dialog */}
      <KanbanCardFormDialog
        open={showNewCardDialog}
        onOpenChange={setShowNewCardDialog}
        defaultColumnId={currentColumn?.id}
      />
    </>
  );
}
