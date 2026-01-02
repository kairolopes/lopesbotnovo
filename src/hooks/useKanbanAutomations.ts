import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Tables, TablesInsert, TablesUpdate, Json } from "@/integrations/supabase/types";

export type KanbanAutomation = Tables<"kanban_automations">;
export type KanbanAutomationInsert = TablesInsert<"kanban_automations">;
export type KanbanAutomationUpdate = TablesUpdate<"kanban_automations">;
export type AutomationLog = Tables<"kanban_automation_logs">;

export type AutomationTrigger = "checklist_complete" | "card_overdue" | "days_in_column" | "card_moved_to_column";
export type AutomationAction = "move_to_column" | "send_whatsapp" | "change_priority" | "assign_user";

export interface TriggerConfig {
  [key: string]: string | number | undefined;
  days_threshold?: number;
  target_column_id?: string;
}

export interface ActionConfig {
  [key: string]: string | undefined;
  target_column_id?: string;
  priority?: string;
  user_id?: string;
  whatsapp_template?: string;
  whatsapp_message?: string;
}

export function useKanbanAutomations() {
  return useQuery({
    queryKey: ["kanban-automations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("kanban_automations")
        .select("*, source_column:kanban_columns!kanban_automations_source_column_id_fkey(id, name)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });
}

export function useCreateAutomation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (automation: KanbanAutomationInsert) => {
      const { data, error } = await supabase
        .from("kanban_automations")
        .insert(automation)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kanban-automations"] });
      toast.success("Automação criada com sucesso!");
    },
    onError: (error) => {
      console.error("Error creating automation:", error);
      toast.error("Erro ao criar automação");
    },
  });
}

export function useUpdateAutomation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: KanbanAutomationUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("kanban_automations")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kanban-automations"] });
      toast.success("Automação atualizada!");
    },
    onError: (error) => {
      console.error("Error updating automation:", error);
      toast.error("Erro ao atualizar automação");
    },
  });
}

export function useDeleteAutomation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("kanban_automations")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kanban-automations"] });
      toast.success("Automação removida!");
    },
    onError: (error) => {
      console.error("Error deleting automation:", error);
      toast.error("Erro ao remover automação");
    },
  });
}

export function useAutomationLogs(automationId?: string) {
  return useQuery({
    queryKey: ["automation-logs", automationId],
    queryFn: async () => {
      let query = supabase
        .from("kanban_automation_logs")
        .select("*, automation:kanban_automations(name), card:kanban_cards(title)")
        .order("executed_at", { ascending: false })
        .limit(50);

      if (automationId) {
        query = query.eq("automation_id", automationId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: true,
  });
}

// Function to execute automations based on triggers
export async function executeAutomation(
  automationId: string,
  cardId: string,
  triggerData: Record<string, unknown>
) {
  const { data: automation, error: automationError } = await supabase
    .from("kanban_automations")
    .select("*")
    .eq("id", automationId)
    .single();

  if (automationError || !automation) {
    console.error("Automation not found:", automationError);
    return;
  }

  const actionConfig = automation.action_config as ActionConfig;
  let success = false;
  let errorMessage: string | null = null;
  let actionResult: Record<string, unknown> = {};

  try {
    switch (automation.action_type) {
      case "move_to_column":
        if (actionConfig.target_column_id) {
          const { error } = await supabase
            .from("kanban_cards")
            .update({ column_id: actionConfig.target_column_id, position: 0 })
            .eq("id", cardId);
          
          if (error) throw error;
          actionResult = { moved_to: actionConfig.target_column_id };
          success = true;
        }
        break;

      case "change_priority":
        if (actionConfig.priority) {
          const { error } = await supabase
            .from("kanban_cards")
            .update({ priority: actionConfig.priority })
            .eq("id", cardId);
          
          if (error) throw error;
          actionResult = { new_priority: actionConfig.priority };
          success = true;
        }
        break;

      case "assign_user":
        if (actionConfig.user_id) {
          const { error } = await supabase
            .from("kanban_cards")
            .update({ assigned_to: actionConfig.user_id })
            .eq("id", cardId);
          
          if (error) throw error;
          actionResult = { assigned_to: actionConfig.user_id };
          success = true;
        }
        break;

      case "send_whatsapp":
        // Will be implemented when Z-API is configured
        actionResult = { status: "whatsapp_not_configured" };
        success = false;
        errorMessage = "Integração WhatsApp não configurada";
        break;
    }
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Automation execution error:", error);
  }

  // Log the execution
  await supabase.from("kanban_automation_logs").insert([{
    automation_id: automationId,
    card_id: cardId,
    trigger_data: triggerData as Json,
    action_result: actionResult as Json,
    success,
    error_message: errorMessage,
  }]);

  return { success, errorMessage, actionResult };
}
