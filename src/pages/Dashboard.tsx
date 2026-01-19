import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Users,
  Calendar,
  MessageCircle,
  TrendingUp,
  DollarSign,
  Clock,
  UserPlus,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Sparkles,
  Target,
  Zap,
  AlertTriangle,
  MessageSquare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardKPIs, useRecentLeads, useTodayAppointments, useFunnelData, useQuickStats } from '@/hooks/useDashboard';
import { useAuth } from '@/hooks/useAuth';
import { AnimatedKPICard } from '@/components/dashboard/AnimatedKPICard';
import { TrendCharts } from '@/components/dashboard/TrendCharts';
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';
import { useDashboardNotifications } from '@/hooks/useDashboardNotifications';
import { useUrgentConversations, useDashboardConversationStats } from '@/hooks/useUrgentConversations';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function formatCurrency(value: number): string {
  if (value >= 1000000) {
    return `R$ ${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `R$ ${(value / 1000).toFixed(0)}k`;
  }
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

const appointmentTypeColors: Record<string, { bg: string; text: string; border: string }> = {
  'Avaliação': { bg: 'bg-info/10', text: 'text-info', border: 'border-info/30' },
  'Procedimento': { bg: 'bg-accent/10', text: 'text-accent', border: 'border-accent/30' },
  'Retorno': { bg: 'bg-success/10', text: 'text-success', border: 'border-success/30' },
  'Pós-op': { bg: 'bg-warning/10', text: 'text-warning', border: 'border-warning/30' },
  'Revisão': { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/30' },
};

// Animated stat component for quick stats
function AnimatedStat({ 
  label, 
  value, 
  icon: Icon, 
  color, 
  bgColor,
  format = 'number',
  delay = 0
}: { 
  label: string; 
  value: number | string; 
  icon: React.ElementType; 
  color: string; 
  bgColor: string;
  format?: 'number' | 'currency' | 'percentage' | 'text';
  delay?: number;
}) {
  const numericValue = typeof value === 'number' ? value : 0;
  const { count } = useAnimatedCounter(
    format === 'percentage' ? numericValue : (format === 'currency' ? numericValue : numericValue), 
    { duration: 1200, delay: delay * 100 + 500 }
  );

  const displayValue = () => {
    if (format === 'text' || typeof value === 'string') return value;
    if (format === 'currency') return formatCurrency(count);
    if (format === 'percentage') return `${count}%`;
    return count;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay * 0.1 + 0.5 }}
      whileHover={{ y: -2 }}
      className="bg-card rounded-2xl border border-border/50 p-5 text-center hover:shadow-md transition-all"
    >
      <div className={cn("w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center", bgColor)}>
        <Icon className={cn("w-6 h-6", color)} />
      </div>
      <p className="text-xl font-display font-bold text-foreground tabular-nums">{displayValue()}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: kpis, isLoading: kpisLoading } = useDashboardKPIs();
  const { data: recentLeads, isLoading: leadsLoading } = useRecentLeads();
  const { data: todayAppointments, isLoading: appointmentsLoading } = useTodayAppointments();
  const { data: funnelData, isLoading: funnelLoading } = useFunnelData();
  const { data: quickStats, isLoading: statsLoading } = useQuickStats();
  const { data: urgentConversations, isLoading: urgentLoading } = useUrgentConversations();
  const { data: convStats } = useDashboardConversationStats();
  
  // Enable real-time notifications
  useDashboardNotifications();

  const userName = user?.user_metadata?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Usuário';

  const kpiItems = [
    {
      title: 'Novos Leads',
      value: kpis?.leads.value || 0,
      change: kpis?.leads.change || '0%',
      trend: (kpis?.leads.trend || 'up') as 'up' | 'down',
      icon: UserPlus,
      gradient: 'from-info/20 to-info/5',
      iconBg: 'bg-info',
      glowColor: 'shadow-info/20',
      format: 'number' as const,
    },
    {
      title: 'Avaliações',
      value: kpis?.evaluations.value || 0,
      change: kpis?.evaluations.change || '0%',
      trend: (kpis?.evaluations.trend || 'up') as 'up' | 'down',
      icon: Calendar,
      gradient: 'from-success/20 to-success/5',
      iconBg: 'bg-success',
      glowColor: 'shadow-success/20',
      format: 'number' as const,
    },
    {
      title: 'Conversão',
      value: kpis?.conversionRate.value || 0,
      change: kpis?.conversionRate.change || '0%',
      trend: (kpis?.conversionRate.trend || 'up') as 'up' | 'down',
      icon: Target,
      gradient: 'from-accent/20 to-accent/5',
      iconBg: 'bg-accent',
      glowColor: 'shadow-accent/20',
      format: 'percentage' as const,
    },
    {
      title: 'Faturamento',
      value: kpis?.revenue.value || 0,
      change: kpis?.revenue.change || '0%',
      trend: (kpis?.revenue.trend || 'up') as 'up' | 'down',
      icon: DollarSign,
      gradient: 'from-primary/20 to-primary/5',
      iconBg: 'bg-primary',
      glowColor: 'shadow-primary/20',
      format: 'currency' as const,
    },
  ];

  const quickStatsItems = [
    { label: 'Tempo Resposta', value: quickStats?.avgResponseTime || '—', icon: MessageCircle, color: 'text-success', bgColor: 'bg-success/10', format: 'text' as const },
    { label: 'Pacientes Ativos', value: quickStats?.activePatients || 0, icon: Users, color: 'text-info', bgColor: 'bg-info/10', format: 'number' as const },
    { label: 'Comparecimento', value: quickStats?.attendanceRate || 0, icon: Calendar, color: 'text-accent', bgColor: 'bg-accent/10', format: 'percentage' as const },
    { label: 'Ticket Médio', value: quickStats?.avgTicket || 0, icon: TrendingUp, color: 'text-warning', bgColor: 'bg-warning/10', format: 'currency' as const },
  ];

  const isLoading = kpisLoading || leadsLoading || appointmentsLoading || funnelLoading || statsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Hero Header */}
      <motion.div 
        variants={itemVariants}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sidebar-background via-sidebar-accent to-sidebar-background p-6 md:p-8"
      >
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-primary/20">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <span className="text-primary text-sm font-medium">Dashboard</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-display font-bold text-white mb-1">
              Olá, {userName}! 👋
            </h1>
            <p className="text-white/60">
              Aqui está o resumo da sua clínica hoje
            </p>
          </div>
          
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2 bg-white/5 backdrop-blur-sm rounded-xl px-4 py-2 border border-white/10">
              <Clock className="w-4 h-4 text-white/50" />
              <span className="text-white/70">Atualizado agora</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* KPI Cards with Animation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiItems.map((kpi, index) => (
          <AnimatedKPICard
            key={kpi.title}
            title={kpi.title}
            value={kpi.value}
            change={kpi.change}
            trend={kpi.trend}
            icon={kpi.icon}
            gradient={kpi.gradient}
            iconBg={kpi.iconBg}
            glowColor={kpi.glowColor}
            format={kpi.format}
            delay={index}
          />
        ))}
      </div>

      {/* Trend Charts */}
      <TrendCharts />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Appointments - Timeline */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <div className="bg-card rounded-2xl border border-border/50 p-5 h-full">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-primary/10">
                  <Calendar className="w-4 h-4 text-primary" />
                </div>
                <h3 className="font-display font-semibold text-foreground">
                  Agenda de Hoje
                </h3>
              </div>
              <a href="/agenda" className="text-sm text-primary hover:text-primary-light transition-colors font-medium">
                Ver tudo
              </a>
            </div>
            
            <div className="space-y-1">
              {(todayAppointments || []).length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">Nenhuma consulta hoje</p>
                </div>
              ) : (
                (todayAppointments || []).map((apt, index) => {
                  const colors = appointmentTypeColors[apt.type] || appointmentTypeColors['Avaliação'];
                  return (
                    <div key={apt.id} className="relative flex gap-4">
                      {/* Timeline line */}
                      {index < (todayAppointments?.length || 0) - 1 && (
                        <div className="absolute left-[23px] top-14 w-0.5 h-[calc(100%-20px)] bg-border" />
                      )}
                      
                      {/* Time badge */}
                      <div className={cn(
                        "flex-shrink-0 w-12 h-12 rounded-xl flex flex-col items-center justify-center border",
                        colors.bg, colors.border
                      )}>
                        <span className={cn("text-sm font-bold", colors.text)}>
                          {apt.time.split(':')[0]}
                        </span>
                        <span className={cn("text-xs", colors.text, "opacity-70")}>
                          {apt.time.split(':')[1]}
                        </span>
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 pb-4">
                        <div className="bg-secondary/30 rounded-xl p-3 hover:bg-secondary/50 transition-colors cursor-pointer">
                          <p className="text-sm font-medium text-foreground truncate">
                            {apt.patient}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={cn(
                              "text-xs font-medium px-2 py-0.5 rounded-full",
                              colors.bg, colors.text
                            )}>
                              {apt.type}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {apt.doctor}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </motion.div>

        {/* Recent Leads */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <div className="bg-card rounded-2xl border border-border/50 p-5 h-full">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-accent/10">
                  <Zap className="w-4 h-4 text-accent" />
                </div>
                <h3 className="font-display font-semibold text-foreground">
                  Leads Recentes
                </h3>
              </div>
              <a href="/whatsapp" className="text-sm text-primary hover:text-primary-light transition-colors font-medium">
                Ver todos
              </a>
            </div>
            
            <div className="space-y-3">
              {(recentLeads || []).length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">Nenhum lead recente</p>
                </div>
              ) : (
                (recentLeads || []).map((lead) => (
                  <div
                    key={lead.id}
                    className="group flex items-center gap-3 p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-all cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-primary-light flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
                      <span className="text-sm font-bold text-white">{lead.avatar}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                        {lead.name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {lead.procedure}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={cn(
                        "inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold",
                        lead.status === 'Novo' && "bg-info/10 text-info",
                        lead.status === 'Avaliação' && "bg-success/10 text-success",
                        lead.status === 'Orçamento' && "bg-warning/10 text-warning",
                        lead.status === 'Fechado' && "bg-muted text-muted-foreground"
                      )}>
                        {lead.status}
                      </span>
                      <p className="text-xs text-muted-foreground mt-1">{lead.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </motion.div>

        {/* Sales Funnel */}
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <div className="bg-card rounded-2xl border border-border/50 p-5 h-full">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-success/10">
                  <Target className="w-4 h-4 text-success" />
                </div>
                <h3 className="font-display font-semibold text-foreground">
                  Funil de Vendas
                </h3>
              </div>
              <a href="/kanban" className="text-sm text-primary hover:text-primary-light transition-colors font-medium">
                Ver kanban
              </a>
            </div>
            
            <div className="space-y-4">
              {(funnelData || []).map((item, index) => {
                const maxValue = funnelData?.[0]?.value || 1;
                const percentage = (item.value / maxValue) * 100;
                
                return (
                  <div key={item.stage} className="group">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                        {item.stage}
                      </span>
                      <span className="font-semibold text-foreground">{item.value}</span>
                    </div>
                    <div className="h-3 bg-secondary rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8, delay: index * 0.1 }}
                        className={cn("h-full rounded-full", item.color || 'bg-primary')}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            
            {funnelData && funnelData.length > 0 && (
              <div className="mt-6 pt-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Taxa de conversão geral</span>
                  <span className="text-lg font-bold text-success">{kpis?.conversionRate.value || 0}%</span>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Urgent Conversations Alert */}
      {(convStats?.urgentCount || 0) > 0 && (
        <motion.div
          variants={itemVariants}
          className="bg-destructive/10 border border-destructive/30 rounded-2xl p-5"
        >
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-destructive/20">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <div className="flex-1">
              <h3 className="font-display font-semibold text-foreground mb-1">
                Atenção: {convStats?.urgentCount} conversa{convStats?.urgentCount !== 1 ? 's' : ''} aguardando resposta
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Estas conversas estão há mais de 2 horas sem resposta da equipe.
              </p>
              
              <div className="space-y-2">
                {(urgentConversations || []).slice(0, 3).map((conv) => (
                  <Link
                    key={conv.id}
                    to={`/whatsapp?conversation=${conv.id}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card/50 hover:bg-card transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-destructive" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {conv.patient?.full_name || conv.profile_name || conv.phone}
                      </p>
                      <p className="text-xs text-destructive font-medium">
                        {conv.hours_without_response}h sem resposta
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
              
              {(urgentConversations?.length || 0) > 3 && (
                <Link 
                  to="/whatsapp?interactionFilter=sem_resposta"
                  className="block mt-3 text-sm text-destructive hover:underline font-medium"
                >
                  Ver todas as {urgentConversations?.length} conversas urgentes →
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Conversation Stats Summary */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-2xl border border-border/50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle className="w-4 h-4 text-info" />
            <span className="text-xs text-muted-foreground">Conversas Ativas</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{convStats?.activeCount || 0}</p>
        </div>
        <div className="bg-card rounded-2xl border border-border/50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-4 h-4 text-warning" />
            <span className="text-xs text-muted-foreground">Aguardando Resposta</span>
          </div>
          <p className="text-2xl font-bold text-foreground">{convStats?.pendingCount || 0}</p>
        </div>
        <div className="bg-card rounded-2xl border border-border/50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            <span className="text-xs text-muted-foreground">Urgentes (+2h)</span>
          </div>
          <p className="text-2xl font-bold text-destructive">{convStats?.urgentCount || 0}</p>
        </div>
        <Link 
          to="/whatsapp"
          className="bg-primary/10 rounded-2xl border border-primary/30 p-4 hover:bg-primary/20 transition-colors"
        >
          <div className="flex items-center gap-2 mb-2">
            <MessageCircle className="w-4 h-4 text-primary" />
            <span className="text-xs text-primary">Abrir WhatsApp</span>
          </div>
          <p className="text-sm font-medium text-primary">Ver todas as conversas →</p>
        </Link>
      </motion.div>

      {/* Quick Stats with Animation */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {quickStatsItems.map((stat, index) => (
          <AnimatedStat
            key={stat.label}
            label={stat.label}
            value={stat.value}
            icon={stat.icon}
            color={stat.color}
            bgColor={stat.bgColor}
            format={stat.format}
            delay={index}
          />
        ))}
      </div>
    </motion.div>
  );
}
