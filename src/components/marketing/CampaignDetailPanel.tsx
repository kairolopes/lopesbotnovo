import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  Loader2,
  MessageSquare,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  useCampaign,
  useCampaignMessages,
  useMatchingLeads,
  useGenerateMessages,
  useSendMessage,
  useUpdateCampaign,
  type CampaignMessage,
} from '@/hooks/useReactivationCampaigns';
import { getFunnelStageLabel } from '@/hooks/useLeadIntelligence';
import { LeadScoreCard } from './LeadScoreCard';

interface CampaignDetailPanelProps {
  campaignId: string;
  onBack: () => void;
}

export function CampaignDetailPanel({ campaignId, onBack }: CampaignDetailPanelProps) {
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [previewMessage, setPreviewMessage] = useState<CampaignMessage | null>(null);

  const { data: campaign, isLoading: isLoadingCampaign } = useCampaign(campaignId);
  const { data: messages, isLoading: isLoadingMessages } = useCampaignMessages(campaignId);

  const filters = campaign ? {
    targetFunnelStages: campaign.target_funnel_stages?.length ? campaign.target_funnel_stages : undefined,
    targetObjectionTypes: campaign.target_objection_types?.length ? campaign.target_objection_types : undefined,
    minScore: campaign.min_score,
    maxScore: campaign.max_score,
    minDaysInactive: campaign.min_days_inactive,
    maxDaysInactive: campaign.max_days_inactive,
  } : {};

  const { data: matchingLeads, isLoading: isLoadingLeads } = useMatchingLeads(filters);

  const generateMessages = useGenerateMessages();
  const sendMessage = useSendMessage();
  const updateCampaign = useUpdateCampaign();

  const existingLeadIds = new Set(messages?.map((m) => m.lead_analysis_id) || []);
  const availableLeads = matchingLeads?.filter((l: any) => !existingLeadIds.has(l.id)) || [];

  const handleSelectAll = () => {
    if (selectedLeads.length === availableLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(availableLeads.map((l: any) => l.id));
    }
  };

  const handleToggleLead = (leadId: string) => {
    setSelectedLeads((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleGenerateMessages = async () => {
    if (selectedLeads.length === 0) return;

    await generateMessages.mutateAsync({
      campaignId,
      leadIds: selectedLeads,
    });

    setSelectedLeads([]);
  };

  const handleActivateCampaign = async () => {
    await updateCampaign.mutateAsync({
      id: campaignId,
      data: { status: 'ativa' },
    });
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
      pendente: { label: 'Pendente', variant: 'secondary' },
      enviada: { label: 'Enviada', variant: 'default' },
      entregue: { label: 'Entregue', variant: 'default' },
      lida: { label: 'Lida', variant: 'default' },
      respondida: { label: 'Respondida', variant: 'default' },
      erro: { label: 'Erro', variant: 'destructive' },
    };

    const { label, variant } = config[status] || { label: status, variant: 'outline' };
    return <Badge variant={variant}>{label}</Badge>;
  };

  if (isLoadingCampaign) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Campanha não encontrada</p>
        <Button variant="outline" onClick={onBack} className="mt-4">
          Voltar
        </Button>
      </div>
    );
  }

  const pendingMessages = messages?.filter((m) => m.status === 'pendente') || [];
  const sentMessages = messages?.filter((m) => m.status !== 'pendente') || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h2 className="text-xl font-semibold">{campaign.name}</h2>
          <p className="text-sm text-muted-foreground">
            {campaign.description || 'Campanha de reativação de leads'}
          </p>
        </div>
        <Badge
          variant={campaign.status === 'ativa' ? 'default' : 'secondary'}
          className="capitalize"
        >
          {campaign.status}
        </Badge>
        {campaign.status === 'rascunho' && (
          <Button onClick={handleActivateCampaign} className="gap-2">
            <Play className="w-4 h-4" />
            Ativar Campanha
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-card/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{matchingLeads?.length || 0}</p>
            <p className="text-xs text-muted-foreground">Leads Elegíveis</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{messages?.length || 0}</p>
            <p className="text-xs text-muted-foreground">Mensagens Geradas</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{pendingMessages.length}</p>
            <p className="text-xs text-muted-foreground">Aguardando Envio</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">
              {messages?.filter((m) => m.status === 'respondida').length || 0}
            </p>
            <p className="text-xs text-muted-foreground">Respostas</p>
          </CardContent>
        </Card>
      </div>

      {/* Generate Messages Section */}
      {availableLeads.length > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="w-5 h-5" />
                Leads Disponíveis ({availableLeads.length})
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                >
                  {selectedLeads.length === availableLeads.length
                    ? 'Desmarcar Todos'
                    : 'Selecionar Todos'}
                </Button>
                <Button
                  size="sm"
                  disabled={selectedLeads.length === 0 || generateMessages.isPending}
                  onClick={handleGenerateMessages}
                  className="gap-2"
                >
                  {generateMessages.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Gerar Mensagens ({selectedLeads.length})
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px]">
                      <Checkbox
                        checked={selectedLeads.length === availableLeads.length && availableLeads.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Lead</TableHead>
                    <TableHead>Estágio</TableHead>
                    <TableHead>Procedimento</TableHead>
                    <TableHead>Score</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {availableLeads.map((lead: any) => (
                    <TableRow key={lead.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedLeads.includes(lead.id)}
                          onCheckedChange={() => handleToggleLead(lead.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">
                          {lead.conversation?.patient?.full_name ||
                            lead.conversation?.profile_name ||
                            'Desconhecido'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {getFunnelStageLabel(lead.funnel_stage)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {lead.procedure_interest || '-'}
                      </TableCell>
                      <TableCell>
                        <LeadScoreCard score={lead.reactivation_score} size="sm" showLabel={false} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Generated Messages */}
      {messages && messages.length > 0 && (
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Mensagens Geradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {messages.map((msg, index) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="p-4 border rounded-lg bg-background/50 hover:bg-muted/50 cursor-pointer"
                    onClick={() => setPreviewMessage(msg)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">
                            {msg.lead_analysis?.conversation?.patient?.full_name ||
                              msg.lead_analysis?.conversation?.profile_name ||
                              'Lead'}
                          </span>
                          {getStatusBadge(msg.status)}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {msg.generated_message}
                        </p>
                      </div>
                      {msg.status === 'pendente' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            sendMessage.mutate(msg.id);
                          }}
                          disabled={sendMessage.isPending}
                          className="shrink-0 gap-1"
                        >
                          <Send className="w-3 h-3" />
                          Enviar
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Message Preview Dialog */}
      <Dialog open={!!previewMessage} onOpenChange={() => setPreviewMessage(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Preview da Mensagem</DialogTitle>
          </DialogHeader>
          {previewMessage && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">
                  {previewMessage.lead_analysis?.conversation?.patient?.full_name ||
                    previewMessage.lead_analysis?.conversation?.profile_name}
                </span>
                {getStatusBadge(previewMessage.status)}
              </div>

              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="whitespace-pre-wrap">{previewMessage.generated_message}</p>
              </div>

              {previewMessage.status === 'pendente' && (
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPreviewMessage(null)}
                  >
                    Fechar
                  </Button>
                  <Button
                    onClick={() => {
                      sendMessage.mutate(previewMessage.id);
                      setPreviewMessage(null);
                    }}
                    disabled={sendMessage.isPending}
                    className="gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Enviar Mensagem
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
