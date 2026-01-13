import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  MessageCircleOff, 
  Clock, 
  TrendingUp, 
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Users,
  Timer,
  Target,
  ExternalLink,
  MessageCircle
} from 'lucide-react';
import { useConversationAnalysis, AnalysisType } from '@/hooks/useConversationAnalysis';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useNavigate } from 'react-router-dom';
import { ConversationChatPanel } from './ConversationChatPanel';

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

const analysisOptions: { type: AnalysisType; label: string; description: string; icon: React.ReactNode }[] = [
  { type: 'completa', label: 'Análise Completa', description: 'Diagnóstico completo com todas as métricas', icon: <Brain className="h-4 w-4" /> },
  { type: 'abandono', label: 'Análise de Abandono', description: 'Foco em conversas sem resposta', icon: <MessageCircleOff className="h-4 w-4" /> },
  { type: 'conversao', label: 'Análise de Conversão', description: 'Padrões de sucesso e gargalos', icon: <TrendingUp className="h-4 w-4" /> },
  { type: 'tempo_resposta', label: 'Tempo de Resposta', description: 'Impacto do tempo na conversão', icon: <Clock className="h-4 w-4" /> },
];

export function ConversationAnalysisTab() {
  const navigate = useNavigate();
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisType>('completa');
  const { 
    stats, 
    isLoadingStats, 
    analysis, 
    isAnalyzing, 
    error,
    generateAnalysis,
    clearAnalysis,
    refetchStats 
  } = useConversationAnalysis();

  const handleRunAnalysis = () => {
    generateAnalysis(selectedAnalysis);
  };

  const goToConversation = (conversationId: string) => {
    navigate(`/whatsapp?conversation=${conversationId}`);
  };

  // Dados para o gráfico de pizza
  const pieData = stats ? [
    { name: 'Respondidas', value: stats.respondidas, color: COLORS[0] },
    { name: 'Aguardando', value: stats.aguardandoResposta, color: COLORS[1] },
    { name: 'Sem resposta', value: stats.semResposta, color: COLORS[2] },
    { name: 'Vazias', value: stats.conversasVazias, color: COLORS[3] },
  ].filter(d => d.value > 0) : [];

  // Dados para o gráfico de barras
  const barData = stats ? [
    { name: 'Até 5min', value: stats.porTempoResposta.ate5min },
    { name: '5-30min', value: stats.porTempoResposta.ate30min },
    { name: '30-60min', value: stats.porTempoResposta.ate1h },
    { name: '1-24h', value: stats.porTempoResposta.ate24h },
    { name: '+24h', value: stats.porTempoResposta.mais24h },
    { name: 'Nunca', value: stats.porTempoResposta.nuncaRespondido },
  ] : [];

  return (
    <Tabs defaultValue="metrics" className="space-y-6">
      <TabsList>
        <TabsTrigger value="metrics" className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          Métricas
        </TabsTrigger>
        <TabsTrigger value="chat" className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4" />
          Chat IA
        </TabsTrigger>
      </TabsList>

      <TabsContent value="metrics" className="space-y-6">
        {/* Cards de Resumo */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sem Resposta</CardTitle>
              <MessageCircleOff className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-destructive">{stats?.semResposta || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    conversas nunca respondidas
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Aguardando Resposta</CardTitle>
              <AlertTriangle className="h-4 w-4 text-warning" />
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-warning">{stats?.aguardandoResposta || 0}</div>
                  <p className="text-xs text-muted-foreground">
                    clientes esperando resposta
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Taxa de Resposta</CardTitle>
              <Target className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{stats?.taxaResposta || 0}%</div>
                  <p className="text-xs text-muted-foreground">
                    das conversas foram respondidas
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tempo Médio</CardTitle>
              <Timer className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {stats?.tempoMedioRespostaMinutos 
                      ? stats.tempoMedioRespostaMinutos < 60 
                        ? `${Math.round(stats.tempoMedioRespostaMinutos)}min`
                        : `${Math.round(stats.tempoMedioRespostaMinutos / 60)}h`
                      : 'N/A'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    para primeira resposta
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Gráficos */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Distribuição das Conversas
              </CardTitle>
              <CardDescription>Status atual de todas as conversas</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <Skeleton className="h-[250px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Tempo de Primeira Resposta
              </CardTitle>
              <CardDescription>Distribuição por faixa de tempo</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <Skeleton className="h-[250px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={barData}>
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Conversas Críticas */}
        {stats && stats.conversasCriticas.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Conversas Críticas
              </CardTitle>
              <CardDescription>
                Conversas que precisam de atenção imediata
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[200px]">
                <div className="space-y-2">
                  {stats.conversasCriticas.map((conv) => (
                    <div 
                      key={conv.id} 
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted cursor-pointer transition-colors"
                      onClick={() => goToConversation(conv.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-medium">{conv.profileName || 'Sem nome'}</p>
                          <p className="text-sm text-muted-foreground">{conv.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={conv.situacao === 'Nunca respondido' ? 'destructive' : 'secondary'}>
                          {conv.situacao}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {conv.totalMsgsCliente} msgs
                        </span>
                        <ExternalLink className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Menu de Análise IA */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Análise ANGELL
                </CardTitle>
                <CardDescription>
                  Selecione o tipo de análise e execute quando quiser
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => refetchStats()}
                disabled={isLoadingStats}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingStats ? 'animate-spin' : ''}`} />
                Atualizar dados
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Opções de análise */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {analysisOptions.map((option) => (
                <div
                  key={option.type}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedAnalysis === option.type 
                      ? 'border-primary bg-primary/5' 
                      : 'border-border hover:border-primary/50'
                  }`}
                  onClick={() => setSelectedAnalysis(option.type)}
                >
                  <div className="flex items-center gap-2 mb-2">
                    {option.icon}
                    <span className="font-medium text-sm">{option.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{option.description}</p>
                </div>
              ))}
            </div>

            {/* Botão de executar */}
            <div className="flex gap-3">
              <Button 
                onClick={handleRunAnalysis}
                disabled={isAnalyzing}
                className="flex-1"
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Analisando...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    Executar Análise
                  </>
                )}
              </Button>
              {analysis && (
                <Button variant="outline" onClick={clearAnalysis}>
                  Limpar
                </Button>
              )}
            </div>

            {/* Erro */}
            {error && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {/* Resultado da análise */}
            {analysis && (
              <Card className="bg-muted/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Resultado da Análise
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px] pr-4">
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <div 
                        className="whitespace-pre-wrap text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{ 
                          __html: analysis
                            .replace(/## /g, '<h2 class="text-lg font-bold mt-4 mb-2">')
                            .replace(/### /g, '<h3 class="text-md font-semibold mt-3 mb-1">')
                            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                            .replace(/\n/g, '<br/>') 
                        }}
                      />
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="chat">
        <ConversationChatPanel />
      </TabsContent>
    </Tabs>
  );
}
