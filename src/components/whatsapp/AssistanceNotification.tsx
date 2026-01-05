import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Phone, X, Check, MessageSquare, Loader2 } from 'lucide-react';
import { useAssistanceRequests, useRespondAssistanceRequest } from '@/hooks/useAssistanceRequests';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface AssistanceNotificationProps {
  onAccept?: (conversationId: string) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Agora';
  if (diffMins < 60) return `${diffMins} min atrás`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h atrás`;
  return `${Math.floor(diffHours / 24)}d atrás`;
}

export function AssistanceNotification({ onAccept }: AssistanceNotificationProps) {
  const { pendingRequests } = useAssistanceRequests();
  const respondRequest = useRespondAssistanceRequest();

  // Play notification sound when new request arrives
  useEffect(() => {
    if (pendingRequests.length > 0) {
      // Could add a notification sound here
    }
  }, [pendingRequests.length]);

  const handleAccept = async (request: typeof pendingRequests[0]) => {
    try {
      await respondRequest.mutateAsync({
        requestId: request.id,
        response: 'accepted',
        conversationId: request.conversation_id,
      });
      toast.success('Você entrou na conversa');
      onAccept?.(request.conversation_id);
    } catch (error) {
      toast.error('Erro ao aceitar solicitação');
    }
  };

  const handleDecline = async (requestId: string) => {
    try {
      await respondRequest.mutateAsync({
        requestId,
        response: 'declined',
      });
      toast.info('Solicitação recusada');
    } catch (error) {
      toast.error('Erro ao recusar solicitação');
    }
  };

  if (pendingRequests.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      <AnimatePresence>
        {pendingRequests.map((request) => (
          <motion.div
            key={request.id}
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "bg-card border border-border/60 rounded-xl shadow-lg overflow-hidden",
              "ring-2 ring-primary/20"
            )}
          >
            {/* Header */}
            <div className="px-4 py-3 bg-primary/5 border-b border-border/60 flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary animate-pulse" />
              <span className="text-sm font-medium text-primary">
                Solicitação de Ajuda
              </span>
            </div>

            {/* Content */}
            <div className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <Avatar className="w-10 h-10">
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    {request.requester ? getInitials(request.requester.full_name) : '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">
                    {request.requester?.full_name || 'Usuário'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatTimeAgo(request.created_at)}
                  </p>
                </div>
              </div>

              {/* Conversation info */}
              <div className="bg-secondary/50 rounded-lg p-3 mb-3">
                <div className="flex items-center gap-2 text-sm">
                  <MessageSquare className="w-4 h-4 text-muted-foreground" />
                  <span className="font-medium">
                    {request.conversation?.profile_name || 
                     request.conversation?.patient?.full_name || 
                     request.conversation?.phone || 
                     'Conversa'}
                  </span>
                </div>
                {request.reason && (
                  <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                    "{request.reason}"
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-9"
                  onClick={() => handleDecline(request.id)}
                  disabled={respondRequest.isPending}
                >
                  <X className="w-4 h-4 mr-1.5" />
                  Recusar
                </Button>
                <Button
                  size="sm"
                  className="flex-1 h-9 bg-success hover:bg-success/90"
                  onClick={() => handleAccept(request)}
                  disabled={respondRequest.isPending}
                >
                  {respondRequest.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4 mr-1.5" />
                      Aceitar
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
