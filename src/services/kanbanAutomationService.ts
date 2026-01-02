import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";

export interface AutomationTriggerData {
  trigger_type: string;
  card_id: string;
  column_id?: string;
  [key: string]: unknown;
}

interface TriggerConfig {
  days_threshold?: number;
  target_column_id?: string;
}

interface ActionConfig {
  target_column_id?: string;
  priority?: string;
  user_id?: string;
  whatsapp_message?: string;
}

// Check and execute matching automations for a given trigger
export async function checkAndExecuteAutomations(triggerData: AutomationTriggerData) {
  try {
    // Fetch active automations matching the trigger type
    const { data: automations, error } = await supabase
      .from("kanban_automations")
      .select("*")
      .eq("active", true)
      .eq("trigger_type", triggerData.trigger_type as "checklist_complete" | "card_overdue" | "days_in_column" | "card_moved_to_column");

    if (error || !automations?.length) return;

    // Get card info for column matching
    const { data: card } = await supabase
      .from("kanban_cards")
      .select("column_id, patient_id, procedure_id")
      .eq("id", triggerData.card_id)
      .single();

    for (const automation of automations) {
      // Check if source column matches (if specified)
      if (automation.source_column_id && card?.column_id !== automation.source_column_id) {
        continue;
      }

      // Check trigger-specific conditions
      const triggerConfig = automation.trigger_config as TriggerConfig;
      
      if (triggerData.trigger_type === "card_moved_to_column") {
        if (triggerConfig.target_column_id && triggerConfig.target_column_id !== triggerData.column_id) {
          continue;
        }
      }

      // Execute the automation action
      await executeAutomationAction(automation.id, triggerData.card_id, automation.action_type, automation.action_config as ActionConfig, triggerData);
    }
  } catch (err) {
    console.error("Error checking automations:", err);
  }
}

async function executeAutomationAction(
  automationId: string,
  cardId: string,
  actionType: string,
  actionConfig: ActionConfig,
  triggerData: AutomationTriggerData
) {
  let success = false;
  let errorMessage: string | null = null;
  let actionResult: Record<string, unknown> = {};

  try {
    switch (actionType) {
      case "move_to_column":
        if (actionConfig.target_column_id) {
          // Get max position in target column
          const { data: existingCards } = await supabase
            .from("kanban_cards")
            .select("position")
            .eq("column_id", actionConfig.target_column_id)
            .eq("archived", false)
            .order("position", { ascending: false })
            .limit(1);

          const newPosition = (existingCards?.[0]?.position ?? -1) + 1;

          const { error } = await supabase
            .from("kanban_cards")
            .update({ column_id: actionConfig.target_column_id, position: newPosition })
            .eq("id", cardId);

          if (error) throw error;
          actionResult = { moved_to: actionConfig.target_column_id, position: newPosition };
          success = true;
          
          toast.success("Automação: Card movido automaticamente!");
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
          
          toast.success(`Automação: Prioridade alterada para ${actionConfig.priority}!`);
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
          
          toast.success("Automação: Responsável atribuído!");
        }
        break;

      case "send_whatsapp":
        // Will be implemented when Z-API is configured
        actionResult = { status: "whatsapp_not_configured" };
        errorMessage = "Integração WhatsApp não configurada";
        break;
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : "Erro desconhecido";
    console.error("Automation execution error:", err);
  }

  // Log the execution
  await supabase.from("kanban_automation_logs").insert([{
    automation_id: automationId,
    card_id: cardId,
    trigger_data: triggerData as unknown as Json,
    action_result: actionResult as Json,
    success,
    error_message: errorMessage,
  }]);

  return { success, errorMessage, actionResult };
}

// Check for overdue cards and trigger automations
export async function checkOverdueCards() {
  try {
    const today = new Date().toISOString().split("T")[0];
    
    // Find overdue cards that haven't been processed recently
    const { data: overdueCards, error } = await supabase
      .from("kanban_cards")
      .select("id, column_id, due_date")
      .eq("archived", false)
      .lt("due_date", today);

    if (error || !overdueCards?.length) return;

    // Check if there are any active overdue automations
    const { data: overdueAutomations } = await supabase
      .from("kanban_automations")
      .select("id")
      .eq("active", true)
      .eq("trigger_type", "card_overdue")
      .limit(1);

    if (!overdueAutomations?.length) return;

    // Check recent logs to avoid duplicate executions (within last 24h)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const { data: recentLogs } = await supabase
      .from("kanban_automation_logs")
      .select("card_id")
      .gte("executed_at", yesterday.toISOString())
      .in("card_id", overdueCards.map(c => c.id));

    const recentCardIds = new Set(recentLogs?.map(l => l.card_id) || []);

    // Execute automations for overdue cards not recently processed
    for (const card of overdueCards) {
      if (recentCardIds.has(card.id)) continue;

      await checkAndExecuteAutomations({
        trigger_type: "card_overdue",
        card_id: card.id,
        column_id: card.column_id,
        due_date: card.due_date,
      });
    }
  } catch (err) {
    console.error("Error checking overdue cards:", err);
  }
}

// Check for cards that have been in a column for too long
export async function checkDaysInColumn() {
  try {
    // Get automations with days_in_column trigger
    const { data: automations, error } = await supabase
      .from("kanban_automations")
      .select("*")
      .eq("active", true)
      .eq("trigger_type", "days_in_column");

    if (error || !automations?.length) return;

    for (const automation of automations) {
      const triggerConfig = automation.trigger_config as TriggerConfig;
      const daysThreshold = triggerConfig.days_threshold || 3;
      
      const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() - daysThreshold);

      // Find cards that have been in the column longer than threshold
      let query = supabase
        .from("kanban_cards")
        .select("id, column_id, updated_at")
        .eq("archived", false)
        .lt("updated_at", thresholdDate.toISOString());

      if (automation.source_column_id) {
        query = query.eq("column_id", automation.source_column_id);
      }

      const { data: staleCards } = await query;
      if (!staleCards?.length) continue;

      // Check recent logs to avoid duplicates
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const { data: recentLogs } = await supabase
        .from("kanban_automation_logs")
        .select("card_id")
        .eq("automation_id", automation.id)
        .gte("executed_at", yesterday.toISOString())
        .in("card_id", staleCards.map(c => c.id));

      const recentCardIds = new Set(recentLogs?.map(l => l.card_id) || []);

      for (const card of staleCards) {
        if (recentCardIds.has(card.id)) continue;

        await checkAndExecuteAutomations({
          trigger_type: "days_in_column",
          card_id: card.id,
          column_id: card.column_id,
          days_in_column: daysThreshold,
        });
      }
    }
  } catch (err) {
    console.error("Error checking days in column:", err);
  }
}
