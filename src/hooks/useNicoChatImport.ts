import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export interface ImportOptions {
  updateExisting: boolean;
  importMessages: boolean;
}

export interface ImportResults {
  patients: { created: number; updated: number; errors: number };
  leads: { created: number; updated: number; errors: number };
  conversations: { created: number; updated: number; errors: number };
  messages: { created: number; errors: number };
  totalContacts: number;
}

export function useNicoChatImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState<string>('');
  const [results, setResults] = useState<ImportResults | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const startImport = async (options: ImportOptions) => {
    setIsImporting(true);
    setProgress('Conectando ao NicoChat...');
    setResults(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Você precisa estar autenticado');
      }

      setProgress('Buscando contatos...');

      const { data, error } = await supabase.functions.invoke('nicochat-import', {
        body: {
          action: 'import',
          options
        }
      });

      if (error) {
        throw new Error(error.message || 'Erro ao importar');
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setResults(data.results);
      setProgress('Importação concluída!');

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });

      toast({
        title: 'Importação concluída!',
        description: `${data.results.patients.created} pacientes, ${data.results.leads.created} leads e ${data.results.messages.created} mensagens importados.`,
      });

      return data.results;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      setProgress(`Erro: ${message}`);
      toast({
        variant: 'destructive',
        title: 'Erro na importação',
        description: message,
      });
      throw error;
    } finally {
      setIsImporting(false);
    }
  };

  const resetState = () => {
    setProgress('');
    setResults(null);
  };

  return {
    isImporting,
    progress,
    results,
    startImport,
    resetState
  };
}