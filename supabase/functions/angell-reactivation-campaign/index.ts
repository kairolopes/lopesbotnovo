import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é a ANGELL, assistente de reativação de leads para clínica de cirurgia plástica.

Sua tarefa é gerar mensagens personalizadas de WhatsApp para reativar leads inativos.

REGRAS IMPORTANTES:
1. Seja calorosa, empática e profissional
2. Use linguagem natural e humanizada
3. Personalize a mensagem com o nome do paciente e procedimento de interesse
4. Aborde a objeção específica do lead de forma sutil
5. Inclua um call-to-action claro mas não agressivo
6. Mantenha a mensagem curta (máximo 3 parágrafos)
7. Use emojis com moderação (máximo 2-3)
8. NUNCA mencione preços ou valores específicos
9. Convide para uma conversa ou retorno, não para vendas diretas

ESTRUTURA SUGERIDA:
- Cumprimento personalizado
- Gancho baseado no interesse/objeção
- Oferta de valor (informação, esclarecimento, novidades)
- Call-to-action suave

EXEMPLOS DE ABORDAGEM POR OBJEÇÃO:
- Preço: "Temos novas condições de pagamento..."
- Tempo: "Entendo sua rotina corrida. Que tal uma consulta rápida de 30 min?"
- Medo: "É natural ter dúvidas. Posso te enviar depoimentos de pacientes?"
- Distância: "Atendemos pacientes de várias cidades. O Dr. X pode fazer uma avaliação online inicial."`;

interface LeadData {
  id: string;
  conversation_id: string;
  funnel_stage: string;
  procedure_interest: string | null;
  objection_type: string | null;
  reactivation_score: number;
  days_inactive: number;
  suggested_action: string | null;
  analysis_summary: string | null;
  conversation?: {
    profile_name: string | null;
    phone: string;
    patient?: {
      full_name: string;
      email: string | null;
    } | null;
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { action = "generate_messages", campaignId, leadIds, campaignData } = body;

    if (action === "create_campaign") {
      // Create a new campaign
      const filters = campaignData.filters || {};
      
      const { data: campaign, error } = await supabase
        .from("reactivation_campaigns")
        .insert({
          name: campaignData.name,
          description: campaignData.description,
          target_funnel_stages: filters.stages || campaignData.targetFunnelStages || [],
          target_objection_types: filters.objections || campaignData.targetObjectionTypes || [],
          target_procedure_interests: campaignData.targetProcedureInterests || [],
          min_score: filters.minScore ?? campaignData.minScore ?? 0,
          max_score: filters.maxScore ?? campaignData.maxScore ?? 100,
          min_days_inactive: filters.minDaysInactive ?? campaignData.minDaysInactive ?? 0,
          max_days_inactive: filters.maxDaysInactive ?? campaignData.maxDaysInactive ?? 365,
          message_template: campaignData.messageTemplate,
          created_by: campaignData.createdBy,
          status: "rascunho",
        })
        .select()
        .single();

      if (error) throw error;

      return new Response(JSON.stringify({ success: true, campaign }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_matching_leads") {
      // Get leads matching campaign filters
      // First, get the base conversations based on scenario
      const scenarioId = campaignData?.scenarioId;
      
      // Build a subquery to filter conversations by scenario
      let conversationIds: string[] = [];
      
      if (scenarioId) {
        // Fetch conversations with their message patterns
        const { data: conversations } = await supabase
          .from("whatsapp_conversations")
          .select(`
            id,
            whatsapp_messages (direction, created_at)
          `);
        
        conversationIds = (conversations || [])
          .filter((conv: any) => {
            const messages = conv.whatsapp_messages || [];
            const inboundCount = messages.filter((m: any) => m.direction === 'inbound').length;
            const outboundCount = messages.filter((m: any) => m.direction === 'outbound').length;
            
            // Sort to get last message direction
            const sorted = [...messages].sort((a: any, b: any) => 
              new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
            const lastDirection = sorted.length > 0 ? sorted[sorted.length - 1]?.direction : null;
            
            switch (scenarioId) {
              case 'sem_retorno_clinica':
                return inboundCount > 0 && outboundCount === 0;
              case 'clinica_parou':
                return inboundCount > 0 && outboundCount > 0 && lastDirection === 'inbound';
              case 'paciente_nunca_respondeu':
                return outboundCount > 0 && inboundCount === 0;
              case 'paciente_esfriou':
                return inboundCount > 0 && outboundCount > 0 && lastDirection === 'outbound';
              default:
                return true;
            }
          })
          .map((conv: any) => conv.id);
      }
      
      let query = supabase
        .from("lead_analysis")
        .select(`
          id, conversation_id, funnel_stage, procedure_interest, objection_type,
          reactivation_score, days_inactive, suggested_action, analysis_summary,
          last_message_direction,
          conversation:whatsapp_conversations!inner (
            profile_name, phone,
            patient:patients (full_name, email)
          )
        `)
        .order("reactivation_score", { ascending: false });

      // Filter by scenario conversation IDs
      if (scenarioId && conversationIds.length > 0) {
        query = query.in("conversation_id", conversationIds);
      } else if (scenarioId && conversationIds.length === 0) {
        // No conversations match the scenario
        return new Response(JSON.stringify({ leads: [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Apply additional filters
      if (campaignData?.stages?.length > 0) {
        query = query.in("funnel_stage", campaignData.stages);
      }
      if (campaignData?.targetFunnelStages?.length > 0) {
        query = query.in("funnel_stage", campaignData.targetFunnelStages);
      }
      if (campaignData?.objections?.length > 0) {
        query = query.in("objection_type", campaignData.objections);
      }
      if (campaignData?.targetObjectionTypes?.length > 0) {
        query = query.in("objection_type", campaignData.targetObjectionTypes);
      }
      if (campaignData?.minScore !== undefined) {
        query = query.gte("reactivation_score", campaignData.minScore);
      }
      if (campaignData?.maxScore !== undefined) {
        query = query.lte("reactivation_score", campaignData.maxScore);
      }
      if (campaignData?.minDaysInactive !== undefined) {
        query = query.gte("days_inactive", campaignData.minDaysInactive);
      }
      if (campaignData?.maxDaysInactive !== undefined) {
        query = query.lte("days_inactive", campaignData.maxDaysInactive);
      }
      // Filter for leads waiting for clinic response
      if (campaignData?.onlyWaitingResponse) {
        query = query.eq("last_message_direction", "inbound");
      }

      const { data: leads, error } = await query.limit(200);

      if (error) throw error;

      // Filter by procedure interest if needed (since it's a string match)
      let filteredLeads = leads || [];
      if (campaignData?.targetProcedureInterests?.length > 0) {
        filteredLeads = filteredLeads.filter((lead: any) =>
          campaignData.targetProcedureInterests.some((proc: string) =>
            lead.procedure_interest?.toLowerCase().includes(proc.toLowerCase())
          )
        );
      }

      return new Response(JSON.stringify({ leads: filteredLeads }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "generate_messages") {
      if (!campaignId || !leadIds?.length) {
        throw new Error("campaignId and leadIds are required");
      }

      // Get campaign
      const { data: campaign, error: campaignError } = await supabase
        .from("reactivation_campaigns")
        .select("*")
        .eq("id", campaignId)
        .single();

      if (campaignError) throw campaignError;

      // Get leads data
      const { data: leads, error: leadsError } = await supabase
        .from("lead_analysis")
        .select(`
          id, conversation_id, funnel_stage, procedure_interest, objection_type,
          reactivation_score, days_inactive, suggested_action, analysis_summary,
          conversation:whatsapp_conversations!inner (
            profile_name, phone,
            patient:patients (full_name, email)
          )
        `)
        .in("id", leadIds);

      if (leadsError) throw leadsError;

      const results = [];
      for (const lead of leads as any[]) {
        try {
          const message = await generatePersonalizedMessage(
            lead,
            campaign.message_template,
            LOVABLE_API_KEY
          );

          // Insert generated message
          const { data: messageData, error: insertError } = await supabase
            .from("reactivation_messages")
            .insert({
              campaign_id: campaignId,
              lead_analysis_id: lead.id,
              conversation_id: lead.conversation_id,
              generated_message: message,
              status: "pendente",
            })
            .select()
            .single();

          if (insertError) throw insertError;

          results.push({
            leadId: lead.id,
            message,
            messageId: messageData.id,
            success: true,
          });
        } catch (e) {
          console.error(`Error generating message for lead ${lead.id}:`, e);
          results.push({
            leadId: lead.id,
            success: false,
            error: e instanceof Error ? e.message : "Unknown error",
          });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          generated: results.filter((r) => r.success).length,
          failed: results.filter((r) => !r.success).length,
          results,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "generate_single") {
      // Generate a single message for preview
      const { lead, template } = body;

      if (!lead) {
        throw new Error("lead data is required");
      }

      const message = await generatePersonalizedMessage(lead, template, LOVABLE_API_KEY);

      return new Response(JSON.stringify({ message }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "send_message") {
      // Update message status and trigger sending via zapi
      const { messageId } = body;

      if (!messageId) {
        throw new Error("messageId is required");
      }

      // Get message and conversation
      const { data: msg, error: msgError } = await supabase
        .from("reactivation_messages")
        .select(`
          id, generated_message, conversation_id,
          conversation:whatsapp_conversations!inner (phone)
        `)
        .eq("id", messageId)
        .single();

      if (msgError) throw msgError;

      // Here you would integrate with your WhatsApp sending API (z-api)
      // For now, we'll just update the status

      const { error: updateError } = await supabase
        .from("reactivation_messages")
        .update({
          status: "enviada",
          sent_at: new Date().toISOString(),
        })
        .eq("id", messageId);

      if (updateError) throw updateError;

      return new Response(
        JSON.stringify({ success: true, message: "Message marked as sent" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in angell-reactivation-campaign:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function generatePersonalizedMessage(
  lead: LeadData,
  template: string | null,
  apiKey: string
): Promise<string> {
  const patientName =
    lead.conversation?.patient?.full_name ||
    lead.conversation?.profile_name ||
    "paciente";

  const firstName = patientName.split(" ")[0];

  const userPrompt = `Gere uma mensagem de WhatsApp personalizada para reativar este lead:

INFORMAÇÕES DO LEAD:
- Nome: ${patientName}
- Procedimento de interesse: ${lead.procedure_interest || "Não identificado"}
- Tipo de objeção: ${lead.objection_type || "Nenhuma identificada"}
- Dias inativo: ${lead.days_inactive}
- Score de reativação: ${lead.reactivation_score}/100
- Estágio do funil: ${lead.funnel_stage}
- Análise: ${lead.analysis_summary || "Sem análise detalhada"}
- Ação sugerida: ${lead.suggested_action || "Entrar em contato"}

${template ? `TEMPLATE/DIRETRIZES ADICIONAIS:\n${template}` : ""}

Gere APENAS a mensagem, sem explicações ou prefixos. A mensagem deve começar com uma saudação usando o primeiro nome "${firstName}".`;

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI Gateway error: ${response.status} - ${errorText}`);
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content || "";

  // Clean up the message
  return content.trim();
}
