import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useWhatsAppFlowWithSteps } from '@/hooks/useWhatsAppFlows';
import { 
  MessageSquare, 
  Image, 
  Video, 
  MapPin, 
  FileText, 
  Mic, 
  Clock, 
  Loader2,
  Send,
  Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface FlowConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flowId: string;
  onConfirm: () => void;
  isPending?: boolean;
}

const messageTypeIcons: Record<string, React.ReactNode> = {
  text: <MessageSquare className="w-4 h-4" />,
  image: <Image className="w-4 h-4" />,
  video: <Video className="w-4 h-4" />,
  location: <MapPin className="w-4 h-4" />,
  document: <FileText className="w-4 h-4" />,
  audio: <Mic className="w-4 h-4" />,
};

const messageTypeLabels: Record<string, string> = {
  text: 'Texto',
  image: 'Imagem',
  video: 'Vídeo',
  location: 'Localização',
  document: 'Documento',
  audio: 'Áudio',
};

export function FlowConfirmDialog({
  open,
  onOpenChange,
  flowId,
  onConfirm,
  isPending,
}: FlowConfirmDialogProps) {
  const { data: flow, isLoading } = useWhatsAppFlowWithSteps(flowId);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-lg bg-card/95 backdrop-blur-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary" />
            Confirmar Envio do Fluxo
          </AlertDialogTitle>
          <AlertDialogDescription>
            Revise o conteúdo do fluxo antes de enviar:
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : flow ? (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
              <h4 className="font-medium">{flow.name}</h4>
              {flow.description && (
                <p className="text-sm text-muted-foreground mt-1">{flow.description}</p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="secondary" className="text-xs">
                  {flow.steps?.length || 0} mensagens
                </Badge>
                {flow.category && (
                  <Badge variant="outline" className="text-xs">
                    {flow.category}
                  </Badge>
                )}
              </div>
            </div>

            <ScrollArea className="h-60">
              <div className="space-y-3 pr-4">
                {flow.steps?.map((step, index) => (
                  <div
                    key={step.id}
                    className="flex gap-3 p-3 rounded-lg border border-border/50 bg-background/50"
                  >
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium text-primary">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-muted-foreground">
                          {messageTypeIcons[step.message_type] || messageTypeIcons.text}
                        </span>
                        <span className="text-xs font-medium">
                          {messageTypeLabels[step.message_type] || 'Texto'}
                        </span>
                        {(step.delay_seconds || 0) > 0 && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {step.delay_seconds}s
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground/90 whitespace-pre-wrap">
                        {step.content || (step.media_url ? '[Mídia anexada]' : '-')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-4">Fluxo não encontrado</p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button
            onClick={onConfirm}
            disabled={isPending || !flow}
            className="gap-2"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Enviar Fluxo
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
