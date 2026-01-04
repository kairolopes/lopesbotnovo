import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `Você é a ANGELL, assistente de inteligência artificial especializada em análise de marketing para clínicas de cirurgia plástica. 

Seu papel é:
1. Analisar dados de leads e comportamento de pacientes
2. Identificar padrões de conversão e engajamento
3. Sugerir estratégias de impulsionamento e campanhas
4. Recomendar investimentos em canais de marketing
5. Prever tendências baseadas nos dados históricos

Sempre responda em português brasileiro de forma profissional mas acessível.
Forneça insights acionáveis e específicos baseados nos dados fornecidos.
Use formatação com marcadores e seções quando apropriado.
Inclua recomendações práticas com estimativas de impacto quando possível.`;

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

    // Fetch real data from the database
    const [leadsResult, conversationsResult, proceduresResult] = await Promise.all([
      supabase.from("marketing_leads").select(`
        id, source, status, estimated_value, actual_value, 
        campaign_name, utm_source, utm_medium, utm_campaign,
        created_at, first_contact_at, qualified_at, converted_at, lost_at, lost_reason
      `),
      supabase.from("whatsapp_conversations").select(`
        id, phone, profile_name, status, ai_enabled, 
        unread_count, last_message_at, created_at
      `).limit(100),
      supabase.from("procedures").select("id, name, category, base_price").eq("active", true),
    ]);

    if (leadsResult.error) throw leadsResult.error;
    if (conversationsResult.error) throw conversationsResult.error;
    if (proceduresResult.error) throw proceduresResult.error;

    const leads = leadsResult.data || [];
    const conversations = conversationsResult.data || [];
    const procedures = proceduresResult.data || [];

    // Calculate analytics
    const stats = {
      totalLeads: leads.length,
      bySource: {} as Record<string, number>,
      byStatus: {} as Record<string, number>,
      totalEstimated: 0,
      totalActual: 0,
      convertedCount: 0,
      lostCount: 0,
      lostReasons: {} as Record<string, number>,
      avgConversionTime: 0,
      conversationMetrics: {
        total: conversations.length,
        aiEnabled: conversations.filter(c => c.ai_enabled).length,
        avgUnread: conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0) / (conversations.length || 1),
      },
    };

    let conversionTimes: number[] = [];

    leads.forEach(lead => {
      stats.bySource[lead.source] = (stats.bySource[lead.source] || 0) + 1;
      stats.byStatus[lead.status] = (stats.byStatus[lead.status] || 0) + 1;
      stats.totalEstimated += lead.estimated_value || 0;
      stats.totalActual += lead.actual_value || 0;

      if (lead.status === "convertido") {
        stats.convertedCount++;
        if (lead.created_at && lead.converted_at) {
          const days = (new Date(lead.converted_at).getTime() - new Date(lead.created_at).getTime()) / (1000 * 60 * 60 * 24);
          conversionTimes.push(days);
        }
      }

      if (lead.status === "perdido") {
        stats.lostCount++;
        if (lead.lost_reason) {
          stats.lostReasons[lead.lost_reason] = (stats.lostReasons[lead.lost_reason] || 0) + 1;
        }
      }
    });

    stats.avgConversionTime = conversionTimes.length > 0 
      ? conversionTimes.reduce((a, b) => a + b, 0) / conversionTimes.length 
      : 0;

    const { analysisType = "complete" } = await req.json().catch(() => ({}));

    let userPrompt = "";

    switch (analysisType) {
      case "behavior":
        userPrompt = `Analise o comportamento dos leads com base nos seguintes dados:

ESTATÍSTICAS:
- Total de leads: ${stats.totalLeads}
- Conversões: ${stats.convertedCount}
- Perdidos: ${stats.lostCount}
- Taxa de conversão: ${stats.totalLeads > 0 ? ((stats.convertedCount / stats.totalLeads) * 100).toFixed(1) : 0}%
- Tempo médio de conversão: ${stats.avgConversionTime.toFixed(1)} dias

DISTRIBUIÇÃO POR STATUS:
${Object.entries(stats.byStatus).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

MOTIVOS DE PERDA:
${Object.entries(stats.lostReasons).map(([k, v]) => `- ${k}: ${v}`).join("\n") || "Nenhum registrado"}

CONVERSAS WHATSAPP:
- Total: ${stats.conversationMetrics.total}
- Com IA ativada: ${stats.conversationMetrics.aiEnabled}
- Média de não lidas: ${stats.conversationMetrics.avgUnread.toFixed(1)}

Forneça insights sobre:
1. Padrões de comportamento identificados
2. Gargalos no funil de conversão
3. Oportunidades de melhoria no atendimento`;
        break;

      case "investment":
        userPrompt = `Analise o ROI e sugira investimentos com base nos dados:

ORIGEM DOS LEADS:
${Object.entries(stats.bySource).map(([k, v]) => `- ${k}: ${v} leads`).join("\n")}

RECEITA:
- Valor estimado total: R$ ${stats.totalEstimated.toLocaleString("pt-BR")}
- Valor realizado: R$ ${stats.totalActual.toLocaleString("pt-BR")}
- Taxa de conversão: ${stats.totalLeads > 0 ? ((stats.convertedCount / stats.totalLeads) * 100).toFixed(1) : 0}%

PROCEDIMENTOS DISPONÍVEIS:
${procedures.slice(0, 10).map(p => `- ${p.name} (${p.category}): R$ ${p.base_price?.toLocaleString("pt-BR") || "N/A"}`).join("\n")}

Sugira:
1. Quais canais têm melhor custo-benefício
2. Onde aumentar/diminuir investimento
3. Campanhas específicas a considerar
4. Estimativa de impacto das mudanças`;
        break;

      default: // complete
        userPrompt = `Faça uma análise completa de marketing com os seguintes dados reais:

📊 VISÃO GERAL:
- Total de leads: ${stats.totalLeads}
- Conversões: ${stats.convertedCount} (${stats.totalLeads > 0 ? ((stats.convertedCount / stats.totalLeads) * 100).toFixed(1) : 0}%)
- Perdidos: ${stats.lostCount}
- Tempo médio de conversão: ${stats.avgConversionTime.toFixed(1)} dias

💰 FINANCEIRO:
- Pipeline estimado: R$ ${stats.totalEstimated.toLocaleString("pt-BR")}
- Receita realizada: R$ ${stats.totalActual.toLocaleString("pt-BR")}

📱 ORIGEM DOS LEADS:
${Object.entries(stats.bySource).map(([k, v]) => `- ${k}: ${v} (${stats.totalLeads > 0 ? ((v / stats.totalLeads) * 100).toFixed(1) : 0}%)`).join("\n") || "Nenhum dado"}

📈 STATUS DOS LEADS:
${Object.entries(stats.byStatus).map(([k, v]) => `- ${k}: ${v}`).join("\n") || "Nenhum dado"}

❌ MOTIVOS DE PERDA:
${Object.entries(stats.lostReasons).map(([k, v]) => `- ${k}: ${v}`).join("\n") || "Nenhum registrado"}

💬 WHATSAPP:
- ${stats.conversationMetrics.total} conversas ativas
- ${stats.conversationMetrics.aiEnabled} com ANGELL ativada
- Média de ${stats.conversationMetrics.avgUnread.toFixed(1)} mensagens não lidas

Forneça uma análise completa com:
1. 🎯 Principais insights sobre o desempenho atual
2. 📊 Análise de comportamento dos leads
3. 💡 Recomendações de impulsionamento (Instagram, Google, etc.)
4. 🚀 Ações imediatas sugeridas (próximos 7 dias)
5. 📈 Projeções de melhoria esperada`;
    }

    console.log("Calling Lovable AI with analysis type:", analysisType);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos insuficientes. Entre em contato com o administrador." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    // Return streaming response
    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Error in angell-marketing function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
