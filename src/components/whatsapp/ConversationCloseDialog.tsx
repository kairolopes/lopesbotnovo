import { useState } from 'react';
import { Loader2, CheckCircle, DollarSign, CreditCard, Banknote, QrCode, ArrowRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useKanbanColumns } from '@/hooks/useKanban';
import { useFinancialCategories } from '@/hooks/useFinancialCategories';
import { useAuth } from '@/hooks/useAuth';

interface ConversationCloseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversation: {
    id: string;
    phone: string;
    profile_name: string | null;
    patient_id: string | null;
    patient?: { id: string; full_name: string } | null;
    kanban_card_id: string | null;
  } | null;
  onSuccess?: () => void;
}

const paymentMethods = [
  { id: 'pix', label: 'PIX', icon: QrCode },
  { id: 'cartao_credito', label: 'Cartão de Crédito', icon: CreditCard },
  { id: 'cartao_debito', label: 'Cartão de Débito', icon: CreditCard },
  { id: 'dinheiro', label: 'Dinheiro', icon: Banknote },
  { id: 'transferencia', label: 'Transferência', icon: ArrowRight },
];

// Mapeamento de destinos para colunas do Kanban
const destinationToColumn: Record<string, string> = {
  consulta: 'Consulta',
  cirurgia: 'Cirurgia',
  retorno: 'Retorno',
  outro: 'Outro',
};

const destinations = [
  { id: 'consulta', label: 'Consulta', color: 'bg-purple-500' },
  { id: 'cirurgia', label: 'Cirurgia', color: 'bg-green-500' },
  { id: 'retorno', label: 'Retorno', color: 'bg-blue-500' },
  { id: 'outro', label: 'Outro', color: 'bg-gray-500' },
];

