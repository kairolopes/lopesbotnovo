import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Phone,
  MoreVertical,
  Send,
  Paperclip,
  Smile,
  Bot,
  User,
  Check,
  CheckCheck,
  Tag,
  UserPlus,
  Calendar,
  FileText,
  Sparkles,
  Play,
  Loader2,
  ChevronLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useWhatsAppFlows } from '@/hooks/useWhatsAppFlows';
import { FlowPreviewDialog } from '@/components/flows/FlowPreviewDialog';
import { toast } from 'sonner';

// Mock data
const conversations = [
  {
    id: 1,
    name: 'Maria Silva',
    phone: '+55 62 99999-1234',
    lastMessage: 'Olá, gostaria de saber mais sobre a lipoescultura',
    time: '2 min',
    unread: 3,
    status: 'Novo',
    aiEnabled: true,
    avatar: 'MS',
  },
  {
    id: 2,
    name: 'Ana Costa',
    phone: '+55 62 99999-5678',
    lastMessage: 'Perfeito, vou aguardar a confirmação!',
    time: '15 min',
    unread: 0,
    status: 'Avaliação agendada',
    aiEnabled: false,
    avatar: 'AC',
  },
  {
    id: 3,
    name: 'Carla Souza',
    phone: '+55 69 99999-9012',
    lastMessage: 'Quais são os valores?',
    time: '1h',
    unread: 1,
    status: 'Em atendimento',
    aiEnabled: true,
    avatar: 'CS',
  },
  {
    id: 4,
    name: 'Julia Ferreira',
    phone: '+55 62 99999-3456',
    lastMessage: 'Obrigada pelas informações!',
    time: '3h',
    unread: 0,
    status: 'Pré-op',
    aiEnabled: false,
    avatar: 'JF',
  },
  {
    id: 5,
    name: 'Patricia Gomes',
    phone: '+55 62 99999-7890',
    lastMessage: 'Posso agendar uma avaliação?',
    time: '5h',
    unread: 0,
    status: 'Novo',
    aiEnabled: true,
    avatar: 'PG',
  },
];

const messages = [
  {
    id: 1,
    type: 'received',
    content: 'Olá, gostaria de saber mais sobre a lipoescultura',
    time: '10:30',
    status: 'read',
  },
  {
    id: 2,
    type: 'sent',
    content: 'Olá Maria! Seja bem-vinda à Clínica ANGELL! 💫\n\nFicamos felizes com seu interesse na lipoescultura. É um dos nossos procedimentos mais procurados!',
    time: '10:31',
    status: 'read',
    sender: 'ANGELL IA',
  },
  {
    id: 3,
    type: 'sent',
    content: 'A lipoescultura é um procedimento que remove gordura localizada e esculpe o corpo, proporcionando contornos mais harmoniosos.\n\n✨ Recuperação: 15-30 dias\n✨ Duração: 2-4 horas\n✨ Anestesia: Geral ou peridural',
    time: '10:31',
    status: 'read',
    sender: 'ANGELL IA',
  },
  {
    id: 4,
    type: 'received',
    content: 'Quanto tempo de recuperação? E qual o valor aproximado?',
    time: '10:35',
    status: 'read',
  },
  {
    id: 5,
    type: 'sent',
    content: 'O tempo de recuperação varia de 15 a 30 dias para retorno às atividades normais. Para atividades físicas intensas, recomendamos aguardar 60 dias.\n\nQuanto aos valores, eles são personalizados de acordo com a avaliação presencial, pois dependem das áreas a serem tratadas e da quantidade de gordura.\n\nGostaria de agendar uma avaliação? Temos unidades em Goiânia e Porto Velho! 🏥',
    time: '10:36',
    status: 'delivered',
    sender: 'ANGELL IA',
  },
];

const statusColors: Record<string, string> = {
  'Novo': 'bg-info/10 text-info',
  'Em atendimento': 'bg-accent/10 text-accent-foreground',
  'Avaliação agendada': 'bg-success/10 text-success',
  'Pré-op': 'bg-warning/10 text-warning-foreground',
  'Pós-op': 'bg-primary/10 text-primary',
};

