import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `Você é um especialista em criar fluxos de mensagens para WhatsApp de uma clínica de cirurgia plástica. 
Seu objetivo é criar mensagens que pareçam escritas por uma pessoa real, com tom humano e natural.

Regras importantes:
1. Use linguagem informal mas profissional
2. Inclua pausas estratégicas entre mensagens (em segundos)
3. Varie o tamanho das mensagens - algumas curtas, outras mais detalhadas
4. Use emojis com moderação
5. Crie gatilhos emocionais sutis
6. Personalize com placeholders como {nome}, {procedimento}, etc
7. Para cada passo, indique:
   - tipo: "text", "image", "video", "delay"
   - conteúdo da mensagem
   - delay em segundos antes de enviar (para parecer digitação)
   - se deve simular digitação

Responda APENAS em JSON válido com o seguinte formato:
{
  "flow_name": "Nome sugerido do fluxo",
  "description": "Descrição curta",
  "steps": [
    {
      "type": "text",
      "content": "Mensagem aqui",
      "delay_seconds": 3,
      "typing_simulation": true
    },
    {
      "type": "delay",
      "delay_seconds": 5,
      "content": null
    },
    {
      "type": "image",
      "content": "Descrição da imagem sugerida",
      "delay_seconds": 2,
      "typing_simulation": false
    }
  ]
}`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, mediaDescriptions } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não está configurada");
    }

    let userMessage = `Crie um fluxo de mensagens para WhatsApp com o seguinte objetivo: ${prompt}`;
    
    if (mediaDescriptions && mediaDescriptions.length > 0) {
      userMessage += `\n\nO usuário já tem as seguintes mídias para incluir no fluxo:\n`;
      mediaDescriptions.forEach((media: { type: string; description: string }, index: number) => {
        userMessage += `${index + 1}. ${media.type}: ${media.description}\n`;
      });
      userMessage += `\nIncorpore essas mídias de forma estratégica no fluxo.`;
    }

    console.log("Gerando fluxo com IA...");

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
          { role: "user", content: userMessage }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns minutos." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos insuficientes. Por favor, adicione créditos à sua conta." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("Erro da API:", response.status, errorText);
      throw new Error("Erro ao gerar fluxo com IA");
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("Resposta vazia da IA");
    }

    // Parse JSON da resposta
    let flowData;
    try {
      // Remove possíveis marcadores de código
      const jsonStr = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      flowData = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Erro ao parsear JSON:", content);
      throw new Error("Formato de resposta inválido da IA");
    }

    return new Response(JSON.stringify(flowData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Erro na function generate-flow:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