export function ConversationCloseDialog({
  open,
  onOpenChange,
  conversation,
  onSuccess,
}: ConversationCloseDialogProps) {
  const [destination, setDestination] = useState<string>('');
  const [hasPayment, setHasPayment] = useState(false);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: kanbanColumns } = useKanbanColumns();
  const { data: categories } = useFinancialCategories('receita');

  const handleClose = async () => {
    if (!conversation || !destination) {
      toast.error('Selecione um destino');
      return;
    }

    if (hasPayment && (!amount || !categoryId || !paymentMethod)) {
      toast.error('Preencha todos os campos do pagamento');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Encontrar a coluna do Kanban correspondente
      const targetColumnName = destinationToColumn[destination];
      const targetColumn = kanbanColumns?.find(c => c.name === targetColumnName);

      if (!targetColumn) {
        throw new Error(`Coluna "${targetColumnName}" não encontrada no Kanban`);
      }

      // 2. Atualizar ou criar card no Kanban
      if (conversation.kanban_card_id) {
        // Mover card existente
        await supabase
          .from('kanban_cards')
          .update({
            column_id: targetColumn.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', conversation.kanban_card_id);
      } else if (conversation.patient_id) {
        // Criar novo card
        const { data: newCard, error: cardError } = await supabase
          .from('kanban_cards')
          .insert({
            title: conversation.patient?.full_name || conversation.profile_name || 'Paciente',
            column_id: targetColumn.id,
            patient_id: conversation.patient_id,
            position: 0,
            description: notes || undefined,
          })
          .select()
          .single();

        if (cardError) throw cardError;

        // Vincular card à conversa
        await supabase
          .from('whatsapp_conversations')
          .update({ kanban_card_id: newCard.id })
          .eq('id', conversation.id);
      }

      // 3. Registrar pagamento se houver
      if (hasPayment) {
        const amountValue = parseFloat(amount.replace(/[^\d,]/g, '').replace(',', '.'));
        
        if (isNaN(amountValue) || amountValue <= 0) {
          throw new Error('Valor inválido');
        }

        const { error: txError } = await supabase
          .from('financial_transactions')
          .insert({
            description: `${destinationToColumn[destination]} - ${conversation.patient?.full_name || conversation.profile_name || 'Paciente'}`,
            amount: amountValue,
            type: 'receita',
            status: 'pago',
            payment_method: paymentMethod,
            category_id: categoryId,
            patient_id: conversation.patient_id,
            notes: notes || undefined,
            paid_date: new Date().toISOString().split('T')[0],
            created_by: user?.id,
          });

        if (txError) throw txError;
      }

      // 4. Atualizar status da conversa para finalizado
      await supabase
        .from('whatsapp_conversations')
        .update({ 
          status: 'finalizado',
          updated_at: new Date().toISOString(),
        })
        .eq('id', conversation.id);

      // 5. Invalidar queries
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['kanban-columns'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['financial-stats'] });

      toast.success(
        hasPayment 
          ? 'Conversa finalizada e pagamento registrado!' 
          : 'Conversa finalizada com sucesso!'
      );

      // Reset form
      setDestination('');
      setHasPayment(false);
      setAmount('');
      setCategoryId('');
      setPaymentMethod('');
      setNotes('');
      
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error closing conversation:', error);
      toast.error('Erro ao finalizar conversa');
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: string) => {
    const numbers = value.replace(/[^\d]/g, '');
    const amount = parseInt(numbers) / 100;
    if (isNaN(amount)) return '';
    return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-success" />
            Concluir Conversa
          </DialogTitle>
          <DialogDescription>
            Encaminhe o paciente para o próximo passo e registre pagamentos se necessário.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Paciente Info */}
          {conversation && (
            <div className="p-3 rounded-lg bg-secondary/50 border border-border/50">
              <p className="text-sm text-muted-foreground">Paciente</p>
              <p className="font-medium">
                {conversation.patient?.full_name || conversation.profile_name || conversation.phone}
              </p>
            </div>
          )}

          {/* Destino */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Encaminhar para</Label>
            <div className="grid grid-cols-2 gap-3">
              {destinations.map((dest) => (
                <button
                  key={dest.id}
                  onClick={() => setDestination(dest.id)}
                  className={cn(
                    "p-4 rounded-xl border-2 transition-all text-left",
                    destination === dest.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50 hover:bg-secondary/50"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div className={cn("w-3 h-3 rounded-full", dest.color)} />
                    <span className="font-medium">{dest.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Toggle Pagamento */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/50 border border-border/50">
            <div className="flex items-center gap-3">
              <DollarSign className="w-5 h-5 text-success" />
              <div>
                <p className="font-medium">Registrar pagamento</p>
                <p className="text-sm text-muted-foreground">
                  Adicionar receita ao financeiro
                </p>
              </div>
            </div>
            <Switch checked={hasPayment} onCheckedChange={setHasPayment} />
          </div>

          {/* Campos de Pagamento */}
          {hasPayment && (
            <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
              {/* Valor */}
              <div className="space-y-2">
                <Label>Valor</Label>
                <Input
                  placeholder="R$ 0,00"
                  value={amount}
                  onChange={(e) => setAmount(formatCurrency(e.target.value))}
                  className="text-lg font-semibold"
                />
              </div>

              {/* Categoria */}
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Forma de Pagamento */}
              <div className="space-y-2">
                <Label>Forma de Pagamento</Label>
                <RadioGroup
                  value={paymentMethod}
                  onValueChange={setPaymentMethod}
                  className="grid grid-cols-2 gap-2"
                >
                  {paymentMethods.map((method) => (
                    <Label
                      key={method.id}
                      className={cn(
                        "flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-all",
                        paymentMethod === method.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}
                    >
                      <RadioGroupItem value={method.id} className="sr-only" />
                      <method.icon className="w-4 h-4" />
                      <span className="text-sm">{method.label}</span>
                    </Label>
                  ))}
                </RadioGroup>
              </div>
            </div>
          )}

          {/* Observações */}
          <div className="space-y-2">
            <Label>Observações (opcional)</Label>
            <Textarea
              placeholder="Adicione notas sobre o atendimento..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleClose}
            disabled={isLoading || !destination}
            className="gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Finalizando...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Concluir
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
