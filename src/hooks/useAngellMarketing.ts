import { useState, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

type AnalysisType = 'complete' | 'behavior' | 'investment';

interface UseAngellMarketingResult {
  analysis: string;
  isLoading: boolean;
  error: string | null;
  generateAnalysis: (type?: AnalysisType) => Promise<void>;
  clearAnalysis: () => void;
}

export function useAngellMarketing(): UseAngellMarketingResult {
  const [analysis, setAnalysis] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const generateAnalysis = useCallback(async (type: AnalysisType = 'complete') => {
    setIsLoading(true);
    setError(null);
    setAnalysis('');

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/angell-marketing`,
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
            // Partial JSON, wait for more data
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
        description: 'ANGELL finalizou a análise de marketing.',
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
      setIsLoading(false);
    }
  }, [toast]);

  const clearAnalysis = useCallback(() => {
    setAnalysis('');
    setError(null);
  }, []);

  return { analysis, isLoading, error, generateAnalysis, clearAnalysis };
}
