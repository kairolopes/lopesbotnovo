import { motion } from 'framer-motion';
import { LucideIcon, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';

interface AnimatedKPICardProps {
  title: string;
  value: number;
  change: string;
  trend: 'up' | 'down';
  icon: LucideIcon;
  gradient: string;
  iconBg: string;
  glowColor: string;
  format?: 'number' | 'currency' | 'percentage';
  delay?: number;
}

function formatValue(value: number, format: 'number' | 'currency' | 'percentage'): string {
  if (format === 'currency') {
    if (value >= 1000000) {
      return `R$ ${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `R$ ${Math.floor(value / 1000)}k`;
    }
    return `R$ ${value.toLocaleString('pt-BR')}`;
  }
  if (format === 'percentage') {
    return `${value}%`;
  }
  return value.toString();
}

export function AnimatedKPICard({
  title,
  value,
  change,
  trend,
  icon: Icon,
  gradient,
  iconBg,
  glowColor,
  format = 'number',
  delay = 0,
}: AnimatedKPICardProps) {
  const { count } = useAnimatedCounter(value, { 
    duration: 1500, 
    delay: delay * 100 + 300 
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay * 0.1 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={cn(
        "relative overflow-hidden rounded-2xl p-5 border border-border/50 bg-gradient-to-br",
        gradient,
        "hover:shadow-lg transition-all duration-300",
        glowColor
      )}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={cn("p-3 rounded-xl text-white shadow-lg", iconBg, glowColor)}>
          <Icon className="w-5 h-5" />
        </div>
        <div className={cn(
          "flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-full",
          trend === 'up' 
            ? 'bg-success/10 text-success' 
            : 'bg-destructive/10 text-destructive'
        )}>
          {trend === 'up' ? (
            <ArrowUpRight className="w-3.5 h-3.5" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5" />
          )}
          {change}
        </div>
      </div>
      <p className="text-3xl font-display font-bold text-foreground mb-1 tabular-nums">
        {formatValue(count, format)}
      </p>
      <p className="text-sm text-muted-foreground">{title}</p>
    </motion.div>
  );
}
