import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  Users,
  Target,
  Filter,
  Plus,
  Loader2,
  ArrowUpRight,
  MessageSquare,
  Clock,
  Sparkles,
  Brain,
  RefreshCw,
  DollarSign,
  Activity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useMarketingColumns,
  useMarketingStats,
  useMarketingLeads,
} from '@/hooks/useMarketingKanban';
import { useAngellMarketing } from '@/hooks/useAngellMarketing';
import { 
  ConversionTimelineChart, 
  LeadsFunnelChart, 
  useChartData 
} from '@/components/marketing/MarketingCharts';
import { cn } from '@/lib/utils';

const sourceColors: Record<string, string> = {
  instagram: 'bg-pink-500/10 text-pink-500 border-pink-500/20',
  google: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  indicacao: 'bg-green-500/10 text-green-500 border-green-500/20',
  facebook: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
  tiktok: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  direto: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
};

const sourceLabels: Record<string, string> = {
  instagram: 'Instagram',
  google: 'Google',
  indicacao: 'Indicação',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  direto: 'Direto',
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export default function Marketing() {
  const [activeTab, setActiveTab] = useState('overview');
  const { columns, isLoading: isLoadingColumns } = useMarketingColumns();
  const { stats, isLoading: isLoadingStats } = useMarketingStats();
  const { leads, isLoading: isLoadingLeads } = useMarketingLeads();
  const { analysis, isLoading: isAnalyzing, generateAnalysis, clearAnalysis } = useAngellMarketing();

  const isLoading = isLoadingColumns || isLoadingStats || isLoadingLeads;

  // Chart data
  const { timelineData, funnelData } = useChartData(leads, columns);
  const engagementData = useMemo(() => {
    if (!leads) return null;

    const sources = Object.entries(stats?.bySource || {}).map(([source, count]) => ({
      source,
      count,
      percentage: stats?.totalLeads ? ((count / stats.totalLeads) * 100).toFixed(1) : '0',
    }));

    return {
      sources: sources.sort((a, b) => b.count - a.count),
    };
  }, [leads, stats]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Marketing</h1>
          <p className="text-muted-foreground mt-1">
            Análise de leads, conversões e insights da ANGELL
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="w-4 h-4" />
            Filtros
          </Button>
          <Button size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Lead
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-info/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-info" />
              </div>
              <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                <ArrowUpRight className="w-3 h-3 mr-1" />
                12%
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold">{stats?.totalLeads || 0}</p>
              <p className="text-sm text-muted-foreground">Total de Leads</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                <Target className="w-5 h-5 text-success" />
              </div>
              <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                <ArrowUpRight className="w-3 h-3 mr-1" />
                8%
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold">{stats?.convertedLeads || 0}</p>
              <p className="text-sm text-muted-foreground">Convertidos</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-warning" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold">{stats?.conversionRate.toFixed(1)}%</p>
              <p className="text-sm text-muted-foreground">Taxa de Conversão</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold">{formatCurrency(stats?.totalActual || 0)}</p>
              <p className="text-sm text-muted-foreground">Receita Convertida</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full sm:w-auto grid-cols-3 sm:inline-grid">
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            <span className="hidden sm:inline">Visão Geral</span>
          </TabsTrigger>
          <TabsTrigger value="kanban" className="gap-2">
            <Target className="w-4 h-4" />
            <span className="hidden sm:inline">Pipeline</span>
          </TabsTrigger>
          <TabsTrigger value="insights" className="gap-2">
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">Insights ANGELL</span>
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Charts Row */}
          <div className="grid lg:grid-cols-2 gap-6">
            <ConversionTimelineChart data={timelineData} />
            <LeadsFunnelChart data={funnelData} />
          </div>

          {/* Source & Status Row */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Sources Chart */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Origem dos Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {engagementData?.sources.map((source) => (
                    <div key={source.source} className="flex items-center gap-3">
                      <Badge variant="outline" className={cn("text-xs", sourceColors[source.source])}>
                        {sourceLabels[source.source] || source.source}
                      </Badge>
                      <div className="flex-1">
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${source.percentage}%` }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="h-full bg-primary rounded-full"
                          />
                        </div>
                      </div>
                      <span className="text-sm font-medium w-12 text-right">{source.count}</span>
                      <span className="text-xs text-muted-foreground w-10 text-right">{source.percentage}%</span>
                    </div>
                  ))}
                  {(!engagementData?.sources || engagementData.sources.length === 0) && (
                    <p className="text-center text-muted-foreground py-4">Nenhum dado disponível</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Status Distribution */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Status dos Leads
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(stats?.byStatus || {}).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                      <span className="font-medium capitalize">{status}</span>
                      <Badge variant="secondary">{count}</Badge>
                    </div>
                  ))}
                  {(!stats?.byStatus || Object.keys(stats.byStatus).length === 0) && (
                    <p className="text-center text-muted-foreground py-4">Nenhum dado disponível</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Kanban Tab */}
        <TabsContent value="kanban" className="mt-6">
          <div className="flex gap-4 overflow-x-auto pb-4">
            {columns?.map((column) => (
              <div
                key={column.id}
                className="flex-shrink-0 w-72 bg-secondary/30 rounded-xl p-3"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: column.color || '#3b82f6' }}
                    />
                    <h3 className="font-medium text-sm">{column.name}</h3>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {column.cards.length}
                  </Badge>
                </div>
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {column.cards.map((card) => (
                      <motion.div
                        key={card.id}
                        layoutId={card.id}
                        className="p-3 bg-card rounded-lg border border-border/50 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                      >
                        <p className="font-medium text-sm">{card.title}</p>
                        {card.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {card.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          {card.engagement_score !== null && (
                            <Badge variant="outline" className="text-xs gap-1">
                              <MessageSquare className="w-3 h-3" />
                              {card.engagement_score}%
                            </Badge>
                          )}
                          {card.response_time_avg !== null && (
                            <Badge variant="outline" className="text-xs gap-1">
                              <Clock className="w-3 h-3" />
                              {card.response_time_avg}min
                            </Badge>
                          )}
                        </div>
                      </motion.div>
                    ))}
                    {column.cards.length === 0 && (
                      <p className="text-center text-muted-foreground text-sm py-4">
                        Nenhum card
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="mt-6 space-y-6">
          {/* Analysis Type Buttons */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => generateAnalysis('complete')}
              disabled={isAnalyzing}
              className="gap-2"
            >
              {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Análise Completa
            </Button>
            <Button
              variant="outline"
              onClick={() => generateAnalysis('behavior')}
              disabled={isAnalyzing}
              className="gap-2"
            >
              <Activity className="w-4 h-4" />
              Comportamento
            </Button>
            <Button
              variant="outline"
              onClick={() => generateAnalysis('investment')}
              disabled={isAnalyzing}
              className="gap-2"
            >
              <DollarSign className="w-4 h-4" />
              Investimentos
            </Button>
            {analysis && (
              <Button variant="ghost" size="sm" onClick={clearAnalysis} className="gap-2">
                <RefreshCw className="w-4 h-4" />
                Limpar
              </Button>
            )}
          </div>

          {/* AI Analysis Result */}
          {(analysis || isAnalyzing) && (
            <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Brain className="w-5 h-5 text-primary animate-pulse" />
                  Análise ANGELL
                  {isAnalyzing && (
                    <Badge variant="secondary" className="ml-2">
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                      Analisando...
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-[500px]">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {analysis || 'Gerando análise com base nos seus dados reais...'}
                    </div>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Quick Stats Cards */}
          {!analysis && !isAnalyzing && (
            <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Insights Rápidos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-card/80 border border-border/50">
                  <h4 className="font-medium flex items-center gap-2 mb-2">
                    <TrendingUp className="w-4 h-4 text-success" />
                    Melhor Canal de Conversão
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {engagementData?.sources[0] 
                      ? `${sourceLabels[engagementData.sources[0].source] || engagementData.sources[0].source} é sua melhor fonte de leads com ${engagementData.sources[0].count} contatos.`
                      : 'Adicione leads para ver insights.'}
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-card/80 border border-border/50">
                  <h4 className="font-medium flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-info" />
                    Recomendação de Investimento
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Com base nos dados atuais, recomendamos aumentar o investimento em campanhas de 
                    {engagementData?.sources[0] 
                      ? ` ${sourceLabels[engagementData.sources[0].source] || engagementData.sources[0].source}` 
                      : ' redes sociais'} 
                    para maximizar conversões.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-card/80 border border-border/50">
                  <h4 className="font-medium flex items-center gap-2 mb-2">
                    <MessageSquare className="w-4 h-4 text-warning" />
                    Comportamento dos Leads
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {stats?.totalLeads && stats.totalLeads > 0
                      ? `Sua taxa de conversão atual é de ${stats.conversionRate.toFixed(1)}%. Leads que recebem resposta em menos de 5 minutos têm 3x mais chance de conversão.`
                      : 'Adicione leads para analisar comportamento.'}
                  </p>
                </div>

                <div className="text-center pt-4">
                  <p className="text-sm text-muted-foreground mb-3">
                    Clique em um dos botões acima para gerar uma análise completa com IA
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
