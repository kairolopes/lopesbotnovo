import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é a ANGELL, uma IA especialista em análise de leads para clínicas de cirurgia plástica.

Sua tarefa é analisar conversas de WhatsApp e classificar cada lead com base em:

1. ESTÁGIO DO FUNIL (funnel_stage):
   - primeiro_contato: Apenas perguntou algo genérico
   - interesse_demonstrado: Perguntou sobre procedimento específico ou preço
   - objecao_levantada: Mencionou dificuldade (preço, tempo, distância, medo)
   - agendamento_tentado: Tentou ou perguntou sobre agendar consulta
   - perdido_concorrencia: Mencionou outro médico/clínica
   - adiado: Disse que volta depois ou precisa pensar
   - inativo: Parou de responder sem conclusão

2. PROCEDIMENTO DE INTERESSE (procedure_interest):
   Identifique o procedimento mencionado ou inferido (ex: mamoplastia, lipoaspiração, abdominoplastia, rinoplastia, etc.)

3. TIPO DE OBJEÇÃO (objection_type):
   - preco: Achou caro, perguntou sobre parcelamento
   - tempo: Sem tempo, muito ocupado
   - distancia: Mora longe, transporte difícil
   - medo: Medo de cirurgia, anestesia
   - concorrencia: Comparando com outro médico
   - familia: Precisa consultar família
   - nenhuma: Sem objeção identificada

4. AÇÃO SUGERIDA (suggested_action):
   Sugira a melhor ação para reativar ou converter este lead (1-2 frases).

5. RESUMO DA ANÁLISE (analysis_summary):
   Um parágrafo curto explicando a situação do lead e por que foi classificado assim.

Responda APENAS em JSON válido com esta estrutura:
{
  "funnel_stage": "string",
  "procedure_interest": "string ou null",
  "objection_type": "string",
  "suggested_action": "string",
  "analysis_summary": "string"
}`;

interface ConversationData {
  id: string;
  phone: string;
  profile_name: string | null;
  status: string;
  last_message_at: string | null;
  created_at: string;
  messages: Array<{
    content: string;
    direction: string;
    created_at: string;
  }>;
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

    const { action = "analyze_all", conversationId, limit = 200, clearPrevious = false, scenarioId } = await req.json().catch(() => ({}));

    if (action === "get_stats") {
      // Return aggregated stats from lead_analysis table
      const { data: analysisData, error: analysisError } = await supabase
        .from("lead_analysis")
        .select("*");

      if (analysisError) throw analysisError;

      const stats = {
        total: analysisData?.length || 0,
        byFunnelStage: {} as Record<string, number>,
        byProcedure: {} as Record<string, number>,
        byObjection: {} as Record<string, number>,
        avgReactivationScore: 0,
        hotLeads: 0,
        coldLeads: 0,
      };

      let totalScore = 0;

      analysisData?.forEach((item) => {
        stats.byFunnelStage[item.funnel_stage] = (stats.byFunnelStage[item.funnel_stage] || 0) + 1;
        
        if (item.procedure_interest) {
          stats.byProcedure[item.procedure_interest] = (stats.byProcedure[item.procedure_interest] || 0) + 1;
        }
        
        if (item.objection_type) {
          stats.byObjection[item.objection_type] = (stats.byObjection[item.objection_type] || 0) + 1;
        }
        
        totalScore += item.reactivation_score || 0;
        
        if (item.reactivation_score >= 70) stats.hotLeads++;
        if (item.reactivation_score < 30) stats.coldLeads++;
      });

      stats.avgReactivationScore = stats.total > 0 ? Math.round(totalScore / stats.total) : 0;

      return new Response(JSON.stringify(stats), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "analyze_single" && conversationId) {
      // Analyze a single conversation
      const result = await analyzeConversation(supabase, conversationId, LOVABLE_API_KEY);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Default: analyze_all - analyze multiple conversations
    
    // Clear previous analyses if requested
    if (clearPrevious) {
      const { error: deleteError } = await supabase
        .from("lead_analysis")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000"); // Delete all rows
      
      if (deleteError) {
        console.error("Error clearing previous analyses:", deleteError);
      }
    }

    // Get conversations - filter by scenario if provided
    let conversationsToAnalyze: any[] = [];
    
    if (scenarioId) {
      // Fetch all conversations with messages to filter by scenario
      const { data: allConversations, error: convError } = await supabase
        .from("whatsapp_conversations")
        .select(`
          id, phone, profile_name, status, last_message_at, created_at,
          whatsapp_messages (content, direction, created_at)
        `)
        .order("last_message_at", { ascending: false });

      if (convError) throw convError;

      // Filter by scenario
      conversationsToAnalyze = (allConversations || []).filter((conv: any) => {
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
      }).slice(0, limit);
    } else {
      // Original behavior - get recent conversations
      const { data: conversations, error: convError } = await supabase
        .from("whatsapp_conversations")
        .select(`
          id, phone, profile_name, status, last_message_at, created_at,
          whatsapp_messages!inner (content, direction, created_at)
        `)
        .order("last_message_at", { ascending: false })
        .limit(limit);

      if (convError) throw convError;
      conversationsToAnalyze = conversations || [];
    }

    const results = [];
    let processed = 0;
    let errors = 0;

    for (const conv of conversationsToAnalyze) {
      try {
        const messages = (conv.whatsapp_messages || [])
          .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          .slice(-20); // Last 20 messages

        // Include all conversations, even with 1 message (first contact leads)

        const result = await analyzeConversationWithMessages(
          supabase, 
          conv.id, 
          conv, 
          messages,
          LOVABLE_API_KEY
        );
        
        if (result.success) {
          processed++;
          results.push(result);
        }
      } catch (e) {
        console.error(`Error analyzing conversation ${conv.id}:`, e);
        errors++;
      }
    }

    return new Response(
      JSON.stringify({
        message: `Análise concluída`,
        processed,
        errors,
        results: results.slice(0, 10), // Return first 10 for preview
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in angell-lead-intelligence:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function analyzeConversation(
  supabase: any,
  conversationId: string,
  apiKey: string
) {
  const { data: conv, error: convError } = await supabase
    .from("whatsapp_conversations")
    .select(`
      id, phone, profile_name, status, last_message_at, created_at,
      whatsapp_messages (content, direction, created_at)
    `)
    .eq("id", conversationId)
    .single();

  if (convError) throw convError;

  const messages = (conv.whatsapp_messages || [])
    .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-20);

  return analyzeConversationWithMessages(supabase, conversationId, conv, messages, apiKey);
}

async function analyzeConversationWithMessages(
  supabase: any,
  conversationId: string,
  conv: any,
  messages: any[],
  apiKey: string
) {
  // Calculate days inactive
  const lastMessageDate = conv.last_message_at ? new Date(conv.last_message_at) : new Date(conv.created_at);
  const daysInactive = Math.floor((Date.now() - lastMessageDate.getTime()) / (1000 * 60 * 60 * 24));
  
  // Determine last message direction
  const lastMsg = messages[messages.length - 1];
  const lastMessageDirection = lastMsg?.direction || "unknown";
  
  // Build conversation text for AI
  const conversationText = messages
    .map((m: any) => `[${m.direction === "inbound" ? "PACIENTE" : "CLÍNICA"}]: ${m.content}`)
    .join("\n");

  const userPrompt = `Analise esta conversa de WhatsApp e classifique o lead:

