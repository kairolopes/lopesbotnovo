import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { useNicoChatImport, ImportResults } from '@/hooks/useNicoChatImport';
import { 
  Download, 
  CheckCircle, 
  XCircle, 
  Users, 
  MessageSquare, 
  Target, 
  Loader2,
  MessagesSquare,
  Clock,
  Settings2,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Square,
  ExternalLink,
  AlertCircle
} from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface NicoChatImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NicoChatImportDialog({ open, onOpenChange }: NicoChatImportDialogProps) {
  const [updateExisting, setUpdateExisting] = useState(false);
  const [importMessages, setImportMessages] = useState(false); // Desabilitado por padrão
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [agentId, setAgentId] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [channel, setChannel] = useState('');
  const [status, setStatus] = useState('');
  const [flowId, setFlowId] = useState('224683'); // Flow ID da Angell como padrão
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveryResults, setDiscoveryResults] = useState<any[] | null>(null);
  
  // Novas configurações de lote
  const [batchSize, setBatchSize] = useState(30);
  const [autoPauseAfterBatch, setAutoPauseAfterBatch] = useState(true);
  
  const { 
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
    discoverEndpoints 
  } = useNicoChatImport();

  const handleImport = async () => {
    try {
      await startImport({ 
        updateExisting, 
        importMessages,
        agentId: agentId.trim() || undefined,
        workspaceId: workspaceId.trim() || undefined,
        channel: channel.trim() || undefined,
        status: status.trim() || undefined,
        flowId: flowId.trim() || undefined,
        batchSize,
        autoPauseAfterBatch
      });
    } catch {
      // Error is handled in the hook
    }
  };

  const handleViewConversations = () => {
    // Abrir WhatsApp Inbox em nova aba
    window.open('/whatsapp', '_blank');
  };

  const handleDiscover = async () => {
    setIsDiscovering(true);
    setDiscoveryResults(null);
    try {
      const endpoints = await discoverEndpoints();
      setDiscoveryResults(endpoints);
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleClose = () => {
    if (!isImporting) {
      resetState();
      onOpenChange(false);
    }
  };

  const renderProgress = () => {
    const { 
      status, 
      totalContacts, 
      processedContacts,
      currentBatch,
      totalBatches,
      patientsCreated, 
      leadsCreated, 
      conversationsCreated, 
      messagesCreated, 
      progressPercent, 
      message,
      batchesCompleted,
      contactsInCurrentBatch,
      batchSize: configuredBatchSize
    } = progress;

    if (status === 'idle') return null;

    const remainingContacts = totalContacts - processedContacts;
    const remainingBatches = Math.ceil(remainingContacts / configuredBatchSize);

    return (
      <div className="space-y-4 py-4">
        {/* Batch info when awaiting approval */}
        {status === 'awaiting_approval' && (
          <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-3">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-5 w-5" />
              <span className="font-semibold">Lote {batchesCompleted} Concluído!</span>
            </div>
            
            <div className="text-sm text-muted-foreground space-y-1">
              <p>✅ <strong>{contactsInCurrentBatch}</strong> contatos importados neste lote</p>
              <p>📊 <strong>{processedContacts}</strong> de <strong>{totalContacts}</strong> contatos processados</p>
              <p>📦 <strong>{remainingBatches}</strong> lotes restantes</p>
            </div>
            
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              Verifique no WhatsApp Inbox se as conversas estão corretas antes de continuar.
            </p>
            
            <div className="flex flex-col gap-2">
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={handleViewConversations}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Ver Conversas Importadas
              </Button>
              
              <div className="flex gap-2">
                <Button 
                  className="flex-1" 
                  onClick={approveAndContinue}
                >
                  <Play className="h-4 w-4 mr-2" />
                  Continuar Próximo Lote
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={cancelImport}
                >
                  <Square className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Progress bar */}
        {status !== 'awaiting_approval' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{message}</span>
              <span className="font-medium">{progressPercent}%</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
            {totalContacts > 0 && (status === 'importing' || status === 'paused') && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Página {currentBatch}/{totalBatches}</span>
                <span>{processedContacts}/{totalContacts} contatos</span>
              </div>
            )}
          </div>
        )}

        {/* Control buttons during import (not when awaiting approval) */}
        {(status === 'importing' || status === 'paused') && (
          <div className="flex gap-2 justify-center">
            {isPaused ? (
              <Button variant="outline" size="sm" onClick={resumeImport}>
                <Play className="h-4 w-4 mr-1" />
                Continuar
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={pauseImport}>
                <Pause className="h-4 w-4 mr-1" />
                Pausar
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={cancelImport}>
              <Square className="h-4 w-4 mr-1" />
              Cancelar
            </Button>
          </div>
        )}

        {/* Real-time stats */}
        {(status === 'importing' || status === 'paused' || status === 'completed') && (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
              <Users className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm font-medium">{patientsCreated}</p>
                <p className="text-xs text-muted-foreground">Pacientes</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
              <Target className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm font-medium">{leadsCreated}</p>
                <p className="text-xs text-muted-foreground">Leads</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
              <MessageSquare className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm font-medium">{conversationsCreated}</p>
                <p className="text-xs text-muted-foreground">Conversas</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
              <MessagesSquare className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm font-medium">{messagesCreated}</p>
                <p className="text-xs text-muted-foreground">Mensagens</p>
              </div>
            </div>
          </div>
        )}

        {/* Status indicator */}
        {status === 'completed' && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 text-green-700 dark:text-green-400">
            <CheckCircle className="h-5 w-5" />
            <span>Importação concluída com sucesso!</span>
          </div>
        )}

        {status === 'paused' && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Pause className="h-5 w-5" />
            <span>Importação pausada</span>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
            <XCircle className="h-5 w-5" />
            <span className="text-sm">{message}</span>
          </div>
        )}

        {status === 'counting' && (
          <div className="flex items-center justify-center gap-2 p-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">Conectando ao NicoChat...</span>
          </div>
        )}
      </div>
    );
  };

  const renderResults = (results: ImportResults) => (
    <div className="space-y-4 mt-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <Users className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium">{results.patients.created} pacientes</p>
            <p className="text-xs text-muted-foreground">
              {results.patients.updated > 0 && `${results.patients.updated} atualizados, `}
              {results.patients.skipped > 0 && `${results.patients.skipped} ignorados`}
              {results.patients.errors > 0 && `, ${results.patients.errors} erros`}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <Target className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium">{results.leads.created} leads</p>
            <p className="text-xs text-muted-foreground">
              {results.leads.updated > 0 && `${results.leads.updated} atualizados, `}
              {results.leads.skipped > 0 && `${results.leads.skipped} ignorados`}
              {results.leads.errors > 0 && `, ${results.leads.errors} erros`}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <MessageSquare className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium">{results.conversations.created} conversas</p>
            <p className="text-xs text-muted-foreground">
              {results.conversations.updated > 0 ? `${results.conversations.updated} atualizadas` : 'importadas'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <MessagesSquare className="h-5 w-5 text-secondary-foreground" />
          <div>
            <p className="font-medium">{results.messages.created} mensagens</p>
            <p className="text-xs text-muted-foreground">
              {results.messages.errors > 0 ? `${results.messages.errors} erros` : 'importadas'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 text-green-700 dark:text-green-400">
          <CheckCircle className="h-5 w-5" />
          <span>
            {results.processedContacts} de {results.totalContacts} contatos processados
          </span>
        </div>
        
        {results.skippedNoPhone > 0 && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 text-sm">
            <Clock className="h-4 w-4" />
            <span>{results.skippedNoPhone} contatos ignorados (sem telefone)</span>
          </div>
        )}

        {results.duration && (
          <p className="text-xs text-center text-muted-foreground">
            Tempo de importação: {Math.round(results.duration / 1000)}s
          </p>
        )}
      </div>
    </div>
  );

  const showOptionsForm = progress.status === 'idle' && !results;
  const showProgress = progress.status !== 'idle' && !results;
  const showResults = !!results;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Importar do NicoChat
          </DialogTitle>
          <DialogDescription>
            Importe contatos, leads e histórico de conversas do NicoChat para o sistema.
          </DialogDescription>
        </DialogHeader>

        {showOptionsForm && (
          <>
            <div className="space-y-4 py-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="updateExisting"
                  checked={updateExisting}
                  onCheckedChange={(checked) => setUpdateExisting(checked === true)}
                  disabled={isImporting}
                />
                <Label htmlFor="updateExisting" className="cursor-pointer">
                  Atualizar contatos existentes
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="importMessages"
                  checked={importMessages}
                  onCheckedChange={(checked) => setImportMessages(checked === true)}
                  disabled={isImporting}
                />
                <Label htmlFor="importMessages" className="cursor-pointer">
                  Importar histórico de mensagens
                </Label>
              </div>

              {importMessages && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-3">
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                    ⚠️ Importação de Mensagens
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Importar mensagens aumenta significativamente o tempo de processamento.
                    Inclui <strong>textos, imagens, vídeos, áudios</strong> e outros anexos.
                  </p>
                  
                  {/* Flow ID Filter */}
                  <div className="space-y-2 pt-2 border-t border-amber-500/30">
                    <Label htmlFor="flowId" className="text-sm font-medium text-amber-700 dark:text-amber-400">
                      ID do Bot/Flow (recomendado)
                    </Label>
                    <Input
                      id="flowId"
                      placeholder="Ex: 198387"
                      value={flowId}
                      onChange={(e) => setFlowId(e.target.value)}
                      disabled={isImporting}
                      className="font-mono bg-background"
                    />
                    <p className="text-xs text-muted-foreground">
                      Filtra mensagens apenas do bot específico. Extraído do <code className="bg-muted px-1 rounded">user_ns</code>: 
                      <span className="font-mono"> f<strong>198387</strong>u...</span>
                    </p>
                  </div>
                </div>
              )}

              {/* Batch control settings */}
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
                <p className="text-sm font-medium text-primary flex items-center gap-2">
                  <Settings2 className="h-4 w-4" />
                  Configurações de Lote
                </p>
                
                <div className="space-y-2">
                  <Label className="text-sm">Contatos por lote</Label>
                  <Select 
                    value={batchSize.toString()} 
                    onValueChange={(value) => setBatchSize(parseInt(value))}
                    disabled={isImporting}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10 contatos</SelectItem>
                      <SelectItem value="20">20 contatos</SelectItem>
                      <SelectItem value="30">30 contatos (recomendado)</SelectItem>
                      <SelectItem value="50">50 contatos</SelectItem>
                      <SelectItem value="100">100 contatos</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="autoPause"
                    checked={autoPauseAfterBatch}
                    onCheckedChange={(checked) => setAutoPauseAfterBatch(checked === true)}
                    disabled={isImporting}
                  />
                  <Label htmlFor="autoPause" className="cursor-pointer text-sm">
                    Pausar automaticamente após cada lote para verificação
                  </Label>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  A cada {batchSize} contatos importados, a importação pausa para você verificar
                  se as conversas e mídias estão corretas antes de continuar.
                </p>
              </div>

              {/* Info about batch processing */}
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 space-y-2">
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                  ℹ️ Importação em Lotes
                </p>
                <p className="text-xs text-muted-foreground">
                  A importação processa <strong>10 contatos por página</strong>.
                  Você pode pausar ou cancelar a qualquer momento.
                </p>
              </div>

              {/* Advanced filters */}
              <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm" className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Settings2 className="h-4 w-4" />
                      Filtros avançados
                    </span>
                    {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-3 pt-3">
                  {/* Endpoint Info */}
                  <div className="p-3 rounded-lg bg-muted/50 space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Por padrão, a importação busca <strong>todos os contatos do workspace</strong>.
                      Preencha os filtros abaixo para limitar a importação.
                    </p>
                  </div>
                  
                  {/* Botão de descoberta */}
                  <div className="p-3 rounded-lg border border-dashed space-y-3">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleDiscover}
                      disabled={isDiscovering || isImporting}
                      className="w-full"
                    >
                      {isDiscovering ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Descobrindo...
                        </>
                      ) : (
                        <>
                          <Settings2 className="mr-2 h-4 w-4" />
                          Descobrir Endpoints da API
                        </>
                      )}
                    </Button>
                    
                    {discoveryResults && (
                      <div className="mt-2 p-2 bg-muted rounded text-xs max-h-40 overflow-y-auto">
                        <p className="font-semibold mb-1">Resultados:</p>
                        {discoveryResults.map((result, idx) => (
                          <div key={idx} className="mb-1">
                            <span className="font-medium">{result.endpoint}:</span>{' '}
                            {result.status ? (
                              <span className={result.status === 200 ? 'text-green-600' : 'text-amber-600'}>
                                Status {result.status} {result.total ? `(${result.total} contatos)` : ''}
                              </span>
                            ) : (
                              <span className="text-destructive">{result.error}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="agentId" className="text-sm font-medium">
                      Agent ID (opcional)
                    </Label>
                    <Input
                      id="agentId"
                      placeholder="Ex: 13771"
                      value={agentId}
                      onChange={(e) => setAgentId(e.target.value)}
                      disabled={isImporting}
                      className="font-mono"
                    />
                    <p className="text-xs text-muted-foreground">
                      Se preenchido, usa /subscribers em vez de /team-bot-users
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="workspaceId" className="text-sm">Workspace ID</Label>
                    <Input
                      id="workspaceId"
                      placeholder="Ex: ws_123456"
                      value={workspaceId}
                      onChange={(e) => setWorkspaceId(e.target.value)}
                      disabled={isImporting}
                      className="font-mono"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="channel" className="text-sm">Canal</Label>
                    <Input
                      id="channel"
                      placeholder="Ex: waapi, whatsapp"
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      disabled={isImporting}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="status" className="text-sm">Status</Label>
                    <Input
                      id="status"
                      placeholder="Ex: open, paused"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      disabled={isImporting}
                    />
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleClose} disabled={isImporting}>
                Cancelar
              </Button>
              <Button onClick={handleImport} disabled={isImporting}>
                <Download className="mr-2 h-4 w-4" />
                Iniciar Importação
              </Button>
            </DialogFooter>
          </>
        )}

        {showProgress && renderProgress()}
        
        {showResults && (
          <>
            {renderResults(results)}
            <DialogFooter className="mt-4">
              <Button onClick={handleClose}>
                Fechar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
