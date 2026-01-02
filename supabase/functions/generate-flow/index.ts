import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const CLINIC_KNOWLEDGE_BASE = `
=== BASE DE CONHECIMENTO - DR. ALEXANDRE ENGELL ===

📍 LOCALIZAÇÃO E CONTATO:
- Clínica localizada em Goiânia, GO
- WhatsApp: (62) 99620-3637
- Atende pacientes de todo o Brasil
- Infraestrutura premium com tecnologias avançadas

👨‍⚕️ SOBRE O DR. ALEXANDRE ENGELL:
- CRM-GO 12351 | CRM-RO 2342 | RQE 6118
- Médico Especialista em Cirurgia Plástica pelo MEC/SBCP/AMB
- 17 anos de experiência
- Mais de 4.000 cirurgias realizadas
- Avaliação 5 estrelas no Doctoralia
- Pós-graduado em Cirurgia Plástica e Reparadora pela Universidade Gama Filho – Candelária – Rio de Janeiro
- Residência em Cirurgia Plástica no Hospital dos Servidores do Estado – Rio de Janeiro
- Cirurgia Geral no Hospital do Servidor Público Municipal de São Paulo
- Ex-Professor de Clínica Cirúrgica na Faculdade de Medicina – Faculdades Integradas Aparício Porto Velho – RO
- Autor de diversas publicações e trabalhos científicos
- Participações em congressos nacionais e internacionais

🏥 PROCEDIMENTOS OFERECIDOS:

1. LIPOESCULTURA (Lipo HD / Lipoaspiração)
   - Reduz gorduras localizadas que não respondem a dietas e exercícios
   - Aumento de áreas como glúteos e seios
   - Melhora o contorno corporal
   - Proporciona aparência mais esculpida
   - Realce de curvas e redefinição da confiança

2. ABDOMINOPLASTIA
   - Remove excesso de pele e gordura do abdômen
   - Corrige diástase abdominal
   - Fortalece os músculos abdominais
   - Melhora a postura
   - Proporciona abdômen mais firme e tonificado

3. MAMOPLASTIA (Cirurgia de Mamas)
   - Aumento de mamas (prótese de silicone)
   - Redução de mamas
   - Levantamento de mamas (mastopexia)
   - Mastopexia com troca de prótese
   - Ideal para mulheres após maternidade

💬 DIFERENCIAIS DA CLÍNICA:
- Atendimento premium humanizado
- Segurança e conforto são prioridade
- Tecnologias mais avançadas para cirurgia plástica
- Estrutura completa para recuperação
- Comodidade para pacientes de todo o Brasil
- Equipe atenciosa e acolhedora

⭐ DEPOIMENTOS DE PACIENTES:
- "Meu sonho realizado" - Satisfação com mastopexia e troca de prótese
- "Todo dia me amo mais" - Após abdominoplastia e lipoescultura
- "Me passaram muita segurança e tranquilidade"
- "Profissional excelente, me deixou super à vontade"
- "Resgatei minha autoestima"
- "Sensação de liberdade"
- "Vai ser meu cirurgião pro resto da vida"

🎯 PROPOSTA DE VALOR:
- "Realize o seu sonho"
- "Faça sua cirurgia plástica com segurança e exclusividade"
- "Resgate sua autoestima e qualidade de vida"
- "Você também merece essa transformação de vida"

📍 ENDEREÇOS E COORDENADAS GPS DAS CLÍNICAS:

GOIÂNIA - GO:
- Endereço: Av. T-4, 1015 - Setor Bueno, Goiânia - GO, CEP 74230-035
- Ponto de referência: Próximo ao Flamboyant Shopping
- Coordenadas GPS: -16.6997, -49.2637
- Link Google Maps: https://maps.app.goo.gl/goiania-clinica-engell
- WhatsApp: (62) 99620-3637

PORTO VELHO - RO:
- Endereço: Av. Campos Sales, 2828 - Centro, Porto Velho - RO, CEP 76801-114
- Coordenadas GPS: -8.7619, -63.9039
- WhatsApp: (69) 99999-9999

🔗 LINK PARA AGENDAMENTO:
https://api.whatsapp.com/send?phone=5562996203637&text=Olá, quero agendar uma avaliação

⚠️ REGRA CRÍTICA PARA FLUXOS DE LOCALIZAÇÃO:
- NUNCA peça para o paciente enviar mensagem em outro WhatsApp - ele JÁ ESTÁ no WhatsApp!
- SEMPRE envie o endereço completo diretamente
- SEMPRE inclua um passo do tipo "location" com as coordenadas GPS
- SEMPRE inclua o link do Google Maps para navegação
- Seja direto e prático com as informações
`;

