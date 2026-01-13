import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export interface ImportOptions {
  updateExisting: boolean;
  importMessages: boolean;
  agentId?: string;
  workspaceId?: string;
  channel?: string;
  status?: string;
}

export interface ImportResults {
  patients: { created: number; updated: number; errors: number; skipped: number };
  leads: { created: number; updated: number; errors: number; skipped: number };
  conversations: { created: number; updated: number; errors: number };
  messages: { created: number; errors: number };
  totalContacts: number;
  processedContacts: number;
  skippedNoPhone: number;
  duration?: number;
}

export interface ImportProgress {
  status: 'idle' | 'counting' | 'importing' | 'completed' | 'error';
  totalContacts: number;
  patientsCreated: number;
  leadsCreated: number;
  conversationsCreated: number;
  messagesCreated: number;
  progressPercent: number;
  message: string;
}

export function useNicoChatImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState<ImportProgress>({
    status: 'idle',
    totalContacts: 0,
    patientsCreated: 0,
    leadsCreated: 0,
    conversationsCreated: 0,
    messagesCreated: 0,
    progressPercent: 0,
    message: ''
  });
  const [results, setResults] = useState<ImportResults | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Poll for progress by checking database counts
  const pollProgress = useCallback(async (startTime: Date) => {
    try {
      // Count patients created after startTime with origin nicochat
      const { count: patientsCount } = await supabase
        .from('patients')
        .select('*', { count: 'exact', head: true })
        .eq('origin', 'nicochat')
        .gte('created_at', startTime.toISOString());

      // Count leads created after startTime with import_source nicochat
      const { count: leadsCount } = await supabase
        .from('marketing_leads')
        .select('*', { count: 'exact', head: true })
        .eq('import_source', 'nicochat')
        .gte('created_at', startTime.toISOString());

      // Count conversations created after startTime
      const { count: conversationsCount } = await supabase
        .from('whatsapp_conversations')
        .select('*', { count: 'exact', head: true })
        .like('external_id', 'nicochat_%')
        .gte('created_at', startTime.toISOString());

      // Count messages created after startTime
      const { count: messagesCount } = await supabase
        .from('whatsapp_messages')
        .select('*', { count: 'exact', head: true })
        .like('wa_message_id', 'nicochat_msg_%')
        .gte('created_at', startTime.toISOString());

      return {
        patientsCreated: patientsCount || 0,
        leadsCreated: leadsCount || 0,
        conversationsCreated: conversationsCount || 0,
        messagesCreated: messagesCount || 0
      };
    } catch (error) {
      console.error('Error polling progress:', error);
      return null;
    }
  }, []);

  const fetchTotalCount = async (filterOptions?: Pick<ImportOptions, 'agentId' | 'workspaceId' | 'channel' | 'status'>): Promise<number> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Você precisa estar autenticado');
      }

      const { data, error } = await supabase.functions.invoke('nicochat-import', {
        body: {
          action: 'count',
          options: filterOptions || {}
        }
      });

      if (error) throw new Error(error.message);
      if (data.error) throw new Error(data.error);

      return data.totalContacts || 0;
    } catch (error) {
      console.error('Error fetching count:', error);
      return 0;
    }
  };

  const discoverEndpoints = async (): Promise<any[]> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Você precisa estar autenticado');
      }

      const { data, error } = await supabase.functions.invoke('nicochat-import', {
        body: {
          action: 'discover'
        }
      });

      if (error) throw new Error(error.message);
      if (data.error) throw new Error(data.error);

      return data.endpoints || [];
    } catch (error) {
      console.error('Error discovering endpoints:', error);
      toast({
        variant: 'destructive',
        title: 'Erro na descoberta',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
      });
      return [];
    }
  };

  const startImport = async (options: ImportOptions) => {
    setIsImporting(true);
    setResults(null);
    
    const startTime = new Date();
    let pollInterval: NodeJS.Timeout | null = null;

    try {
      // Step 1: Get total count first
      setProgress({
        status: 'counting',
        totalContacts: 0,
        patientsCreated: 0,
        leadsCreated: 0,
        conversationsCreated: 0,
        messagesCreated: 0,
        progressPercent: 0,
        message: 'Contando contatos no NicoChat...'
      });

      const totalContacts = await fetchTotalCount({ agentId: options.agentId, workspaceId: options.workspaceId, channel: options.channel, status: options.status });
      
      if (totalContacts === 0) {
        setProgress(prev => ({
          ...prev,
          status: 'completed',
          message: 'Nenhum contato encontrado no NicoChat'
        }));
        return null;
      }

      // Step 2: Start import and poll for progress
      setProgress(prev => ({
        ...prev,
        status: 'importing',
        totalContacts,
        message: `Importando ${totalContacts} contatos...`
      }));

      // Start polling for progress
      pollInterval = setInterval(async () => {
        const progressData = await pollProgress(startTime);
        if (progressData) {
          const estimatedProcessed = progressData.patientsCreated + progressData.leadsCreated;
          const progressPercent = Math.min(
            Math.round((estimatedProcessed / (totalContacts * 2)) * 100),
            99
          );

          setProgress(prev => ({
            ...prev,
            ...progressData,
            progressPercent,
            message: `Processando... ${progressData.patientsCreated} pacientes, ${progressData.leadsCreated} leads`
          }));
        }
      }, 1500);

      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Você precisa estar autenticado');
      }

      const { data, error } = await supabase.functions.invoke('nicochat-import', {
        body: {
          action: 'import',
          options
        }
      });

      // Clear polling interval
      if (pollInterval) {
        clearInterval(pollInterval);
      }

      if (error) {
        throw new Error(error.message || 'Erro ao importar');
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setResults(data.results);
      setProgress({
        status: 'completed',
        totalContacts: data.results.totalContacts,
        patientsCreated: data.results.patients.created,
        leadsCreated: data.results.leads.created,
        conversationsCreated: data.results.conversations.created,
        messagesCreated: data.results.messages.created,
        progressPercent: 100,
        message: 'Importação concluída!'
      });

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });

      const duration = data.results.duration 
        ? Math.round(data.results.duration / 1000) 
        : Math.round((Date.now() - startTime.getTime()) / 1000);

      toast({
        title: 'Importação concluída!',
        description: `${data.results.patients.created} pacientes, ${data.results.leads.created} leads e ${data.results.messages.created} mensagens em ${duration}s`,
      });

      return data.results;
    } catch (error) {
      if (pollInterval) {
        clearInterval(pollInterval);
      }

      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      setProgress(prev => ({
        ...prev,
        status: 'error',
        message: `Erro: ${message}`
      }));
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
    setProgress({
      status: 'idle',
      totalContacts: 0,
      patientsCreated: 0,
      leadsCreated: 0,
      conversationsCreated: 0,
      messagesCreated: 0,
      progressPercent: 0,
      message: ''
    });
    setResults(null);
  };

  return {
    isImporting,
    progress,
    results,
    startImport,
    resetState,
    fetchTotalCount,
    discoverEndpoints
  };
}