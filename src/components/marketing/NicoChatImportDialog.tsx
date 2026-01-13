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
  ChevronUp
} from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface NicoChatImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NicoChatImportDialog({ open, onOpenChange }: NicoChatImportDialogProps) {
  const [updateExisting, setUpdateExisting] = useState(false);
  const [importMessages, setImportMessages] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(true); // Start expanded to show API key info
  const [agentId, setAgentId] = useState('13771');
  const [workspaceId, setWorkspaceId] = useState('');
  const [channel, setChannel] = useState('');
  const [status, setStatus] = useState('');
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoveryResults, setDiscoveryResults] = useState<any[] | null>(null);
  const { isImporting, progress, results, startImport, resetState, discoverEndpoints } = useNicoChatImport();

  const handleImport = async () => {
    try {
      await startImport({ 
        updateExisting, 
        importMessages,
        agentId: agentId.trim() || undefined,
        workspaceId: workspaceId.trim() || undefined,
        channel: channel.trim() || undefined,
        status: status.trim() || undefined
      });
    } catch {
      // Error is handled in the hook
    }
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
    const { status, totalContacts, patientsCreated, leadsCreated, conversationsCreated, messagesCreated, progressPercent, message } = progress;

    if (status === 'idle') return null;

    return (
      <div className="space-y-4 py-4">
        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{message}</span>
            <span className="font-medium">{progressPercent}%</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
          {totalContacts > 0 && status === 'importing' && (
            <p className="text-xs text-muted-foreground text-center">
              {totalContacts} contatos para processar
            </p>
          )}
        </div>

        {/* Real-time stats */}
        {(status === 'importing' || status === 'completed') && (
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
                  id="importMessages"
                  checked={importMessages}
                  onCheckedChange={(checked) => setImportMessages(checked === true)}
                  disabled={isImporting}
                />
                <Label htmlFor="importMessages" className="cursor-pointer">
                  Importar histórico de mensagens
                </Label>
              </div>
              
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
                  {/* API Key Warning */}
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-2">
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                      ⚠️ API Key pode estar limitada
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Se a importação retorna menos contatos que o esperado, a API Key pode estar 
                      vinculada a um workspace/bot específico. Verifique no painel NicoChat:
                    </p>
                    <ol className="text-xs text-muted-foreground list-decimal ml-4 space-y-1">
                      <li>Acesse <strong>Configurações → Integrações/API</strong></li>
                      <li>Verifique a qual <strong>workspace/bot</strong> a API Key pertence</li>
                      <li>Se necessário, gere uma nova API Key para o workspace correto</li>
                      <li>Atualize o secret <code className="bg-muted px-1 rounded">NICOCHAT_API_KEY</code></li>
                    </ol>
                  </div>
                  
                  {/* Botão de descoberta */}
                  <div className="p-3 rounded-lg border border-dashed space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Descubra quais endpoints/bots estão disponíveis na sua conta:
                    </p>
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
                                Status {result.status}
                              </span>
                            ) : (
                              <span className="text-destructive">{result.error}</span>
                            )}
                          </div>
                        ))}
                        <p className="mt-2 text-muted-foreground italic">
                          Verifique os logs do backend para ver detalhes dos dados retornados.
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="workspaceId" className="text-sm font-medium">
                      Workspace ID / Bot ID
                    </Label>
                    <Input
                      id="workspaceId"
                      placeholder="Ex: ws_123456"
                      value={workspaceId}
                      onChange={(e) => setWorkspaceId(e.target.value)}
                      disabled={isImporting}
                      className="font-mono"
                    />
                    <p className="text-xs text-muted-foreground">
                      ID do workspace ou bot no NicoChat (se disponível)
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="agentId" className="text-sm font-medium">
                      Agent ID / Grupo de Agentes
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
                      ID do grupo de agentes no NicoChat. Veja em: Painel → Grupos de Agentes
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="channel" className="text-sm">Canal</Label>
                    <Input
                      id="channel"
                      placeholder="Ex: waapi, whatsapp, messenger"
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      disabled={isImporting}
                    />
                    <p className="text-xs text-muted-foreground">Filtrar por canal específico</p>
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
                    <p className="text-xs text-muted-foreground">
                      Valores válidos: <code className="bg-muted px-1 rounded">open</code>, <code className="bg-muted px-1 rounded">paused</code>
                    </p>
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
              <Button onClick={handleClose}>Fechar</Button>
            </DialogFooter>
          </>
        )}

        {showProgress && !showResults && progress.status !== 'error' && (
          <DialogFooter>
            <Button variant="outline" onClick={handleClose} disabled={isImporting}>
              {isImporting ? 'Aguarde...' : 'Fechar'}
            </Button>
          </DialogFooter>
        )}

        {progress.status === 'error' && (
          <DialogFooter>
            <Button variant="outline" onClick={resetState}>
              Tentar Novamente
            </Button>
            <Button onClick={handleClose}>Fechar</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}