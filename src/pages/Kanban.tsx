import { useState, useMemo } from 'react';
import {
  Plus,
  Loader2,
  Archive,
  Settings2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useKanbanColumns, useKanbanStats, useArchivedCards, KanbanColumnWithCards } from '@/hooks/useKanban';
import { useKanbanPresence } from '@/hooks/useKanbanPresence';
import { useAutomationScheduler } from '@/hooks/useAutomationScheduler';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';
import { KanbanCardFormDialog } from '@/components/kanban/KanbanCardFormDialog';
import { OnlineUsersIndicator } from '@/components/kanban/OnlineUsersIndicator';
import { KanbanFiltersComponent, KanbanFilters, filterCards } from '@/components/kanban/KanbanFilters';
import { ArchivedCardsPanel } from '@/components/kanban/ArchivedCardsPanel';
import { AutomationsPanel } from '@/components/kanban/AutomationsPanel';
import { ColumnManagerPanel } from '@/components/kanban/ColumnManagerPanel';

function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

const initialFilters: KanbanFilters = {
  search: '',
  assignedTo: null,
  priority: null,
  dueDateFrom: null,
  dueDateTo: null,
  sortField: null,
  sortDirection: 'asc',
};

export default function Kanban() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isColumnManagerOpen, setIsColumnManagerOpen] = useState(false);
  const [filters, setFilters] = useState<KanbanFilters>(initialFilters);
  const { data: columns, isLoading } = useKanbanColumns();
  const { data: stats } = useKanbanStats();
  const { data: archivedCards } = useArchivedCards();
  const { onlineUsers, currentUserId } = useKanbanPresence();
  
  // Enable automation scheduler for overdue and days-in-column checks
  useAutomationScheduler();

  // Filter columns based on active filters
  const filteredColumns = useMemo<KanbanColumnWithCards[]>(() => {
    if (!columns) return [];
    
    return columns.map((column) => ({
      ...column,
      cards: filterCards(column.cards, filters),
    }));
  }, [columns, filters]);

  // Calculate filtered stats
  const filteredStats = useMemo(() => {
    const totalCards = filteredColumns.reduce((acc, col) => acc + col.cards.length, 0);
    const pipelineValue = filteredColumns.reduce(
      (acc, col) => acc + col.cards.reduce((sum, card) => sum + (card.estimated_value || 0), 0),
      0
    );
    return { totalCards, pipelineValue };
  }, [filteredColumns]);

  const hasActiveFilters = filters.search || filters.assignedTo || filters.priority || 
    filters.dueDateFrom || filters.dueDateTo || filters.sortField;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Kanban
          </h1>
          <p className="text-muted-foreground mt-1">
            Pipeline de atendimento e vendas
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <OnlineUsersIndicator users={onlineUsers} currentUserId={currentUserId} />
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => setIsColumnManagerOpen(true)}
            title="Gerenciar Colunas"
          >
            <Settings2 className="w-4 h-4" />
          </Button>
          <AutomationsPanel />
          <ArchivedCardsPanel
            trigger={
              <Button variant="outline" className="gap-2">
                <Archive className="w-4 h-4" />
                <span className="hidden sm:inline">Arquivados</span>
                {(archivedCards?.length || 0) > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-muted">
                    {archivedCards?.length}
                  </span>
                )}
              </Button>
            }
          />
          <Button 
            className="gap-2 bg-primary hover:bg-primary-light"
            onClick={() => setIsFormOpen(true)}
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Novo Card</span>
          </Button>
        </div>
      </div>

      {/* Filters */}
      <KanbanFiltersComponent filters={filters} onFiltersChange={setFilters} />

      {/* Stats */}
      <div className="flex items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">
            {hasActiveFilters ? 'Filtrados:' : 'Total:'}
          </span>
          <span className="font-semibold text-foreground">
            {hasActiveFilters ? filteredStats.totalCards : stats?.totalCards || 0} cards
          </span>
          {hasActiveFilters && stats && (
            <span className="text-muted-foreground">
              / {stats.totalCards} total
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Valor pipeline:</span>
          <span className="font-semibold text-success">
            {formatCurrency(hasActiveFilters ? filteredStats.pipelineValue : stats?.pipelineValue || 0)}
          </span>
        </div>
      </div>

      {/* Kanban Board */}
      <KanbanBoard columns={filteredColumns} />

      {/* Form Dialog */}
      <KanbanCardFormDialog 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
      />

      {/* Column Manager */}
      <ColumnManagerPanel
        open={isColumnManagerOpen}
        onOpenChange={setIsColumnManagerOpen}
      />
    </div>
  );
}
