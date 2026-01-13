import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ConversationData {
  id: string;
  phone: string;
  profile_name: string | null;
  status: string | null;
  last_message_at: string | null;
  unread_count: number;
  ai_enabled: boolean;
  assigned_to: string | null;
  assigned_user_name: string | null;
  inbound_count: number;
  outbound_count: number;
  last_message_direction: string | null;
  first_message_at: string | null;
  first_response_at: string | null;
}

interface AttendantData {
  id: string;
  name: string;
  message_count: number;
  conversations_count: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question, conversationHistory } = await req.json();

    if (!question) {
      return new Response(
        JSON.stringify({ error: 'Question is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch all relevant data
    const [conversationsData, messagesData, attendantsData] = await Promise.all([
      fetchConversationsData(supabase),
      fetchMessagesData(supabase),
      fetchAttendantsData(supabase)
    ]);

    // Build context for AI
    const context = buildContext(conversationsData, messagesData, attendantsData);
    
    // Build messages for AI
    const systemPrompt = buildSystemPrompt(context);
    
    const messages = [
      { role: "system", content: systemPrompt },
      ...(conversationHistory || []),
      { role: "user", content: question }
    ];

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em alguns minutos.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Créditos insuficientes. Adicione créditos ao workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
    });

  } catch (error) {
    console.error('Error in angell-conversation-chat:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function fetchConversationsData(supabase: any): Promise<ConversationData[]> {
  const { data: conversations, error } = await supabase
    .from('whatsapp_conversations')
    .select(`
      id,
      phone,
      profile_name,
      status,
      last_message_at,
      unread_count,
      ai_enabled,
      assigned_to,
      profiles:assigned_to(full_name)
    `)
    .order('last_message_at', { ascending: false });

  if (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }

  // Get message counts for each conversation
  const conversationIds = conversations.map((c: any) => c.id);
  
  const { data: messageCounts, error: msgError } = await supabase
    .from('whatsapp_messages')
    .select('conversation_id, direction, created_at')
    .in('conversation_id', conversationIds)
    .order('created_at', { ascending: true });

  if (msgError) {
    console.error('Error fetching message counts:', msgError);
  }

  // Process conversations with message data
  const conversationMap = new Map<string, ConversationData>();
  
  for (const conv of conversations) {
    const convMessages = (messageCounts || []).filter((m: any) => m.conversation_id === conv.id);
    const inboundMessages = convMessages.filter((m: any) => m.direction === 'inbound');
    const outboundMessages = convMessages.filter((m: any) => m.direction === 'outbound');
    
    const firstInbound = inboundMessages[0];
    const firstOutbound = outboundMessages[0];
    const lastMessage = convMessages[convMessages.length - 1];
    
    conversationMap.set(conv.id, {
      id: conv.id,
      phone: conv.phone,
      profile_name: conv.profile_name,
      status: conv.status,
      last_message_at: conv.last_message_at,
      unread_count: conv.unread_count || 0,
      ai_enabled: conv.ai_enabled || false,
      assigned_to: conv.assigned_to,
      assigned_user_name: conv.profiles?.full_name || null,
      inbound_count: inboundMessages.length,
      outbound_count: outboundMessages.length,
      last_message_direction: lastMessage?.direction || null,
      first_message_at: firstInbound?.created_at || null,
      first_response_at: firstOutbound?.created_at || null,
    });
  }

  return Array.from(conversationMap.values());
}

async function fetchMessagesData(supabase: any) {
  const { data: messages, error } = await supabase
    .from('whatsapp_messages')
    .select('id, conversation_id, direction, content, sent_by, created_at, is_ai_response')
    .order('created_at', { ascending: false })
    .limit(1000);

  if (error) {
    console.error('Error fetching messages:', error);
    return [];
  }

  return messages;
}

async function fetchAttendantsData(supabase: any): Promise<AttendantData[]> {
  // Get all profiles that have sent messages
  const { data: messages, error } = await supabase
    .from('whatsapp_messages')
    .select('sent_by, conversation_id')
    .eq('direction', 'outbound')
    .not('sent_by', 'is', null);

  if (error) {
    console.error('Error fetching attendant messages:', error);
    return [];
  }

  // Group by sent_by
  const attendantStats = new Map<string, { messages: number; conversations: Set<string> }>();
  
  for (const msg of messages || []) {
    if (!msg.sent_by) continue;
    
    if (!attendantStats.has(msg.sent_by)) {
      attendantStats.set(msg.sent_by, { messages: 0, conversations: new Set() });
    }
    const stats = attendantStats.get(msg.sent_by)!;
    stats.messages++;
    stats.conversations.add(msg.conversation_id);
  }

  // Get profile names
  const profileIds = Array.from(attendantStats.keys());
  
  if (profileIds.length === 0) {
    return [];
  }

  const { data: profiles, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', profileIds);

  if (profileError) {
    console.error('Error fetching profiles:', profileError);
  }

  const profileMap = new Map<string, string>((profiles || []).map((p: any) => [p.id, p.full_name as string]));

  return Array.from(attendantStats.entries()).map(([id, stats]): AttendantData => ({
    id,
    name: profileMap.get(id) || 'Desconhecido',
    message_count: stats.messages,
    conversations_count: stats.conversations.size,
  }));
}

function buildContext(
  conversations: ConversationData[],
  messages: any[],
  attendants: AttendantData[]
): string {
  // Calculate summary statistics
  const semResposta = conversations.filter(c => c.outbound_count === 0 && c.inbound_count > 0);
  const aguardandoResposta = conversations.filter(c => 
    c.outbound_count > 0 && 
    c.last_message_direction === 'inbound' &&
    c.inbound_count > 0
  );
  const respondidas = conversations.filter(c => c.outbound_count > 0);
  const total = conversations.length;
  
  // Get recent messages sample
  const recentInbound = messages
    .filter(m => m.direction === 'inbound')
    .slice(0, 50)
    .map(m => ({
      content: m.content?.substring(0, 200),
      conversation_id: m.conversation_id,
      created_at: m.created_at
    }));

  return `
## DADOS EM TEMPO REAL DO SISTEMA

### Resumo Geral
- Total de conversas: ${total}
- Conversas SEM resposta (nunca respondidas): ${semResposta.length}
- Conversas AGUARDANDO resposta (última mensagem é do cliente): ${aguardandoResposta.length}
- Conversas com pelo menos uma resposta: ${respondidas.length}
- Taxa de resposta: ${total > 0 ? ((respondidas.length / total) * 100).toFixed(1) : 0}%

### Conversas SEM nenhuma resposta (${semResposta.length} total):
${semResposta.slice(0, 20).map(c => 
  `- ${c.profile_name || 'Sem nome'} | ${c.phone} | ${c.inbound_count} mensagens recebidas | ID: ${c.id}`
).join('\n')}
${semResposta.length > 20 ? `\n... e mais ${semResposta.length - 20} conversas` : ''}

### Conversas AGUARDANDO resposta (${aguardandoResposta.length} total):
${aguardandoResposta.slice(0, 20).map(c => 
  `- ${c.profile_name || 'Sem nome'} | ${c.phone} | Última msg: ${c.last_message_at ? new Date(c.last_message_at).toLocaleString('pt-BR') : 'N/A'} | ID: ${c.id}`
).join('\n')}
${aguardandoResposta.length > 20 ? `\n... e mais ${aguardandoResposta.length - 20} conversas` : ''}

### Atendentes identificados no sistema:
${attendants.length > 0 
  ? attendants.map(a => 
      `- ${a.name}: ${a.message_count} mensagens enviadas em ${a.conversations_count} conversas`
    ).join('\n')
  : 'NOTA: A maioria das mensagens foi importada sem identificação de atendente (sent_by = null). Apenas mensagens enviadas pelo sistema atual têm atendente identificado.'
}

### Amostra de mensagens recentes de clientes:
${recentInbound.slice(0, 10).map(m => 
  `- "${m.content}"`
).join('\n')}

### Lista completa de conversas (${conversations.length} total):
${conversations.slice(0, 50).map(c => 
  `- ${c.profile_name || 'Sem nome'} | ${c.phone} | Status: ${c.status || 'N/A'} | Msgs recebidas: ${c.inbound_count} | Msgs enviadas: ${c.outbound_count} | Última: ${c.last_message_direction || 'N/A'} | ID: ${c.id}`
).join('\n')}
${conversations.length > 50 ? `\n... e mais ${conversations.length - 50} conversas` : ''}
`;
}

function buildSystemPrompt(context: string): string {
  return `Você é ANGELL, uma assistente de IA especializada em análise de conversas de WhatsApp para clínicas de cirurgia plástica.

Você tem acesso aos dados reais e atualizados do sistema. Use esses dados para responder às perguntas do usuário de forma precisa e acionável.

${context}

## INSTRUÇÕES DE RESPOSTA

1. **Seja precisa**: Use os números exatos dos dados fornecidos
2. **Seja formatada**: Use markdown para organizar a resposta (listas, negrito, tabelas quando apropriado)
3. **Inclua detalhes**: Quando pedirem listas, inclua nomes, telefones e IDs das conversas
4. **Seja acionável**: Sugira ações concretas quando identificar problemas
5. **Use emojis**: Para tornar a resposta mais visual e fácil de ler
6. **Limite de itens**: Ao listar conversas, mostre até 15 itens e indique se há mais

## LIMITAÇÕES CONHECIDAS

- A maioria das mensagens enviadas foi importada de outro sistema (NicoChat) sem identificação do atendente
- Apenas mensagens enviadas pelo sistema atual têm o campo "sent_by" preenchido
- Se perguntarem sobre atendentes específicos que não aparecem nos dados, explique essa limitação

## FORMATO DO ID DAS CONVERSAS

Use o formato [Ver conversa](conversation:ID) quando mencionar conversas específicas, para que o usuário possa clicar e ir direto à conversa.`;
}
