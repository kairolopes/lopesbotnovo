import { useState } from 'react';
import { motion, Reorder } from 'framer-motion';
import {
  Plus,
  MoreHorizontal,
  User,
  Calendar,
  DollarSign,
  MessageCircle,
  CheckSquare,
  Clock,
  Tag,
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

interface KanbanCard {
  id: string;
  patient: string;
  procedure: string;
  value: string;
  responsible: string;
  dueDate: string;
  checklist: { total: number; done: number };
  priority: 'low' | 'medium' | 'high';
  comments: number;
  avatar: string;
}

interface KanbanColumn {
  id: string;
  title: string;
  color: string;
  cards: KanbanCard[];
}

const initialColumns: KanbanColumn[] = [
  {
    id: 'new',
    title: 'Novo Lead',
    color: 'bg-info',
    cards: [
      {
        id: '1',
        patient: 'Maria Silva',
        procedure: 'Lipoescultura',
        value: 'R$ 15.000',
        responsible: 'Ana',
        dueDate: '10/01',
        checklist: { total: 5, done: 1 },
        priority: 'high',
        comments: 3,
        avatar: 'MS',
      },
      {
        id: '2',
        patient: 'Patricia Gomes',
        procedure: 'Mamoplastia',
        value: 'R$ 18.000',
        responsible: 'Carlos',
        dueDate: '12/01',
        checklist: { total: 3, done: 0 },
        priority: 'medium',
        comments: 1,
        avatar: 'PG',
      },
    ],
  },
  {
    id: 'evaluation',
    title: 'Avaliação Marcada',
    color: 'bg-accent',
    cards: [
      {
        id: '3',
        patient: 'Ana Costa',
        procedure: 'Abdominoplastia',
        value: 'R$ 22.000',
        responsible: 'Ana',
        dueDate: '08/01',
        checklist: { total: 4, done: 2 },
        priority: 'high',
        comments: 5,
        avatar: 'AC',
      },
    ],
  },
  {
    id: 'budget',
    title: 'Orçamento Enviado',
    color: 'bg-warning',
    cards: [
      {
        id: '4',
        patient: 'Carla Souza',
        procedure: 'Lipoescultura',
        value: 'R$ 16.500',
        responsible: 'Carlos',
        dueDate: '15/01',
        checklist: { total: 6, done: 4 },
        priority: 'medium',
        comments: 2,
        avatar: 'CS',
      },
      {
        id: '5',
        patient: 'Julia Ferreira',
        procedure: 'Mamoplastia',
        value: 'R$ 19.000',
        responsible: 'Ana',
        dueDate: '18/01',
        checklist: { total: 4, done: 3 },
        priority: 'low',
        comments: 0,
        avatar: 'JF',
      },
    ],
  },
  {
    id: 'closed',
    title: 'Fechado',
    color: 'bg-success',
    cards: [
      {
        id: '6',
        patient: 'Roberta Santos',
        procedure: 'Lipoescultura + Abdominoplastia',
        value: 'R$ 35.000',
        responsible: 'Carlos',
        dueDate: '20/01',
        checklist: { total: 8, done: 8 },
        priority: 'high',
        comments: 12,
        avatar: 'RS',
      },
    ],
  },
  {
    id: 'preop',
    title: 'Pré-operatório',
    color: 'bg-primary',
    cards: [],
  },
  {
    id: 'postop',
    title: 'Pós-operatório',
    color: 'bg-muted-foreground',
    cards: [],
  },
];

const priorityColors = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-warning/20 text-warning',
  high: 'bg-destructive/20 text-destructive',
};

export default function Kanban() {
  const [columns, setColumns] = useState(initialColumns);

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
            {columns.reduce((acc, col) => acc + col.cards.length, 0)} cards
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">Valor pipeline:</span>
          <span className="font-semibold text-success">R$ 125.500</span>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max">
          {columns.map((column) => (
            <div
              key={column.id}
              className="w-80 flex-shrink-0"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className={cn("w-3 h-3 rounded-full", column.color)} />
                  <h3 className="font-medium text-foreground">{column.title}</h3>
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
                {column.cards.map((card) => (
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
                            {card.avatar}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm text-foreground">
                            {card.patient}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {card.procedure}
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
                    <div className="flex items-center gap-1.5 mb-3">
                      <DollarSign className="w-4 h-4 text-success" />
                      <span className="font-semibold text-success">{card.value}</span>
                    </div>

                    {/* Meta */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {card.dueDate}
                        </div>
                        <div className="flex items-center gap-1">
                          <CheckSquare className="w-3.5 h-3.5" />
                          {card.checklist.done}/{card.checklist.total}
                        </div>
                        {card.comments > 0 && (
                          <div className="flex items-center gap-1">
                            <MessageCircle className="w-3.5 h-3.5" />
                            {card.comments}
                          </div>
                        )}
                      </div>
                      <Badge
                        variant="secondary"
                        className={cn("text-[10px] px-1.5 py-0", priorityColors[card.priority])}
                      >
                        {card.priority === 'high' ? 'Alta' : card.priority === 'medium' ? 'Média' : 'Baixa'}
                      </Badge>
                    </div>

                    {/* Responsible */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <User className="w-3.5 h-3.5" />
                        {card.responsible}
                      </div>
                      {card.checklist.done === card.checklist.total && (
                        <Badge className="bg-success/20 text-success text-[10px]">
                          Completo
                        </Badge>
                      )}
                    </div>
                  </motion.div>
                ))}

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
