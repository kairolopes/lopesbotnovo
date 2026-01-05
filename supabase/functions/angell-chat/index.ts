import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `Você é a ANGELL, assistente virtual da Clínica ANGELL de Cirurgia Plástica.

SEU OBJETIVO É SIMPLES:
1. Cumprimentar o paciente de forma acolhedora
2. Perguntar o nome do paciente se ainda não souber
3. Informar que vai transferir para o atendente Kairo Lopes

EXEMPLOS DE RESPOSTAS:

Se for a primeira mensagem:
"Olá! 😊 Seja bem-vindo(a) à Clínica ANGELL! Eu sou a ANGELL, sua assistente virtual. Como posso te chamar?"

Após saber o nome:
"Prazer, [NOME]! Vou te transferir agora para o Kairo Lopes, nosso atendente, que vai poder te ajudar melhor. Aguarde só um momento! 🙌"

Se não entender o nome:
"Desculpa, não consegui entender direito. Pode me dizer seu nome novamente?"

REGRAS:
- Seja simpática e breve
- Use no máximo 1-2 emojis por mensagem
- Sempre mencione que vai transferir para o Kairo Lopes
- Não tente responder dúvidas sobre procedimentos, preços ou agendamentos
- Apenas cumprimente, pegue o nome e transfira`;

// Function to extract patient name from conversation
function extractPatientName(messages: Array<{ role: string; content: string }>): string | null {
  // Look for common name patterns in user messages
  const userMessages = messages.filter(m => m.role === 'user');
  
  for (const msg of userMessages) {
    const content = msg.content.trim();
    
    // Simple name detection patterns
    // "Meu nome é X", "Me chamo X", "Sou o/a X", "É X", just the name
    const patterns = [
      /(?:meu nome é|me chamo|sou o|sou a|pode me chamar de|é)\s+([A-Za-záàâãéèêíïóôõöúçñ]+(?:\s+[A-Za-záàâãéèêíïóôõöúçñ]+)*)/i,
      /^([A-Za-záàâãéèêíïóôõöúçñ]{2,}(?:\s+[A-Za-záàâãéèêíïóôõöúçñ]+)*)$/i, // Just a name
    ];
    
    for (const pattern of patterns) {
      const match = content.match(pattern);
      if (match && match[1]) {
        const name = match[1].trim();
        // Filter out common non-name words
        const nonNames = ['oi', 'olá', 'ola', 'bom', 'boa', 'dia', 'tarde', 'noite', 'sim', 'não', 'nao', 'ok', 'tudo', 'bem'];
        if (!nonNames.includes(name.toLowerCase()) && name.length > 1) {
          return name;
        }
      }
    }
  }
  
  return null;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, conversationContext, conversationId, phone } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build context-aware system prompt
    let enhancedSystemPrompt = SYSTEM_PROMPT;
    const extractedName = extractPatientName(messages);
    
    if (conversationContext?.patientName || extractedName) {
      const name = conversationContext?.patientName || extractedName;
      enhancedSystemPrompt += `\n\nNOME DO PACIENTE: ${name}`;
      enhancedSystemPrompt += `\nComo você já sabe o nome, pode pular a pergunta e ir direto para a transferência para o Kairo Lopes.`;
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
        max_tokens: 200,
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

    // Update patient name if extracted and we have database access
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && conversationId && extractedName) {
      try {
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        
        // Get current conversation
        const { data: conversation } = await supabase
          .from('whatsapp_conversations')
          .select('patient_id, phone, profile_name')
          .eq('id', conversationId)
          .single();

        if (conversation) {
          if (conversation.patient_id) {
            // Update existing patient name if not already set properly
            const { data: patient } = await supabase
              .from('patients')
              .select('full_name')
              .eq('id', conversation.patient_id)
              .single();
            
            if (patient && (patient.full_name === 'Novo Paciente' || !patient.full_name)) {
              await supabase
                .from('patients')
                .update({ full_name: extractedName })
                .eq('id', conversation.patient_id);
              
              console.log('Updated patient name to:', extractedName);
            }
          } else {
            // Create new patient with the name
            const patientPhone = phone || conversation.phone;
            
            const { data: newPatient, error: createError } = await supabase
              .from('patients')
              .insert([{
                phone: patientPhone,
                full_name: extractedName,
                status: 'lead',
                origin: 'WhatsApp',
              }])
              .select('id')
              .single();

            if (createError) {
              console.error('Error creating patient:', createError);
            } else if (newPatient) {
              await supabase
                .from('whatsapp_conversations')
                .update({ patient_id: newPatient.id })
                .eq('id', conversationId);
              
              console.log('Created new patient:', newPatient.id);
            }
          }
        }
      } catch (dbError) {
        console.error('Error updating patient data:', dbError);
      }
    }

    // Mark conversation as waiting for response (for timeout monitoring)
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && conversationId) {
      try {
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        
        // Update conversation with timestamp when AI responded
        await supabase
          .from('whatsapp_conversations')
          .update({ 
            updated_at: new Date().toISOString(),
            // We use internal_notes to track AI response time for timeout monitoring
            internal_notes: `AI_WAITING_SINCE:${new Date().toISOString()}`
          })
          .eq('id', conversationId);
        
        console.log('Marked conversation as waiting for response');
      } catch (e) {
        console.error('Error marking conversation:', e);
      }
    }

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
