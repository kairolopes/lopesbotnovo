import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Flame, Snowflake, ThermometerSun } from 'lucide-react';

interface LeadScoreCardProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export function LeadScoreCard({ score, size = 'md', showLabel = true }: LeadScoreCardProps) {
  const getScoreColor = () => {
    if (score >= 70) return 'text-success bg-success/10 border-success/20';
    if (score >= 40) return 'text-warning bg-warning/10 border-warning/20';
    return 'text-destructive bg-destructive/10 border-destructive/20';
  };

  const getScoreIcon = () => {
    if (score >= 70) return <Flame className="w-3 h-3" />;
    if (score >= 40) return <ThermometerSun className="w-3 h-3" />;
    return <Snowflake className="w-3 h-3" />;
  };

  const getScoreLabel = () => {
    if (score >= 70) return 'Quente';
    if (score >= 40) return 'Morno';
    return 'Frio';
  };

  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-sm px-2 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  return (
    <Badge 
      variant="outline" 
      className={cn(
        'font-medium gap-1',
        getScoreColor(),
        sizeClasses[size]
      )}
    >
      {getScoreIcon()}
      <span>{score}</span>
      {showLabel && <span className="opacity-75">• {getScoreLabel()}</span>}
    </Badge>
  );
}

interface ScoreProgressProps {
  score: number;
  className?: string;
}

export function ScoreProgress({ score, className }: ScoreProgressProps) {
  const getGradient = () => {
    if (score >= 70) return 'from-success to-success/70';
    if (score >= 40) return 'from-warning to-warning/70';
    return 'from-destructive to-destructive/70';
  };

  return (
    <div className={cn('w-full', className)}>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-muted-foreground">Score de Reativação</span>
        <span className="text-sm font-medium">{score}/100</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div 
          className={cn('h-full bg-gradient-to-r rounded-full transition-all duration-500', getGradient())}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
