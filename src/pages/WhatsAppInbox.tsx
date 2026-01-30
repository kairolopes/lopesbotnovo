import { useState, useEffect, useRef, ChangeEvent, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useDeviceType } from '@/hooks/useDeviceType';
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
  MessageSquare,
  Settings2,
  Eye,
  PhoneCall,
  Info,
  Image,
  FileAudio,
  Download,
  Video,
  MapPin,
  X,
  Mic,
  Forward,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useWhatsAppFlows, type WhatsAppFlow } from '@/hooks/useWhatsAppFlows';
import { FlowPreviewDialog } from '@/components/flows/FlowPreviewDialog';
import { FlowConfirmDialog } from '@/components/whatsapp/FlowConfirmDialog';
import { ConversationActionsDialog } from '@/components/whatsapp/ConversationActionsDialog';
import { CallAssistanceDialog } from '@/components/whatsapp/CallAssistanceDialog';
import { AssistanceNotification } from '@/components/whatsapp/AssistanceNotification';
import { PatientDataPanel } from '@/components/whatsapp/PatientDataPanel';
import { StatusSelectorDialog } from '@/components/whatsapp/StatusSelectorDialog';
import { ScheduleEvaluationDialog } from '@/components/whatsapp/ScheduleEvaluationDialog';
import { ConversationCloseDialog } from '@/components/whatsapp/ConversationCloseDialog';
import { 
  WhatsAppFilters, 
  filterConversations, 
  getInteractionStatus,
  type InteractionFilter, 
  type UrgencyFilter,
  type TimeFilter 
} from '@/components/whatsapp/WhatsAppFilters';
import { BulkActionsPanel, useConversationSelection } from '@/components/whatsapp/BulkActionsPanel';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  useWhatsAppConversations,
  useWhatsAppMessages,
  useSendMessage,
  useToggleAI,
  useMarkAsRead,
  useExecuteFlow,
  useForwardMessage,
  type Conversation,
  type Message,
} from '@/hooks/useWhatsAppConversations';
import { MessageForwardDialog } from '@/components/whatsapp/MessageForwardDialog';
import { useUserProfile } from '@/hooks/useUserProfile';

const statusColors: Record<string, string> = {
  'novo': 'bg-info/10 text-info',
  'em_atendimento': 'bg-accent/10 text-accent-foreground',
  'avaliacao_agendada': 'bg-success/10 text-success',
  'pre_op': 'bg-warning/10 text-warning-foreground',
  'pos_op': 'bg-primary/10 text-primary',
  'finalizado': 'bg-muted text-muted-foreground',
  'arquivado': 'bg-muted text-muted-foreground',
};

const statusLabels: Record<string, string> = {
  'novo': 'Novo',
  'em_atendimento': 'Em atendimento',
  'avaliacao_agendada': 'Avaliação agendada',
  'pre_op': 'Pré-op',
  'pos_op': 'Pós-op',
  'finalizado': 'Finalizado',
  'arquivado': 'Arquivado',
};

const roleLabels: Record<string, string> = {
  'master': 'Master',
  'admin': 'Admin',
  'secretaria': 'Secretária',
  'enfermagem': 'Enfermagem',
  'financeiro': 'Financeiro',
  'medico': 'Médico',
  'marketing': 'Marketing',
  'leitura': 'Leitura',
};

// Lead source styling for origin badges
const sourceColors: Record<string, string> = {
  'instagram': 'bg-pink-500/10 text-pink-600 border-pink-300',
  'facebook': 'bg-blue-600/10 text-blue-600 border-blue-300',
  'google': 'bg-red-500/10 text-red-600 border-red-300',
  'tiktok': 'bg-gray-900/10 text-gray-900 border-gray-400',
  'indicacao': 'bg-green-500/10 text-green-600 border-green-300',
  'site': 'bg-purple-500/10 text-purple-600 border-purple-300',
  'outro': 'bg-muted text-muted-foreground border-border',
};

const sourceLabels: Record<string, string> = {
  'instagram': 'Instagram',
  'facebook': 'Facebook',
  'google': 'Google',
  'tiktok': 'TikTok',
  'indicacao': 'Indicação',
  'site': 'Site',
  'outro': 'Outro',
};

const sourceIcons: Record<string, string> = {
  'instagram': '📸',
  'facebook': '👍',
  'google': '🔍',
  'tiktok': '🎵',
  'indicacao': '🤝',
  'site': '🌐',
  'outro': '📌',
};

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
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return format(date, 'dd/MM', { locale: ptBR });
}

function formatMessageTime(dateString: string | null): string {
  if (!dateString) return '';
  return format(new Date(dateString), 'HH:mm', { locale: ptBR });
}

function formatDateSeparator(dateString: string): string {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  // Compare only dates (without time)
  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();
  
  if (isToday) return 'Hoje';
  if (isYesterday) return 'Ontem';
  
  // If within last 7 days, show day name
  const diffDays = Math.floor((today.getTime() - date.getTime()) / 86400000);
  if (diffDays < 7) {
    return format(date, 'EEEE', { locale: ptBR });
  }
  
  // Otherwise show full date
  return format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR });
}

function shouldShowDateSeparator(
  currentMsg: { created_at: string | null },
  previousMsg: { created_at: string | null } | null
): boolean {
  if (!currentMsg.created_at) return false;
  if (!previousMsg || !previousMsg.created_at) return true; // First message always shows
  
  const currentDate = new Date(currentMsg.created_at).toDateString();
  const previousDate = new Date(previousMsg.created_at).toDateString();
  
  return currentDate !== previousDate;
}

