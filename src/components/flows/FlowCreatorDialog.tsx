import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Wand2, 
  Upload, 
  Image, 
  Video, 
  MessageSquare, 
  Clock, 
  Trash2, 
  GripVertical,
  Loader2,
  Check,
  X,
  Edit2,
  MapPin
} from "lucide-react";
import { useGenerateFlowWithAI, useCreateFlow, useUploadFlowMedia, FlowStep, CLINIC_LOCATIONS } from "@/hooks/useWhatsAppFlows";
import { toast } from "sonner";

interface FlowCreatorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface GeneratedStep {
  type: 'text' | 'image' | 'video' | 'audio' | 'delay' | 'location';
  content: string | null;
  delay_seconds: number;
  typing_simulation: boolean;
  media_url?: string | null;
  latitude?: number;
  longitude?: number;
  location_name?: string;
  location_address?: string;
}

export function FlowCreatorDialog({ open, onOpenChange }: FlowCreatorDialogProps) {
  const [step, setStep] = useState<'input' | 'preview' | 'edit'>('input');
  const [prompt, setPrompt] = useState("");
  const [mediaFiles, setMediaFiles] = useState<{ file: File; type: string; description: string }[]>([]);
  const [generatedFlow, setGeneratedFlow] = useState<{
    flow_name: string;
    description: string;
    steps: GeneratedStep[];
  } | null>(null);
  const [editingStep, setEditingStep] = useState<number | null>(null);

  const generateFlow = useGenerateFlowWithAI();
  const createFlow = useCreateFlow();
  const uploadMedia = useUploadFlowMedia();

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      const type = file.type.startsWith('image/') ? 'image' : 
                   file.type.startsWith('video/') ? 'video' : 'audio';
      
      setMediaFiles(prev => [...prev, { 
        file, 
        type, 
        description: file.name 
      }]);
    });
  };

  const removeMedia = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Descreva o objetivo do fluxo");
      return;
    }

    try {
      const mediaDescriptions = mediaFiles.map(m => ({
        type: m.type,
        description: m.description,
      }));

      const result = await generateFlow.mutateAsync({ 
        prompt, 
        mediaDescriptions: mediaDescriptions.length > 0 ? mediaDescriptions : undefined 
      });

      setGeneratedFlow(result);
      setStep('preview');
    } catch (error) {
      console.error(error);
    }
  };

  const handleApprove = async () => {
    if (!generatedFlow) return;

    try {
      // Upload mídias primeiro
      const uploadedMediaUrls: Record<number, string> = {};
      
      for (let i = 0; i < mediaFiles.length; i++) {
        const url = await uploadMedia.mutateAsync({ file: mediaFiles[i].file });
        uploadedMediaUrls[i] = url;
      }

      // Mapear steps com URLs das mídias
      let mediaIndex = 0;
      const stepsWithMedia: Omit<FlowStep, 'id' | 'flow_id'>[] = generatedFlow.steps.map((s, idx) => {
        let media_url = null;
        if ((s.type === 'image' || s.type === 'video') && mediaIndex < Object.keys(uploadedMediaUrls).length) {
          media_url = uploadedMediaUrls[mediaIndex];
          mediaIndex++;
        }

        return {
          position: idx,
          message_type: s.type,
          content: s.content,
          media_url,
          delay_seconds: s.delay_seconds,
          typing_simulation: s.typing_simulation,
        };
      });

      await createFlow.mutateAsync({
        name: generatedFlow.flow_name,
        description: generatedFlow.description,
        steps: stepsWithMedia,
      });

      onOpenChange(false);
      resetState();
    } catch (error) {
      console.error(error);
    }
  };

  const handleRegenerate = () => {
    setStep('input');
    setGeneratedFlow(null);
  };

  const updateStepContent = (index: number, content: string) => {
    if (!generatedFlow) return;
    
    const newSteps = [...generatedFlow.steps];
    newSteps[index] = { ...newSteps[index], content };
    setGeneratedFlow({ ...generatedFlow, steps: newSteps });
  };

  const deleteStep = (index: number) => {
    if (!generatedFlow) return;
    
    const newSteps = generatedFlow.steps.filter((_, i) => i !== index);
    setGeneratedFlow({ ...generatedFlow, steps: newSteps });
  };

  const resetState = () => {
    setStep('input');
    setPrompt("");
    setMediaFiles([]);
    setGeneratedFlow(null);
    setEditingStep(null);
  };

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'text': return <MessageSquare className="h-4 w-4" />;
      case 'image': return <Image className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      case 'delay': return <Clock className="h-4 w-4" />;
      case 'location': return <MapPin className="h-4 w-4" />;
      default: return <MessageSquare className="h-4 w-4" />;
    }
  };

  const getStepTypeLabel = (type: string) => {
    switch (type) {
      case 'text': return 'Texto';
      case 'image': return 'Imagem';
      case 'video': return 'Vídeo';
      case 'delay': return 'Pausa';
      case 'location': return 'Localização';
      default: return type;
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) resetState(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" />
            {step === 'input' ? 'Criar Fluxo com IA' : 'Preview do Fluxo'}
          </DialogTitle>
        </DialogHeader>

        {step === 'input' && (
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label>Descreva o objetivo do fluxo</Label>
              <Textarea
                placeholder="Ex: Criar um fluxo de boas-vindas para pacientes interessados em lipoaspiração, com informações sobre o procedimento, valores e agendamento de avaliação..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="min-h-[120px]"
              />
            </div>

            <div className="space-y-3">
              <Label>Adicionar mídias (opcional)</Label>
              <div className="flex gap-2">
                <Input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  id="media-upload"
                />
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('media-upload')?.click()}
                  className="w-full"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Adicionar Imagens ou Vídeos
                </Button>
              </div>

              {mediaFiles.length > 0 && (
                <div className="space-y-2">
                  {mediaFiles.map((media, index) => (
                    <Card key={index} className="p-3">
                      <div className="flex items-center gap-3">
                        {media.type === 'image' ? (
                          <Image className="h-5 w-5 text-blue-500" />
                        ) : (
                          <Video className="h-5 w-5 text-purple-500" />
                        )}
                        <Input
                          value={media.description}
                          onChange={(e) => {
                            const newFiles = [...mediaFiles];
                            newFiles[index].description = e.target.value;
                            setMediaFiles(newFiles);
                          }}
                          placeholder="Descreva esta mídia para a IA"
                          className="flex-1"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeMedia(index)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <Button 
              onClick={handleGenerate} 
              disabled={generateFlow.isPending || !prompt.trim()}
              className="w-full"
            >
              {generateFlow.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Gerando fluxo...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4 mr-2" />
                  Gerar Fluxo com IA
                </>
              )}
            </Button>
          </div>
        )}

        {step === 'preview' && generatedFlow && (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="space-y-2 pb-4 border-b">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">{generatedFlow.flow_name}</h3>
                <Badge variant="secondary">{generatedFlow.steps.length} passos</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{generatedFlow.description}</p>
            </div>

            <ScrollArea className="flex-1 py-4">
              <div className="space-y-3 pr-4">
                {generatedFlow.steps.map((s, index) => (
                  <Card key={index} className="relative">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <GripVertical className="h-4 w-4" />
                          <span className="text-xs font-mono">{index + 1}</span>
                        </div>
                        
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            {getStepIcon(s.type)}
                            <Badge variant="outline" className="text-xs">
                              {getStepTypeLabel(s.type)}
                            </Badge>
                            {s.delay_seconds > 0 && (
                              <Badge variant="secondary" className="text-xs">
                                <Clock className="h-3 w-3 mr-1" />
                                {s.delay_seconds}s
                              </Badge>
                            )}
                            {s.typing_simulation && (
                              <Badge variant="secondary" className="text-xs">
                                Digitando...
                              </Badge>
                            )}
                          </div>
                          
                          {editingStep === index ? (
                            <div className="flex gap-2">
                              <Textarea
                                value={s.content || ''}
                                onChange={(e) => updateStepContent(index, e.target.value)}
                                className="min-h-[80px]"
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setEditingStep(null)}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <p className="text-sm whitespace-pre-wrap">
                                {s.content || (s.type === 'delay' ? `Pausa de ${s.delay_seconds} segundos` : '')}
                              </p>
                              {s.type === 'location' && s.latitude && s.longitude && (
                                <div className="bg-muted rounded-lg p-2 flex items-center gap-2">
                                  <MapPin className="h-4 w-4 text-red-500" />
                                  <div className="text-xs">
                                    <p className="font-medium">{s.location_name || 'Localização'}</p>
                                    <p className="text-muted-foreground">{s.location_address}</p>
                                    <p className="text-muted-foreground">GPS: {s.latitude}, {s.longitude}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex gap-1">
                          {s.type !== 'delay' && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setEditingStep(editingStep === index ? null : index)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteStep(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>

            <div className="flex gap-3 pt-4 border-t">
              <Button variant="outline" onClick={handleRegenerate} className="flex-1">
                <X className="h-4 w-4 mr-2" />
                Refazer
              </Button>
              <Button 
                onClick={handleApprove} 
                disabled={createFlow.isPending || uploadMedia.isPending}
                className="flex-1"
              >
                {(createFlow.isPending || uploadMedia.isPending) ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Aprovar e Salvar
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
