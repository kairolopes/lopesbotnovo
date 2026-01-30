import { useState, useMemo } from 'react';
import { Search, Forward, Loader2, User, Phone, Image, Video, FileText, Mic, MapPin, Sticker } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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

  // Get message type icon and preview
  const getMessagePreview = () => {
    if (!message) return { icon: null, text: '' };
    
    const type = message.message_type;
    if (type === 'image') return { icon: <Image className="w-4 h-4 text-muted-foreground" />, text: 'Imagem' };
    if (type === 'video') return { icon: <Video className="w-4 h-4 text-muted-foreground" />, text: 'Vídeo' };
    if (type === 'audio') return { icon: <Mic className="w-4 h-4 text-muted-foreground" />, text: 'Áudio' };
    if (type === 'document') return { icon: <FileText className="w-4 h-4 text-muted-foreground" />, text: 'Documento' };
    if (type === 'sticker') return { icon: <Sticker className="w-4 h-4 text-muted-foreground" />, text: 'Sticker' };
    if (type === 'location') return { icon: <MapPin className="w-4 h-4 text-muted-foreground" />, text: 'Localização' };
    
    // Text - truncate if too long
    const content = message.content || '';
    return { 
      icon: null, 
      text: content.length > 150 ? content.substring(0, 150) + '...' : content 
    };
  };

  const preview = getMessagePreview();

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent 
        side="bottom" 
        className="h-[85vh] sm:h-[70vh] sm:max-h-[600px] rounded-t-2xl p-0 flex flex-col"
      >
        {/* Header */}
        <SheetHeader className="px-4 pt-4 pb-3 border-b">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Forward className="w-5 h-5 text-primary" />
            Encaminhar para
          </SheetTitle>
        </SheetHeader>

        {/* Message Preview */}
        {message && (
          <div className="px-4 py-3 bg-muted/50 border-b">
            <p className="text-xs text-muted-foreground mb-1.5 uppercase tracking-wide">Mensagem</p>
            <div className="flex items-start gap-2">
              {preview.icon && (
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  {preview.icon}
                </div>
              )}
              <p className="text-sm text-foreground line-clamp-2 flex-1">
                {preview.icon ? preview.text : preview.text}
              </p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="px-4 py-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou telefone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 bg-secondary/50 border-0"
              autoFocus
            />
          </div>
        </div>

        {/* Conversation List */}
        <ScrollArea className="flex-1">
          <div className="divide-y divide-border/50">
            {filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <User className="w-10 h-10 mb-3 opacity-50" />
                <p className="text-sm font-medium">Nenhuma conversa encontrada</p>
                <p className="text-xs mt-1">Tente buscar por outro nome</p>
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
                      "w-full flex items-center gap-3 p-4 transition-colors text-left active:bg-muted",
                      isSelected 
                        ? "bg-primary/10" 
                        : "hover:bg-muted/50"
                    )}
                  >
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={conv.profile_photo_url || undefined} />
                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-primary text-sm font-medium">
                          {getInitials(displayName)}
                        </AvatarFallback>
                      </Avatar>
                      {isSelected && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary flex items-center justify-center border-2 border-background">
                          <Forward className="w-2.5 h-2.5 text-primary-foreground" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "font-medium text-sm truncate",
                        isSelected && "text-primary"
                      )}>
                        {displayName}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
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

        {/* Footer Actions */}
        <div className="flex gap-2 p-4 border-t bg-card">
          <Button 
            variant="outline" 
            onClick={handleClose} 
            disabled={isForwarding}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleForward} 
            disabled={!selectedConversationId || isForwarding}
            className="flex-1 gap-2"
          >
            {isForwarding ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Forward className="w-4 h-4" />
                Encaminhar
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
