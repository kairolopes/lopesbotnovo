import { useState } from 'react';
import { 
  Filter, 
  Clock, 
  MessageSquareOff, 
  MessageCircle, 
  Send, 
  X,
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Conversation } from '@/hooks/useWhatsAppConversations';

export type InteractionFilter = 'all' | 'sem_resposta' | 'aguardando_cliente' | 'em_conversa' | 'sem_mensagens';
export type TimeFilter = 'all' | '24h' | '7d' | '30d' | 'older';

interface WhatsAppFiltersProps {
  conversations: Conversation[] | undefined;
  interactionFilter: InteractionFilter;
  statusFilter: string[];
  sourceFilter: string[];
  timeFilter: TimeFilter;
  onInteractionFilterChange: (filter: InteractionFilter) => void;
  onStatusFilterChange: (statuses: string[]) => void;
  onSourceFilterChange: (sources: string[]) => void;
  onTimeFilterChange: (filter: TimeFilter) => void;
  onClearFilters: () => void;
}

const interactionLabels: Record<InteractionFilter, string> = {
  'all': 'Todas',
  'sem_resposta': 'Sem resposta',
  'aguardando_cliente': 'Aguardando cliente',
  'em_conversa': 'Em conversa',
  'sem_mensagens': 'Sem mensagens',
};

const interactionIcons: Record<InteractionFilter, React.ReactNode> = {
  'all': <MessageCircle className="w-3.5 h-3.5" />,
  'sem_resposta': <AlertCircle className="w-3.5 h-3.5" />,
  'aguardando_cliente': <Send className="w-3.5 h-3.5" />,
  'em_conversa': <MessageCircle className="w-3.5 h-3.5" />,
  'sem_mensagens': <MessageSquareOff className="w-3.5 h-3.5" />,
};

const statusLabels: Record<string, string> = {
  'novo': 'Novo',
  'em_atendimento': 'Em atendimento',
  'avaliacao_agendada': 'Avaliação agendada',
  'pre_op': 'Pré-op',
  'pos_op': 'Pós-op',
  'finalizado': 'Finalizado',
  'arquivado': 'Arquivado',
};

const sourceLabels: Record<string, string> = {
  'instagram': 'Instagram',
  'facebook': 'Facebook',
  'google': 'Google',
  'tiktok': 'TikTok',
  'indicacao': 'Indicação',
  'site': 'Site',
  'outro': 'Outro',
  'sem_origem': 'Sem origem',
};

const timeLabels: Record<TimeFilter, string> = {
  'all': 'Qualquer período',
  '24h': 'Últimas 24h',
  '7d': 'Últimos 7 dias',
  '30d': 'Últimos 30 dias',
  'older': 'Mais antigos',
};

export function getInteractionStatus(conv: Conversation): InteractionFilter {
  const inbound = conv.inbound_count || 0;
  const outbound = conv.outbound_count || 0;
  
  if (inbound > 0 && outbound === 0) return 'sem_resposta';
  if (outbound > 0 && inbound === 0) return 'aguardando_cliente';
  if (inbound > 0 && outbound > 0) return 'em_conversa';
  return 'sem_mensagens';
}

export function getConversationCounts(conversations: Conversation[] | undefined) {
  if (!conversations) return { all: 0, sem_resposta: 0, aguardando_cliente: 0, em_conversa: 0, sem_mensagens: 0 };
  
  return conversations.reduce((acc, conv) => {
    const status = getInteractionStatus(conv);
    acc.all++;
    acc[status]++;
    return acc;
  }, { all: 0, sem_resposta: 0, aguardando_cliente: 0, em_conversa: 0, sem_mensagens: 0 });
}

export function filterConversations(
  conversations: Conversation[] | undefined,
  searchQuery: string,
  interactionFilter: InteractionFilter,
  statusFilter: string[],
  sourceFilter: string[],
  timeFilter: TimeFilter
): Conversation[] {
  if (!conversations) return [];
  
  return conversations.filter(conv => {
    // Search filter
    const matchesSearch = searchQuery === '' || 
      conv.profile_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.phone.includes(searchQuery);
    
    // Interaction filter
    const matchesInteraction = interactionFilter === 'all' || 
      getInteractionStatus(conv) === interactionFilter;
    
    // Status filter
    const matchesStatus = statusFilter.length === 0 || 
      statusFilter.includes(conv.status || 'novo');
    
    // Source filter
    const source = conv.tracking_link?.source || conv.lead_source || 'sem_origem';
    const matchesSource = sourceFilter.length === 0 || 
      sourceFilter.includes(source);
    
    // Time filter
    let matchesTime = true;
    if (timeFilter !== 'all' && conv.last_message_at) {
      const msgDate = new Date(conv.last_message_at);
      const now = new Date();
      const diffMs = now.getTime() - msgDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      
      switch (timeFilter) {
        case '24h':
          matchesTime = diffHours <= 24;
          break;
        case '7d':
          matchesTime = diffDays <= 7;
          break;
        case '30d':
          matchesTime = diffDays <= 30;
          break;
        case 'older':
          matchesTime = diffDays > 30;
          break;
      }
    }
    
    return matchesSearch && matchesInteraction && matchesStatus && matchesSource && matchesTime;
  });
}

