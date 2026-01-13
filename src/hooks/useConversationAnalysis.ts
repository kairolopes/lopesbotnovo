import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type AnalysisType = 'abandono' | 'conversao' | 'tempo_resposta' | 'completa';

export interface ConversationStats {
  semResposta: number;
  aguardandoResposta: number;
  respondidas: number;
  conversasVazias: number;
  totalConversas: number;
  taxaResposta: number;
  tempoMedioRespostaMinutos: number;
  porTempoResposta: {
    ate5min: number;
    ate30min: number;
    ate1h: number;
    ate24h: number;
    mais24h: number;
    nuncaRespondido: number;
  };
  conversasCriticas: Array<{
    id: string;
    profileName: string | null;
    phone: string;
    situacao: string;
    ultimaMsgCliente: string | null;
    totalMsgsCliente: number;
  }>;
}

interface UseConversationAnalysisResult {
  stats: ConversationStats | null;
  isLoadingStats: boolean;
  analysis: string;
  isAnalyzing: boolean;
  error: string | null;
  generateAnalysis: (type?: AnalysisType) => Promise<void>;
  clearAnalysis: () => void;
  refetchStats: () => void;
}

async function fetchConversationStats(): Promise<ConversationStats> {
  // Buscar todas as conversas com suas mensagens
  const { data: conversations, error } = await supabase
    .from('whatsapp_conversations')
    .select(`
      id,
      profile_name,
      phone,
      status,
      created_at,
      whatsapp_messages (
        id,
        direction,
        created_at,
        content
      )
    `);

  if (error) throw error;

  let semResposta = 0;
  let aguardandoResposta = 0;
  let respondidas = 0;
  let conversasVazias = 0;
  const temposResposta: number[] = [];
  const porTempoResposta = {
    ate5min: 0,
    ate30min: 0,
    ate1h: 0,
    ate24h: 0,
    mais24h: 0,
    nuncaRespondido: 0,
  };
  const conversasCriticas: ConversationStats['conversasCriticas'] = [];

  for (const conv of conversations || []) {
    const messages = conv.whatsapp_messages || [];
    const inbound = messages.filter((m: any) => m.direction === 'inbound');
    const outbound = messages.filter((m: any) => m.direction === 'outbound');
    
    const msgsCliente = inbound.length;
    const msgsAtendente = outbound.length;

    if (msgsCliente === 0 && msgsAtendente === 0) {
      conversasVazias++;
      continue;
    }

    if (msgsAtendente === 0 && msgsCliente > 0) {
      semResposta++;
      porTempoResposta.nuncaRespondido++;
      conversasCriticas.push({
        id: conv.id,
        profileName: conv.profile_name,
        phone: conv.phone,
        situacao: 'Nunca respondido',
        ultimaMsgCliente: inbound[inbound.length - 1]?.created_at || null,
        totalMsgsCliente: msgsCliente,
      });
      continue;
    }

    // Calcular tempo de primeira resposta
    const primeiraIn = [...inbound].sort((a: any, b: any) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
    const primeiraOut = [...outbound].sort((a: any, b: any) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
    
    if (primeiraIn && primeiraOut) {
      const tempoRespostaMs = new Date(primeiraOut.created_at).getTime() - new Date(primeiraIn.created_at).getTime();
      const tempoRespostaMin = tempoRespostaMs / (1000 * 60);
      
      if (tempoRespostaMin > 0) {
        temposResposta.push(tempoRespostaMin);
        
        if (tempoRespostaMin <= 5) porTempoResposta.ate5min++;
        else if (tempoRespostaMin <= 30) porTempoResposta.ate30min++;
        else if (tempoRespostaMin <= 60) porTempoResposta.ate1h++;
        else if (tempoRespostaMin <= 1440) porTempoResposta.ate24h++;
        else porTempoResposta.mais24h++;
      }
    }

    // Verificar última mensagem
    const ultimaIn = [...inbound].sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    const ultimaOut = [...outbound].sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];

    if (ultimaIn && ultimaOut) {
      if (new Date(ultimaIn.created_at) > new Date(ultimaOut.created_at)) {
        aguardandoResposta++;
        conversasCriticas.push({
          id: conv.id,
          profileName: conv.profile_name,
          phone: conv.phone,
          situacao: 'Aguardando resposta',
          ultimaMsgCliente: ultimaIn.created_at,
          totalMsgsCliente: msgsCliente,
        });
      } else {
        respondidas++;
      }
    } else if (ultimaOut) {
      respondidas++;
    }
  }

  const totalConversas = (conversations || []).length;
  const conversasComMensagens = totalConversas - conversasVazias;
  const taxaResposta = conversasComMensagens > 0 
    ? ((respondidas + aguardandoResposta) / conversasComMensagens) * 100 
    : 0;
  const tempoMedioRespostaMinutos = temposResposta.length > 0 
    ? temposResposta.reduce((a, b) => a + b, 0) / temposResposta.length 
    : 0;

  // Ordenar conversas críticas por data da última mensagem
  conversasCriticas.sort((a, b) => {
    if (!a.ultimaMsgCliente) return 1;
    if (!b.ultimaMsgCliente) return -1;
    return new Date(b.ultimaMsgCliente).getTime() - new Date(a.ultimaMsgCliente).getTime();
  });

  return {
    semResposta,
    aguardandoResposta,
    respondidas,
    conversasVazias,
    totalConversas,
    taxaResposta: Math.round(taxaResposta * 10) / 10,
    tempoMedioRespostaMinutos: Math.round(tempoMedioRespostaMinutos * 10) / 10,
    porTempoResposta,
    conversasCriticas: conversasCriticas.slice(0, 20),
  };
}

export function useConversationAnalysis(): UseConversationAnalysisResult {
  const [analysis, setAnalysis] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const { 
    data: stats, 
    isLoading: isLoadingStats,
    refetch: refetchStats 
  } = useQuery({
    queryKey: ['conversation-stats'],
    queryFn: fetchConversationStats,
    staleTime: 1000 * 60 * 5, // 5 minutos
  });

  const generateAnalysis = useCallback(async (type: AnalysisType = 'completa') => {
    setIsAnalyzing(true);
    setError(null);
    setAnalysis('');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/angell-conversation-analysis`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ analysisType: type }),
        }
      );

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Limite de requisições excedido. Aguarde alguns minutos.');
        }
        if (response.status === 402) {
          throw new Error('Créditos de IA insuficientes.');
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erro ao gerar análise');
      }

      if (!response.body) {
        throw new Error('Resposta sem corpo');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let accumulatedText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              accumulatedText += content;
              setAnalysis(accumulatedText);
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      // Process remaining buffer
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split('\n')) {
          if (!raw) continue;
          if (raw.endsWith('\r')) raw = raw.slice(0, -1);
          if (raw.startsWith(':') || raw.trim() === '') continue;
          if (!raw.startsWith('data: ')) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              accumulatedText += content;
              setAnalysis(accumulatedText);
            }
          } catch {
            // ignore
          }
        }
      }

      toast({
        title: 'Análise concluída',
        description: 'ANGELL finalizou a análise das conversas.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(message);
      toast({
        title: 'Erro na análise',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, [toast]);

  const clearAnalysis = useCallback(() => {
    setAnalysis('');
    setError(null);
  }, []);

  return {
    stats: stats || null,
    isLoadingStats,
    analysis,
    isAnalyzing,
    error,
    generateAnalysis,
    clearAnalysis,
    refetchStats,
  };
}
