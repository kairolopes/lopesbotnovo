import { cn } from '@/lib/utils';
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
import { ChevronDown, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Conversation } from '@/hooks/useWhatsAppConversations';
import type { UrgencyFilter, TimeFilter } from './WhatsAppFilters';

export type QuickTab = 'all' | 'unread' | 'patients' | 'waiting';

interface WhatsAppTabsProps {
  activeTab: QuickTab;
  onTabChange: (tab: QuickTab) => void;
  conversations: Conversation[] | undefined;
  // Advanced filters
  urgencyFilter: UrgencyFilter;
  statusFilter: string[];
  sourceFilter: string[];
  timeFilter: TimeFilter;
  onUrgencyFilterChange: (filter: UrgencyFilter) => void;
  onStatusFilterChange: (statuses: string[]) => void;
  onSourceFilterChange: (sources: string[]) => void;
  onTimeFilterChange: (filter: TimeFilter) => void;
  onClearFilters: () => void;
}

const urgencyLabels: Record<UrgencyFilter, string> = {
  'all': 'Todas',
  'critical': '🔴 Crítico (24h+)',
  'high': '🟠 Urgente (3h+)',
  'warning': '🟡 Atenção (1h+)',
  'normal': '🟢 Normal',
  'stale': '⚪ Esfriando',
};

const timeLabels: Record<TimeFilter, string> = {
  'all': 'Qualquer período',
  '24h': 'Últimas 24h',
  '7d': 'Últimos 7 dias',
  '30d': 'Últimos 30 dias',
  'older': 'Mais antigos',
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

export function getTabCounts(conversations: Conversation[] | undefined) {
  if (!conversations) return { all: 0, unread: 0, patients: 0, waiting: 0 };
  
  return conversations.reduce((acc, conv) => {
    acc.all++;
    if ((conv.unread_count || 0) > 0) acc.unread++;
    if (conv.patient_id) acc.patients++;
    // Waiting = no response from us (inbound > 0, outbound === 0)
    const inbound = conv.inbound_count || 0;
    const outbound = conv.outbound_count || 0;
    if (inbound > 0 && outbound === 0) acc.waiting++;
    return acc;
  }, { all: 0, unread: 0, patients: 0, waiting: 0 });
}

export function filterByTab(conversations: Conversation[] | undefined, tab: QuickTab): Conversation[] {
  if (!conversations) return [];
  
  switch (tab) {
    case 'unread':
      return conversations.filter(c => (c.unread_count || 0) > 0);
    case 'patients':
      return conversations.filter(c => c.patient_id);
    case 'waiting':
      return conversations.filter(c => {
        const inbound = c.inbound_count || 0;
        const outbound = c.outbound_count || 0;
        return inbound > 0 && outbound === 0;
      });
    default:
      return conversations;
  }
}

export function WhatsAppTabs({
  activeTab,
  onTabChange,
  conversations,
  urgencyFilter,
  statusFilter,
  sourceFilter,
  timeFilter,
  onUrgencyFilterChange,
  onStatusFilterChange,
  onSourceFilterChange,
  onTimeFilterChange,
  onClearFilters,
}: WhatsAppTabsProps) {
  const counts = getTabCounts(conversations);
  
  const hasAdvancedFilters = 
    urgencyFilter !== 'all' || 
    statusFilter.length > 0 || 
    sourceFilter.length > 0 || 
    timeFilter !== 'all';
  
  const advancedFilterCount = 
    (urgencyFilter !== 'all' ? 1 : 0) + 
    statusFilter.length + 
    sourceFilter.length + 
    (timeFilter !== 'all' ? 1 : 0);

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
    <div className="flex items-center gap-1 px-2 py-2 border-b border-border/40 overflow-x-auto scrollbar-hidden bg-card">
      {/* Tab: Tudo */}
      <button
        onClick={() => onTabChange('all')}
        className={cn(
          "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
          activeTab === 'all'
            ? "bg-[#25d366]/15 text-[#25d366]"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        Tudo
      </button>
      
      {/* Tab: Não lidas */}
      <button
        onClick={() => onTabChange('unread')}
        className={cn(
          "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1.5",
          activeTab === 'unread'
            ? "bg-[#25d366]/15 text-[#25d366]"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        Não lidas
        {counts.unread > 0 && (
          <span className={cn(
            "min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold flex items-center justify-center",
            activeTab === 'unread'
              ? "bg-[#25d366] text-white"
              : "bg-[#25d366]/20 text-[#25d366]"
          )}>
            {counts.unread}
          </span>
        )}
      </button>
      
      {/* Tab: Aguardando */}
      <button
        onClick={() => onTabChange('waiting')}
        className={cn(
          "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1.5",
          activeTab === 'waiting'
            ? "bg-orange-500/15 text-orange-600"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        Aguardando
        {counts.waiting > 0 && (
          <span className={cn(
            "min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold flex items-center justify-center",
            activeTab === 'waiting'
              ? "bg-orange-500 text-white"
              : "bg-orange-500/20 text-orange-600"
          )}>
            {counts.waiting}
          </span>
        )}
      </button>
      
      {/* Tab: Pacientes */}
      <button
        onClick={() => onTabChange('patients')}
        className={cn(
          "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
          activeTab === 'patients'
            ? "bg-primary/15 text-primary"
            : "text-muted-foreground hover:bg-muted"
        )}
      >
        Pacientes
      </button>
      
      {/* Advanced Filters Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-8 px-2.5 rounded-full text-sm font-medium whitespace-nowrap gap-1",
              hasAdvancedFilters
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Filter className="w-3.5 h-3.5" />
            Mais
            {advancedFilterCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full text-[11px] font-semibold bg-primary text-primary-foreground flex items-center justify-center">
                {advancedFilterCount}
              </span>
            )}
            <ChevronDown className="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="text-xs">🚨 Urgência</DropdownMenuLabel>
          {(Object.keys(urgencyLabels) as UrgencyFilter[]).filter(k => k !== 'all').map((key) => (
            <DropdownMenuCheckboxItem
              key={key}
              checked={urgencyFilter === key}
              onCheckedChange={() => onUrgencyFilterChange(urgencyFilter === key ? 'all' : key)}
              className="text-xs"
            >
              {urgencyLabels[key]}
            </DropdownMenuCheckboxItem>
          ))}
          
          <DropdownMenuSeparator />
          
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
          
          {hasAdvancedFilters && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={onClearFilters}
                className="text-xs text-destructive focus:text-destructive"
              >
                Limpar filtros avançados
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
