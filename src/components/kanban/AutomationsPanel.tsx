import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useKanbanAutomations, useUpdateAutomation, useDeleteAutomation, type KanbanAutomation } from "@/hooks/useKanbanAutomations";
import { AutomationFormDialog } from "./AutomationFormDialog";
import { Zap, Plus, Pencil, Trash2, Clock, CheckCircle, ArrowRight, MessageSquare, AlertTriangle, User } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const triggerIcons: Record<string, React.ReactNode> = {
  checklist_complete: <CheckCircle className="h-4 w-4" />,
  card_overdue: <AlertTriangle className="h-4 w-4" />,
  days_in_column: <Clock className="h-4 w-4" />,
  card_moved_to_column: <ArrowRight className="h-4 w-4" />,
};

const actionIcons: Record<string, React.ReactNode> = {
  move_to_column: <ArrowRight className="h-4 w-4" />,
  send_whatsapp: <MessageSquare className="h-4 w-4" />,
  change_priority: <AlertTriangle className="h-4 w-4" />,
  assign_user: <User className="h-4 w-4" />,
};

const triggerLabels: Record<string, string> = {
  checklist_complete: "Checklist completo",
  card_overdue: "Card vencido",
  days_in_column: "Dias na coluna",
  card_moved_to_column: "Card movido",
};

const actionLabels: Record<string, string> = {
  move_to_column: "Mover para coluna",
  send_whatsapp: "Enviar WhatsApp",
  change_priority: "Alterar prioridade",
  assign_user: "Atribuir usuário",
};

export function AutomationsPanel() {
  const { data: automations, isLoading } = useKanbanAutomations();
  const updateMutation = useUpdateAutomation();
  const deleteMutation = useDeleteAutomation();

  const [formOpen, setFormOpen] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState<KanbanAutomation | null>(null);

  const handleToggleActive = async (automation: KanbanAutomation) => {
    await updateMutation.mutateAsync({
      id: automation.id,
      active: !automation.active,
    });
  };

  const handleEdit = (automation: KanbanAutomation) => {
    setEditingAutomation(automation);
    setFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id);
  };

  const handleNewAutomation = () => {
    setEditingAutomation(null);
    setFormOpen(true);
  };

  return (
    <>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Zap className="h-4 w-4" />
            Automações
            {automations && automations.filter(a => a.active).length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {automations.filter(a => a.active).length}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Automações do Kanban
            </SheetTitle>
          </SheetHeader>

          <div className="mt-6">
            <Button onClick={handleNewAutomation} className="w-full gap-2">
              <Plus className="h-4 w-4" />
              Nova Automação
            </Button>
          </div>

          <ScrollArea className="h-[calc(100vh-200px)] mt-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : automations?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Zap className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhuma automação configurada</p>
                <p className="text-sm mt-1">Crie automações para agilizar seu fluxo</p>
              </div>
            ) : (
              <div className="space-y-3">
                {automations?.map((automation) => (
                  <div
                    key={automation.id}
                    className={`p-4 rounded-lg border transition-all ${
                      automation.active 
                        ? "bg-card border-border" 
                        : "bg-muted/50 border-muted opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium truncate">{automation.name}</h4>
                          {!automation.active && (
                            <Badge variant="secondary" className="text-xs">Inativo</Badge>
                          )}
                        </div>
                        {automation.description && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {automation.description}
                          </p>
                        )}
                      </div>
                      <Switch
                        checked={automation.active}
                        onCheckedChange={() => handleToggleActive(automation)}
                      />
                    </div>

                    <Separator className="my-3" />

                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        {triggerIcons[automation.trigger_type]}
                        <span>{triggerLabels[automation.trigger_type]}</span>
                      </div>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        {actionIcons[automation.action_type]}
                        <span>{actionLabels[automation.action_type]}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(automation)}
                        className="gap-1"
                      >
                        <Pencil className="h-3 w-3" />
                        Editar
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="gap-1 text-destructive hover:text-destructive">
                            <Trash2 className="h-3 w-3" />
                            Excluir
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Excluir automação?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita. A automação "{automation.name}" será removida permanentemente.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(automation.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </SheetContent>
      </Sheet>

      <AutomationFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        automation={editingAutomation}
      />
    </>
  );
}
