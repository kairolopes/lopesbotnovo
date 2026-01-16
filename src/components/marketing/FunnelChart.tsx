import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { getFunnelStageLabel } from '@/hooks/useLeadIntelligence';

interface FunnelChartProps {
  data: Record<string, number>;
  title?: string;
}

const FUNNEL_ORDER = [
  'primeiro_contato',
  'interesse_demonstrado',
  'objecao_levantada',
  'agendamento_tentado',
  'adiado',
  'inativo',
  'perdido_concorrencia',
];

const FUNNEL_COLORS: Record<string, string> = {
  primeiro_contato: 'bg-info',
  interesse_demonstrado: 'bg-primary',
  objecao_levantada: 'bg-warning',
  agendamento_tentado: 'bg-success',
  adiado: 'bg-muted-foreground',
  inativo: 'bg-secondary-foreground/50',
  perdido_concorrencia: 'bg-destructive',
};

export function FunnelChart({ data, title = 'Funil de Conversão' }: FunnelChartProps) {
  const sortedData = useMemo(() => {
    const total = Object.values(data).reduce((sum, val) => sum + val, 0);
    
    return FUNNEL_ORDER
      .filter(stage => data[stage] !== undefined && data[stage] > 0)
      .map((stage, index) => ({
        stage,
        label: getFunnelStageLabel(stage),
        count: data[stage],
        percentage: total > 0 ? (data[stage] / total) * 100 : 0,
        color: FUNNEL_COLORS[stage] || 'bg-primary',
        width: 100 - (index * 8), // Progressive narrowing
      }));
  }, [data]);

  const total = Object.values(data).reduce((sum, val) => sum + val, 0);

  if (sortedData.length === 0) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            Nenhum dado disponível. Execute a análise de leads para ver o funil.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          <span>{title}</span>
          <span className="text-sm font-normal text-muted-foreground">
            Total: {total} leads
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedData.map((item, index) => (
            <motion.div
              key={item.stage}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative"
            >
              <div 
                className={cn(
                  'h-12 rounded-lg flex items-center justify-between px-4 transition-all',
                  item.color
                )}
                style={{ 
                  width: `${item.width}%`,
                  marginLeft: `${(100 - item.width) / 2}%`,
                }}
              >
                <span className="text-sm font-medium text-white truncate">
                  {item.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    {item.count}
                  </span>
                  <span className="text-xs text-white/80">
                    ({item.percentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface ObjectionChartProps {
  data: Record<string, number>;
}

const OBJECTION_COLORS: Record<string, string> = {
  preco: 'bg-destructive',
  tempo: 'bg-warning',
  distancia: 'bg-info',
  medo: 'bg-purple-500',
  concorrencia: 'bg-orange-500',
  familia: 'bg-pink-500',
};

const OBJECTION_LABELS: Record<string, string> = {
  preco: 'Preço',
  tempo: 'Tempo',
  distancia: 'Distância',
  medo: 'Medo',
  concorrencia: 'Concorrência',
  familia: 'Família',
};

export function ObjectionChart({ data }: ObjectionChartProps) {
  const sortedData = useMemo(() => {
    const total = Object.values(data).reduce((sum, val) => sum + val, 0);
    
    return Object.entries(data)
      .filter(([_, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([objection, count]) => ({
        objection,
        label: OBJECTION_LABELS[objection] || objection,
        count,
        percentage: total > 0 ? (count / total) * 100 : 0,
        color: OBJECTION_COLORS[objection] || 'bg-primary',
      }));
  }, [data]);

  const total = Object.values(data).reduce((sum, val) => sum + val, 0);

  if (sortedData.length === 0) {
    return (
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">Objeções Identificadas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            Nenhuma objeção identificada ainda.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/50 border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          <span>Objeções Identificadas</span>
          <span className="text-sm font-normal text-muted-foreground">
            Total: {total}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedData.map((item, index) => (
            <motion.div
              key={item.objection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="space-y-1"
            >
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">{item.label}</span>
                <span className="text-sm text-muted-foreground">
                  {item.count} ({item.percentage.toFixed(1)}%)
                </span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.percentage}%` }}
                  transition={{ duration: 0.5, delay: index * 0.05 }}
                  className={cn('h-full rounded-full', item.color)}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
