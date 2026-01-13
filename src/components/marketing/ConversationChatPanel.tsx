import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  MessageCircle, 
  Send, 
  Trash2, 
  Loader2, 
  Bot, 
  User,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useConversationChat } from '@/hooks/useConversationChat';
import { useNavigate } from 'react-router-dom';

const QUICK_QUESTIONS = [
  { label: 'Sem resposta', question: 'Liste todas as conversas que nunca receberam resposta da equipe' },
  { label: 'Aguardando', question: 'Quais conversas estão aguardando resposta (última mensagem é do cliente)?' },
  { label: 'Atendentes', question: 'Quantas mensagens cada atendente enviou e em quantas conversas?' },
  { label: 'Resumo geral', question: 'Faça um resumo geral das conversas e identifique os principais problemas' },
  { label: 'Leads perdidos', question: 'Identifique potenciais leads perdidos por falta de resposta ou demora' },
];

export function ConversationChatPanel() {
  const [input, setInput] = useState('');
  const { messages, isLoading, error, sendMessage, clearChat } = useConversationChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      sendMessage(input.trim());
      setInput('');
    }
  };

  const handleQuickQuestion = (question: string) => {
    if (!isLoading) {
      sendMessage(question);
    }
  };

  // Parse conversation links in the message
  const parseMessageContent = (content: string) => {
    // Match [Ver conversa](conversation:ID) pattern
    const linkRegex = /\[([^\]]+)\]\(conversation:([^)]+)\)/g;
    const parts: (string | JSX.Element)[] = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(content)) !== null) {
      // Add text before the match
      if (match.index > lastIndex) {
        parts.push(content.slice(lastIndex, match.index));
      }
      
      // Add the link
      const linkText = match[1];
      const conversationId = match[2];
      parts.push(
        <Button
          key={`link-${match.index}`}
          variant="link"
          className="h-auto p-0 text-primary underline"
          onClick={() => navigate(`/whatsapp?conversation=${conversationId}`)}
        >
          {linkText}
        </Button>
      );
      
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < content.length) {
      parts.push(content.slice(lastIndex));
    }

    return parts.length > 0 ? parts : content;
  };

  // Simple markdown rendering
  const renderMarkdown = (text: string) => {
    // Split by lines and render
    const lines = text.split('\n');
    return lines.map((line, i) => {
      // Headers
      if (line.startsWith('### ')) {
        return <h3 key={i} className="font-bold text-base mt-3 mb-1">{parseMessageContent(line.slice(4))}</h3>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{parseMessageContent(line.slice(3))}</h2>;
      }
      if (line.startsWith('# ')) {
        return <h1 key={i} className="font-bold text-xl mt-4 mb-2">{parseMessageContent(line.slice(2))}</h1>;
      }
      
      // Bold text
      let processedLine: React.ReactNode = line;
      if (line.includes('**')) {
        const parts = line.split(/\*\*([^*]+)\*\*/g);
        processedLine = parts.map((part, j) => 
          j % 2 === 1 ? <strong key={j}>{part}</strong> : part
        );
      }
      
      // List items
      if (line.startsWith('- ')) {
        return (
          <div key={i} className="flex gap-2 ml-2">
            <span>•</span>
            <span className="flex-1">{parseMessageContent(line.slice(2))}</span>
          </div>
        );
      }
      
      // Numbered list
      const numberedMatch = line.match(/^(\d+)\.\s(.+)/);
      if (numberedMatch) {
        return (
          <div key={i} className="flex gap-2 ml-2">
            <span className="font-medium">{numberedMatch[1]}.</span>
            <span className="flex-1">{parseMessageContent(numberedMatch[2])}</span>
          </div>
        );
      }
      
      // Empty line
      if (line.trim() === '') {
        return <div key={i} className="h-2" />;
      }
      
      // Regular paragraph
      return <p key={i} className="my-1">{parseMessageContent(line)}</p>;
    });
  };

  return (
    <Card className="h-[600px] flex flex-col">
      <CardHeader className="flex-shrink-0 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <MessageCircle className="h-5 w-5 text-primary" />
            Chat com ANGELL
          </CardTitle>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Limpar
            </Button>
          )}
        </div>
        
        {/* Quick questions */}
        <div className="flex flex-wrap gap-2 mt-2">
          {QUICK_QUESTIONS.map((q, i) => (
            <Badge
              key={i}
              variant="outline"
              className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
              onClick={() => handleQuickQuestion(q.question)}
            >
              {q.label}
            </Badge>
          ))}
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col overflow-hidden p-4 pt-0">
        {/* Messages area */}
        <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground py-8">
              <Sparkles className="h-12 w-12 mb-4 text-primary/50" />
              <p className="text-lg font-medium">Olá! Sou a ANGELL</p>
              <p className="text-sm mt-2 max-w-md">
                Pergunte qualquer coisa sobre as conversas do WhatsApp. 
                Por exemplo: "Quantas conversas não foram respondidas?" ou 
                "Liste as conversas aguardando resposta há mais de 24h"
              </p>
            </div>
          ) : (
            <div className="space-y-4 pb-4">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-3 ${
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p>{msg.content}</p>
                    ) : msg.content ? (
                      <div className="text-sm space-y-1">
                        {renderMarkdown(msg.content)}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Pensando...</span>
                      </div>
                    )}
                  </div>
                  
                  {msg.role === 'user' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <User className="h-4 w-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        
        {/* Error display */}
        {error && (
          <div className="flex items-center gap-2 text-destructive text-sm mb-3 p-2 bg-destructive/10 rounded">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}
        
        {/* Input area */}
        <form onSubmit={handleSubmit} className="flex gap-2 mt-3">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Faça uma pergunta sobre as conversas..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" disabled={isLoading || !input.trim()}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
