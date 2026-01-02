import { useState } from 'react';
import {
  Plus,
  Tag,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useKanbanColumns, useKanbanStats } from '@/hooks/useKanban';
import { useKanbanPresence } from '@/hooks/useKanbanPresence';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';
import { KanbanCardFormDialog } from '@/components/kanban/KanbanCardFormDialog';
import { OnlineUsersIndicator } from '@/components/kanban/OnlineUsersIndicator';

function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

export default function Kanban() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const { data: columns, isLoading } = useKanbanColumns();
  const { data: stats } = useKanbanStats();
  const { onlineUsers, currentUserId } = useKanbanPresence();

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
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <Tag className="w-4 h-4" />
            Filtros
          </Button>
          <Button 
            className="gap-2 bg-primary hover:bg-primary-light"
            onClick={() => setIsFormOpen(true)}
          >
            <Plus className="w-4 h-4" />
            Novo Card
          </Button>
        </div>
      </div>

      {/* Stats and Online Users */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Total:</span>
            <span className="font-semibold text-foreground">
              {stats?.totalCards || 0} cards
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Valor pipeline:</span>
            <span className="font-semibold text-success">
              {formatCurrency(stats?.pipelineValue || 0)}
            </span>
          </div>
        </div>
        
        <OnlineUsersIndicator users={onlineUsers} currentUserId={currentUserId} />
      </div>

      {/* Kanban Board */}
      <KanbanBoard columns={columns || []} />

      {/* Form Dialog */}
      <KanbanCardFormDialog 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen} 
      />
    </div>
  );
}
