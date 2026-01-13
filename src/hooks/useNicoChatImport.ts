import { useState, useCallback, useRef } from 'react';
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

export interface BatchResults {
  patients: { created: number; updated: number; errors: number; skipped: number };
  leads: { created: number; updated: number; errors: number; skipped: number };
  conversations: { created: number; updated: number; errors: number };
  messages: { created: number; errors: number };
  totalContacts: number;
  processedContacts: number;
  skippedNoPhone: number;
  hasMore: boolean;
  batchOffset: number;
  batchLimit: number;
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
  status: 'idle' | 'counting' | 'importing' | 'completed' | 'error' | 'paused';
  totalContacts: number;
  processedContacts: number;
  currentBatch: number;
  totalBatches: number;
  patientsCreated: number;
  leadsCreated: number;
  conversationsCreated: number;
  messagesCreated: number;
  progressPercent: number;
  message: string;
}

const BATCH_SIZE = 50;

export function useNicoChatImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const pauseRef = useRef(false);
  const cancelRef = useRef(false);
  
  const [progress, setProgress] = useState<ImportProgress>({
    status: 'idle',
    totalContacts: 0,
    processedContacts: 0,
    currentBatch: 0,
    totalBatches: 0,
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

  const importBatch = async (options: ImportOptions, offset: number): Promise<BatchResults> => {
    const { data, error } = await supabase.functions.invoke('nicochat-import', {
      body: {
        action: 'import',
        options: {
          ...options,
          batchOffset: offset,
          batchLimit: BATCH_SIZE
        }
      }
    });

    if (error) throw new Error(error.message);
    if (data.error) throw new Error(data.error);

    return data.results;
  };

  const startImport = async (options: ImportOptions) => {
    setIsImporting(true);
    setIsPaused(false);
    pauseRef.current = false;
    cancelRef.current = false;
    setResults(null);
    
    const startTime = Date.now();

    try {
      // Step 1: Get total count
      setProgress({
        status: 'counting',
        totalContacts: 0,
        processedContacts: 0,
        currentBatch: 0,
        totalBatches: 0,
        patientsCreated: 0,
        leadsCreated: 0,
        conversationsCreated: 0,
        messagesCreated: 0,
        progressPercent: 0,
        message: 'Contando contatos no NicoChat...'
      });

      const totalContacts = await fetchTotalCount({ 
        agentId: options.agentId, 
        workspaceId: options.workspaceId, 
        channel: options.channel, 
        status: options.status 
      });
      
      if (totalContacts === 0) {
        setProgress(prev => ({
          ...prev,
          status: 'completed',
          message: 'Nenhum contato encontrado no NicoChat'
        }));
        return null;
      }

      const totalBatches = Math.ceil(totalContacts / BATCH_SIZE);
      
      // Accumulated results
      const accumulatedResults: ImportResults = {
        patients: { created: 0, updated: 0, errors: 0, skipped: 0 },
        leads: { created: 0, updated: 0, errors: 0, skipped: 0 },
        conversations: { created: 0, updated: 0, errors: 0 },
        messages: { created: 0, errors: 0 },
        totalContacts,
        processedContacts: 0,
        skippedNoPhone: 0
      };

      // Step 2: Process batches
      let currentBatch = 0;
      let offset = 0;
      let hasMore = true;

      while (hasMore && !cancelRef.current) {
        // Check for pause
        while (pauseRef.current && !cancelRef.current) {
          setProgress(prev => ({ ...prev, status: 'paused', message: 'Importação pausada' }));
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (cancelRef.current) {
          break;
        }

        currentBatch++;
        const batchStart = offset + 1;
        const batchEnd = Math.min(offset + BATCH_SIZE, totalContacts);

        setProgress(prev => ({
          ...prev,
          status: 'importing',
          totalContacts,
          currentBatch,
          totalBatches,
          progressPercent: Math.round((currentBatch / totalBatches) * 100),
          message: `Lote ${currentBatch}/${totalBatches} (${batchStart}-${batchEnd} de ${totalContacts})`
        }));

        // Import batch
        const batchResults = await importBatch(options, offset);
        
        // Accumulate results
        accumulatedResults.patients.created += batchResults.patients.created;
        accumulatedResults.patients.updated += batchResults.patients.updated;
        accumulatedResults.patients.errors += batchResults.patients.errors;
        accumulatedResults.patients.skipped += batchResults.patients.skipped;
        
        accumulatedResults.leads.created += batchResults.leads.created;
        accumulatedResults.leads.updated += batchResults.leads.updated;
        accumulatedResults.leads.errors += batchResults.leads.errors;
        accumulatedResults.leads.skipped += batchResults.leads.skipped;
        
        accumulatedResults.conversations.created += batchResults.conversations.created;
        accumulatedResults.conversations.updated += batchResults.conversations.updated;
        accumulatedResults.conversations.errors += batchResults.conversations.errors;
        
        accumulatedResults.messages.created += batchResults.messages.created;
        accumulatedResults.messages.errors += batchResults.messages.errors;
        
        accumulatedResults.processedContacts += batchResults.processedContacts;
        accumulatedResults.skippedNoPhone += batchResults.skippedNoPhone;

        // Update progress with accumulated results
        setProgress(prev => ({
          ...prev,
          processedContacts: accumulatedResults.processedContacts,
          patientsCreated: accumulatedResults.patients.created,
          leadsCreated: accumulatedResults.leads.created,
          conversationsCreated: accumulatedResults.conversations.created,
          messagesCreated: accumulatedResults.messages.created,
        }));

        hasMore = batchResults.hasMore;
        offset += BATCH_SIZE;

        // Small delay between batches to avoid overwhelming the API
        if (hasMore) {
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }

      const duration = Date.now() - startTime;
      accumulatedResults.duration = duration;

      if (cancelRef.current) {
        setProgress(prev => ({
          ...prev,
          status: 'completed',
          message: `Importação cancelada após ${accumulatedResults.processedContacts} contatos`
        }));
      } else {
        setProgress({
          status: 'completed',
          totalContacts,
          processedContacts: accumulatedResults.processedContacts,
          currentBatch: totalBatches,
          totalBatches,
          patientsCreated: accumulatedResults.patients.created,
          leadsCreated: accumulatedResults.leads.created,
          conversationsCreated: accumulatedResults.conversations.created,
          messagesCreated: accumulatedResults.messages.created,
          progressPercent: 100,
          message: 'Importação concluída!'
        });
      }

      setResults(accumulatedResults);

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      queryClient.invalidateQueries({ queryKey: ['marketing-columns'] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });

      const durationSeconds = Math.round(duration / 1000);

      toast({
        title: cancelRef.current ? 'Importação cancelada' : 'Importação concluída!',
        description: `${accumulatedResults.patients.created} pacientes, ${accumulatedResults.leads.created} leads em ${durationSeconds}s`,
      });

      return accumulatedResults;
    } catch (error) {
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
      setIsPaused(false);
    }
  };

  const pauseImport = useCallback(() => {
    pauseRef.current = true;
    setIsPaused(true);
  }, []);

  const resumeImport = useCallback(() => {
    pauseRef.current = false;
    setIsPaused(false);
  }, []);

  const cancelImport = useCallback(() => {
    cancelRef.current = true;
    pauseRef.current = false;
  }, []);

  const resetState = () => {
    setProgress({
      status: 'idle',
      totalContacts: 0,
      processedContacts: 0,
      currentBatch: 0,
      totalBatches: 0,
      patientsCreated: 0,
      leadsCreated: 0,
      conversationsCreated: 0,
      messagesCreated: 0,
      progressPercent: 0,
      message: ''
    });
    setResults(null);
    pauseRef.current = false;
    cancelRef.current = false;
  };

  return {
    isImporting,
    isPaused,
    progress,
    results,
    startImport,
    pauseImport,
    resumeImport,
    cancelImport,
    resetState,
    fetchTotalCount,
    discoverEndpoints
  };
}
