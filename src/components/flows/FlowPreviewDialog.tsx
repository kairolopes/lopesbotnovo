import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  MessageSquare, 
  Image, 
  Video, 
  Clock,
  Loader2,
  Check,
  Trash2,
  Save,
  Hash,
  Info,
  MapPin
} from "lucide-react";
import { useWhatsAppFlowWithSteps, useUpdateFlow, useDeleteFlow, FlowStep, CLINIC_LOCATIONS } from "@/hooks/useWhatsAppFlows";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface FlowPreviewDialogProps {
  flowId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FlowPreviewDialog({ flowId, open, onOpenChange }: FlowPreviewDialogProps) {
  const { data: flow, isLoading } = useWhatsAppFlowWithSteps(flowId);
  const updateFlow = useUpdateFlow();
  const deleteFlow = useDeleteFlow();
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [visibleMessages, setVisibleMessages] = useState<number[]>([]);
  const [typingStep, setTypingStep] = useState<number | null>(null);
  
  // Edição
  const [editedName, setEditedName] = useState("");
  const [editedKeyword, setEditedKeyword] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (flow) {
      setEditedName(flow.name);
      setEditedKeyword(flow.trigger_keyword || "");
      setHasChanges(false);
    }
  }, [flow]);

  useEffect(() => {
    if (flow) {
      const nameChanged = editedName !== flow.name;
      const keywordChanged = editedKeyword !== (flow.trigger_keyword || "");
      setHasChanges(nameChanged || keywordChanged);
    }
  }, [editedName, editedKeyword, flow]);

  useEffect(() => {
    if (!open) {
      resetPreview();
    }
  }, [open]);

  useEffect(() => {
    if (!isPlaying || !flow?.steps) return;

    const steps = flow.steps;
    if (currentStepIndex >= steps.length) {
      setIsPlaying(false);
      return;
    }

    const step = steps[currentStepIndex];
    if (!step) return;

    // Simular digitação
    if (step.typing_simulation && step.message_type !== 'delay') {
      setTypingStep(currentStepIndex);
      
      const typingDuration = Math.min(step.delay_seconds * 1000, 3000);
      
      setTimeout(() => {
        setTypingStep(null);
        setVisibleMessages(prev => [...prev, currentStepIndex]);
        
        // Próximo passo após delay
        setTimeout(() => {
          setCurrentStepIndex(prev => prev + 1);
        }, 500);
      }, typingDuration);
    } else if (step.message_type === 'delay') {
      // Apenas esperar
      setTimeout(() => {
        setCurrentStepIndex(prev => prev + 1);
      }, step.delay_seconds * 1000);
    } else {
      // Sem simulação de digitação
      setTimeout(() => {
        setVisibleMessages(prev => [...prev, currentStepIndex]);
        setTimeout(() => {
          setCurrentStepIndex(prev => prev + 1);
        }, 500);
      }, step.delay_seconds * 1000);
    }
  }, [isPlaying, currentStepIndex, flow?.steps]);

  const resetPreview = () => {
    setIsPlaying(false);
    setCurrentStepIndex(-1);
    setVisibleMessages([]);
    setTypingStep(null);
  };

  const startPreview = () => {
    resetPreview();
    setIsPlaying(true);
    setCurrentStepIndex(0);
  };

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else if (currentStepIndex === -1 || currentStepIndex >= (flow?.steps?.length || 0)) {
      startPreview();
    } else {
      setIsPlaying(true);
    }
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

  const handleSave = () => {
    if (!flowId) return;
    
    updateFlow.mutate({
      flowId,
      flowData: {
        name: editedName,
        trigger_keyword: editedKeyword.trim() || null,
      },
    }, {
      onSuccess: () => {
        setHasChanges(false);
      }
    });
  };

  const handleDelete = () => {
    if (!flowId) return;
    
    deleteFlow.mutate(flowId, {
      onSuccess: () => {
        setDeleteDialogOpen(false);
        onOpenChange(false);
      }
    });
  };

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!flow) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle className="flex items-center justify-between">
              <span className="truncate">{flow.name}</span>
              <Badge variant={flow.is_active ? "default" : "secondary"}>
                {flow.is_active ? "Ativo" : "Inativo"}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 px-4">
            {/* Edição de nome e palavra-chave */}
            <div className="space-y-4 mb-4">
              <div className="space-y-2">
                <Label htmlFor="flow-name">Nome do fluxo</Label>
                <Input
                  id="flow-name"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  placeholder="Nome do fluxo"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="trigger-keyword" className="flex items-center gap-2">
                  <Hash className="h-4 w-4" />
                  Palavra-chave de gatilho
                </Label>
                <Input
                  id="trigger-keyword"
                  value={editedKeyword}
                  onChange={(e) => setEditedKeyword(e.target.value.toLowerCase().replace(/\s/g, '_'))}
                  placeholder="Ex: endereco, horario, preco"
                />
                <p className="text-xs text-muted-foreground flex items-start gap-1">
                  <Info className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  Quando o paciente enviar esta palavra no WhatsApp, o fluxo será disparado automaticamente.
                </p>
              </div>

              {hasChanges && (
                <Button 
                  onClick={handleSave} 
                  disabled={updateFlow.isPending}
                  className="w-full"
                >
                  {updateFlow.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Salvar alterações
                </Button>
              )}
            </div>

            <Separator className="my-4" />

            {/* WhatsApp-like preview */}
            <div className="bg-[#e5ddd5] dark:bg-zinc-800 rounded-lg overflow-hidden flex flex-col min-h-[300px]">
              {/* Header */}
              <div className="bg-[#075e54] dark:bg-zinc-900 text-white p-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <p className="font-medium">Preview do Fluxo</p>
                  <p className="text-xs text-gray-200">
                    {flow.steps?.length || 0} mensagens
                  </p>
                </div>
              </div>

              {/* Messages area */}
              <div className="flex-1 p-4 space-y-2">
                {flow.steps?.map((step, index) => {
                  const isVisible = visibleMessages.includes(index);
                  const isTyping = typingStep === index;

                  if (step.message_type === 'delay') return null;

                  return (
                    <div
                      key={step.id || index}
                      className={cn(
                        "flex justify-end transition-all duration-300",
                        !isVisible && !isTyping && "opacity-30"
                      )}
                    >
                      {isTyping ? (
                        <Card className="bg-[#dcf8c6] dark:bg-green-900 p-3 rounded-lg max-w-[80%] shadow">
                          <div className="flex items-center gap-1">
                            <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        </Card>
                      ) : (
                        <Card className={cn(
                          "p-3 rounded-lg max-w-[80%] shadow",
                          "bg-[#dcf8c6] dark:bg-green-900"
                        )}>
                          {step.message_type === 'image' && step.media_url && (
                            <img 
                              src={step.media_url} 
                              alt="Mídia" 
                              className="rounded-lg mb-2 max-w-full"
                            />
                          )}
                          {step.message_type === 'video' && step.media_url && (
                            <video 
                              src={step.media_url} 
                              controls 
                              className="rounded-lg mb-2 max-w-full"
                            />
                          )}
                          {step.message_type === 'location' && (
                            <div className="bg-gray-100 dark:bg-zinc-700 rounded-lg p-3 mb-2">
                              <div className="flex items-center gap-2 mb-2">
                                <MapPin className="h-5 w-5 text-red-500" />
                                <span className="font-medium text-sm">Localização</span>
                              </div>
                              <div className="bg-gray-200 dark:bg-zinc-600 rounded h-24 flex items-center justify-center mb-2">
                                <a 
                                  href={`https://maps.google.com/?q=${(step as any).latitude || CLINIC_LOCATIONS.goiania.latitude},${(step as any).longitude || CLINIC_LOCATIONS.goiania.longitude}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-blue-500 underline flex items-center gap-1"
                                >
                                  <MapPin className="h-4 w-4" />
                                  Abrir no Google Maps
                                </a>
                              </div>
                              <p className="text-xs font-medium">{(step as any).location_name || 'Clínica Dr. Alexandre Engell'}</p>
                              <p className="text-xs text-gray-500">{(step as any).location_address || CLINIC_LOCATIONS.goiania.address}</p>
                            </div>
                          )}
                          <p className="text-sm whitespace-pre-wrap">{step.content}</p>
                          <div className="flex items-center justify-end gap-1 mt-1">
                            <span className="text-[10px] text-gray-500">
                              {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {isVisible && <Check className="h-3 w-3 text-blue-500" />}
                          </div>
                        </Card>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Controls */}
              <div className="bg-white dark:bg-zinc-900 p-3 flex items-center justify-center gap-3 border-t">
                <Button variant="outline" size="icon" onClick={resetPreview}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button onClick={togglePlay} size="lg">
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 mr-2" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      {currentStepIndex === -1 ? "Iniciar Preview" : "Continuar"}
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Steps list */}
            <div className="py-4">
              <p className="text-sm font-medium mb-2">Passos do fluxo:</p>
              <div className="flex flex-wrap gap-2">
                {flow.steps?.map((step, index) => (
                  <Badge 
                    key={step.id || index}
                    variant={visibleMessages.includes(index) ? "default" : "outline"}
                    className="flex items-center gap-1"
                  >
                    {getStepIcon(step.message_type)}
                    {index + 1}
                  </Badge>
                ))}
              </div>
            </div>
          </ScrollArea>

          {/* Footer with delete button */}
          <div className="p-4 border-t bg-background">
            <Button 
              variant="destructive" 
              className="w-full"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir fluxo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir fluxo?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O fluxo "{flow.name}" será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete} 
              className="bg-destructive text-destructive-foreground"
            >
              {deleteFlow.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Excluir"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}