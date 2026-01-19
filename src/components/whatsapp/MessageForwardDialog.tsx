import { useState, useMemo } from 'react';
import { Search, Forward, Loader2, User, Phone } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Conversation, Message } from '@/hooks/useWhatsAppConversations';

interface MessageForwardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: Message | null;
  conversations: Conversation[];
  currentConversationId: string;
  onForward: (targetConversationId: string, targetPhone: string) => Promise<void>;
  isForwarding: boolean;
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

export function MessageForwardDialog({
  open,
  onOpenChange,
  message,
  conversations,
  currentConversationId,
  onForward,
  isForwarding,
}: MessageForwardDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  // Filter conversations (exclude current one)
  const filteredConversations = useMemo(() => {
    const available = conversations.filter(c => c.id !== currentConversationId);
    
    if (!searchQuery.trim()) return available;
    
    const query = searchQuery.toLowerCase();
    return available.filter(conv => {
      const name = (conv.patient?.full_name || conv.profile_name || '').toLowerCase();
      const phone = conv.phone.toLowerCase();
      return name.includes(query) || phone.includes(query);
    });
  }, [conversations, currentConversationId, searchQuery]);

  const selectedConversation = conversations.find(c => c.id === selectedConversationId);

  const handleForward = async () => {
    if (!selectedConversation) return;
    await onForward(selectedConversation.id, selectedConversation.phone);
    setSelectedConversationId(null);
    setSearchQuery('');
  };

  const handleClose = () => {
    setSelectedConversationId(null);
    setSearchQuery('');
    onOpenChange(false);
  };

  // Get message preview text
  const getMessagePreview = () => {
    if (!message) return '';
    
    const type = message.message_type;
    if (type === 'image') return '📷 Imagem';
    if (type === 'video') return '🎬 Vídeo';
    if (type === 'audio') return '🎤 Áudio';
    if (type === 'document') return '📄 Documento';
    if (type === 'sticker') return '🏷️ Sticker';
    if (type === 'location') return '📍 Localização';
    
    // Text - truncate if too long
    const content = message.content || '';
    return content.length > 100 ? content.substring(0, 100) + '...' : content;
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Forward className="w-5 h-5" />
            Encaminhar Mensagem
          </DialogTitle>
        </DialogHeader>

        {/* Message Preview */}
        {message && (
          <div className="p-3 bg-secondary/50 rounded-lg border border-border/50">
            <p className="text-xs text-muted-foreground mb-1">Mensagem a encaminhar:</p>
            <p className="text-sm line-clamp-3">{getMessagePreview()}</p>
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou telefone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Conversation List */}
        <ScrollArea className="h-[300px] -mx-2">
          <div className="space-y-1 px-2">
            {filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <User className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-sm">Nenhuma conversa encontrada</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const displayName = conv.patient?.full_name || conv.profile_name || 'Sem nome';
                const isSelected = selectedConversationId === conv.id;
                
                return (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConversationId(conv.id)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-lg transition-colors text-left",
                      isSelected 
                        ? "bg-primary/10 border-2 border-primary" 
                        : "hover:bg-secondary/80 border-2 border-transparent"
                    )}
                  >
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={conv.profile_photo_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {getInitials(displayName)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{displayName}</p>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" />
                        <span className="truncate">{conv.phone}</span>
                      </div>
                    </div>

                    {conv.patient && (
                      <Badge variant="secondary" className="text-xs shrink-0">
                        Paciente
                      </Badge>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </ScrollArea>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="outline" onClick={handleClose} disabled={isForwarding}>
            Cancelar
          </Button>
          <Button 
            onClick={handleForward} 
            disabled={!selectedConversationId || isForwarding}
            className="gap-2"
          >
            {isForwarding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Encaminhando...
              </>
            ) : (
              <>
                <Forward className="w-4 h-4" />
                Encaminhar
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