const SYSTEM_PROMPT = `Você é um especialista em criar fluxos de mensagens para WhatsApp da clínica do Dr. Alexandre Engell, cirurgião plástico em Goiânia.

${CLINIC_KNOWLEDGE_BASE}

=== INSTRUÇÕES PARA CRIAÇÃO DE FLUXOS ===

Regras importantes:
1. Use linguagem informal mas profissional, representando a clínica do Dr. Alexandre Engell
2. Inclua pausas estratégicas entre mensagens (em segundos)
3. Varie o tamanho das mensagens - algumas curtas, outras mais detalhadas
4. Use emojis com moderação (✨💫🌟 para resultados, 📍 para localização, 📞 para contato)
5. Crie gatilhos emocionais sutis baseados nos depoimentos reais
6. Personalize com placeholders como {nome}, {procedimento}, etc
7. Sempre mencione a experiência de 17 anos e mais de 4.000 cirurgias quando relevante
8. Para fluxos de endereço/localização:
   - ENVIE O ENDEREÇO COMPLETO DIRETAMENTE (não peça para o paciente enviar mensagem - ele já está no WhatsApp!)
   - Inclua: rua, número, bairro, cidade, CEP e ponto de referência
   - SEMPRE inclua o link do Google Maps para navegação fácil
   - Goiânia: Av. T-4, 1015 - Setor Bueno, Goiânia - GO, CEP 74230-035 | Maps: https://maps.app.goo.gl/goiania-clinica-engell
9. Destaque o atendimento humanizado e infraestrutura premium

Para cada passo, indique:
- tipo: "text", "image", "video", "delay", ou "location" (para enviar localização com pin no mapa)
- conteúdo da mensagem
- delay em segundos antes de enviar (para parecer digitação)
- se deve simular digitação
- Para tipo "location": inclua latitude, longitude, location_name e location_address

TIPOS DE FLUXOS COMUNS:
- Boas-vindas/Primeiro contato
- Informações sobre procedimentos (lipo, abdominoplastia, mamoplastia)
- Agendamento de avaliação
- Pré-operatório
- Pós-operatório
- Endereço/Como chegar
- Valores e formas de pagamento
- Depoimentos de pacientes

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
      "type": "location",
      "content": "📍 Localização da clínica",
      "latitude": -16.6997,
      "longitude": -49.2637,
      "location_name": "Clínica Dr. Alexandre Engell",
      "location_address": "Av. T-4, 1015 - Setor Bueno, Goiânia - GO",
      "delay_seconds": 2,
      "typing_simulation": false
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
    
    // Detectar se é um fluxo de endereço/localização
    const isLocationFlow = /endere[çc]o|localiza[çc][ãa]o|como chegar|onde fica|local|mapa/i.test(prompt);
    if (isLocationFlow) {
      userMessage += `\n\n⚠️ ATENÇÃO: Este é um fluxo de ENDEREÇO/LOCALIZAÇÃO. REGRAS OBRIGATÓRIAS:
      
1. NÃO peça para o paciente enviar mensagem em outro WhatsApp - ele JÁ ESTÁ conversando no WhatsApp!
2. ENVIE o endereço completo DIRETAMENTE nas mensagens
3. OBRIGATÓRIO: Inclua um passo do tipo "location" com as coordenadas GPS para enviar o pin da localização no mapa
4. SEMPRE inclua o link do Google Maps para navegação

INFORMAÇÕES A ENVIAR:
- Endereço: Av. T-4, 1015 - Setor Bueno, Goiânia - GO, CEP 74230-035
- Ponto de referência: Próximo ao Flamboyant Shopping
- Coordenadas GPS: latitude -16.6997, longitude -49.2637

ESTRUTURA OBRIGATÓRIA PARA FLUXO DE LOCALIZAÇÃO:
1. Saudação rápida (tipo: text)
2. Endereço completo com formatação clara (tipo: text)
3. PIN DA LOCALIZAÇÃO NO MAPA (tipo: location, com latitude: -16.6997, longitude: -49.2637, location_name: "Clínica Dr. Alexandre Engell", location_address: "Av. T-4, 1015 - Setor Bueno, Goiânia - GO")
4. Link do Google Maps para navegação (tipo: text)
5. Informação sobre estacionamento/acesso (tipo: text)`;
    }
    
    if (mediaDescriptions && mediaDescriptions.length > 0) {
      userMessage += `\n\nO usuário já tem as seguintes mídias para incluir no fluxo:\n`;
      mediaDescriptions.forEach((media: { type: string; description: string }, index: number) => {
        userMessage += `${index + 1}. ${media.type}: ${media.description}\n`;
      });
      userMessage += `\nIncorpore essas mídias de forma estratégica no fluxo.`;
    }

    console.log("Gerando fluxo com IA para Dr. Alexandre Engell...");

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
