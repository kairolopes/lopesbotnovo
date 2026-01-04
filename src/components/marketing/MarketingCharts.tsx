import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  FunnelChart,
  Funnel,
  LabelList,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Filter } from 'lucide-react';

interface TimelineData {
  date: string;
  leads: number;
  conversoes: number;
}

interface FunnelData {
  name: string;
  value: number;
  fill: string;
}

interface MarketingChartsProps {
  timelineData: TimelineData[];
  funnelData: FunnelData[];
}

const COLORS = {
  leads: 'hsl(var(--primary))',
  conversoes: 'hsl(var(--success))',
};

const FUNNEL_COLORS = [
  '#3b82f6', // blue - Novos
  '#8b5cf6', // purple - Qualificação
  '#f59e0b', // amber - Agendamento
  '#10b981', // green - Convertidos
  '#ef4444', // red - Perdidos
];

export function ConversionTimelineChart({ data }: { data: TimelineData[] }) {
  const hasData = data.length > 0 && data.some(d => d.leads > 0 || d.conversoes > 0);

  if (!hasData) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            Linha do Tempo de Conversões
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] flex items-center justify-center text-muted-foreground">
            Adicione leads para visualizar o gráfico
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          Linha do Tempo de Conversões
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorConversoes" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
              />
              <Area
                type="monotone"
                dataKey="leads"
                name="Novos Leads"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorLeads)"
              />
              <Area
                type="monotone"
                dataKey="conversoes"
                name="Conversões"
                stroke="hsl(var(--success))"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorConversoes)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary" />
            <span className="text-sm text-muted-foreground">Novos Leads</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-sm text-muted-foreground">Conversões</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function LeadsFunnelChart({ data }: { data: FunnelData[] }) {
  const hasData = data.length > 0 && data.some(d => d.value > 0);

  if (!hasData) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary" />
            Funil de Leads
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] flex items-center justify-center text-muted-foreground">
            Adicione leads para visualizar o funil
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Filter className="w-5 h-5 text-primary" />
          Funil de Leads
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 10, right: 30, left: 80, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" horizontal={false} />
              <XAxis 
                type="number" 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <YAxis 
                type="category" 
                dataKey="name" 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
                tickLine={false}
                axisLine={false}
                width={70}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 600 }}
                formatter={(value: number) => [`${value} leads`, 'Quantidade']}
              />
              <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function useChartData(leads: any[] | undefined, columns: any[] | undefined) {
  const timelineData = useMemo(() => {
    if (!leads || leads.length === 0) return [];

    // Group leads by week
    const weeklyData: Record<string, { leads: number; conversoes: number }> = {};
    const now = new Date();
    
    // Create last 8 weeks
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - (i * 7));
      const weekKey = weekStart.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
      weeklyData[weekKey] = { leads: 0, conversoes: 0 };
    }

    leads.forEach((lead: any) => {
      if (!lead.created_at) return;
      
      const createdDate = new Date(lead.created_at);
      const weeksSinceCreated = Math.floor((now.getTime() - createdDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
      
      if (weeksSinceCreated >= 0 && weeksSinceCreated < 8) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - (weeksSinceCreated * 7));
        const weekKey = weekStart.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
        
        if (weeklyData[weekKey]) {
          weeklyData[weekKey].leads++;
          if (lead.status === 'convertido') {
            weeklyData[weekKey].conversoes++;
          }
        }
      }
    });

    return Object.entries(weeklyData).map(([date, data]) => ({
      date,
      leads: data.leads,
      conversoes: data.conversoes,
    }));
  }, [leads]);

  const funnelData = useMemo(() => {
    if (!columns || columns.length === 0) return [];

    const statusOrder = ['Novos Leads', 'Em Qualificação', 'Agendamento', 'Convertidos', 'Perdidos'];
    const colors = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444'];

    return columns
      .sort((a, b) => {
        const aIndex = statusOrder.findIndex(s => a.name.includes(s) || s.includes(a.name));
        const bIndex = statusOrder.findIndex(s => b.name.includes(s) || s.includes(b.name));
        return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
      })
      .map((column, index) => ({
        name: column.name,
        value: column.cards?.length || 0,
        fill: colors[index % colors.length],
      }));
  }, [columns]);

  return { timelineData, funnelData };
}
