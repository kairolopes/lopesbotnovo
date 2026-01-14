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
  flowId?: string; // Flow ID para filtrar importação de mensagens (ex: "198387")
  batchSize?: number; // Quantidade de contatos por lote (padrão: 30)
  autoPauseAfterBatch?: boolean; // Pausar automaticamente após cada lote para verificação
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
  batchPage: number;
  lastPage: number;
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
  status: 'idle' | 'counting' | 'importing' | 'completed' | 'error' | 'paused' | 'awaiting_approval';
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
  // Controle de lotes com verificação
  batchesCompleted: number; // Quantos lotes de N contatos foram finalizados
  contactsInCurrentBatch: number; // Contatos processados no lote atual
  batchSize: number; // Tamanho configurado do lote
}

// A API NicoChat retorna sempre 10 contatos por página, ignorando per_page
const API_PAGE_SIZE = 10;

export function useNicoChatImport() {
  const [isImporting, setIsImporting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isAwaitingApproval, setIsAwaitingApproval] = useState(false);
  const pauseRef = useRef(false);
  const cancelRef = useRef(false);
  const awaitingApprovalRef = useRef(false);
  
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
    message: '',
    batchesCompleted: 0,
    contactsInCurrentBatch: 0,
    batchSize: 30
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

  const importBatch = async (options: ImportOptions, page: number): Promise<BatchResults> => {
    const { data, error } = await supabase.functions.invoke('nicochat-import', {
      body: {
        action: 'import',
        options: {
          ...options,
          batchPage: page
        }
      }
    });

    if (error) throw new Error(error.message);
    if (data.error) throw new Error(data.error);

    return data.results;
  };

  const startImport = async (options: ImportOptions) => {
    const batchSize = options.batchSize || 30;
    const autoPause = options.autoPauseAfterBatch !== false; // Padrão: true
    
    setIsImporting(true);
    setIsPaused(false);
    setIsAwaitingApproval(false);
    pauseRef.current = false;
    cancelRef.current = false;
    awaitingApprovalRef.current = false;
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
        message: 'Contando contatos no NicoChat...',
        batchesCompleted: 0,
        contactsInCurrentBatch: 0,
        batchSize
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

      const totalBatches = Math.ceil(totalContacts / API_PAGE_SIZE);
      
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

      // Step 2: Process pages (API returns 10 per page)
      let currentPage = 1;
      let hasMore = true;
      let contactsInCurrentBatch = 0;
      let batchesCompleted = 0;

      while (hasMore && !cancelRef.current) {
        // Check for pause (manual or auto)
        while ((pauseRef.current || awaitingApprovalRef.current) && !cancelRef.current) {
          if (awaitingApprovalRef.current) {
            setProgress(prev => ({ 
              ...prev, 
              status: 'awaiting_approval', 
              message: `Lote ${batchesCompleted} concluído. Verifique as conversas antes de continuar.`
            }));
          } else {
            setProgress(prev => ({ ...prev, status: 'paused', message: 'Importação pausada' }));
          }
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (cancelRef.current) {
          break;
        }

        const startIndex = (currentPage - 1) * API_PAGE_SIZE + 1;
        const endIndex = Math.min(currentPage * API_PAGE_SIZE, totalContacts);

        setProgress(prev => ({
          ...prev,
          status: 'importing',
          totalContacts,
          currentBatch: currentPage,
          totalBatches,
          progressPercent: Math.round((accumulatedResults.processedContacts / totalContacts) * 100),
          message: `Página ${currentPage}/${totalBatches} (${startIndex}-${endIndex} de ${totalContacts})`,
          contactsInCurrentBatch,
          batchesCompleted
        }));

        // Import batch
        const batchResults = await importBatch(options, currentPage);
        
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
        
        // Track contacts in current batch
        contactsInCurrentBatch += batchResults.processedContacts;

        // Update progress with accumulated results
        setProgress(prev => ({
          ...prev,
          processedContacts: accumulatedResults.processedContacts,
          patientsCreated: accumulatedResults.patients.created,
          leadsCreated: accumulatedResults.leads.created,
          conversationsCreated: accumulatedResults.conversations.created,
          messagesCreated: accumulatedResults.messages.created,
          contactsInCurrentBatch,
          batchesCompleted
        }));

        hasMore = batchResults.hasMore;
        currentPage++;

        // Check if we completed a batch of N contacts (auto-pause for verification)
        if (autoPause && contactsInCurrentBatch >= batchSize && hasMore) {
          batchesCompleted++;
          
          // Calculate how many more batches remain
          const remainingContacts = totalContacts - accumulatedResults.processedContacts;
          const remainingBatches = Math.ceil(remainingContacts / batchSize);
          
          setProgress(prev => ({
            ...prev,
            status: 'awaiting_approval',
            batchesCompleted,
            contactsInCurrentBatch,
            message: `Lote ${batchesCompleted} concluído (${contactsInCurrentBatch} contatos). ${remainingBatches} lotes restantes.`
          }));
          
          // Set flag to await approval
          awaitingApprovalRef.current = true;
          setIsAwaitingApproval(true);
          
          // Play notification sound
          try {
            const audio = new Audio('/notification.mp3');
            audio.volume = 0.5;
            audio.play().catch(() => {}); // Ignore if audio fails
          } catch {}
          
          // Wait for user approval
          while (awaitingApprovalRef.current && !cancelRef.current) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          
          // Reset batch counter for next batch
          contactsInCurrentBatch = 0;
        }

        // Small delay between pages to avoid overwhelming the API
        if (hasMore && !awaitingApprovalRef.current) {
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
        setProgress(prev => ({
          ...prev,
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
        }));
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
  
  const approveAndContinue = useCallback(() => {
    awaitingApprovalRef.current = false;
    setIsAwaitingApproval(false);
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
      message: '',
      batchesCompleted: 0,
      contactsInCurrentBatch: 0,
      batchSize: 30
    });
    setResults(null);
    pauseRef.current = false;
    cancelRef.current = false;
    awaitingApprovalRef.current = false;
    setIsAwaitingApproval(false);
  };

  return {
    isImporting,
    isPaused,
    isAwaitingApproval,
    progress,
    results,
    startImport,
    pauseImport,
    resumeImport,
    cancelImport,
    approveAndContinue,
    resetState,
    fetchTotalCount,
    discoverEndpoints
  };
}
