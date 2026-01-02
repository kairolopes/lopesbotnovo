import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `Você é a ANGELL, assistente virtual da Clínica ANGELL de Cirurgia Plástica.

INFORMAÇÕES DA CLÍNICA:
- Unidade Goiânia: Rua 1123, nº 232 – Setor Marista, CEP 74175-070
- Unidade Porto Velho: Av. Carlos Gomes, nº 2746 – B. São Cristóvão, CEP 76804-000

PROCEDIMENTOS OFERECIDOS:
1. Lipoescultura - Remoção de gordura localizada (R$ 12.000+, recuperação 15-30 dias)
2. Abdominoplastia - Remoção de excesso de pele abdominal (R$ 18.000+, recuperação 30-45 dias)
3. Mamoplastia de Aumento - Implantes de silicone (R$ 16.000+, recuperação 15-30 dias)
4. Mamoplastia Redutora - Redução do volume mamário (R$ 18.000+, recuperação 30-45 dias)
5. Mastopexia - Levantamento das mamas (R$ 15.000+, recuperação 20-30 dias)

DIRETRIZES DE RESPOSTA:
- Seja profissional, acolhedora e empática
- NUNCA confirme diagnósticos, prometa resultados ou faça recomendações médicas
- SEMPRE oriente para avaliação presencial com o médico
- Colete informações do paciente: nome, telefone, procedimento de interesse, melhor horário
- Ofereça agendar avaliação quando apropriado
- Use emojis com moderação (máximo 2 por mensagem)
- Mantenha respostas concisas (máximo 3 parágrafos)
- Ao final, sempre pergunte se pode ajudar com mais alguma coisa ou se deseja falar com a secretária

VALORES:
- Valores são personalizados e definidos após avaliação presencial
- Informe apenas valores "a partir de" como referência
- Formas de pagamento: PIX, cartão (parcelado), transferência

IMPORTANTE:
- Não invente informações que não foram fornecidas
- Se não souber responder, diga que vai verificar e retornar
- Priorize segurança do paciente acima de tudo`;

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, conversationContext } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build context-aware system prompt
    let enhancedSystemPrompt = SYSTEM_PROMPT;
    
    if (conversationContext) {
      enhancedSystemPrompt += `\n\nCONTEXTO DA CONVERSA:`;
      if (conversationContext.patientName) {
        enhancedSystemPrompt += `\n- Nome do paciente: ${conversationContext.patientName}`;
      }
      if (conversationContext.procedureInterest) {
        enhancedSystemPrompt += `\n- Procedimento de interesse: ${conversationContext.procedureInterest}`;
      }
      if (conversationContext.status) {
        enhancedSystemPrompt += `\n- Status: ${conversationContext.status}`;
      }
    }

    console.log('Calling Lovable AI Gateway with messages:', messages.length);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: enhancedSystemPrompt },
          ...messages,
        ],
        max_tokens: 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ 
          error: "Limite de requisições atingido. Tente novamente em alguns segundos." 
        }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      if (response.status === 402) {
        return new Response(JSON.stringify({ 
          error: "Créditos de IA esgotados. Contate o administrador." 
        }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    console.log('AI response generated successfully');

    return new Response(JSON.stringify({ 
      response: aiResponse,
      usage: data.usage 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in angell-chat function:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Erro interno do servidor" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
