import { useState } from 'react';
import { Search, SlidersHorizontal, X, User, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface Profile {
  id: string;
  full_name: string;
  avatar_url?: string | null;
}

interface KanbanMobileFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  priorityFilter: string | null;
  onPriorityChange: (value: string | null) => void;
  assignedToFilter: string | null;
  onAssignedToChange: (value: string | null) => void;
  profiles: Profile[];
  currentUserId?: string;
  sortBy: string;
  onSortChange: (value: string) => void;
}

const PRIORITY_OPTIONS = [
  { value: null, label: 'Todas', color: 'bg-muted hover:bg-muted/80 text-muted-foreground' },
  { value: 'high', label: 'Alta', color: 'bg-red-500 hover:bg-red-600 text-white' },
  { value: 'medium', label: 'Média', color: 'bg-yellow-500 hover:bg-yellow-600 text-white' },
  { value: 'low', label: 'Baixa', color: 'bg-green-500 hover:bg-green-600 text-white' },
];

const SORT_OPTIONS = [
  { value: 'position', label: 'Posição padrão' },
  { value: 'due_date', label: 'Data de vencimento' },
  { value: 'estimated_value', label: 'Valor estimado' },
  { value: 'created_at', label: 'Data de criação' },
];

export function KanbanMobileFilters({
  searchTerm,
  onSearchChange,
  priorityFilter,
  onPriorityChange,
  assignedToFilter,
  onAssignedToChange,
  profiles,
  currentUserId,
  sortBy,
  onSortChange,
}: KanbanMobileFiltersProps) {
  const [showSearch, setShowSearch] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeFiltersCount = [
    searchTerm,
    priorityFilter,
    assignedToFilter,
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    onSearchChange('');
    onPriorityChange(null);
    onAssignedToChange(null);
    onSortChange('position');
    setShowSearch(false);
  };

  const getAssignedToLabel = () => {
    if (!assignedToFilter) return 'Todos';
    if (assignedToFilter === currentUserId) return 'Meus cards';
    const profile = profiles.find(p => p.id === assignedToFilter);
    return profile?.full_name?.split(' ')[0] || 'Responsável';
  };

  return (
    <div className="space-y-2 px-2 pb-2">
      {/* Barra de busca e filtros avançados */}
      <div className="flex items-center gap-2">
        <AnimatePresence mode="wait">
          {showSearch ? (
            <motion.div
              key="search-input"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: '100%', opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 relative"
            >
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar cards..."
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-8 pr-8 h-9 text-sm"
                autoFocus
              />
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-9 w-9"
                onClick={() => {
                  onSearchChange('');
                  setShowSearch(false);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="search-button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 flex-1"
            >
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-2 flex-1 justify-start text-muted-foreground"
                onClick={() => setShowSearch(true)}
              >
                <Search className="h-4 w-4" />
                <span className="text-sm">Buscar...</span>
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 gap-1.5 shrink-0">
              <SlidersHorizontal className="h-4 w-4" />
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="h-5 w-5 p-0 flex items-center justify-center text-xs">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-auto max-h-[70vh]">
            <SheetHeader>
              <SheetTitle className="flex items-center justify-between">
                <span>Filtros e Ordenação</span>
                {activeFiltersCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                    Limpar tudo
                  </Button>
                )}
              </SheetTitle>
            </SheetHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Ordenar por</Label>
                <Select value={sortBy} onValueChange={onSortChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Responsável</Label>
                <Select
                  value={assignedToFilter || 'all'}
                  onValueChange={(value) => onAssignedToChange(value === 'all' ? null : value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os responsáveis</SelectItem>
                    {currentUserId && (
                      <SelectItem value={currentUserId}>Meus cards</SelectItem>
                    )}
                    {profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>
                        {profile.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Prioridade</Label>
                <div className="flex flex-wrap gap-2">
                  {PRIORITY_OPTIONS.map((option) => (
                    <Button
                      key={option.value || 'all'}
                      variant="outline"
                      size="sm"
                      className={cn(
                        'transition-all',
                        priorityFilter === option.value && option.color,
                        priorityFilter === option.value && 'border-transparent'
                      )}
                      onClick={() => onPriorityChange(option.value)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Chips de prioridade - sempre visíveis */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-1.5 pb-1">
          {PRIORITY_OPTIONS.map((option) => (
            <button
              key={option.value || 'all'}
              onClick={() => onPriorityChange(option.value)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium transition-all',
                'border border-transparent',
                priorityFilter === option.value
                  ? option.color
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              )}
            >
              {option.label}
            </button>
          ))}

          {/* Separador visual */}
          <div className="w-px bg-border mx-1" />

          {/* Seletor de responsável compacto */}
          <Select
            value={assignedToFilter || 'all'}
            onValueChange={(value) => onAssignedToChange(value === 'all' ? null : value)}
          >
            <SelectTrigger className="h-6 px-2 py-1 text-xs rounded-full border-0 bg-muted/50 hover:bg-muted min-w-0 w-auto gap-1">
              <User className="h-3 w-3" />
              <span className="max-w-[80px] truncate">{getAssignedToLabel()}</span>
              <ChevronDown className="h-3 w-3 opacity-50" />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value="all">Todos</SelectItem>
              {currentUserId && (
                <SelectItem value={currentUserId}>Meus cards</SelectItem>
              )}
              {profiles.map((profile) => (
                <SelectItem key={profile.id} value={profile.id}>
                  {profile.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* Indicador de filtros ativos */}
      <AnimatePresence>
        {activeFiltersCount > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{activeFiltersCount} filtro(s) ativo(s)</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={clearAllFilters}
              >
                Limpar
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
