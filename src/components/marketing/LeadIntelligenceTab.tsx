import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Brain,
  Flame,
  Snowflake,
  Target,
  TrendingUp,
  Users,
  RefreshCw,
  Loader2,
  ChevronRight,
  MessageSquare,
  Phone,
  Calendar,
  Filter,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  useLeadAnalysisList,
  useLeadIntelligenceStats,
  useAnalyzeLeads,
  getFunnelStageLabel,
  getObjectionLabel,
} from '@/hooks/useLeadIntelligence';
import { LeadScoreCard } from './LeadScoreCard';
import { FunnelChart, ObjectionChart } from './FunnelChart';
import { cn } from '@/lib/utils';

export function LeadIntelligenceTab() {
  const [funnelFilter, setFunnelFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<string>('all');

  const filters = {
    funnelStage: funnelFilter !== 'all' ? funnelFilter : undefined,
    minScore: scoreFilter === 'hot' ? 70 : scoreFilter === 'warm' ? 40 : undefined,
    maxScore: scoreFilter === 'cold' ? 39 : scoreFilter === 'warm' ? 69 : undefined,
  };

  const { data: leads, isLoading: isLoadingLeads } = useLeadAnalysisList(filters);
  const { data: stats, isLoading: isLoadingStats } = useLeadIntelligenceStats();
  const analyzeLeads = useAnalyzeLeads();

  const isLoading = isLoadingLeads || isLoadingStats;

  const handleAnalyze = () => {
    analyzeLeads.mutate({ limit: 100 });
  };

  if (isLoading && !leads?.length) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            Inteligência de Leads
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Análise automatizada de conversas para priorização de leads
          </p>
        </div>
        <Button
          onClick={handleAnalyze}
          disabled={analyzeLeads.isPending}
          className="gap-2"
        >
          {analyzeLeads.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Zap className="w-4 h-4" />
          )}
          Analisar Conversas
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.total || 0}</p>
                <p className="text-xs text-muted-foreground">Leads Analisados</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                <Flame className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.hotLeads || 0}</p>
                <p className="text-xs text-muted-foreground">Leads Quentes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <Snowflake className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.coldLeads || 0}</p>
                <p className="text-xs text-muted-foreground">Leads Frios</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                <Target className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.avgReactivationScore || 0}</p>
                <p className="text-xs text-muted-foreground">Score Médio</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {Object.keys(stats?.byProcedure || {}).length}
                </p>
                <p className="text-xs text-muted-foreground">Procedimentos</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-2 gap-6">
        <FunnelChart data={stats?.byFunnelStage || {}} />
        <ObjectionChart data={stats?.byObjection || {}} />
      </div>

      {/* Procedure Interest */}
      {stats?.byProcedure && Object.keys(stats.byProcedure).length > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <CardTitle className="text-lg">Procedimentos Mais Procurados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(stats.byProcedure)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([procedure, count]) => (
                  <Badge key={procedure} variant="secondary" className="text-sm">
                    {procedure}: {count}
                  </Badge>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Leads Table */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="text-lg">Leads para Reativação</CardTitle>
            <div className="flex items-center gap-2">
              <Select value={scoreFilter} onValueChange={setScoreFilter}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="Score" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="hot">🔥 Quentes</SelectItem>
                  <SelectItem value="warm">🌡️ Mornos</SelectItem>
                  <SelectItem value="cold">❄️ Frios</SelectItem>
                </SelectContent>
              </Select>

              <Select value={funnelFilter} onValueChange={setFunnelFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Estágio" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Estágios</SelectItem>
                  <SelectItem value="primeiro_contato">Primeiro Contato</SelectItem>
                  <SelectItem value="interesse_demonstrado">Interesse Demonstrado</SelectItem>
                  <SelectItem value="objecao_levantada">Objeção Levantada</SelectItem>
                  <SelectItem value="agendamento_tentado">Agendamento Tentado</SelectItem>
                  <SelectItem value="adiado">Adiado</SelectItem>
                  <SelectItem value="inativo">Inativo</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!leads?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <Brain className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum lead analisado ainda.</p>
              <p className="text-sm mt-1">
                Clique em "Analisar Conversas" para começar.
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lead</TableHead>
                    <TableHead>Estágio</TableHead>
                    <TableHead>Procedimento</TableHead>
                    <TableHead>Objeção</TableHead>
                    <TableHead>Score</TableHead>
                    <TableHead>Dias Inativo</TableHead>
                    <TableHead>Ação Sugerida</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leads.map((lead, index) => (
                    <motion.tr
                      key={lead.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.02 }}
                      className="group hover:bg-muted/50"
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {lead.conversation?.patient?.full_name || 
                             lead.conversation?.profile_name || 
                             'Desconhecido'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {lead.conversation?.phone}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {getFunnelStageLabel(lead.funnel_stage)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {lead.procedure_interest ? (
                          <Badge variant="secondary" className="text-xs">
                            {lead.procedure_interest}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {lead.objection_type && lead.objection_type !== 'nenhuma' ? (
                          <Badge 
                            variant="outline" 
                            className={cn(
                              'text-xs',
                              lead.objection_type === 'preco' && 'border-destructive/50 text-destructive',
                              lead.objection_type === 'tempo' && 'border-warning/50 text-warning',
                              lead.objection_type === 'concorrencia' && 'border-orange-500/50 text-orange-500'
                            )}
                          >
                            {getObjectionLabel(lead.objection_type)}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <LeadScoreCard score={lead.reactivation_score} size="sm" showLabel={false} />
                      </TableCell>
                      <TableCell>
                        <span className={cn(
                          'text-sm',
                          lead.days_inactive <= 3 && 'text-success',
                          lead.days_inactive > 3 && lead.days_inactive <= 7 && 'text-warning',
                          lead.days_inactive > 7 && 'text-destructive'
                        )}>
                          {lead.days_inactive}d
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-xs text-muted-foreground truncate cursor-help">
                                {lead.suggested_action || '-'}
                              </p>
                            </TooltipTrigger>
                            <TooltipContent side="left" className="max-w-[300px]">
                              <p className="text-sm">{lead.suggested_action}</p>
                              {lead.analysis_summary && (
                                <p className="text-xs text-muted-foreground mt-2">
                                  {lead.analysis_summary}
                                </p>
                              )}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