export function WhatsAppFilters({
  conversations,
  interactionFilter,
  statusFilter,
  sourceFilter,
  timeFilter,
  onInteractionFilterChange,
  onStatusFilterChange,
  onSourceFilterChange,
  onTimeFilterChange,
  onClearFilters,
}: WhatsAppFiltersProps) {
  const counts = getConversationCounts(conversations);
  const hasActiveFilters = interactionFilter !== 'all' || 
    statusFilter.length > 0 || 
    sourceFilter.length > 0 || 
    timeFilter !== 'all';

  const toggleStatus = (status: string) => {
    if (statusFilter.includes(status)) {
      onStatusFilterChange(statusFilter.filter(s => s !== status));
    } else {
      onStatusFilterChange([...statusFilter, status]);
    }
  };

  const toggleSource = (source: string) => {
    if (sourceFilter.includes(source)) {
      onSourceFilterChange(sourceFilter.filter(s => s !== source));
    } else {
      onSourceFilterChange([...sourceFilter, source]);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Quick Filter Buttons */}
      <div className="flex flex-wrap gap-1.5 pb-1">
        <Button
          variant={interactionFilter === 'sem_resposta' ? 'default' : 'outline'}
          size="sm"
          className={cn(
            "h-8 sm:h-7 text-[11px] sm:text-xs gap-1 sm:gap-1.5 px-2 sm:px-3 flex-shrink-0",
            interactionFilter === 'sem_resposta' 
              ? "bg-destructive hover:bg-destructive/90 text-destructive-foreground" 
              : "border-destructive/30 text-destructive hover:bg-destructive/10"
          )}
          onClick={() => onInteractionFilterChange(
            interactionFilter === 'sem_resposta' ? 'all' : 'sem_resposta'
          )}
        >
          <AlertCircle className="w-3 h-3" />
          Sem resposta
          {counts.sem_resposta > 0 && (
            <Badge 
              variant="secondary" 
              className={cn(
                "h-4 px-1 text-[10px] ml-0.5",
                interactionFilter === 'sem_resposta' 
                  ? "bg-destructive-foreground/20 text-destructive-foreground" 
                  : "bg-destructive/20 text-destructive"
              )}
            >
              {counts.sem_resposta}
            </Badge>
          )}
        </Button>

        <Button
          variant={interactionFilter === 'aguardando_cliente' ? 'default' : 'outline'}
          size="sm"
          className={cn(
            "h-8 sm:h-7 text-[11px] sm:text-xs gap-1 sm:gap-1.5 px-2 sm:px-3 flex-shrink-0",
            interactionFilter === 'aguardando_cliente' 
              ? "bg-warning hover:bg-warning/90 text-warning-foreground" 
              : "border-warning/30 text-warning-foreground hover:bg-warning/10"
          )}
          onClick={() => onInteractionFilterChange(
            interactionFilter === 'aguardando_cliente' ? 'all' : 'aguardando_cliente'
          )}
        >
          <Send className="w-3 h-3" />
          Aguardando
          {counts.aguardando_cliente > 0 && (
            <Badge 
              variant="secondary" 
              className={cn(
                "h-4 px-1 text-[10px] ml-0.5",
                interactionFilter === 'aguardando_cliente' 
                  ? "bg-warning-foreground/20 text-warning-foreground" 
                  : "bg-warning/20 text-warning-foreground"
              )}
            >
              {counts.aguardando_cliente}
            </Badge>
          )}
        </Button>

        <Button
          variant={interactionFilter === 'em_conversa' ? 'default' : 'outline'}
          size="sm"
          className={cn(
            "h-8 sm:h-7 text-[11px] sm:text-xs gap-1 sm:gap-1.5 px-2 sm:px-3 flex-shrink-0",
            interactionFilter === 'em_conversa' 
              ? "bg-success hover:bg-success/90 text-success-foreground" 
              : "border-success/30 text-success hover:bg-success/10"
          )}
          onClick={() => onInteractionFilterChange(
            interactionFilter === 'em_conversa' ? 'all' : 'em_conversa'
          )}
        >
          <MessageCircle className="w-3 h-3" />
          Em conversa
          {counts.em_conversa > 0 && (
            <Badge 
              variant="secondary" 
              className={cn(
                "h-4 px-1 text-[10px] ml-0.5",
                interactionFilter === 'em_conversa' 
                  ? "bg-success-foreground/20 text-success-foreground" 
                  : "bg-success/20 text-success"
              )}
            >
              {counts.em_conversa}
            </Badge>
          )}
        </Button>

        <Button
          variant={interactionFilter === 'sem_mensagens' ? 'default' : 'outline'}
          size="sm"
          className={cn(
            "h-8 sm:h-7 text-[11px] sm:text-xs gap-1 sm:gap-1.5 px-2 sm:px-3 flex-shrink-0",
            interactionFilter === 'sem_mensagens' 
              ? "bg-muted hover:bg-muted/90 text-muted-foreground" 
              : "border-muted-foreground/30 text-muted-foreground hover:bg-muted/50"
          )}
          onClick={() => onInteractionFilterChange(
            interactionFilter === 'sem_mensagens' ? 'all' : 'sem_mensagens'
          )}
        >
          <MessageSquareOff className="w-3 h-3" />
          Sem mensagens
          {counts.sem_mensagens > 0 && (
            <Badge 
              variant="secondary" 
              className={cn(
                "h-4 px-1 text-[10px] ml-0.5",
                interactionFilter === 'sem_mensagens' 
                  ? "bg-muted-foreground/20 text-muted-foreground" 
                  : "bg-muted text-muted-foreground"
              )}
            >
              {counts.sem_mensagens}
            </Badge>
          )}
        </Button>
        
        {/* Advanced Filters Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "h-8 sm:h-7 text-[11px] sm:text-xs gap-1 sm:gap-1.5 px-2 sm:px-3 flex-shrink-0",
                (statusFilter.length > 0 || sourceFilter.length > 0 || timeFilter !== 'all') 
                  && "border-primary text-primary"
              )}
            >
              <Filter className="w-3 h-3" />
              Filtros
              {(statusFilter.length + sourceFilter.length + (timeFilter !== 'all' ? 1 : 0)) > 0 && (
                <Badge variant="secondary" className="h-4 px-1 text-[10px] ml-0.5 bg-primary/20 text-primary">
                  {statusFilter.length + sourceFilter.length + (timeFilter !== 'all' ? 1 : 0)}
                </Badge>
              )}
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel className="text-xs">Status do Lead</DropdownMenuLabel>
            {Object.entries(statusLabels).map(([key, label]) => (
              <DropdownMenuCheckboxItem
                key={key}
                checked={statusFilter.includes(key)}
                onCheckedChange={() => toggleStatus(key)}
                className="text-xs"
              >
                {label}
              </DropdownMenuCheckboxItem>
            ))}
            
            <DropdownMenuSeparator />
            
            <DropdownMenuLabel className="text-xs">Origem</DropdownMenuLabel>
            {Object.entries(sourceLabels).map(([key, label]) => (
              <DropdownMenuCheckboxItem
                key={key}
                checked={sourceFilter.includes(key)}
                onCheckedChange={() => toggleSource(key)}
                className="text-xs"
              >
                {label}
              </DropdownMenuCheckboxItem>
            ))}
            
            <DropdownMenuSeparator />
            
            <DropdownMenuLabel className="text-xs">Período</DropdownMenuLabel>
            {(Object.keys(timeLabels) as TimeFilter[]).map((key) => (
              <DropdownMenuCheckboxItem
                key={key}
                checked={timeFilter === key}
                onCheckedChange={() => onTimeFilterChange(key)}
                className="text-xs"
              >
                {timeLabels[key]}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Clear Filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 sm:h-7 text-[11px] sm:text-xs gap-1 px-2 sm:px-3 flex-shrink-0 text-muted-foreground hover:text-foreground"
            onClick={onClearFilters}
          >
            <X className="w-3 h-3" />
            Limpar
          </Button>
        )}
      </div>

      {/* Active Filters Tags */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-1.5">
          {interactionFilter !== 'all' && (
            <Badge 
              variant="secondary" 
              className="text-xs gap-1 cursor-pointer hover:bg-secondary/80"
              onClick={() => onInteractionFilterChange('all')}
            >
              {interactionLabels[interactionFilter]}
              <X className="w-2.5 h-2.5" />
            </Badge>
          )}
          {statusFilter.map(status => (
            <Badge 
              key={status}
              variant="secondary" 
              className="text-xs gap-1 cursor-pointer hover:bg-secondary/80"
              onClick={() => toggleStatus(status)}
            >
              {statusLabels[status]}
              <X className="w-2.5 h-2.5" />
            </Badge>
          ))}
          {sourceFilter.map(source => (
            <Badge 
              key={source}
              variant="secondary" 
              className="text-xs gap-1 cursor-pointer hover:bg-secondary/80"
              onClick={() => toggleSource(source)}
            >
              {sourceLabels[source]}
              <X className="w-2.5 h-2.5" />
            </Badge>
          ))}
          {timeFilter !== 'all' && (
            <Badge 
              variant="secondary" 
              className="text-xs gap-1 cursor-pointer hover:bg-secondary/80"
              onClick={() => onTimeFilterChange('all')}
            >
              {timeLabels[timeFilter]}
              <X className="w-2.5 h-2.5" />
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