// Component for rendering different message types (text, image, audio, video, document)
function MessageContent({ 
  message, 
  onImageClick 
}: { 
  message: { content: string; media_url?: string | null; message_type?: string | null };
  onImageClick?: (url: string) => void;
}) {
  const { content, media_url, message_type } = message;
  
  // Render image
  if (message_type === 'image' && media_url) {
    return (
      <div className="space-y-2">
        <button 
          onClick={() => onImageClick?.(media_url)}
          className="block focus:outline-none focus:ring-2 focus:ring-primary rounded-lg"
        >
          <img 
            src={media_url} 
            alt="Imagem" 
            className="rounded-lg max-w-full max-h-64 object-cover cursor-pointer hover:opacity-90 transition-opacity"
            loading="lazy"
          />
        </button>
        {content && content !== '[Mídia]' && content !== '[Mensagem sem conteúdo]' && (
          <p className="text-sm leading-relaxed whitespace-pre-line">{content}</p>
        )}
      </div>
    );
  }
  
  // Render video
  if (message_type === 'video' && media_url) {
    return (
      <div className="space-y-2">
        <video 
          src={media_url} 
          controls 
          className="rounded-lg max-w-full max-h-64"
          preload="metadata"
        />
        {content && content !== '[Mídia]' && content !== '[Mensagem sem conteúdo]' && (
          <p className="text-sm leading-relaxed whitespace-pre-line">{content}</p>
        )}
      </div>
    );
  }
  
  // Render audio
  if (message_type === 'audio' && media_url) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 bg-secondary/30 rounded-lg p-2">
          <FileAudio className="w-5 h-5 text-primary flex-shrink-0" />
          <audio 
            src={media_url} 
            controls 
            className="h-8 w-full max-w-[200px]"
            preload="metadata"
          />
        </div>
        {content && content !== '[Mídia]' && content !== '[Mensagem sem conteúdo]' && (
          <p className="text-sm leading-relaxed whitespace-pre-line">{content}</p>
        )}
      </div>
    );
  }
  
  // Render document
  if (message_type === 'document' && media_url) {
    const fileName = decodeURIComponent(media_url.split('/').pop() || 'Documento');
    return (
      <div className="space-y-2">
        <a 
          href={media_url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-3 bg-secondary/30 rounded-lg p-3 hover:bg-secondary/50 transition-colors"
        >
          <FileText className="w-8 h-8 text-primary flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{fileName}</p>
            <p className="text-xs text-muted-foreground">Documento</p>
          </div>
          <Download className="w-4 h-4 text-muted-foreground" />
        </a>
        {content && content !== '[Mídia]' && content !== '[Mensagem sem conteúdo]' && (
          <p className="text-sm leading-relaxed whitespace-pre-line">{content}</p>
        )}
      </div>
    );
  }
  
  // Render location
  if (message_type === 'location') {
    return (
      <div className="flex items-center gap-2 bg-secondary/30 rounded-lg p-3">
        <MapPin className="w-5 h-5 text-destructive" />
        <span className="text-sm">Localização compartilhada</span>
      </div>
    );
  }
  
  // Render sticker as image
  if (message_type === 'sticker' && media_url) {
    return (
      <div className="space-y-2">
        <button 
          onClick={() => onImageClick?.(media_url)}
          className="block focus:outline-none focus:ring-2 focus:ring-primary rounded-lg"
        >
          <img 
            src={media_url} 
            alt="Sticker" 
            className="max-w-[150px] max-h-[150px] object-contain cursor-pointer hover:opacity-90 transition-opacity"
            loading="lazy"
          />
        </button>
      </div>
    );
  }
  
  // Render plain text
  return (
    <p className="text-sm leading-relaxed whitespace-pre-line">{content}</p>
  );
}

