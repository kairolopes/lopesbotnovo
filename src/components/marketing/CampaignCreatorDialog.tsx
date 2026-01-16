import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Sparkles, X, Clock } from 'lucide-react';
import { useCreateCampaign, useMatchingLeads } from '@/hooks/useReactivationCampaigns';
import { getFunnelStageLabel, getObjectionLabel, useLeadIntelligenceStats, useAnalyzeLeads } from '@/hooks/useLeadIntelligence';

interface CampaignCreatorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (campaignId: string) => void;
}

const FUNNEL_STAGES = [
  'primeiro_contato',
  'interesse_demonstrado',
  'objecao_levantada',
  'agendamento_tentado',
  'adiado',
  'inativo',
];

const OBJECTION_TYPES = [
  'preco',
  'tempo',
  'distancia',
  'medo',
  'concorrencia',
  'familia',
];

export function CampaignCreatorDialog({
  open,
  onOpenChange,
  onSuccess,
}: CampaignCreatorDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [messageTemplate, setMessageTemplate] = useState('');
  const [selectedStages, setSelectedStages] = useState<string[]>([]);
  const [selectedObjections, setSelectedObjections] = useState<string[]>([]);
  const [scoreRange, setScoreRange] = useState([0, 100]);
  const [daysRange, setDaysRange] = useState([0, 120]);
  const [onlyWaitingResponse, setOnlyWaitingResponse] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);

  const createCampaign = useCreateCampaign();
  const { data: stats, refetch: refetchStats } = useLeadIntelligenceStats();
  const analyzeLeads = useAnalyzeLeads();

  // Trigger fresh analysis when dialog opens
  useEffect(() => {
    if (open && !isAnalyzing && !analysisComplete) {
      setIsAnalyzing(true);
      analyzeLeads.mutateAsync({ limit: 200, clearPrevious: true })
        .then(() => {
          setAnalysisComplete(true);
          refetchStats();
        })
        .catch((error) => {
          console.error('Error analyzing leads:', error);
        })
        .finally(() => {
          setIsAnalyzing(false);
        });
    }
  }, [open]);

  const filters = {
    targetFunnelStages: selectedStages.length > 0 ? selectedStages : undefined,
    targetObjectionTypes: selectedObjections.length > 0 ? selectedObjections : undefined,
    minScore: scoreRange[0],
    maxScore: scoreRange[1],
    minDaysInactive: daysRange[0],
    maxDaysInactive: daysRange[1],
    onlyWaitingResponse,
  };

  const { data: matchingLeads, isLoading: isLoadingLeads } = useMatchingLeads(filters);

  const toggleStage = (stage: string) => {
    setSelectedStages((prev) =>
      prev.includes(stage) ? prev.filter((s) => s !== stage) : [...prev, stage]
    );
  };

  const toggleObjection = (objection: string) => {
    setSelectedObjections((prev) =>
      prev.includes(objection) ? prev.filter((o) => o !== objection) : [...prev, objection]
    );
  };

  const handleSubmit = async () => {
    if (!name.trim()) return;

    const result = await createCampaign.mutateAsync({
      name,
      description,
      messageTemplate,
      targetFunnelStages: selectedStages,
      targetObjectionTypes: selectedObjections,
      minScore: scoreRange[0],
      maxScore: scoreRange[1],
      minDaysInactive: daysRange[0],
      maxDaysInactive: daysRange[1],
    });

    if (result?.campaign?.id) {
      onSuccess?.(result.campaign.id);
      onOpenChange(false);
      resetForm();
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setMessageTemplate('');
    setSelectedStages([]);
    setSelectedObjections([]);
    setScoreRange([0, 100]);
    setDaysRange([0, 120]);
    setOnlyWaitingResponse(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      resetForm();
      setAnalysisComplete(false);
    }
    onOpenChange(newOpen);
  };

  const hasFiltersApplied = selectedStages.length > 0 || selectedObjections.length > 0 || 
    scoreRange[0] > 0 || scoreRange[1] < 100 || daysRange[0] > 0 || daysRange[1] < 120 || onlyWaitingResponse;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Nova Campanha de Reativação
          </DialogTitle>
        </DialogHeader>

        {isAnalyzing ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
            <div className="text-center">
              <p className="font-medium">Analisando conversas...</p>
              <p className="text-sm text-muted-foreground">
                Isso pode levar alguns segundos
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6 py-4">
          {/* Basic Info */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Nome da Campanha *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Reativação Leads Rinoplastia - Janeiro"
              />
            </div>

            <div>
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Objetivo e contexto da campanha..."
                rows={2}
              />
            </div>
          </div>

          {/* Funnel Stages Filter */}
          <div>
            <Label className="mb-2 block">Estágios do Funil</Label>
            <div className="flex flex-wrap gap-2">
              {FUNNEL_STAGES.map((stage) => (
                <Badge
                  key={stage}
                  variant={selectedStages.includes(stage) ? 'default' : 'outline'}
                  className="cursor-pointer hover:bg-primary/20"
                  onClick={() => toggleStage(stage)}
                >
                  {getFunnelStageLabel(stage)}
                  {selectedStages.includes(stage) && (
                    <X className="w-3 h-3 ml-1" />
                  )}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Deixe vazio para incluir todos os estágios
            </p>
          </div>

          {/* Objection Types Filter */}
          <div>
            <Label className="mb-2 block">Tipos de Objeção</Label>
            <div className="flex flex-wrap gap-2">
              {OBJECTION_TYPES.map((objection) => (
                <Badge
                  key={objection}
                  variant={selectedObjections.includes(objection) ? 'default' : 'outline'}
                  className="cursor-pointer hover:bg-primary/20"
                  onClick={() => toggleObjection(objection)}
                >
                  {getObjectionLabel(objection)}
                  {selectedObjections.includes(objection) && (
                    <X className="w-3 h-3 ml-1" />
                  )}
                </Badge>
              ))}
            </div>
          </div>

          {/* Score Range */}
          <div>
            <Label className="mb-2 block">
              Score de Reativação: {scoreRange[0]} - {scoreRange[1]}
            </Label>
            <Slider
              value={scoreRange}
              onValueChange={setScoreRange}
              max={100}
              min={0}
              step={5}
              className="py-4"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>❄️ Frios (0-39)</span>
              <span>🌡️ Mornos (40-69)</span>
              <span>🔥 Quentes (70-100)</span>
            </div>
          </div>

          {/* Days Inactive Range */}
          <div>
            <Label className="mb-2 block">
              Dias Inativos: {daysRange[0]} - {daysRange[1]} dias
            </Label>
            <Slider
              value={daysRange}
              onValueChange={setDaysRange}
              max={120}
              min={0}
              step={1}
              className="py-4"
            />
          </div>

          {/* Waiting Response Filter */}
          <div className="flex items-start space-x-3 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
            <Checkbox
              id="waitingResponse"
              checked={onlyWaitingResponse}
              onCheckedChange={(checked) => setOnlyWaitingResponse(checked === true)}
              className="mt-0.5"
            />
            <div className="flex-1">
              <Label htmlFor="waitingResponse" className="cursor-pointer flex items-center gap-2 font-medium">
                <Clock className="w-4 h-4 text-amber-600" />
                Apenas leads aguardando resposta
              </Label>
              <p className="text-xs text-muted-foreground mt-1">
                Conversas onde o paciente enviou a última mensagem e está aguardando retorno da clínica
              </p>
            </div>
          </div>

          {/* Message Template */}
          <div>
            <Label htmlFor="template">Template/Diretrizes para Mensagem (opcional)</Label>
            <Textarea
              id="template"
              value={messageTemplate}
              onChange={(e) => setMessageTemplate(e.target.value)}
              placeholder="Diretrizes adicionais para a IA gerar as mensagens..."
              rows={3}
            />
            <p className="text-xs text-muted-foreground mt-1">
              A ANGELL usará essas diretrizes para personalizar cada mensagem
            </p>
          </div>

          {/* Matching Leads Preview */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Leads que serão impactados:</span>
              <div className="flex items-center gap-2">
                {isLoadingLeads ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Badge variant="secondary" className="text-lg">
                      {matchingLeads?.length || 0} de {stats?.total || 0} leads
                    </Badge>
                    {hasFiltersApplied && (
                      <Button variant="ghost" size="sm" onClick={resetForm} className="h-7 text-xs">
                        Limpar filtros
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!name.trim() || createCampaign.isPending}
              className="gap-2"
            >
              {createCampaign.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Criar Campanha
            </Button>
          </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
