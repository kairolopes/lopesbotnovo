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
import { useNicoChatImport, ImportResults } from '@/hooks/useNicoChatImport';
import { Download, CheckCircle, XCircle, Users, MessageSquare, Target, Loader2 } from 'lucide-react';

interface NicoChatImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NicoChatImportDialog({ open, onOpenChange }: NicoChatImportDialogProps) {
  const [updateExisting, setUpdateExisting] = useState(false);
  const [importMessages, setImportMessages] = useState(true);
  const { isImporting, progress, results, startImport, resetState } = useNicoChatImport();

  const handleImport = async () => {
    try {
      await startImport({ updateExisting, importMessages });
    } catch {
      // Error is handled in the hook
    }
  };

  const handleClose = () => {
    if (!isImporting) {
      resetState();
      onOpenChange(false);
    }
  };

  const renderResults = (results: ImportResults) => (
    <div className="space-y-4 mt-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <Users className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium">{results.patients.created} pacientes</p>
            <p className="text-xs text-muted-foreground">
              {results.patients.updated} atualizados
              {results.patients.errors > 0 && `, ${results.patients.errors} erros`}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <Target className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium">{results.leads.created} leads</p>
            <p className="text-xs text-muted-foreground">
              {results.leads.updated} atualizados
              {results.leads.errors > 0 && `, ${results.leads.errors} erros`}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <MessageSquare className="h-5 w-5 text-primary" />
          <div>
            <p className="font-medium">{results.conversations.created} conversas</p>
            <p className="text-xs text-muted-foreground">
              {results.conversations.updated} atualizadas
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
          <MessageSquare className="h-5 w-5 text-secondary-foreground" />
          <div>
            <p className="font-medium">{results.messages.created} mensagens</p>
            <p className="text-xs text-muted-foreground">
              {results.messages.errors > 0 ? `${results.messages.errors} erros` : 'importadas'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 text-green-700 dark:text-green-400">
        <CheckCircle className="h-5 w-5" />
        <span>Total de {results.totalContacts} contatos processados</span>
      </div>
    </div>
  );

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

        {!results ? (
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

              {isImporting && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">{progress}</span>
                </div>
              )}

              {progress.startsWith('Erro:') && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
                  <XCircle className="h-4 w-4" />
                  <span className="text-sm">{progress}</span>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleClose} disabled={isImporting}>
                Cancelar
              </Button>
              <Button onClick={handleImport} disabled={isImporting}>
                {isImporting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Importando...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Iniciar Importação
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            {renderResults(results)}
            <DialogFooter className="mt-4">
              <Button onClick={handleClose}>Fechar</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}