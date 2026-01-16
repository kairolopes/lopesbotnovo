import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Loader2,
  Plus,
  Sparkles,
  MessageSquare,
  Users,
  TrendingUp,
  Play,
  Pause,
  CheckCircle,
  Brain,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { useCampaigns, type Campaign } from '@/hooks/useReactivationCampaigns';
import { useLeadIntelligenceStats, useAnalyzeLeads } from '@/hooks/useLeadIntelligence';
import { CampaignCreatorDialog } from './CampaignCreatorDialog';
import { CampaignDetailPanel } from './CampaignDetailPanel';
import { CampaignScenarioSelector } from './CampaignScenarioSelector';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function ReactivationCampaignsTab() {
  const [showCreator, setShowCreator] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  const { data: campaigns, isLoading } = useCampaigns();
  const { data: stats, isLoading: isLoadingStats } = useLeadIntelligenceStats();
  const analyzeLeads = useAnalyzeLeads();

  const hasNoLeads = stats?.total === 0;

  const getStatusConfig = (status: string) => {
    const config: Record<string, { label: string; icon: typeof Play; color: string }> = {
      rascunho: { label: 'Rascunho', icon: Pause, color: 'text-muted-foreground' },
      ativa: { label: 'Ativa', icon: Play, color: 'text-success' },
      pausada: { label: 'Pausada', icon: Pause, color: 'text-warning' },
      concluida: { label: 'Concluída', icon: CheckCircle, color: 'text-primary' },
    };
    return config[status] || config.rascunho;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (selectedCampaignId) {
    return (
      <CampaignDetailPanel
        campaignId={selectedCampaignId}
        onBack={() => setSelectedCampaignId(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Campanhas de Reativação
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Mensagens personalizadas geradas pela IA ANGELL
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => analyzeLeads.mutate({ limit: 200 })}
            disabled={analyzeLeads.isPending}
            className="gap-2"
          >
            {analyzeLeads.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Brain className="w-4 h-4" />
            )}
            Analisar Leads
          </Button>
          <Button onClick={() => setShowCreator(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Nova Campanha
          </Button>
        </div>
      </div>

      {/* Alert if no leads analyzed */}
      {hasNoLeads && !isLoadingStats && (
        <Alert className="border-warning/50 bg-warning/10">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <AlertDescription>
            <strong>Nenhum lead analisado!</strong> Clique em "Analisar Leads" para processar 
            as conversas do WhatsApp e identificar leads para reativação.
          </AlertDescription>
        </Alert>
      )}

      {/* Scenario Cards - View Mode */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary" />
            Cenários de Conversas
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Clique em "Ver conversas" para acessar diretamente no WhatsApp Inbox
          </p>
        </CardHeader>
        <CardContent>
          <CampaignScenarioSelector mode="view" />
        </CardContent>
      </Card>

      <Separator />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{campaigns?.length || 0}</p>
                <p className="text-xs text-muted-foreground">Total Campanhas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                <Play className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {campaigns?.filter((c) => c.status === 'ativa').length || 0}
                </p>
                <p className="text-xs text-muted-foreground">Ativas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {campaigns?.reduce((acc, c) => acc + ((c as any)._count?.messages || 0), 0) || '-'}
                </p>
                <p className="text-xs text-muted-foreground">Leads Impactados</p>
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
                <p className="text-2xl font-bold">-</p>
                <p className="text-xs text-muted-foreground">Taxa Resposta</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaigns List */}
      {!campaigns?.length ? (
        <Card className="bg-card/50 border-border/50">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Sparkles className="w-12 h-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">Nenhuma campanha criada</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md mb-4">
              Crie campanhas de reativação para enviar mensagens personalizadas
              geradas pela IA ANGELL para seus leads inativos.
            </p>
            <Button onClick={() => setShowCreator(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Criar Primeira Campanha
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[500px]">
          <div className="grid gap-4">
            {campaigns.map((campaign, index) => {
              const statusConfig = getStatusConfig(campaign.status);
              const StatusIcon = statusConfig.icon;

              return (
                <motion.div
                  key={campaign.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card
                    className={cn(
                      'bg-card/50 border-border/50 hover:bg-muted/50 cursor-pointer transition-colors',
                      campaign.status === 'ativa' && 'border-success/30'
                    )}
                    onClick={() => setSelectedCampaignId(campaign.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium truncate">{campaign.name}</h3>
                            <Badge
                              variant={campaign.status === 'ativa' ? 'default' : 'outline'}
                              className={cn('gap-1', statusConfig.color)}
                            >
                              <StatusIcon className="w-3 h-3" />
                              {statusConfig.label}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {campaign.description || 'Campanha de reativação de leads'}
                          </p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span>
                              Score: {campaign.min_score}-{campaign.max_score}
                            </span>
                            <span>
                              Inatividade: {campaign.min_days_inactive}-{campaign.max_days_inactive} dias
                            </span>
                            <span>
                              Criada{' '}
                              {formatDistanceToNow(new Date(campaign.created_at), {
                                addSuffix: true,
                                locale: ptBR,
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Filters Preview */}
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {campaign.target_funnel_stages?.slice(0, 2).map((stage) => (
                            <Badge key={stage} variant="secondary" className="text-xs">
                              {stage}
                            </Badge>
                          ))}
                          {(campaign.target_funnel_stages?.length || 0) > 2 && (
                            <Badge variant="secondary" className="text-xs">
                              +{(campaign.target_funnel_stages?.length || 0) - 2}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </ScrollArea>
      )}

      {/* Creator Dialog */}
      <CampaignCreatorDialog
        open={showCreator}
        onOpenChange={setShowCreator}
        onSuccess={(campaignId) => setSelectedCampaignId(campaignId)}
      />
    </div>
  );
}