INFORMAÇÕES:
- Nome: ${conv.profile_name || "Desconhecido"}
- Telefone: ${conv.phone}
- Status atual: ${conv.status}
- Dias sem interação: ${daysInactive}
- Última mensagem foi: ${lastMessageDirection === "inbound" ? "do paciente" : "da clínica"}
- Total de mensagens: ${messages.length}

CONVERSA:
${conversationText}

Classifique este lead seguindo as instruções do sistema.`;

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
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI Gateway error: ${response.status} - ${errorText}`);
  }

  const aiResult = await response.json();
  const content = aiResult.choices?.[0]?.message?.content || "";
  
  // Parse JSON from AI response
  let analysis;
  try {
    // Try to extract JSON from the response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      analysis = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("No JSON found in response");
    }
  } catch (e) {
    console.error("Failed to parse AI response:", content);
    // Default fallback
    analysis = {
      funnel_stage: "primeiro_contato",
      procedure_interest: null,
      objection_type: "nenhuma",
      suggested_action: "Entrar em contato para entender interesse",
      analysis_summary: "Não foi possível analisar completamente esta conversa.",
    };
  }

  // Calculate reactivation score (0-100)
  let reactivationScore = 50; // Base score

  // Adjust by funnel stage
  const stageScores: Record<string, number> = {
    primeiro_contato: 30,
    interesse_demonstrado: 70,
    objecao_levantada: 60,
    agendamento_tentado: 85,
    perdido_concorrencia: 20,
    adiado: 55,
    inativo: 40,
  };
  reactivationScore = stageScores[analysis.funnel_stage] || 50;

  // Adjust by days inactive (more recent = higher score)
  if (daysInactive <= 3) reactivationScore += 15;
  else if (daysInactive <= 7) reactivationScore += 10;
  else if (daysInactive <= 14) reactivationScore += 5;
  else if (daysInactive > 30) reactivationScore -= 10;
  else if (daysInactive > 60) reactivationScore -= 20;

  // Adjust by last message direction (patient waiting = higher priority)
  if (lastMessageDirection === "inbound") {
    reactivationScore += 10;
  }

  // Adjust by message count (more engagement = higher score)
  if (messages.length > 10) reactivationScore += 10;
  else if (messages.length > 5) reactivationScore += 5;

  // Clamp score
  reactivationScore = Math.max(0, Math.min(100, reactivationScore));

  // Upsert to lead_analysis table
  const { error: upsertError } = await supabase
    .from("lead_analysis")
    .upsert({
      conversation_id: conversationId,
      funnel_stage: analysis.funnel_stage,
      procedure_interest: analysis.procedure_interest,
      objection_type: analysis.objection_type,
      reactivation_score: reactivationScore,
      days_inactive: daysInactive,
      message_count: messages.length,
      last_message_direction: lastMessageDirection,
      suggested_action: analysis.suggested_action,
      analysis_summary: analysis.analysis_summary,
      last_analyzed_at: new Date().toISOString(),
    }, {
      onConflict: "conversation_id",
    });

  if (upsertError) {
    console.error("Error upserting analysis:", upsertError);
    throw upsertError;
  }

  return {
    success: true,
    conversationId,
    analysis: {
      ...analysis,
      reactivation_score: reactivationScore,
      days_inactive: daysInactive,
      message_count: messages.length,
    },
  };
}
