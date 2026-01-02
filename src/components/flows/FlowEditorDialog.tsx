import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import {
  MessageSquare,
  Image,
  Video,
  MapPin,
  Upload,
  Trash2,
  Plus,
  Save,
  Loader2,
  GripVertical,
  X,
} from "lucide-react";
import { useWhatsAppFlowWithSteps, useUpdateFlow, FlowStep } from "@/hooks/useWhatsAppFlows";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface FlowEditorDialogProps {
  flowId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FlowEditorDialog({ flowId, open, onOpenChange }: FlowEditorDialogProps) {
  const { data: flow, isLoading } = useWhatsAppFlowWithSteps(flowId);
  const updateFlow = useUpdateFlow();
  
  const [flowName, setFlowName] = useState("");
  const [flowDescription, setFlowDescription] = useState("");
  const [flowCategory, setFlowCategory] = useState("");
  const [flowKeyword, setFlowKeyword] = useState("");
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingStepId, setUploadingStepId] = useState<string | null>(null);
  
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    if (flow) {
      setFlowName(flow.name);
      setFlowDescription(flow.description || "");
      setFlowCategory(flow.category || "geral");
      setFlowKeyword(flow.trigger_keyword || "");
      setSteps(flow.steps || []);
    }
  }, [flow]);

  const handleFileUpload = async (stepId: string, file: File) => {
    if (!file) return;

    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      toast.error("Arquivo muito grande. Máximo: 50MB");
      return;
    }

    setUploadingStepId(stepId);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${flowId}/${stepId}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('flow-media')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('flow-media')
        .getPublicUrl(fileName);

      // Determine message type based on file
      const isVideo = file.type.startsWith('video/');
      const messageType = isVideo ? 'video' : 'image';

      setSteps(prev => prev.map(step => 
        step.id === stepId 
          ? { ...step, media_url: publicUrl, message_type: messageType }
          : step
      ));

      toast.success(`${isVideo ? 'Vídeo' : 'Imagem'} carregado com sucesso!`);
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error("Erro ao fazer upload: " + error.message);
    } finally {
      setUploadingStepId(null);
    }
  };

  const removeMedia = (stepId: string) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId 
        ? { ...step, media_url: null, message_type: 'text' }
        : step
    ));
  };

  const updateStepContent = (stepId: string, content: string) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId ? { ...step, content } : step
    ));
  };

  const updateStepDelay = (stepId: string, delay: number) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId ? { ...step, delay_seconds: delay } : step
    ));
  };

  const updateStepTyping = (stepId: string, typing: boolean) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId ? { ...step, typing_simulation: typing } : step
    ));
  };

  const addStep = () => {
    const newStep: FlowStep & { id: string } = {
      id: `new-${Date.now()}`,
      position: steps.length + 1,
      message_type: "text",
      content: "",
      media_url: null,
      delay_seconds: 3,
      typing_simulation: true,
    };
    setSteps(prev => [...prev, newStep]);
  };

  const removeStep = (stepId: string) => {
    setSteps(prev => prev.filter(step => step.id !== stepId));
  };

  const handleSave = async () => {
    if (!flowId) return;
    
    setIsSaving(true);
    
    try {
      // Update flow metadata
      await updateFlow.mutateAsync({
        flowId,
        flowData: {
          name: flowName,
          description: flowDescription,
          category: flowCategory,
          trigger_keyword: flowKeyword || null,
        },
      });

      // Update or create steps
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        const stepData = {
          flow_id: flowId,
          position: i + 1,
          message_type: step.message_type,
          content: step.content,
          media_url: step.media_url,
          delay_seconds: step.delay_seconds,
          typing_simulation: step.typing_simulation,
        };

        if (step.id.startsWith('new-')) {
          // Insert new step
          const { error } = await supabase
            .from('whatsapp_flow_steps')
            .insert(stepData);
          if (error) throw error;
        } else {
          // Update existing step
          const { error } = await supabase
            .from('whatsapp_flow_steps')
            .update(stepData)
            .eq('id', step.id);
          if (error) throw error;
        }
      }

      // Delete removed steps (steps that exist in DB but not in current state)
      if (flow?.steps) {
        const currentStepIds = steps.filter(s => !s.id.startsWith('new-')).map(s => s.id);
        const stepsToDelete = flow.steps.filter(s => !currentStepIds.includes(s.id));
        
        for (const stepToDelete of stepsToDelete) {
          await supabase
            .from('whatsapp_flow_steps')
            .delete()
            .eq('id', stepToDelete.id);
        }
      }

      toast.success("Fluxo salvo com sucesso!");
      onOpenChange(false);
    } catch (error: any) {
      console.error('Save error:', error);
      toast.error("Erro ao salvar: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'image': return <Image className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      case 'location': return <MapPin className="h-4 w-4" />;
      default: return <MessageSquare className="h-4 w-4" />;
    }
  };

  if (!flowId) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Editar Fluxo</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col gap-4">
            {/* Flow metadata */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nome do Fluxo</Label>
                <Input
                  value={flowName}
                  onChange={(e) => setFlowName(e.target.value)}
                  placeholder="Ex: Lipoescultura - Informações"
                />
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select value={flowCategory} onValueChange={setFlowCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="procedimento">Procedimento</SelectItem>
                    <SelectItem value="atendimento">Atendimento</SelectItem>
                    <SelectItem value="orientacao">Orientação</SelectItem>
                    <SelectItem value="institucional">Institucional</SelectItem>
                    <SelectItem value="financeiro">Financeiro</SelectItem>
                    <SelectItem value="geral">Geral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Input
                  value={flowDescription}
                  onChange={(e) => setFlowDescription(e.target.value)}
                  placeholder="Descrição breve do fluxo"
                />
              </div>
              <div className="space-y-2">
                <Label>Palavra-chave (trigger)</Label>
                <Input
                  value={flowKeyword}
                  onChange={(e) => setFlowKeyword(e.target.value)}
                  placeholder="Ex: lipoescultura"
                />
              </div>
            </div>

            {/* Steps editor */}
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Passos da Mensagem</Label>
              <Button variant="outline" size="sm" onClick={addStep}>
                <Plus className="h-4 w-4 mr-1" />
                Adicionar Passo
              </Button>
            </div>

            <ScrollArea className="flex-1 border rounded-lg">
              <div className="p-4 space-y-4">
                {steps.map((step, index) => (
                  <Card key={step.id} className="relative">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="flex flex-col items-center gap-2">
                          <Badge variant="outline" className="w-8 h-8 flex items-center justify-center p-0">
                            {index + 1}
                          </Badge>
                          {getStepIcon(step.message_type)}
                        </div>

                        <div className="flex-1 space-y-3">
                          {/* Text content */}
                          <Textarea
                            value={step.content || ""}
                            onChange={(e) => updateStepContent(step.id, e.target.value)}
                            placeholder="Digite o conteúdo da mensagem..."
                            rows={3}
                          />

                          {/* Media section */}
                          <div className="flex items-center gap-4">
                            {step.media_url ? (
                              <div className="flex items-center gap-2 p-2 bg-muted rounded-lg">
                                {step.message_type === 'video' ? (
                                  <Video className="h-5 w-5 text-primary" />
                                ) : (
                                  <Image className="h-5 w-5 text-primary" />
                                )}
                                <span className="text-sm truncate max-w-[200px]">
                                  {step.media_url.split('/').pop()}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => removeMedia(step.id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : (
                              <>
                                <input
                                  type="file"
                                  accept="image/*,video/*"
                                  className="hidden"
                                  ref={(el) => fileInputRefs.current[step.id] = el}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleFileUpload(step.id, file);
                                  }}
                                />
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => fileInputRefs.current[step.id]?.click()}
                                  disabled={uploadingStepId === step.id}
                                >
                                  {uploadingStepId === step.id ? (
                                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                  ) : (
                                    <Upload className="h-4 w-4 mr-1" />
                                  )}
                                  Adicionar Mídia
                                </Button>
                              </>
                            )}

                            {/* Delay config */}
                            <div className="flex items-center gap-2">
                              <Label className="text-xs text-muted-foreground">Delay:</Label>
                              <Input
                                type="number"
                                min={0}
                                max={30}
                                value={step.delay_seconds}
                                onChange={(e) => updateStepDelay(step.id, parseInt(e.target.value) || 0)}
                                className="w-16 h-8"
                              />
                              <span className="text-xs text-muted-foreground">seg</span>
                            </div>

                            {/* Typing simulation */}
                            <div className="flex items-center gap-2">
                              <Label className="text-xs text-muted-foreground">Digitando:</Label>
                              <Switch
                                checked={step.typing_simulation}
                                onCheckedChange={(checked) => updateStepTyping(step.id, checked)}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Delete button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeStep(step.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {steps.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>Nenhum passo definido</p>
                    <p className="text-sm">Clique em "Adicionar Passo" para começar</p>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Save button */}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Salvar Alterações
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
