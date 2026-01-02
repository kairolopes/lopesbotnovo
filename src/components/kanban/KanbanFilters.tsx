import { useState } from 'react';
import { Search, X, Filter, Calendar, User, Flag } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { useProfiles } from '@/hooks/useKanbanComments';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export interface KanbanFilters {
  search: string;
  assignedTo: string | null;
  priority: string | null;
  dueDateFrom: Date | null;
  dueDateTo: Date | null;
}

interface KanbanFiltersProps {
  filters: KanbanFilters;
  onFiltersChange: (filters: KanbanFilters) => void;
}

const PRIORITY_OPTIONS = [
  { value: 'high', label: 'Alta', color: 'bg-destructive' },
  { value: 'medium', label: 'Média', color: 'bg-warning' },
  { value: 'low', label: 'Baixa', color: 'bg-success' },
];

export function KanbanFiltersComponent({ filters, onFiltersChange }: KanbanFiltersProps) {
  const { data: profiles } = useProfiles();
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const activeFiltersCount = [
    filters.assignedTo,
    filters.priority,
    filters.dueDateFrom,
    filters.dueDateTo,
  ].filter(Boolean).length;

  const updateFilter = <K extends keyof KanbanFilters>(key: K, value: KanbanFilters[K]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({
      search: '',
      assignedTo: null,
      priority: null,
      dueDateFrom: null,
      dueDateTo: null,
    });
  };

  const clearFilter = (key: keyof KanbanFilters) => {
    onFiltersChange({ ...filters, [key]: key === 'search' ? '' : null });
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* Search Input */}
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar cards..."
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
          className="pl-9 pr-9"
        />
        {filters.search && (
          <button
            onClick={() => clearFilter('search')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filter Popover */}
      <Popover open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="gap-2">
            <Filter className="w-4 h-4" />
            Filtros
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 flex items-center justify-center">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="end">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Filtros</h4>
              {activeFiltersCount > 0 && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Limpar todos
                </Button>
              )}
            </div>

            {/* Assigned To Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="w-4 h-4" />
                Responsável
              </label>
              <Select
                value={filters.assignedTo || ''}
                onValueChange={(value) => updateFilter('assignedTo', value || null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todos</SelectItem>
                  {profiles?.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Priority Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Flag className="w-4 h-4" />
                Prioridade
              </label>
              <Select
                value={filters.priority || ''}
                onValueChange={(value) => updateFilter('priority', value || null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas</SelectItem>
                  {PRIORITY_OPTIONS.map((priority) => (
                    <SelectItem key={priority.value} value={priority.value}>
                      <div className="flex items-center gap-2">
                        <span className={cn('w-2 h-2 rounded-full', priority.color)} />
                        {priority.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Due Date Range Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Data de vencimento
              </label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 justify-start text-left font-normal">
                      {filters.dueDateFrom ? format(filters.dueDateFrom, 'dd/MM/yy') : 'De'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={filters.dueDateFrom || undefined}
                      onSelect={(date) => updateFilter('dueDateFrom', date || null)}
                      locale={ptBR}
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="flex-1 justify-start text-left font-normal">
                      {filters.dueDateTo ? format(filters.dueDateTo, 'dd/MM/yy') : 'Até'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={filters.dueDateTo || undefined}
                      onSelect={(date) => updateFilter('dueDateTo', date || null)}
                      locale={ptBR}
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Active Filter Tags */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.assignedTo && (
            <Badge variant="secondary" className="gap-1">
              {profiles?.find((p) => p.id === filters.assignedTo)?.full_name}
              <button onClick={() => clearFilter('assignedTo')}>
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.priority && (
            <Badge variant="secondary" className="gap-1">
              {PRIORITY_OPTIONS.find((p) => p.value === filters.priority)?.label}
              <button onClick={() => clearFilter('priority')}>
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {(filters.dueDateFrom || filters.dueDateTo) && (
            <Badge variant="secondary" className="gap-1">
              {filters.dueDateFrom && format(filters.dueDateFrom, 'dd/MM')}
              {filters.dueDateFrom && filters.dueDateTo && ' - '}
              {filters.dueDateTo && format(filters.dueDateTo, 'dd/MM')}
              <button onClick={() => {
                onFiltersChange({ ...filters, dueDateFrom: null, dueDateTo: null });
              }}>
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}

export function filterCards<T extends {
  title: string;
  description?: string | null;
  assigned_to?: string | null;
  priority?: string | null;
  due_date?: string | null;
  patient?: { full_name: string } | null;
}>(cards: T[], filters: KanbanFilters): T[] {
  return cards.filter((card) => {
    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesTitle = card.title.toLowerCase().includes(searchLower);
      const matchesDescription = card.description?.toLowerCase().includes(searchLower);
      const matchesPatient = card.patient?.full_name.toLowerCase().includes(searchLower);
      
      if (!matchesTitle && !matchesDescription && !matchesPatient) {
        return false;
      }
    }

    // Assigned to filter
    if (filters.assignedTo && card.assigned_to !== filters.assignedTo) {
      return false;
    }

    // Priority filter
    if (filters.priority && card.priority !== filters.priority) {
      return false;
    }

    // Due date range filter
    if (filters.dueDateFrom || filters.dueDateTo) {
      if (!card.due_date) return false;
      
      const cardDate = new Date(card.due_date);
      
      if (filters.dueDateFrom && cardDate < filters.dueDateFrom) {
        return false;
      }
      
      if (filters.dueDateTo) {
        const endOfDay = new Date(filters.dueDateTo);
        endOfDay.setHours(23, 59, 59, 999);
        if (cardDate > endOfDay) {
          return false;
        }
      }
    }

    return true;
  });
}
