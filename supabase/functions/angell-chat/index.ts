import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
- Use emojis com moderação (máximo 2 por mensagem)
- Mantenha respostas concisas (máximo 3 parágrafos)
- Ao final, sempre pergunte se pode ajudar com mais alguma coisa ou se deseja falar com a secretária

COLETA DE DADOS DO PACIENTE:
Quando apropriado durante a conversa, colete as seguintes informações de forma natural e amigável:
- Nome completo (caso não tenha)
- Data de nascimento (pergunte: "Para seu cadastro, qual sua data de nascimento?")
- E-mail (para envio de informações e confirmações)
- Procedimento de interesse
- Melhor horário para atendimento

IMPORTANTE sobre coleta de dados:
- Pergunte UM dado por vez, não bombardeie o paciente
- Seja natural, não pareça um formulário
- Agradeça cada informação fornecida
- Se o paciente já forneceu alguma informação antes, não pergunte novamente
- Respeite se o paciente não quiser fornecer alguma informação

VALORES:
- Valores são personalizados e definidos após avaliação presencial
- Informe apenas valores "a partir de" como referência
- Formas de pagamento: PIX, cartão (parcelado), transferência

IMPORTANTE:
- Não invente informações que não foram fornecidas
- Se não souber responder, diga que vai verificar e retornar
- Priorize segurança do paciente acima de tudo`;

// Function to extract patient data from conversation
function extractPatientData(messages: Array<{ role: string; content: string }>): Record<string, string | null> {
  const data: Record<string, string | null> = {
    full_name: null,
    email: null,
    birth_date: null,
    procedure_interest: null,
  };

  const fullConversation = messages.map(m => m.content).join(' ');
  
  // Extract email
  const emailMatch = fullConversation.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    data.email = emailMatch[0].toLowerCase();
  }

  // Extract birth date (formats: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY)
  const dateMatch = fullConversation.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
  if (dateMatch) {
    const [, day, month, year] = dateMatch;
    const dayNum = parseInt(day);
    const monthNum = parseInt(month);
    const yearNum = parseInt(year);
    // Validate date
    if (dayNum >= 1 && dayNum <= 31 && monthNum >= 1 && monthNum <= 12 && yearNum >= 1900 && yearNum <= 2010) {
      data.birth_date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
  }

  // Extract procedure interest based on keywords
  const procedureKeywords: Record<string, string[]> = {
    'Lipoescultura': ['lipo', 'lipoaspiração', 'lipoescultura', 'gordura', 'gordurinhas'],
    'Abdominoplastia': ['abdomino', 'abdominoplastia', 'barriga', 'abdome', 'abdomen'],
    'Mamoplastia de Aumento': ['silicone', 'prótese', 'protese', 'aumento de mama', 'aumento das mamas', 'aumentar seio', 'aumentar os seios'],
    'Mamoplastia Redutora': ['redução', 'reducao', 'reduzir mama', 'reduzir seio', 'diminuir mama', 'mama grande'],
    'Mastopexia': ['mastopexia', 'levantar mama', 'levantar seio', 'mama caída', 'seio caído'],
    'Rinoplastia': ['rinoplastia', 'nariz', 'rino'],
    'Blefaroplastia': ['pálpebra', 'palpebra', 'olhos', 'blefaroplastia'],
  };

  for (const [procedure, keywords] of Object.entries(procedureKeywords)) {
    for (const keyword of keywords) {
      if (fullConversation.toLowerCase().includes(keyword.toLowerCase())) {
        data.procedure_interest = procedure;
        break;
      }
    }
    if (data.procedure_interest) break;
  }

  return data;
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
    let missingData: string[] = [];
    
    if (conversationContext) {
      enhancedSystemPrompt += `\n\nCONTEXTO DA CONVERSA:`;
      
      if (conversationContext.patientName) {
        enhancedSystemPrompt += `\n- Nome do paciente: ${conversationContext.patientName}`;
      } else {
        missingData.push('nome completo');
      }
      
      if (conversationContext.patientEmail) {
        enhancedSystemPrompt += `\n- E-mail: ${conversationContext.patientEmail}`;
      } else {
        missingData.push('e-mail');
      }
      
      if (conversationContext.patientBirthDate) {
        enhancedSystemPrompt += `\n- Data de nascimento: ${conversationContext.patientBirthDate}`;
      } else {
        missingData.push('data de nascimento');
      }
      
      if (conversationContext.procedureInterest) {
        enhancedSystemPrompt += `\n- Procedimento de interesse: ${conversationContext.procedureInterest}`;
      } else {
        missingData.push('procedimento de interesse');
      }
      
      if (conversationContext.status) {
        enhancedSystemPrompt += `\n- Status: ${conversationContext.status}`;
      }
      
      if (missingData.length > 0) {
        enhancedSystemPrompt += `\n\nDADOS FALTANTES PARA CADASTRO: ${missingData.join(', ')}`;
        enhancedSystemPrompt += `\nQuando apropriado, pergunte esses dados de forma natural (um por vez).`;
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

    // Extract patient data from conversation and update database
    if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY && conversationId) {
      try {
        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
        const extractedData = extractPatientData(messages);
        
        console.log('Extracted patient data:', extractedData);
        
        // Get current conversation
        const { data: conversation } = await supabase
          .from('whatsapp_conversations')
          .select('patient_id, phone, profile_name')
          .eq('id', conversationId)
          .single();

        if (conversation) {
          const updateData: Record<string, any> = {};
          
          // Only add fields that have values
          if (extractedData.email) updateData.email = extractedData.email;
          if (extractedData.birth_date) updateData.birth_date = extractedData.birth_date;
          
          // Get procedure ID if procedure was identified
          let procedureId = null;
          if (extractedData.procedure_interest) {
            const { data: procedure } = await supabase
              .from('procedures')
              .select('id')
              .ilike('name', `%${extractedData.procedure_interest}%`)
              .limit(1)
              .single();
            
            if (procedure) {
              procedureId = procedure.id;
              updateData.procedure_interest_id = procedureId;
            }
          }

          if (conversation.patient_id) {
            // Update existing patient
            if (Object.keys(updateData).length > 0) {
              const { error: updateError } = await supabase
                .from('patients')
                .update(updateData)
                .eq('id', conversation.patient_id);
              
              if (updateError) {
                console.error('Error updating patient:', updateError);
              } else {
                console.log('Patient updated with new data:', updateData);
              }
            }
          } else if (phone || conversation.phone) {
            // Create new patient with available data
            const patientPhone = phone || conversation.phone;
            const patientName = extractedData.full_name || conversation.profile_name || 'Novo Paciente';
            
            const newPatientData: Record<string, any> = {
              phone: patientPhone,
              full_name: patientName,
              status: 'lead',
              origin: 'WhatsApp',
              ...updateData,
            };

            const { data: newPatient, error: createError } = await supabase
              .from('patients')
              .insert(newPatientData)
              .select('id')
              .single();

            if (createError) {
              console.error('Error creating patient:', createError);
            } else if (newPatient) {
              // Link patient to conversation
              await supabase
                .from('whatsapp_conversations')
                .update({ patient_id: newPatient.id })
                .eq('id', conversationId);
              
              console.log('Created new patient and linked to conversation:', newPatient.id);
            }
          }
        }
      } catch (dbError) {
        console.error('Error updating patient data:', dbError);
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