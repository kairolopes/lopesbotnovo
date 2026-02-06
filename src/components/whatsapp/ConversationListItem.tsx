import { motion } from 'framer-motion';
import { Bot, CheckCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { Conversation } from '@/hooks/useWhatsAppConversations';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ConversationListItemProps {
  conversation: Conversation;
  isActive: boolean;
  isSelected: boolean;
  showCheckbox: boolean;
  onSelect: () => void;
  onToggleSelection: () => void;
}

function getInitials(name: string | null): string {
  if (!name) return '?';
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatTime(dateString: string | null): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Agora';
  if (diffMins < 60) return `${diffMins} min`;
  if (diffHours < 24) return format(date, 'HH:mm', { locale: ptBR });
  if (diffDays < 7) return format(date, 'EEEEEE', { locale: ptBR });
  return format(date, 'dd/MM', { locale: ptBR });
}

function getInteractionStatus(conv: Conversation): 'sem_resposta' | 'aguardando_cliente' | 'em_conversa' | 'sem_mensagens' {
  const inbound = conv.inbound_count || 0;
  const outbound = conv.outbound_count || 0;
  
  if (inbound > 0 && outbound === 0) return 'sem_resposta';
  if (outbound > 0 && inbound === 0) return 'aguardando_cliente';
  if (inbound > 0 && outbound > 0) return 'em_conversa';
  return 'sem_mensagens';
}

function getMediaPreview(messageType: string | null | undefined): { icon: string; label: string } {
  switch (messageType) {
    case 'image': return { icon: '📷', label: 'Foto' };
    case 'audio': return { icon: '🎵', label: 'Áudio' };
    case 'video': return { icon: '📹', label: 'Vídeo' };
    case 'document': return { icon: '📄', label: 'Documento' };
    case 'sticker': return { icon: '🎨', label: 'Sticker' };
    case 'location': return { icon: '📍', label: 'Localização' };
    default: return { icon: '📎', label: 'Mídia' };
  }
}

export function ConversationListItem({
  conversation: conv,
  isActive,
  isSelected,
  showCheckbox,
  onSelect,
  onToggleSelection,
}: ConversationListItemProps) {
  const interactionStatus = getInteractionStatus(conv);
  const isUrgent = interactionStatus === 'sem_resposta';
  const hasUnread = (conv.unread_count || 0) > 0;
  
  // Calculate time waiting for response
  const getWaitingTime = () => {
    if (!isUrgent || !conv.last_message_at) return null;
    const lastMsgTime = new Date(conv.last_message_at).getTime();
    const now = Date.now();
    const diffHours = Math.floor((now - lastMsgTime) / (1000 * 60 * 60));
    if (diffHours < 1) return null;
    if (diffHours < 24) return `${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d`;
  };
  const waitingTime = getWaitingTime();
  
  const displayName = conv.profile_name || conv.patient?.full_name || conv.phone;
  
  // Get last message preview
  const getLastMessagePreview = () => {
    if (!conv.last_message) return { text: conv.phone, thumbnailUrl: null };
    
    const msg = conv.last_message;
    const isOutbound = msg.direction === 'outbound';
    const prefix = isOutbound ? 'Você: ' : '';
    
    if (msg.message_type && msg.message_type !== 'text') {
      const media = getMediaPreview(msg.message_type);
      // For media messages, include caption if present
      const caption = msg.content && !msg.content.startsWith('[') ? msg.content : '';
      return { 
        text: prefix + media.icon + ' ' + (caption || media.label),
        thumbnailUrl: msg.thumbnail_url || msg.media_url || null,
        isMedia: true,
      };
    }
    
    return { text: prefix + (msg.content || ''), thumbnailUrl: null, isMedia: false };
  };

  const lastMessagePreview = getLastMessagePreview();

  return (
    <motion.div
      whileTap={{ scale: 0.99 }}
      className={cn(
        "relative cursor-pointer transition-colors",
        isActive
          ? "bg-[#f0f2f5] dark:bg-muted"
          : isSelected
            ? "bg-primary/10"
            : "hover:bg-[#f5f6f6] dark:hover:bg-muted/50"
      )}
    >
      {/* Urgent indicator bar */}
      {isUrgent && !isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-destructive animate-pulse" />
      )}
      
      {/* Checkbox for selection mode */}
      {showCheckbox && (
        <div 
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelection();
          }}
        >
          <Checkbox
            checked={isSelected}
            className="h-4 w-4 border-muted-foreground/50"
          />
        </div>
      )}
      
      <button
        onClick={() => {
          if (showCheckbox) {
            onToggleSelection();
          } else {
            onSelect();
          }
        }}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-3",
          showCheckbox && "pl-9"
        )}
      >
        {/* Avatar - WhatsApp style 50px */}
        <div className="relative flex-shrink-0">
        {conv.profile_photo_url ? (
            <img 
              src={conv.profile_photo_url} 
              alt={displayName} 
              className="w-[50px] h-[50px] rounded-full object-cover"
            />
          ) : (
            <div className="w-[50px] h-[50px] rounded-full flex items-center justify-center bg-gradient-to-br from-muted to-muted/80">
              <span className="text-base font-semibold text-muted-foreground">
                {getInitials(displayName)}
              </span>
            </div>
          )}
          {/* AI enabled indicator */}
          {conv.ai_enabled && (
            <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#25d366] flex items-center justify-center border-2 border-card">
              <Bot className="w-2.5 h-2.5 text-white" />
            </div>
          )}
        </div>
        
        {/* Content area with bottom border */}
        <div className="flex-1 min-w-0 border-b border-border/20 pb-3">
          {/* First Row: Name + Time */}
          <div className="flex items-baseline justify-between gap-2">
            <span className={cn(
              "text-[17px] truncate text-foreground",
              hasUnread || isUrgent ? "font-semibold" : "font-normal"
            )}>
              {displayName}
            </span>
            <span className={cn(
              "text-xs flex-shrink-0",
              hasUnread ? "text-[#25d366] font-medium" : "text-muted-foreground"
            )}>
              {formatTime(conv.last_message_at)}
            </span>
          </div>
          
          {/* Second Row: Last message + Badges */}
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <div className="text-[14px] text-muted-foreground truncate flex-1 flex items-center gap-1.5">
              {conv.last_message?.direction === 'outbound' && (
                <CheckCheck className="w-4 h-4 flex-shrink-0 text-muted-foreground/60" />
              )}
              {/* Show thumbnail for media messages */}
              {lastMessagePreview.thumbnailUrl && (
                <img 
                  src={lastMessagePreview.thumbnailUrl} 
                  alt="" 
                  className="w-4 h-4 rounded-[2px] object-cover flex-shrink-0"
                  onError={(e) => {
                    // Hide broken images
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
              <span className="truncate">{lastMessagePreview.text}</span>
            </div>
            
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Urgent waiting badge */}
              {isUrgent && waitingTime && !isActive && (
                <Badge 
                  variant="destructive" 
                  className="text-[10px] font-semibold gap-0.5 py-0 px-1.5 h-5"
                >
                  ⏳ {waitingTime}
                </Badge>
              )}
              
              {/* Unread count badge - WhatsApp style green */}
              {hasUnread && !isUrgent && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25d366] text-white text-[11px] font-semibold flex items-center justify-center">
                  {conv.unread_count}
                </span>
              )}
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  );
}
