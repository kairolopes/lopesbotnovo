import { motion } from 'framer-motion';
import {
  Users,
  Calendar,
  MessageCircle,
  TrendingUp,
  DollarSign,
  Clock,
  UserPlus,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardKPIs, useRecentLeads, useTodayAppointments, useFunnelData, useQuickStats } from '@/hooks/useDashboard';
import { useAuth } from '@/hooks/useAuth';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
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

export default function Dashboard() {
  const { user } = useAuth();
  const { data: kpis, isLoading: kpisLoading } = useDashboardKPIs();
  const { data: recentLeads, isLoading: leadsLoading } = useRecentLeads();
  const { data: todayAppointments, isLoading: appointmentsLoading } = useTodayAppointments();
  const { data: funnelData, isLoading: funnelLoading } = useFunnelData();
  const { data: quickStats, isLoading: statsLoading } = useQuickStats();

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Usuário';

  const kpiItems = [
    {
      title: 'Novos Leads',
      value: kpis?.leads.value || 0,
      change: kpis?.leads.change || '0%',
      trend: kpis?.leads.trend || 'up',
      icon: UserPlus,
      color: 'text-info',
      bgColor: 'bg-info-light',
    },
    {
      title: 'Avaliações Mês',
      value: kpis?.evaluations.value || 0,
      change: kpis?.evaluations.change || '0%',
      trend: kpis?.evaluations.trend || 'up',
      icon: Calendar,
      color: 'text-success',
      bgColor: 'bg-success-light',
    },
    {
      title: 'Taxa Conversão',
      value: `${kpis?.conversionRate.value || 0}%`,
      change: kpis?.conversionRate.change || '0%',
      trend: kpis?.conversionRate.trend || 'up',
      icon: TrendingUp,
      color: 'text-accent',
      bgColor: 'bg-accent-muted',
    },
    {
      title: 'Faturamento',
      value: formatCurrency(kpis?.revenue.value || 0),
      change: kpis?.revenue.change || '0%',
      trend: kpis?.revenue.trend || 'up',
      icon: DollarSign,
      color: 'text-success',
      bgColor: 'bg-success-light',
    },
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Olá, {userName}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Aqui está o resumo da sua clínica hoje.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>Última atualização: agora</span>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div 
        variants={itemVariants}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {kpiItems.map((kpi) => (
          <motion.div
            key={kpi.title}
            variants={itemVariants}
            className="card-elevated p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className={cn("p-2.5 rounded-xl", kpi.bgColor)}>
                <kpi.icon className={cn("w-5 h-5", kpi.color)} />
              </div>
              <div className={cn(
                "flex items-center gap-1 text-sm font-medium",
                kpi.trend === 'up' ? 'text-success' : 'text-destructive'
              )}>
                {kpi.trend === 'up' ? (
                  <ArrowUpRight className="w-4 h-4" />
                ) : (
                  <ArrowDownRight className="w-4 h-4" />
                )}
                {kpi.change}
              </div>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-display font-bold text-foreground">
                {kpi.value}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{kpi.title}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Funnel */}
        <motion.div variants={itemVariants} className="card-elevated p-5 lg:col-span-1">
          <h3 className="font-display font-semibold text-foreground mb-4">
            Funil de Vendas
          </h3>
          <div className="space-y-3">
            {(funnelData || []).map((item, index) => {
              const maxValue = funnelData?.[0]?.value || 1;
              const percentage = (item.value / maxValue) * 100;
              
              return (
                <div key={item.stage} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{item.stage}</span>
                    <span className="font-medium text-foreground">{item.value}</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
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
            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Taxa de conversão</span>
                <span className="font-semibold text-success">{kpis?.conversionRate.value || 0}%</span>
              </div>
            </div>
          )}
        </motion.div>

        {/* Recent Leads */}
        <motion.div variants={itemVariants} className="card-elevated p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-foreground">
              Leads Recentes
            </h3>
            <a href="/whatsapp" className="text-sm text-primary hover:underline">
              Ver todos
            </a>
          </div>
          <div className="space-y-3">
            {(recentLeads || []).length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Nenhum lead recente</p>
            ) : (
              (recentLeads || []).map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-accent flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-semibold text-primary">{lead.avatar}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {lead.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {lead.procedure}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "status-badge",
                      lead.status === 'Novo' && "status-new",
                      lead.status === 'Avaliação' && "status-active",
                      lead.status === 'Orçamento' && "status-pending",
                      lead.status === 'Fechado' && "status-completed"
                    )}>
                      {lead.status}
                    </span>
                    <p className="text-xs text-muted-foreground mt-1">{lead.time}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

        {/* Today's Appointments */}
        <motion.div variants={itemVariants} className="card-elevated p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-foreground">
              Agenda de Hoje
            </h3>
            <a href="/agenda" className="text-sm text-primary hover:underline">
              Ver agenda
            </a>
          </div>
          <div className="space-y-3">
            {(todayAppointments || []).length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Nenhuma consulta hoje</p>
            ) : (
              (todayAppointments || []).map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex flex-col items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-primary">{apt.time.split(':')[0]}</span>
                    <span className="text-xs text-primary/70">{apt.time.split(':')[1]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {apt.patient}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {apt.type} • {apt.doctor}
                    </p>
                  </div>
                  <Activity className={cn(
                    "w-4 h-4",
                    apt.type === 'Procedimento' ? 'text-destructive' : 'text-success'
                  )} />
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* Quick Stats Row */}
      <motion.div 
        variants={itemVariants}
        className="grid grid-cols-2 sm:grid-cols-4 gap-4"
      >
        <div className="card-elevated p-4 text-center">
          <MessageCircle className="w-6 h-6 text-success mx-auto mb-2" />
          <p className="text-lg font-bold text-foreground">{quickStats?.avgResponseTime || '—'}</p>
          <p className="text-xs text-muted-foreground">Tempo médio resposta</p>
        </div>
        <div className="card-elevated p-4 text-center">
          <Users className="w-6 h-6 text-info mx-auto mb-2" />
          <p className="text-lg font-bold text-foreground">{quickStats?.activePatients || 0}</p>
          <p className="text-xs text-muted-foreground">Pacientes ativos</p>
        </div>
        <div className="card-elevated p-4 text-center">
          <Calendar className="w-6 h-6 text-accent mx-auto mb-2" />
          <p className="text-lg font-bold text-foreground">{quickStats?.attendanceRate || 0}%</p>
          <p className="text-xs text-muted-foreground">Taxa comparecimento</p>
        </div>
        <div className="card-elevated p-4 text-center">
          <TrendingUp className="w-6 h-6 text-warning mx-auto mb-2" />
          <p className="text-lg font-bold text-foreground">{formatCurrency(quickStats?.avgTicket || 0)}</p>
          <p className="text-xs text-muted-foreground">Ticket médio</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