export default function WhatsAppInbox() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [flowSelectorOpen, setFlowSelectorOpen] = useState(false);
  const [previewFlowId, setPreviewFlowId] = useState<string | null>(null);
  const [confirmFlowId, setConfirmFlowId] = useState<string | null>(null);
  const [sendingFlowId, setSendingFlowId] = useState<string | null>(null);
  const [showConversations, setShowConversations] = useState(true);
  const [actionsDialogOpen, setActionsDialogOpen] = useState(false);
  const [callAssistanceOpen, setCallAssistanceOpen] = useState(false);
  const [patientPanelOpen, setPatientPanelOpen] = useState(false);
  const [statusSelectorOpen, setStatusSelectorOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [fullscreenImageUrl, setFullscreenImageUrl] = useState<string | null>(null);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  // Message forwarding states
  const [forwardDialogOpen, setForwardDialogOpen] = useState(false);
  const [messageToForward, setMessageToForward] = useState<Message | null>(null);
  
  // Command autocomplete states
  const [showCommandMenu, setShowCommandMenu] = useState(false);
  const [commandFilter, setCommandFilter] = useState('');
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  
  // URL params for pre-filtering
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Filter states
  const [interactionFilter, setInteractionFilter] = useState<InteractionFilter>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>('all');
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [sourceFilter, setSourceFilter] = useState<string[]>([]);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  
  // Apply filter from URL on mount
  useEffect(() => {
    const urlFilter = searchParams.get('interactionFilter') as InteractionFilter | null;
    if (urlFilter && ['sem_resposta', 'aguardando_cliente', 'em_conversa', 'sem_mensagens'].includes(urlFilter)) {
      setInteractionFilter(urlFilter);
      // Clear the URL param after applying
      searchParams.delete('interactionFilter');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  
  // Selection state for bulk actions
  const [selectedConversationIds, setSelectedConversationIds] = useState<Set<string>>(new Set());
  const [selectionModeActive, setSelectionModeActive] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const { conversations, isLoading: isLoadingConversations } = useWhatsAppConversations();
  const { messages, isLoading: isLoadingMessages } = useWhatsAppMessages(selectedConversation?.id || null);
  const { data: flows, isLoading: isLoadingFlows } = useWhatsAppFlows();
  const { profile: currentUser } = useUserProfile();
  const deviceType = useDeviceType();
  
  const sendMessage = useSendMessage();
  const toggleAI = useToggleAI();
  const markAsRead = useMarkAsRead();
  const executeFlow = useExecuteFlow();
  const forwardMessage = useForwardMessage();
  
  const activeFlows = flows?.filter(f => f.is_active) || [];
  
  // Filter flows for command autocomplete
  const flowsWithShortcuts = useMemo(() => {
    return activeFlows.filter(f => f.shortcut);
  }, [activeFlows]);
  
  const filteredCommandFlows = useMemo(() => {
    if (!commandFilter) return flowsWithShortcuts;
    const filter = commandFilter.toLowerCase();
    return flowsWithShortcuts.filter(
      f => f.shortcut?.toLowerCase().includes(filter) ||
           f.name.toLowerCase().includes(filter)
    );
  }, [flowsWithShortcuts, commandFilter]);
  
  // Swipe handling for mobile/tablet
  const isTouchDevice = deviceType === 'mobile' || deviceType === 'tablet-portrait';
  const swipeThreshold = 100; // Minimum distance to trigger swipe
  
  const handleSwipe = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isTouchDevice) return;
    
    const { offset, velocity } = info;
    const swipeDistance = Math.abs(offset.x);
    const isQuickSwipe = Math.abs(velocity.x) > 500;
    
    // Only trigger if swipe distance is significant or velocity is high
    if (swipeDistance > swipeThreshold || isQuickSwipe) {
      if (offset.x > 0 && !showConversations) {
        // Swipe right: show conversations list
        setShowConversations(true);
      } else if (offset.x < 0 && showConversations && selectedConversation) {
        // Swipe left: show chat (only if a conversation is selected)
        setShowConversations(false);
      }
    }
  };

  // Clear all filters
  const clearFilters = () => {
    setInteractionFilter('all');
    setUrgencyFilter('all');
    setStatusFilter([]);
    setSourceFilter([]);
    setTimeFilter('all');
    setSelectedConversationIds(new Set());
    setSelectionModeActive(false);
  };

  // Toggle conversation selection
  const toggleConversationSelection = (id: string) => {
    const newSet = new Set(selectedConversationIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedConversationIds(newSet);
  };

  // Check if selection mode is active based on filter
  const isSelectionModeAvailable = 
    interactionFilter === 'sem_mensagens' || 
    interactionFilter === 'sem_resposta' || 
    interactionFilter === 'aguardando_cliente';

  // Apply all filters including search
  const filteredConversations = filterConversations(
    conversations,
    searchQuery,
    interactionFilter,
    urgencyFilter,
    statusFilter,
    sourceFilter,
    timeFilter
  );

  // Select first conversation by default
  useEffect(() => {
    if (!selectedConversation && conversations && conversations.length > 0) {
      setSelectedConversation(conversations[0]);
    }
  }, [conversations, selectedConversation]);

  // Mark as read when selecting conversation
  useEffect(() => {
    if (selectedConversation && (selectedConversation.unread_count || 0) > 0) {
      markAsRead.mutate(selectedConversation.id);
    }
  }, [selectedConversation?.id]);

  // Scroll to bottom when messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (messages && messages.length > 0) {
      // Small delay to ensure DOM is updated
      setTimeout(scrollToBottom, 100);
    }
  }, [messages]);

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setShowConversations(false);
  };

  // Handle message forwarding
  const handleOpenForwardDialog = (message: Message) => {
    setMessageToForward(message);
    setForwardDialogOpen(true);
  };

  const handleForwardMessage = async (targetConversationId: string, targetPhone: string) => {
    if (!messageToForward) return;
    
    try {
      await forwardMessage.mutateAsync({
        message: {
          content: messageToForward.content,
          message_type: messageToForward.message_type,
          media_url: messageToForward.media_url,
        },
        targetConversationId,
        targetPhone,
      });
      
      toast.success('Mensagem encaminhada com sucesso!');
      setForwardDialogOpen(false);
      setMessageToForward(null);
    } catch (error) {
      console.error('Error forwarding message:', error);
      toast.error('Erro ao encaminhar mensagem');
    }
  };

  const handleSendMessage = async () => {
    if ((!messageInput.trim() && !selectedFile) || !selectedConversation) return;

    const content = messageInput.trim();
    
    // Check if message is a command (starts with /)
    if (content.startsWith('/') && !selectedFile) {
      const command = content.slice(1).toLowerCase().trim();
      
      // Find flow by shortcut
      const matchingFlow = activeFlows.find(
        f => f.shortcut?.toLowerCase() === command
      );
      
      if (matchingFlow) {
        setMessageInput('');
        handleFlowClick(matchingFlow.id);
        return;
      } else {
        // Show available commands if no match found
        const availableCommands = activeFlows
          .filter(f => f.shortcut)
          .map(f => `/${f.shortcut}`)
          .join(', ');
        
        toast.error(`Comando /${command} não encontrado`, {
          description: availableCommands 
            ? `Comandos disponíveis: ${availableCommands}`
            : 'Nenhum atalho configurado'
        });
        return;
      }
    }
    
    setMessageInput('');
    
    let mediaUrl: string | undefined;
    let messageType = 'text';
    
    // Upload file if selected
    if (selectedFile) {
      setIsUploading(true);
      try {
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `${selectedConversation.id}/${fileName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('whatsapp-media')
          .upload(filePath, selectedFile);
          
        if (uploadError) throw uploadError;
        
        const { data: { publicUrl } } = supabase.storage
          .from('whatsapp-media')
          .getPublicUrl(filePath);
          
        mediaUrl = publicUrl;
        
        // Determine message type based on file type
        if (selectedFile.type.startsWith('image/')) {
          messageType = 'image';
        } else if (selectedFile.type.startsWith('audio/')) {
          messageType = 'audio';
        } else if (selectedFile.type.startsWith('video/')) {
          messageType = 'video';
        } else {
          messageType = 'document';
        }
      } catch (error) {
        console.error('Upload error:', error);
        toast.error('Erro ao fazer upload do arquivo');
        setIsUploading(false);
        return;
      }
      setIsUploading(false);
      clearSelectedFile();
    }

    try {
      await sendMessage.mutateAsync({
        conversationId: selectedConversation.id,
        phone: selectedConversation.phone,
        content: content || (mediaUrl ? '[Mídia]' : ''),
        type: messageType,
        mediaUrl,
      });
    } catch (error) {
      toast.error('Erro ao enviar mensagem');
      setMessageInput(content);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Check file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Limite: 50MB');
      return;
    }
    
    setSelectedFile(file);
    
    // Create preview URL for images/videos
    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      setFilePreviewUrl(url);
    } else {
      setFilePreviewUrl(null);
    }
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  const clearSelectedFile = () => {
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setSelectedFile(null);
    setFilePreviewUrl(null);
  };

  // Drag and drop handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes('Files')) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set dragging to false if we're leaving the drop zone entirely
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      
      // Check file size (50MB limit)
      if (file.size > 50 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Limite: 50MB');
        return;
      }
      
      // Check if file type is allowed
      const allowedTypes = [
        'image/', 'audio/', 'video/',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];
      
      const isAllowed = allowedTypes.some(type => 
        file.type.startsWith(type) || file.type === type
      );
      
      if (!isAllowed) {
        toast.error('Tipo de arquivo não suportado');
        return;
      }
      
      setSelectedFile(file);
      
      // Create preview URL for images/videos
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        const url = URL.createObjectURL(file);
        setFilePreviewUrl(url);
      } else {
        setFilePreviewUrl(null);
      }
    }
  };

  // Audio recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Detectar formato de áudio suportado pelo navegador
      const getSupportedMimeType = () => {
        const types = ['audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm;codecs=opus'];
        return types.find(type => MediaRecorder.isTypeSupported(type)) || 'audio/webm';
      };
      
      const mimeType = getSupportedMimeType();
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        
        // Create audio file from chunks usando o mesmo mimeType
        const recordedMimeType = mediaRecorder.mimeType;
        const extension = recordedMimeType.includes('mp4') ? 'mp4' : recordedMimeType.includes('ogg') ? 'ogg' : 'webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: recordedMimeType });
        const audioFile = new File([audioBlob], `audio-${Date.now()}.${extension}`, { type: recordedMimeType });
        
        setSelectedFile(audioFile);
        setFilePreviewUrl(null);
        
        // Clear timer
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setRecordingTime(0);
      };
      
      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);
      
      // Start timer
      setRecordingTime(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast.error('Não foi possível acessar o microfone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      // Stop without triggering onstop handler that creates the file
      const stream = mediaRecorderRef.current.stream;
      stream.getTracks().forEach(track => track.stop());
      mediaRecorderRef.current = null;
      audioChunksRef.current = [];
    }
    
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    
    setIsRecording(false);
    setRecordingTime(0);
  };

  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleToggleAI = async () => {
    if (!selectedConversation) return;

    try {
      await toggleAI.mutateAsync({
        conversationId: selectedConversation.id,
        enabled: !selectedConversation.ai_enabled,
      });
      // Update local state
      setSelectedConversation({
        ...selectedConversation,
        ai_enabled: !selectedConversation.ai_enabled,
      });
      toast.success(selectedConversation.ai_enabled ? 'IA desativada' : 'IA ativada');
    } catch (error) {
      toast.error('Erro ao alterar IA');
    }
  };

  const handleFlowClick = (flowId: string) => {
    setConfirmFlowId(flowId);
  };

  const handleConfirmSendFlow = async () => {
    if (!selectedConversation || !confirmFlowId) return;

    setSendingFlowId(confirmFlowId);
    try {
      await executeFlow.mutateAsync({
        flowId: confirmFlowId,
        phone: selectedConversation.phone,
        conversationId: selectedConversation.id,
      });
      toast.success('Fluxo enviado com sucesso!');
      setConfirmFlowId(null);
      setFlowSelectorOpen(false);
    } catch (error) {
      toast.error('Erro ao enviar fluxo');
    } finally {
      setSendingFlowId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle command menu navigation
    if (showCommandMenu && filteredCommandFlows.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedCommandIndex(prev => 
          prev < filteredCommandFlows.length - 1 ? prev + 1 : 0
        );
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedCommandIndex(prev => 
          prev > 0 ? prev - 1 : filteredCommandFlows.length - 1
        );
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const selectedFlow = filteredCommandFlows[selectedCommandIndex];
        if (selectedFlow) {
          handleCommandSelect(selectedFlow);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowCommandMenu(false);
        setCommandFilter('');
        return;
      }
    }
    
    // Normal enter to send message
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  
  const handleCommandSelect = (flow: WhatsAppFlow) => {
    setMessageInput('');
    setShowCommandMenu(false);
    setCommandFilter('');
    setSelectedCommandIndex(0);
    handleFlowClick(flow.id);
  };
  
  const handleMessageInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessageInput(value);
    
    if (value.startsWith('/')) {
      setShowCommandMenu(true);
      setCommandFilter(value.slice(1).toLowerCase());
      setSelectedCommandIndex(0);
    } else {
      setShowCommandMenu(false);
      setCommandFilter('');
    }
  };

  return (
    <TooltipProvider>
      <motion.div 
        className="h-[calc(100dvh-5rem)] lg:h-[calc(100vh-9rem)] flex rounded-xl overflow-hidden border border-border/60 bg-card shadow-sm relative"
        drag={isTouchDevice ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.1}
        onDragEnd={handleSwipe}
        dragDirectionLock
      >
        {/* Swipe indicator - shows when swiping */}
        {isTouchDevice && (
          <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary/50 via-primary to-primary/50 opacity-0 pointer-events-none z-50 transition-opacity" />
        )}
        
        {/* Conversations List */}
        <AnimatePresence mode="wait">
          {(showConversations || deviceType === 'desktop' || deviceType === 'tablet-landscape') && (
            <motion.div
              key="conversations"
              initial={isTouchDevice ? { x: -20, opacity: 0 } : false}
              animate={{ x: 0, opacity: 1 }}
              exit={isTouchDevice ? { x: -20, opacity: 0 } : undefined}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={cn(
                "border-r border-border/60 flex flex-col bg-card",
                "w-full lg:w-80 xl:w-96",
                !showConversations && "hidden lg:flex"
              )}
            >
          {/* Search and Filters */}
          <div className="p-3 sm:p-4 border-b border-border/60 space-y-3 max-h-[200px] overflow-y-auto scrollbar-thin">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar conversa..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 bg-secondary/50 border-border/50 focus:bg-background"
              />
            </div>
            <WhatsAppFilters
              conversations={conversations}
              interactionFilter={interactionFilter}
              urgencyFilter={urgencyFilter}
              statusFilter={statusFilter}
              sourceFilter={sourceFilter}
              timeFilter={timeFilter}
              onInteractionFilterChange={setInteractionFilter}
              onUrgencyFilterChange={setUrgencyFilter}
              onStatusFilterChange={setStatusFilter}
              onSourceFilterChange={setSourceFilter}
              onTimeFilterChange={setTimeFilter}
              onClearFilters={clearFilters}
            />
            
            {/* Bulk Actions Panel - show when specific filters are active */}
            {isSelectionModeAvailable && (
              <BulkActionsPanel
                conversations={filteredConversations}
                filterType={interactionFilter}
                onActionComplete={clearFilters}
                selectedIds={selectedConversationIds}
                onSelectionChange={setSelectedConversationIds}
              />
            )}
          </div>

          {/* Conversation List - WhatsApp Style */}
          <ScrollArea className="flex-1">
            <div className="divide-y divide-border/30">
              {isLoadingConversations ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <MessageSquare className="w-10 h-10 mb-2 opacity-50" />
                  <p className="text-sm">Nenhuma conversa</p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const interactionStatus = getInteractionStatus(conv);
                  const isUrgent = interactionStatus === 'sem_resposta';
                  const isSelected = selectedConversationIds.has(conv.id);
                  const hasUnread = (conv.unread_count || 0) > 0;
                  const isActive = selectedConversation?.id === conv.id;
                  
                  // Calculate time waiting for response
                  const getWaitingTime = () => {
                    if (!isUrgent || !conv.last_message_at) return null;
                    const lastMsgTime = new Date(conv.last_message_at).getTime();
                    const now = Date.now();
                    const diffHours = Math.floor((now - lastMsgTime) / (1000 * 60 * 60));
                    if (diffHours < 1) return 'Agora';
                    if (diffHours < 24) return `${diffHours}h`;
                    const diffDays = Math.floor(diffHours / 24);
                    return `${diffDays}d`;
                  };
                  const waitingTime = getWaitingTime();
                  
                  return (
                  <motion.div
                    key={conv.id}
                    whileTap={{ scale: 0.99 }}
                    className={cn(
                      "relative transition-colors",
                      isActive
                        ? "bg-primary/8"
                        : isSelected
                          ? "bg-primary/10"
                          : isUrgent
                            ? "bg-destructive/5"
                            : hasUnread
                              ? "bg-muted/40"
                              : "hover:bg-muted/50"
                    )}
                  >
                    {/* Urgent indicator bar */}
                    {isUrgent && !isActive && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-destructive animate-pulse" />
                    )}
                    
                    {/* Checkbox for selection mode */}
                    {isSelectionModeAvailable && selectedConversationIds.size > 0 && (
                      <div 
                        className="absolute left-2 top-1/2 -translate-y-1/2 z-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleConversationSelection(conv.id);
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
                        if (isSelectionModeAvailable && selectedConversationIds.size > 0) {
                          toggleConversationSelection(conv.id);
                        } else {
                          handleSelectConversation(conv);
                        }
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 p-3 text-left",
                        isSelectionModeAvailable && selectedConversationIds.size > 0 && "pl-9"
                      )}
                    >
                      {/* Avatar */}
                      <div className="relative flex-shrink-0">
                        {conv.profile_photo_url ? (
                          <img 
                            src={conv.profile_photo_url} 
                            alt={conv.profile_name || ''} 
                            className={cn(
                              "w-12 h-12 rounded-full object-cover",
                              isUrgent && !isActive && "ring-2 ring-destructive ring-offset-2 ring-offset-card"
                            )}
                          />
                        ) : (
                          <div className={cn(
                            "w-12 h-12 rounded-full flex items-center justify-center",
                            isUrgent && !isActive 
                              ? "bg-destructive/15 ring-2 ring-destructive ring-offset-2 ring-offset-card" 
                              : "bg-gradient-to-br from-primary/20 to-accent/20"
                          )}>
                            <span className={cn(
                              "text-sm font-semibold",
                              isUrgent && !isActive ? "text-destructive" : "text-primary"
                            )}>
                              {getInitials(conv.profile_name || conv.patient?.full_name)}
                            </span>
                          </div>
                        )}
                        {conv.ai_enabled && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-success flex items-center justify-center border-2 border-card">
                            <Bot className="w-2.5 h-2.5 text-success-foreground" />
                          </div>
                        )}
                      </div>
                      
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* First Row: Name + Time */}
                        <div className="flex items-baseline justify-between gap-2">
                          <span className={cn(
                            "text-[15px] truncate",
                            hasUnread || isUrgent ? "font-semibold" : "font-medium",
                            isUrgent && !isActive ? "text-destructive" : "text-foreground"
                          )}>
                            {conv.profile_name || conv.patient?.full_name || conv.phone}
                          </span>
                          <span className={cn(
                            "text-xs flex-shrink-0",
                            hasUnread ? "text-[hsl(var(--whatsapp-unread))] font-medium" : "text-muted-foreground"
                          )}>
                            {formatTime(conv.last_message_at)}
                          </span>
                        </div>
                        
                        {/* Second Row: Last message + Badges */}
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-sm text-muted-foreground truncate flex-1">
                            {conv.last_message ? (
                              <>
                                {conv.last_message.direction === 'outbound' && (
                                  <CheckCheck className="w-4 h-4 text-muted-foreground/60 inline mr-1" />
                                )}
                                {conv.last_message.message_type === 'text' 
                                  ? conv.last_message.content 
                                  : conv.last_message.message_type === 'image' 
                                    ? '📷 Imagem'
                                    : conv.last_message.message_type === 'audio'
                                      ? '🎵 Áudio'
                                      : conv.last_message.message_type === 'video'
                                        ? '🎬 Vídeo'
                                        : conv.last_message.message_type === 'document'
                                          ? '📄 Documento'
                                          : '📎 Mídia'}
                              </>
                            ) : (
                              <span className="text-muted-foreground/60">{conv.phone}</span>
                            )}
                          </p>
                          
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
                            
                            {/* Unread count badge - WhatsApp style */}
                            {hasUnread && !isUrgent && (
                              <span className="min-w-[20px] h-5 px-1.5 rounded-full whatsapp-unread-badge text-[11px] flex items-center justify-center">
                                {conv.unread_count}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {/* Third Row: Origin + Status (smaller, subtle) */}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          {/* Origin Badge */}
                          {(conv.tracking_link?.source || conv.lead_source) && (
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-[10px] font-medium gap-0.5 py-0 h-4 px-1.5",
                                sourceColors[conv.tracking_link?.source || conv.lead_source || 'outro']
                              )}
                            >
                              {sourceIcons[conv.tracking_link?.source || conv.lead_source || 'outro']}
                              {sourceLabels[conv.tracking_link?.source || conv.lead_source || 'outro']}
                            </Badge>
                          )}
                          {/* Status Badge */}
                          <Badge 
                            variant="secondary" 
                            className={cn("text-[10px] font-medium py-0 h-4 px-1.5", statusColors[conv.status || 'novo'])}
                          >
                            {statusLabels[conv.status || 'novo']}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  </motion.div>
                  );
                })
              )}
            </div>
          </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Area */}
        <AnimatePresence mode="wait">
          {(!showConversations || deviceType === 'desktop' || deviceType === 'tablet-landscape') && (
            <motion.div
              key="chat"
              initial={isTouchDevice ? { x: 20, opacity: 0 } : false}
              animate={{ x: 0, opacity: 1 }}
              exit={isTouchDevice ? { x: 20, opacity: 0 } : undefined}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className={cn(
                "flex-1 flex flex-col relative",
                showConversations && "hidden lg:flex"
              )}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
        >
          {/* Drag overlay */}
          {isDragging && (
            <div className="absolute inset-0 z-50 bg-primary/10 border-2 border-dashed border-primary rounded-lg flex items-center justify-center backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3 text-primary">
                <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                  <Paperclip className="w-8 h-8" />
                </div>
                <p className="text-lg font-medium">Solte o arquivo aqui</p>
                <p className="text-sm text-muted-foreground">Imagens, áudios, vídeos ou documentos</p>
              </div>
            </div>
          )}
          
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="px-3 sm:px-4 py-3 border-b border-border/60 flex flex-col gap-2 bg-card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* Back button for mobile and tablet portrait */}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowConversations(true)}
                      className="lg:hidden h-9 w-9 text-muted-foreground"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </Button>
                    
                    <div className="relative flex-shrink-0">
                      {selectedConversation.profile_photo_url ? (
                        <img 
                          src={selectedConversation.profile_photo_url} 
                          alt="" 
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-accent flex items-center justify-center shadow-sm">
                          <span className="text-xs sm:text-sm font-semibold text-primary">
                            {getInitials(selectedConversation.profile_name || selectedConversation.patient?.full_name)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-sm sm:text-base text-foreground truncate">
                          {selectedConversation.profile_name || selectedConversation.patient?.full_name || selectedConversation.phone}
                        </h3>
                        {/* Origin badge in header */}
                        {(selectedConversation.tracking_link?.source || selectedConversation.lead_source) && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge 
                                variant="outline" 
                                className={cn(
                                  "text-xs gap-1 hidden sm:flex cursor-help py-0",
                                  sourceColors[selectedConversation.tracking_link?.source || selectedConversation.lead_source || 'outro']
                                )}
                              >
                                {sourceIcons[selectedConversation.tracking_link?.source || selectedConversation.lead_source || 'outro']}
                                {sourceLabels[selectedConversation.tracking_link?.source || selectedConversation.lead_source || 'outro']}
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <div className="text-xs">
                                {selectedConversation.tracking_link ? (
                                  <>
                                    <p className="font-medium">{selectedConversation.tracking_link.name}</p>
                                    <p className="text-muted-foreground">Código: {selectedConversation.tracking_link.code}</p>
                                  </>
                                ) : (
                                  <p>Origem: {sourceLabels[selectedConversation.lead_source || 'outro']}</p>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{selectedConversation.phone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {/* Patient Data Button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPatientPanelOpen(true)}
                          className="gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm"
                        >
                          <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">Paciente</span>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Ver/editar dados do paciente</p>
                      </TooltipContent>
                    </Tooltip>

                    {/* Call Assistance Button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCallAssistanceOpen(true)}
                          className="gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm"
                        >
                          <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">Chamar</span>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Solicitar ajuda de colega</p>
                      </TooltipContent>
                    </Tooltip>

                    {/* AI Toggle */}
                    <Button
                      variant={selectedConversation.ai_enabled ? "default" : "outline"}
                      size="sm"
                      onClick={handleToggleAI}
                      disabled={toggleAI.isPending}
                      className={cn(
                        "gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm",
                        selectedConversation.ai_enabled && "bg-success hover:bg-success/90 shadow-sm"
                      )}
                    >
                      {toggleAI.isPending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      )}
                      <span className="hidden sm:inline">ANGELL</span> {selectedConversation.ai_enabled ? 'ON' : 'OFF'}
                    </Button>

                    {/* Close Conversation Button */}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCloseDialogOpen(true)}
                          className="gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm border-success/50 text-success hover:bg-success/10 hover:text-success"
                        >
                          <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span className="hidden sm:inline">Concluir</span>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Concluir conversa e encaminhar paciente</p>
                      </TooltipContent>
                    </Tooltip>

                    {/* Actions Button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActionsDialogOpen(true)}
                      className="gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 text-xs sm:text-sm"
                    >
                      <Settings2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span className="hidden sm:inline">Ações</span>
                    </Button>

                    {/* Menu */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9">
                          <MoreVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 bg-popover/95 backdrop-blur-md">
                        <DropdownMenuItem 
                          className="gap-2.5 cursor-pointer"
                          onClick={() => setPatientPanelOpen(true)}
                        >
                          <UserPlus className="w-4 h-4" />
                          {selectedConversation.patient_id ? 'Editar Paciente' : 'Criar Paciente'}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="gap-2.5 cursor-pointer"
                          onClick={() => setScheduleDialogOpen(true)}
                        >
                          <Calendar className="w-4 h-4" />
                          Agendar Avaliação
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="gap-2.5 cursor-pointer"
                          onClick={() => setStatusSelectorOpen(true)}
                        >
                          <Tag className="w-4 h-4" />
                          Alterar Status
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2.5 cursor-pointer" onClick={() => setFlowSelectorOpen(true)}>
                          <FileText className="w-4 h-4" />
                          Enviar Fluxo
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2.5 cursor-pointer" onClick={() => setActionsDialogOpen(true)}>
                          <User className="w-4 h-4" />
                          Transferir Conversa
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Attendant Badge */}
                {selectedConversation.assigned_user && (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/50 rounded-full">
                      <Avatar className="w-5 h-5">
                        <AvatarImage src={selectedConversation.assigned_user.avatar_url || undefined} />
                        <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                          {getInitials(selectedConversation.assigned_user.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-xs font-medium text-foreground">
                        {selectedConversation.assigned_user.full_name}
                      </span>
                      <Badge variant="outline" className="text-[10px] h-5">
                        {roleLabels[selectedConversation.assigned_user.role] || selectedConversation.assigned_user.role}
                      </Badge>
                    </div>
                  </div>
                )}
              </div>

              {/* Messages - WhatsApp Style Background */}
              <ScrollArea className="flex-1 p-3 sm:p-4 whatsapp-chat-bg">
                <div className="space-y-3 sm:space-y-4 max-w-3xl mx-auto pb-6">
                  {isLoadingMessages ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : messages && messages.length > 0 ? (
                    messages.map((msg, index) => {
                      const previousMsg = index > 0 ? messages[index - 1] : null;
                      const showDateSeparator = shouldShowDateSeparator(msg, previousMsg);
                      // System message - different style
                      if ((msg as any).is_system_message) {
                        return (
                          <div key={msg.id}>
                            {showDateSeparator && msg.created_at && (
                              <div className="flex justify-center my-4">
                                <div className="px-4 py-1.5 bg-secondary rounded-full shadow-sm border border-border/30">
                                  <span className="text-xs font-medium text-muted-foreground capitalize">
                                    {formatDateSeparator(msg.created_at)}
                                  </span>
                                </div>
                              </div>
                            )}
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.2 }}
                              className="flex justify-center"
                            >
                              <div className="flex items-center gap-2 px-4 py-2 bg-secondary/80 rounded-full border border-border/50">
                                <Info className="w-3.5 h-3.5 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {msg.content}
                                </span>
                                <span className="text-[10px] text-muted-foreground/60">
                                  {formatMessageTime(msg.created_at)}
                                </span>
                              </div>
                            </motion.div>
                          </div>
                        );
                      }

                      return (
                        <div key={msg.id}>
                          {showDateSeparator && msg.created_at && (
                            <div className="flex justify-center my-4">
                              <div className="px-4 py-1.5 bg-secondary rounded-full shadow-sm border border-border/30">
                                <span className="text-xs font-medium text-muted-foreground capitalize">
                                  {formatDateSeparator(msg.created_at)}
                                </span>
                              </div>
                            </div>
                          )}
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            className={cn(
                              "flex group",
                              msg.direction === 'outbound' ? 'justify-end' : 'justify-start'
                            )}
                          >
                            {/* Forward button - left side for outbound messages */}
                            {msg.direction === 'outbound' && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity self-center mr-1"
                                    onClick={() => handleOpenForwardDialog(msg)}
                                  >
                                    <Forward className="w-3.5 h-3.5 text-muted-foreground" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Encaminhar mensagem</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            
                            <div
                              className={cn(
                                "max-w-[85%] sm:max-w-[70%] px-3.5 sm:px-4 py-2.5 shadow-sm",
                                msg.direction === 'outbound'
                                  ? 'whatsapp-bubble-sent'
                                  : 'whatsapp-bubble-received'
                              )}
                            >
                              {/* Sender identification for outbound messages */}
                              {msg.direction === 'outbound' && !msg.is_ai_response && msg.sender && (
                                <div className="flex items-center gap-1.5 mb-1.5 pb-1.5 border-b border-border/30">
                                  <div className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
                                    <User className="w-2.5 h-2.5 text-primary" />
                                  </div>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <span className="text-xs font-medium text-primary truncate max-w-[150px]">
                                        {msg.sender.full_name}
                                      </span>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>{msg.sender.full_name}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {roleLabels[msg.sender.role] || msg.sender.role}
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </div>
                              )}
                              
                              {msg.is_ai_response && (
                                <div className="flex items-center gap-1.5 mb-1.5">
                                  <Bot className="w-3 h-3 text-success" />
                                  <span className="text-xs font-medium text-success">ANGELL IA</span>
                                </div>
                              )}
                              <MessageContent message={msg} onImageClick={setFullscreenImageUrl} />
                              <div className={cn(
                                "flex items-center gap-1 mt-1.5",
                                msg.direction === 'outbound' ? 'justify-end' : 'justify-start'
                              )}>
                                <span className="text-[11px] text-muted-foreground">
                                  {formatMessageTime(msg.created_at)}
                                </span>
                                {msg.direction === 'outbound' && (
                                  msg.status === 'read' ? (
                                    <CheckCheck className="w-3.5 h-3.5 text-info" />
                                  ) : msg.status === 'sent' || msg.status === 'delivered' ? (
                                    <CheckCheck className="w-3.5 h-3.5 text-muted-foreground" />
                                  ) : msg.status === 'pending' ? (
                                    <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                                  ) : msg.status === 'failed' ? (
                                    <span className="text-destructive text-xs">!</span>
                                  ) : (
                                    <Check className="w-3.5 h-3.5 text-muted-foreground" />
                                  )
                                )}
                              </div>
                            </div>

                            {/* Forward button - right side for inbound messages */}
                            {msg.direction === 'inbound' && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity self-center ml-1"
                                    onClick={() => handleOpenForwardDialog(msg)}
                                  >
                                    <Forward className="w-3.5 h-3.5 text-muted-foreground" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Encaminhar mensagem</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </motion.div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <MessageSquare className="w-10 h-10 mb-2 opacity-50" />
                      <p className="text-sm">Nenhuma mensagem ainda</p>
                    </div>
                  )}
                  {/* Scroll anchor */}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Message Input */}
              <div className="p-3 sm:p-4 border-t border-border/60 bg-card pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {/* File Preview */}
                {selectedFile && (
                  <div className="max-w-3xl mx-auto mb-3">
                    <div className="flex items-center gap-3 bg-secondary/50 rounded-lg p-3 border border-border/50">
                      {/* Preview based on file type */}
                      {filePreviewUrl && selectedFile.type.startsWith('image/') ? (
                        <img 
                          src={filePreviewUrl} 
                          alt="Preview" 
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      ) : selectedFile.type.startsWith('video/') ? (
                        <div className="w-16 h-16 rounded-lg bg-secondary flex items-center justify-center">
                          <Video className="w-6 h-6 text-muted-foreground" />
                        </div>
                      ) : selectedFile.type.startsWith('audio/') ? (
                        <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center">
                          <Mic className="w-5 h-5 text-muted-foreground" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center">
                          <FileText className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={clearSelectedFile}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
                
                {/* Recording UI */}
                {isRecording ? (
                  <div className="flex items-center gap-3 max-w-3xl mx-auto">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-10 w-10 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={cancelRecording}
                    >
                      <X className="w-5 h-5" />
                    </Button>
                    
                    <div className="flex-1 flex items-center gap-3 bg-secondary/50 rounded-lg px-4 py-3 border border-border/50">
                      <div className="w-3 h-3 rounded-full bg-destructive animate-pulse" />
                      <span className="text-sm font-medium text-destructive">
                        Gravando {formatRecordingTime(recordingTime)}
                      </span>
                      <div className="flex-1 flex justify-center">
                        <div className="flex gap-0.5 items-center h-6">
                          {[...Array(20)].map((_, i) => (
                            <div 
                              key={i} 
                              className="w-1 bg-destructive/60 rounded-full animate-pulse"
                              style={{ 
                                height: `${Math.random() * 100}%`,
                                animationDelay: `${i * 50}ms`
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      size="icon" 
                      className="h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-success hover:bg-success/90 shadow-sm"
                      onClick={stopRecording}
                    >
                      <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-end gap-2 max-w-3xl mx-auto">
                    {/* Hidden file input */}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
                      className="hidden"
                    />
                    
                    <Popover open={showCommandMenu && filteredCommandFlows.length > 0 && messageInput.startsWith('/')}>
                      <PopoverTrigger asChild>
                        <div className="flex-1 relative">
                          <Textarea
                            placeholder={selectedFile ? "Adicione uma legenda..." : "Digite / para ver comandos..."}
                            value={messageInput}
                            onChange={handleMessageInputChange}
                            onKeyDown={handleKeyDown}
                            className="min-h-[42px] sm:min-h-[44px] max-h-28 resize-none pr-24 sm:pr-28 bg-secondary/50 border-border/50 focus:bg-background text-sm"
                            rows={1}
                          />
                          <div className="absolute right-2 bottom-2 flex items-center gap-0.5">
                            <Button variant="ghost" size="icon" className="h-7 w-7 sm:h-8 sm:w-8">
                              <Smile className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 sm:h-8 sm:w-8"
                              onClick={() => fileInputRef.current?.click()}
                            >
                              <Paperclip className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-7 w-7 sm:h-8 sm:w-8"
                              onClick={startRecording}
                            >
                              <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                            </Button>
                          </div>
                        </div>
                      </PopoverTrigger>
                      <PopoverContent 
                        side="top" 
                        align="start" 
                        className="p-0 w-80"
                        onOpenAutoFocus={(e) => e.preventDefault()}
                      >
                        <Command>
                          <CommandList>
                            <CommandEmpty>Nenhum comando encontrado</CommandEmpty>
                            <CommandGroup heading="Fluxos Disponíveis">
                              {filteredCommandFlows.map((flow, index) => (
                                <CommandItem
                                  key={flow.id}
                                  value={flow.shortcut || ''}
                                  onSelect={() => handleCommandSelect(flow)}
                                  className={cn(
                                    "cursor-pointer",
                                    index === selectedCommandIndex && "bg-accent"
                                  )}
                                >
                                  <Play className="w-4 h-4 mr-2 text-success" />
                                  <span className="flex-1 truncate">{flow.name}</span>
                                  <span className="text-xs text-muted-foreground ml-2">
                                    /{flow.shortcut}
                                  </span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <Button 
                      size="icon" 
                      className="h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-success hover:bg-success/90 shadow-sm"
                      onClick={handleSendMessage}
                      disabled={(!messageInput.trim() && !selectedFile) || sendMessage.isPending || isUploading}
                    >
                      {sendMessage.isPending || isUploading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                      )}
                    </Button>
                  </div>
                )}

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
                            onClick={() => handleFlowClick(flow.id)}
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
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
              <MessageSquare className="w-16 h-16 mb-4 opacity-50" />
              <p className="text-lg">Selecione uma conversa</p>
              <p className="text-sm">Escolha uma conversa na lista para começar</p>
            </div>
          )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Flow Selector Dialog */}
        <Dialog open={flowSelectorOpen} onOpenChange={setFlowSelectorOpen}>
          <DialogContent className="max-w-md bg-card/95 backdrop-blur-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Enviar Fluxo
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {isLoadingFlows ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : activeFlows.length > 0 ? (
                activeFlows.map((flow) => (
                  <div
                    key={flow.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border/60 hover:bg-secondary/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{flow.name}</p>
                      {flow.description && (
                        <p className="text-xs text-muted-foreground truncate">{flow.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        onClick={() => setPreviewFlowId(flow.id)}
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Prévia
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 gap-1.5"
                        disabled={sendingFlowId === flow.id}
                        onClick={() => handleFlowClick(flow.id)}
                      >
                        {sendingFlowId === flow.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        Enviar
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Nenhum fluxo ativo</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Flow Preview Dialog */}
        <FlowPreviewDialog
          flowId={previewFlowId}
          open={!!previewFlowId}
          onOpenChange={(open) => !open && setPreviewFlowId(null)}
        />

        {/* Flow Confirm Dialog */}
        {confirmFlowId && (
          <FlowConfirmDialog
            open={!!confirmFlowId}
            onOpenChange={(open) => !open && setConfirmFlowId(null)}
            flowId={confirmFlowId}
            onConfirm={handleConfirmSendFlow}
            isPending={sendingFlowId === confirmFlowId}
          />
        )}

        {/* Conversation Actions Dialog */}
        {selectedConversation && (
          <ConversationActionsDialog
            open={actionsDialogOpen}
            onOpenChange={setActionsDialogOpen}
            conversation={selectedConversation}
            onActionComplete={() => {
              // Refresh conversation
              if (conversations) {
                const updated = conversations.find(c => c.id === selectedConversation.id);
                if (updated) setSelectedConversation(updated);
              }
            }}
          />
        )}

        {/* Call Assistance Dialog */}
        {selectedConversation && (
          <CallAssistanceDialog
            open={callAssistanceOpen}
            onOpenChange={setCallAssistanceOpen}
            conversationId={selectedConversation.id}
            patientName={selectedConversation.profile_name || selectedConversation.patient?.full_name || undefined}
          />
        )}

        {/* Status Selector Dialog */}
        {selectedConversation && (
          <StatusSelectorDialog
            open={statusSelectorOpen}
            onOpenChange={setStatusSelectorOpen}
            conversationId={selectedConversation.id}
            currentStatus={selectedConversation.status}
            onStatusChange={() => {
              // Refresh conversation
              if (conversations) {
                const updated = conversations.find(c => c.id === selectedConversation.id);
                if (updated) setSelectedConversation(updated);
              }
            }}
          />
        )}

        {/* Schedule Evaluation Dialog */}
        {selectedConversation && (
          <ScheduleEvaluationDialog
            open={scheduleDialogOpen}
            onOpenChange={setScheduleDialogOpen}
            conversationId={selectedConversation.id}
            patientId={selectedConversation.patient_id}
            patientName={selectedConversation.profile_name || selectedConversation.patient?.full_name}
            onScheduled={() => {
              // Refresh conversation
              if (conversations) {
                const updated = conversations.find(c => c.id === selectedConversation.id);
                if (updated) setSelectedConversation(updated);
              }
            }}
          />
        )}

        {/* Patient Data Panel */}
        {selectedConversation && (
          <PatientDataPanel
            open={patientPanelOpen}
            onOpenChange={setPatientPanelOpen}
            conversationId={selectedConversation.id}
            patientId={selectedConversation.patient_id || null}
            phone={selectedConversation.phone}
            profileName={selectedConversation.profile_name}
          />
        )}

        {/* Conversation Close Dialog */}
        {selectedConversation && (
          <ConversationCloseDialog
            open={closeDialogOpen}
            onOpenChange={setCloseDialogOpen}
            conversation={selectedConversation}
            onSuccess={() => {
              // Refresh conversations list
              if (conversations) {
                const updated = conversations.find(c => c.id === selectedConversation.id);
                if (updated) setSelectedConversation(updated);
              }
            }}
          />
        )}

        {/* Assistance Notifications */}
        <AssistanceNotification
          onAccept={(conversationId) => {
            // Navigate to the conversation
            const conv = conversations?.find(c => c.id === conversationId);
            if (conv) {
              setSelectedConversation(conv);
              setShowConversations(false);
            }
          }}
        />

        {/* Fullscreen Image Dialog */}
        <Dialog open={!!fullscreenImageUrl} onOpenChange={() => setFullscreenImageUrl(null)}>
          <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-none">
            <div className="relative w-full h-full flex items-center justify-center p-4">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 z-10 text-white hover:bg-white/20 h-10 w-10"
                onClick={() => setFullscreenImageUrl(null)}
              >
                <span className="sr-only">Fechar</span>
                ✕
              </Button>
              {fullscreenImageUrl && (
                <img 
                  src={fullscreenImageUrl} 
                  alt="Imagem em tela cheia" 
                  className="max-w-full max-h-[90vh] object-contain rounded-lg"
                />
              )}
              <a
                href={fullscreenImageUrl || ''}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-4 right-4 z-10"
              >
                <Button variant="secondary" size="sm" className="gap-2">
                  <Download className="w-4 h-4" />
                  Abrir original
                </Button>
              </a>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

        {/* Message Forward Dialog */}
        <MessageForwardDialog
          open={forwardDialogOpen}
          onOpenChange={setForwardDialogOpen}
          message={messageToForward}
          conversations={conversations || []}
          currentConversationId={selectedConversation?.id || ''}
          onForward={handleForwardMessage}
          isForwarding={forwardMessage.isPending}
        />
    </TooltipProvider>
  );
}
