import { motion } from 'framer-motion';
import {
  Plus,
  MoreHorizontal,
  User,
  Calendar,
  DollarSign,
  MessageCircle,
  CheckSquare,
  Tag,
  Loader2,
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
import { useKanbanColumns, useKanbanStats, useMoveKanbanCard } from '@/hooks/useKanban';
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

export default function Kanban() {
  const { data: columns, isLoading } = useKanbanColumns();
  const { data: stats } = useKanbanStats();
  const moveMutation = useMoveKanbanCard();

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
          <Button className="gap-2 bg-primary hover:bg-primary-light">
            <Plus className="w-4 h-4" />
            Novo Card
          </Button>
        </div>
      </div>

      {/* Stats */}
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

      {/* Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {(columns || []).map((column) => (
            <div
              key={column.id}
              className="w-80 flex-shrink-0"
            >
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
              <div className="kanban-column space-y-3">
                {column.cards.map((card) => {
                  const checklistTotal = card.checklist_items?.length || 0;
                  const checklistDone = card.checklist_items?.filter(i => i.completed).length || 0;
                  const priority = card.priority || 'medium';

                  return (
                    <motion.div
                      key={card.id}
                      layoutId={card.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="kanban-card group"
                    >
                      {/* Card Header */}
                      <div className="flex items-start justify-between mb-2">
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
                            <DropdownMenuItem>Mover para...</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">
                              Arquivar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Value */}
                      {card.estimated_value && (
                        <div className="flex items-center gap-1.5 mb-3">
                          <DollarSign className="w-4 h-4 text-success" />
                          <span className="font-semibold text-success">
                            {formatCurrency(card.estimated_value)}
                          </span>
                        </div>
                      )}

                      {/* Meta */}
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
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
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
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
                    </motion.div>
                  );
                })}

                {column.cards.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-sm">
                    Nenhum card nesta coluna
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
