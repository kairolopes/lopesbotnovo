import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useKanbanColumns } from "@/hooks/useKanban";
import { useCreateAutomation, useUpdateAutomation, type KanbanAutomation, type AutomationTrigger, type AutomationAction, type TriggerConfig, type ActionConfig } from "@/hooks/useKanbanAutomations";
import { Loader2 } from "lucide-react";

interface AutomationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  automation?: KanbanAutomation | null;
}

const triggerLabels: Record<AutomationTrigger, string> = {
  checklist_complete: "Checklist completo",
  card_overdue: "Card vencido",
  days_in_column: "Dias na coluna",
  card_moved_to_column: "Card movido para coluna",
};

const actionLabels: Record<AutomationAction, string> = {
  move_to_column: "Mover para coluna",
  send_whatsapp: "Enviar WhatsApp",
  change_priority: "Alterar prioridade",
  assign_user: "Atribuir usuário",
};

export function AutomationFormDialog({ open, onOpenChange, automation }: AutomationFormDialogProps) {
  const { data: columns } = useKanbanColumns();
  const createMutation = useCreateAutomation();
  const updateMutation = useUpdateAutomation();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerType, setTriggerType] = useState<AutomationTrigger>("checklist_complete");
  const [actionType, setActionType] = useState<AutomationAction>("move_to_column");
  const [sourceColumnId, setSourceColumnId] = useState<string>("");
  const [active, setActive] = useState(true);

  // Trigger config
  const [daysThreshold, setDaysThreshold] = useState<number>(3);
  const [triggerColumnId, setTriggerColumnId] = useState<string>("");

  // Action config
  const [targetColumnId, setTargetColumnId] = useState<string>("");
  const [priority, setPriority] = useState<string>("alta");
  const [whatsappMessage, setWhatsappMessage] = useState("");

  useEffect(() => {
    if (automation) {
      setName(automation.name);
      setDescription(automation.description || "");
      setTriggerType(automation.trigger_type as AutomationTrigger);
      setActionType(automation.action_type as AutomationAction);
      setSourceColumnId(automation.source_column_id || "");
      setActive(automation.active);

      const triggerConfig = automation.trigger_config as TriggerConfig;
      setDaysThreshold(triggerConfig?.days_threshold || 3);
      setTriggerColumnId(triggerConfig?.target_column_id || "");

      const actionConfig = automation.action_config as ActionConfig;
      setTargetColumnId(actionConfig?.target_column_id || "");
      setPriority(actionConfig?.priority || "alta");
      setWhatsappMessage(actionConfig?.whatsapp_message || "");
    } else {
      resetForm();
    }
  }, [automation]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setTriggerType("checklist_complete");
    setActionType("move_to_column");
    setSourceColumnId("");
    setActive(true);
    setDaysThreshold(3);
    setTriggerColumnId("");
    setTargetColumnId("");
    setPriority("alta");
    setWhatsappMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const triggerConfig: TriggerConfig = {};
    if (triggerType === "days_in_column") {
      triggerConfig.days_threshold = daysThreshold;
    }
    if (triggerType === "card_moved_to_column") {
      triggerConfig.target_column_id = triggerColumnId;
    }

    const actionConfig: ActionConfig = {};
    if (actionType === "move_to_column") {
      actionConfig.target_column_id = targetColumnId;
    }
    if (actionType === "change_priority") {
      actionConfig.priority = priority;
    }
    if (actionType === "send_whatsapp") {
      actionConfig.whatsapp_message = whatsappMessage;
    }

    const data = {
      name,
      description: description || null,
      trigger_type: triggerType,
      action_type: actionType,
      source_column_id: sourceColumnId || null,
      trigger_config: triggerConfig,
      action_config: actionConfig,
      active,
    };

    if (automation) {
      await updateMutation.mutateAsync({ id: automation.id, ...data });
    } else {
      await createMutation.mutateAsync(data);
    }

    onOpenChange(false);
    resetForm();
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{automation ? "Editar Automação" : "Nova Automação"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Mover para Fechado após checklist"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição (opcional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva o que esta automação faz..."
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Gatilho</Label>
              <Select value={triggerType} onValueChange={(v) => setTriggerType(v as AutomationTrigger)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(triggerLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Ação</Label>
              <Select value={actionType} onValueChange={(v) => setActionType(v as AutomationAction)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(actionLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Coluna de origem (opcional)</Label>
            <Select 
              value={sourceColumnId || "_any"} 
              onValueChange={(v) => setSourceColumnId(v === "_any" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Qualquer coluna" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_any">Qualquer coluna</SelectItem>
                {columns?.map((col) => (
                  <SelectItem key={col.id} value={col.id}>{col.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Trigger-specific configs */}
          {triggerType === "days_in_column" && (
            <div className="space-y-2">
              <Label>Dias na coluna</Label>
              <Input
                type="number"
                min={1}
                value={daysThreshold}
                onChange={(e) => setDaysThreshold(parseInt(e.target.value) || 1)}
              />
            </div>
          )}

          {triggerType === "card_moved_to_column" && (
            <div className="space-y-2">
              <Label>Quando movido para</Label>
              <Select value={triggerColumnId} onValueChange={setTriggerColumnId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a coluna" />
                </SelectTrigger>
                <SelectContent>
                  {columns?.map((col) => (
                    <SelectItem key={col.id} value={col.id}>{col.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Action-specific configs */}
          {actionType === "move_to_column" && (
            <div className="space-y-2">
              <Label>Mover para coluna</Label>
              <Select value={targetColumnId} onValueChange={setTargetColumnId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a coluna de destino" />
                </SelectTrigger>
                <SelectContent>
                  {columns?.map((col) => (
                    <SelectItem key={col.id} value={col.id}>{col.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {actionType === "change_priority" && (
            <div className="space-y-2">
              <Label>Nova prioridade</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="baixa">Baixa</SelectItem>
                  <SelectItem value="media">Média</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                  <SelectItem value="urgente">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {actionType === "send_whatsapp" && (
            <div className="space-y-2">
              <Label>Mensagem WhatsApp</Label>
              <Textarea
                value={whatsappMessage}
                onChange={(e) => setWhatsappMessage(e.target.value)}
                placeholder="Use {paciente}, {procedimento} para variáveis..."
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                ⚠️ Requer configuração do Z-API nas configurações
              </p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Switch checked={active} onCheckedChange={setActive} />
              <Label>Automação ativa</Label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {automation ? "Salvar" : "Criar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
