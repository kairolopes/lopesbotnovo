import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Clock, MessageCircle, Trophy, Medal, Award, ExternalLink, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUrgentConversations } from '@/hooks/useUrgentConversations';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// Ranking component for conversations waiting for response
function formatWaitTime(hours: number): string {
  if (hours < 1) {
    const minutes = Math.round(hours * 60);
    return `${minutes}min`;
  }
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

function getUrgencyConfig(hours: number) {
  if (hours >= 4) {
    return {
      badge: 'CRÍTICO',
      badgeClass: 'bg-destructive text-destructive-foreground animate-pulse',
      textClass: 'text-destructive',
      bgClass: 'bg-destructive/10 border-destructive/30',
    };
  }
  if (hours >= 2) {
    return {
      badge: 'URGENTE',
      badgeClass: 'bg-warning text-warning-foreground',
      textClass: 'text-warning',
      bgClass: 'bg-warning/10 border-warning/30',
    };
  }
  if (hours >= 1) {
    return {
      badge: null,
      badgeClass: '',
      textClass: 'text-accent',
      bgClass: 'bg-accent/10 border-accent/30',
    };
  }
  return {
    badge: null,
    badgeClass: '',
    textClass: 'text-muted-foreground',
    bgClass: 'bg-secondary/50 border-border/50',
  };
}

function getPositionIcon(position: number) {
  switch (position) {
    case 1:
      return <Trophy className="w-5 h-5 text-yellow-500" />;
    case 2:
      return <Medal className="w-5 h-5 text-gray-400" />;
    case 3:
      return <Award className="w-5 h-5 text-amber-700" />;
    default:
      return <span className="text-sm font-bold text-muted-foreground">{position}°</span>;
  }
}

export function WaitingConversationsRanking() {
  const queryClient = useQueryClient();
  const { data: conversations, isLoading } = useUrgentConversations();

  // Real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('waiting-conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_conversations',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['urgent-conversations'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_messages',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['urgent-conversations'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  // Auto-refresh time display every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['urgent-conversations'] });
    }, 30000);

    return () => clearInterval(interval);
  }, [queryClient]);

  return (
    <div className="bg-card rounded-2xl border border-border/50 p-5 h-full">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-warning/10">
            <Clock className="w-4 h-4 text-warning" />
          </div>
          <h3 className="font-display font-semibold text-foreground">
            Aguardando Resposta
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
          </span>
          <span className="text-xs text-muted-foreground">Tempo real</span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-secondary/30 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : !conversations || conversations.length === 0 ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-8 h-8 text-success" />
          </div>
          <p className="text-success font-medium">Tudo em dia!</p>
          <p className="text-muted-foreground text-sm mt-1">
            Nenhuma conversa aguardando resposta
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {conversations.map((conv, index) => {
              const urgency = getUrgencyConfig(conv.hours_without_response || 0);
              const patientName = conv.patient?.full_name || conv.profile_name || 'Contato';
              const waitTime = formatWaitTime(conv.hours_without_response || 0);

              return (
                <motion.div
                  key={conv.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <Link
                    to={`/whatsapp?conversation=${conv.id}`}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl border transition-all hover:scale-[1.02] group",
                      urgency.bgClass
                    )}
                  >
                    {/* Position */}
                    <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                      {getPositionIcon(index + 1)}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {patientName}
                        </p>
                        {urgency.badge && (
                          <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded", urgency.badgeClass)}>
                            {urgency.badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <MessageCircle className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground truncate">
                          {conv.phone}
                        </span>
                        {conv.unread_count && conv.unread_count > 0 && (
                          <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-medium">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Wait time */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={cn("text-sm font-bold tabular-nums", urgency.textClass)}>
                        {waitTime}
                      </span>
                      <ExternalLink className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {conversations && conversations.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border/50">
          <Link
            to="/whatsapp"
            className="flex items-center justify-center gap-2 text-sm text-primary hover:text-primary-light transition-colors font-medium"
          >
            <MessageCircle className="w-4 h-4" />
            Ver todas as conversas
          </Link>
        </div>
      )}
    </div>
  );
}
