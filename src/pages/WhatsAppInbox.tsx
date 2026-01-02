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
  'Novo': 'bg-info text-info-foreground',
  'Em atendimento': 'bg-accent text-accent-foreground',
  'Avaliação agendada': 'bg-success text-success-foreground',
  'Pré-op': 'bg-warning text-warning-foreground',
  'Pós-op': 'bg-primary text-primary-foreground',
};

export default function WhatsAppInbox() {
  const [selectedConversation, setSelectedConversation] = useState(conversations[0]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [flowSelectorOpen, setFlowSelectorOpen] = useState(false);
  const [previewFlowId, setPreviewFlowId] = useState<string | null>(null);
  const [sendingFlowId, setSendingFlowId] = useState<string | null>(null);
  
  const { data: flows, isLoading: isLoadingFlows } = useWhatsAppFlows();
  const activeFlows = flows?.filter(f => f.is_active) || [];

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.phone.includes(searchQuery)
  );

  return (
    <div className="h-[calc(100vh-8rem)] flex rounded-xl overflow-hidden border border-border bg-card">
      {/* Conversations List */}
      <div className="w-80 border-r border-border flex flex-col bg-card">
        {/* Search */}
        <div className="p-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar conversa..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-secondary border-0"
            />
          </div>
        </div>

        {/* Conversation List */}
        <ScrollArea className="flex-1">
          <div className="p-2 space-y-1">
            {filteredConversations.map((conv) => (
              <motion.button
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className={cn(
                  "w-full p-3 rounded-lg text-left transition-colors",
                  selectedConversation.id === conv.id
                    ? "bg-primary/10 border border-primary/20"
                    : "hover:bg-secondary"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-gradient-accent flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary">{conv.avatar}</span>
                    </div>
                    {conv.aiEnabled && (
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-success flex items-center justify-center border-2 border-card">
                        <Bot className="w-3 h-3 text-success-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-foreground truncate">{conv.name}</span>
                      <span className="text-xs text-muted-foreground">{conv.time}</span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <Badge variant="secondary" className={cn("text-xs", statusColors[conv.status])}>
                        {conv.status}
                      </Badge>
                      {conv.unread > 0 && (
                        <span className="w-5 h-5 rounded-full bg-success text-success-foreground text-xs font-medium flex items-center justify-center">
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
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="h-16 px-4 border-b border-border flex items-center justify-between bg-card">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-accent flex items-center justify-center">
                <span className="text-sm font-semibold text-primary">{selectedConversation.avatar}</span>
              </div>
            </div>
            <div>
              <h3 className="font-medium text-foreground">{selectedConversation.name}</h3>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Phone className="w-3 h-3" />
                {selectedConversation.phone}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* AI Toggle */}
            <Button
              variant={selectedConversation.aiEnabled ? "default" : "outline"}
              size="sm"
              className={cn(
                "gap-2",
                selectedConversation.aiEnabled && "bg-success hover:bg-success/90"
              )}
            >
              <Sparkles className="w-4 h-4" />
              ANGELL {selectedConversation.aiEnabled ? 'ON' : 'OFF'}
            </Button>

            {/* Actions */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem className="gap-2">
                  <UserPlus className="w-4 h-4" />
                  Criar Paciente
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2">
                  <Calendar className="w-4 h-4" />
                  Agendar Avaliação
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2">
                  <Tag className="w-4 h-4" />
                  Alterar Status
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2" onClick={() => setFlowSelectorOpen(true)}>
                  <FileText className="w-4 h-4" />
                  Enviar Fluxo
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="gap-2">
                  <User className="w-4 h-4" />
                  Transferir Conversa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4 bg-secondary/30">
          <div className="space-y-4 max-w-3xl mx-auto">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex",
                  msg.type === 'sent' ? 'justify-end' : 'justify-start'
                )}
              >
                <div
                  className={cn(
                    "max-w-[70%] px-4 py-2.5",
                    msg.type === 'sent'
                      ? 'whatsapp-bubble-sent'
                      : 'whatsapp-bubble-received'
                  )}
                >
                  {msg.sender && (
                    <div className="flex items-center gap-1.5 mb-1">
                      <Bot className="w-3 h-3 text-success" />
                      <span className="text-xs font-medium text-success">{msg.sender}</span>
                    </div>
                  )}
                  <p className="text-sm whitespace-pre-line">{msg.content}</p>
                  <div className={cn(
                    "flex items-center gap-1 mt-1",
                    msg.type === 'sent' ? 'justify-end' : 'justify-start'
                  )}>
                    <span className="text-xs text-muted-foreground">{msg.time}</span>
                    {msg.type === 'sent' && (
                      msg.status === 'read' ? (
                        <CheckCheck className="w-4 h-4 text-info" />
                      ) : (
                        <Check className="w-4 h-4 text-muted-foreground" />
                      )
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </ScrollArea>

        {/* Message Input */}
        <div className="p-4 border-t border-border bg-card">
          <div className="flex items-end gap-2 max-w-3xl mx-auto">
            <div className="flex-1 relative">
              <Textarea
                placeholder="Digite uma mensagem..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                className="min-h-[44px] max-h-32 resize-none pr-24 bg-secondary border-0"
                rows={1}
              />
              <div className="absolute right-2 bottom-2 flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Smile className="w-5 h-5 text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Paperclip className="w-5 h-5 text-muted-foreground" />
                </Button>
              </div>
            </div>
            <Button size="icon" className="h-11 w-11 rounded-full bg-success hover:bg-success/90">
              <Send className="w-5 h-5" />
            </Button>
          </div>

          {/* Quick Flows */}
          <div className="flex items-center gap-2 mt-3 max-w-3xl mx-auto">
            <span className="text-xs text-muted-foreground">Fluxos:</span>
            <div className="flex gap-2 flex-wrap">
              {isLoadingFlows ? (
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
              ) : activeFlows.length > 0 ? (
                <>
                  {activeFlows.slice(0, 4).map((flow) => (
                    <Button 
                      key={flow.id} 
                      variant="outline" 
                      size="sm" 
                      className="h-7 text-xs gap-1.5"
                      disabled={sendingFlowId === flow.id}
                      onClick={() => {
                        setSendingFlowId(flow.id);
                        // Simulate sending flow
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
                      {flow.name}
                    </Button>
                  ))}
                  {activeFlows.length > 4 && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-7 text-xs"
                      onClick={() => setFlowSelectorOpen(true)}
                    >
                      +{activeFlows.length - 4} mais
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