export default function WhatsAppInbox() {
  const [selectedConversation, setSelectedConversation] = useState(conversations[0]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [flowSelectorOpen, setFlowSelectorOpen] = useState(false);
  const [previewFlowId, setPreviewFlowId] = useState<string | null>(null);
  const [sendingFlowId, setSendingFlowId] = useState<string | null>(null);
  const [showConversations, setShowConversations] = useState(true);
  
  const { data: flows, isLoading: isLoadingFlows } = useWhatsAppFlows();
  const activeFlows = flows?.filter(f => f.is_active) || [];

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.phone.includes(searchQuery)
  );

  const handleSelectConversation = (conv: typeof conversations[0]) => {
    setSelectedConversation(conv);
    setShowConversations(false);
  };

  return (
    <div className="h-[calc(100vh-7rem)] sm:h-[calc(100vh-8rem)] flex rounded-xl overflow-hidden border border-border/60 bg-card shadow-sm">
      {/* Conversations List */}
      <div className={cn(
        "border-r border-border/60 flex flex-col bg-card transition-all duration-300",
        "w-full sm:w-80 lg:w-96",
        !showConversations && "hidden sm:flex"
      )}>
        {/* Search */}
        <div className="p-3 sm:p-4 border-b border-border/60">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar conversa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 bg-secondary/50 border-border/50 focus:bg-background"
            />
          </div>
        </div>

        {/* Conversation List */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {filteredConversations.map((conv) => (
              <motion.button
                key={conv.id}
                onClick={() => handleSelectConversation(conv)}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "w-full p-3 rounded-xl text-left transition-all duration-200",
                  selectedConversation.id === conv.id
                    ? "bg-primary/8 border border-primary/15"
                    : "hover:bg-secondary/80 border border-transparent"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="relative flex-shrink-0">
                    <div className="w-11 h-11 rounded-full bg-gradient-accent flex items-center justify-center shadow-sm">
                      <span className="text-sm font-semibold text-primary">{conv.avatar}</span>
                    </div>
                    {conv.aiEnabled && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-success flex items-center justify-center border-2 border-card">
                        <Bot className="w-2.5 h-2.5 text-success-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-medium text-sm text-foreground truncate">{conv.name}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">{conv.time}</span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                    <div className="flex items-center justify-between mt-2">
                      <Badge variant="secondary" className={cn("text-xs font-medium", statusColors[conv.status])}>
                        {conv.status}
                      </Badge>
                      {conv.unread > 0 && (
                        <span className="w-5 h-5 rounded-full bg-success text-success-foreground text-xs font-semibold flex items-center justify-center shadow-sm">
                          {conv.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col",
        showConversations && "hidden sm:flex"
      )}>
        {/* Chat Header */}
        <div className="h-14 sm:h-16 px-3 sm:px-4 border-b border-border/60 flex items-center justify-between bg-card">
          <div className="flex items-center gap-3">
            {/* Back button for mobile */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowConversations(true)}
              className="sm:hidden h-9 w-9 text-muted-foreground"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            
            <div className="relative flex-shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-accent flex items-center justify-center shadow-sm">
                <span className="text-xs sm:text-sm font-semibold text-primary">{selectedConversation.avatar}</span>
              </div>
            </div>
            <div className="min-w-0">
              <h3 className="font-medium text-sm sm:text-base text-foreground truncate">{selectedConversation.name}</h3>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Phone className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{selectedConversation.phone}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* AI Toggle */}
            <Button
              variant={selectedConversation.aiEnabled ? "default" : "outline"}
              size="sm"
              className={cn(
                "gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm",
                selectedConversation.aiEnabled && "bg-success hover:bg-success/90 shadow-sm"
              )}
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">ANGELL</span> {selectedConversation.aiEnabled ? 'ON' : 'OFF'}
            </Button>

            {/* Actions */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9">
                  <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-popover/95 backdrop-blur-md">
                <DropdownMenuItem className="gap-2.5 cursor-pointer">
                  <UserPlus className="w-4 h-4" />
                  Criar Paciente
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2.5 cursor-pointer">
                  <Calendar className="w-4 h-4" />
                  Agendar Avaliação
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2.5 cursor-pointer">
                  <Tag className="w-4 h-4" />
                  Alterar Status
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2.5 cursor-pointer" onClick={() => setFlowSelectorOpen(true)}>
                  <FileText className="w-4 h-4" />
                  Enviar Fluxo
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2.5 cursor-pointer">
                  <User className="w-4 h-4" />
                  Transferir Conversa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-3 sm:p-4 bg-secondary/20">
          <div className="space-y-3 sm:space-y-4 max-w-3xl mx-auto">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "flex",
                  msg.type === 'sent' ? 'justify-end' : 'justify-start'
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] sm:max-w-[70%] px-3.5 sm:px-4 py-2.5 shadow-sm",
                    msg.type === 'sent'
                      ? 'whatsapp-bubble-sent'
                      : 'whatsapp-bubble-received'
                  )}
                >
                  {msg.sender && (
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Bot className="w-3 h-3 text-success" />
                      <span className="text-xs font-medium text-success">{msg.sender}</span>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-line">{msg.content}</p>
                  <div className={cn(
                    "flex items-center gap-1 mt-1.5",
                    msg.type === 'sent' ? 'justify-end' : 'justify-start'
                  )}>
                    <span className="text-[11px] text-muted-foreground">{msg.time}</span>
                    {msg.type === 'sent' && (
                      msg.status === 'read' ? (
                        <CheckCheck className="w-3.5 h-3.5 text-info" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-muted-foreground" />
                      )
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </ScrollArea>

        {/* Message Input */}
        <div className="p-3 sm:p-4 border-t border-border/60 bg-card">
          <div className="flex items-end gap-2 max-w-3xl mx-auto">
            <div className="flex-1 relative">
              <Textarea
                placeholder="Digite uma mensagem..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                className="min-h-[42px] sm:min-h-[44px] max-h-28 resize-none pr-20 sm:pr-24 bg-secondary/50 border-border/50 focus:bg-background text-sm"
                rows={1}
              />
              <div className="absolute right-2 bottom-2 flex items-center gap-0.5">
                <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                  <Smile className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                  <Paperclip className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                </Button>
              </div>
            </div>
            <Button size="icon" className="h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-success hover:bg-success/90 shadow-sm">
              <Send className="w-4 h-4 sm:w-5 sm:h-5" />
            </Button>
          </div>

          {/* Quick Flows */}
          <div className="flex items-center gap-2 mt-3 max-w-3xl mx-auto overflow-x-auto scrollbar-hidden">
            <span className="text-xs text-muted-foreground flex-shrink-0">Fluxos:</span>
            <div className="flex gap-1.5 sm:gap-2">
              {isLoadingFlows ? (
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              ) : activeFlows.length > 0 ? (
                <>
                  {activeFlows.slice(0, 4).map((flow) => (
                    <Button 
                      key={flow.id} 
                      variant="outline" 
                      size="sm" 
                      className="h-7 text-xs gap-1.5 flex-shrink-0 border-border/60"
                      disabled={sendingFlowId === flow.id}
                      onClick={() => {
                        setSendingFlowId(flow.id);
                        setTimeout(() => {
                          toast.success(`Fluxo "${flow.name}" enviado para ${selectedConversation.name}`);
                          setSendingFlowId(null);
                        }, 1500);
                      }}
                    >
                      {sendingFlowId === flow.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      <span className="truncate max-w-[80px] sm:max-w-none">{flow.name}</span>
                    </Button>
                  ))}
                  {activeFlows.length > 4 && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-7 text-xs flex-shrink-0 border-border/60"
                      onClick={() => setFlowSelectorOpen(true)}
                    >
                      +{activeFlows.length - 4}
                    </Button>
                  )}
                </>
              ) : (
                <span className="text-xs text-muted-foreground">Nenhum fluxo ativo</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Flow Selector Dialog */}
      <Dialog open={flowSelectorOpen} onOpenChange={setFlowSelectorOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Selecionar Fluxo para Enviar</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {isLoadingFlows ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : activeFlows.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Nenhum fluxo ativo encontrado</p>
                <p className="text-sm">Crie fluxos na página de Fluxos</p>
              </div>
            ) : (
              activeFlows.map((flow) => (
                <div
                  key={flow.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground">{flow.name}</h4>
                    {flow.description && (
                      <p className="text-sm text-muted-foreground line-clamp-1">{flow.description}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {flow.category || 'Geral'}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPreviewFlowId(flow.id)}
                    >
                      Visualizar
                    </Button>
                    <Button
                      size="sm"
                      disabled={sendingFlowId === flow.id}
                      onClick={() => {
                        setSendingFlowId(flow.id);
                        setTimeout(() => {
                          toast.success(`Fluxo "${flow.name}" enviado para ${selectedConversation.name}`);
                          setSendingFlowId(null);
                          setFlowSelectorOpen(false);
                        }, 1500);
                      }}
                    >
                      {sendingFlowId === flow.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-1" />
                          Enviar
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Flow Preview Dialog */}
      {previewFlowId && (
        <FlowPreviewDialog
          flowId={previewFlowId}
          open={!!previewFlowId}
          onOpenChange={(open) => !open && setPreviewFlowId(null)}
        />
      )}
    </div>
  );
}
