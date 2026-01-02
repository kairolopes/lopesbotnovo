import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  MessageSquare, 
  Image, 
  Video, 
  Clock,
  Loader2,
  Check
} from "lucide-react";
import { useWhatsAppFlowWithSteps, FlowStep } from "@/hooks/useWhatsAppFlows";
import { cn } from "@/lib/utils";

interface FlowPreviewDialogProps {
  flowId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FlowPreviewDialog({ flowId, open, onOpenChange }: FlowPreviewDialogProps) {
  const { data: flow, isLoading } = useWhatsAppFlowWithSteps(flowId);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [visibleMessages, setVisibleMessages] = useState<number[]>([]);
  const [typingStep, setTypingStep] = useState<number | null>(null);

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
      default: return <MessageSquare className="h-4 w-4" />;
    }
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{flow.name}</span>
            <Badge variant={flow.is_active ? "default" : "secondary"}>
              {flow.is_active ? "Ativo" : "Inativo"}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        {/* WhatsApp-like preview */}
        <div className="flex-1 bg-[#e5ddd5] dark:bg-zinc-800 rounded-lg overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#075e54] dark:bg-zinc-900 text-white p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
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
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-2">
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
          </ScrollArea>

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
        <div className="border-t pt-4">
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
      </DialogContent>
    </Dialog>
  );
}
