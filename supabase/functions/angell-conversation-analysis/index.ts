import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ConversationStats {
  semResposta: number;
  aguardandoResposta: number;
  respondidas: number;
  conversasVazias: number;
  totalConversas: number;
  taxaResposta: number;
  tempoMedioRespostaMinutos: number;
  porTempoResposta: {
    ate5min: number;
    ate30min: number;
    ate1h: number;
    ate24h: number;
    mais24h: number;
    nuncaRespondido: number;
  };
  conversasCriticas: Array<{
    id: string;
    profileName: string | null;
    phone: string;
    situacao: string;
    ultimaMsgCliente: string | null;
    totalMsgsCliente: number;
  }>;
}

type AnalysisType = 'abandono' | 'conversao' | 'tempo_resposta' | 'completa';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { analysisType = 'completa' } = await req.json() as { analysisType?: AnalysisType };
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY não configurada');
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Buscar estatísticas detalhadas das conversas
    const stats = await getConversationStats(supabase);
    
    // Buscar amostra de mensagens para análise de conteúdo
    const messageSamples = await getMessageSamples(supabase);
    
    // Montar prompt baseado no tipo de análise
    const systemPrompt = buildSystemPrompt(analysisType);
    const userPrompt = buildUserPrompt(stats, messageSamples, analysisType);
    
    // Chamar a IA com streaming
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: true,
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Limite de requisições excedido. Tente novamente em alguns minutos.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'Créditos de IA insuficientes.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await response.text();
      console.error('Erro na API de IA:', response.status, errorText);
      throw new Error(`Erro na API de IA: ${response.status}`);
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
    });

  } catch (error) {
    console.error('Erro na análise:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Erro desconhecido' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function getConversationStats(supabase: any): Promise<ConversationStats> {
  // Query para estatísticas gerais
  const { data: statsData, error: statsError } = await supabase.rpc('get_conversation_analysis_stats');
  
  if (statsError) {
    console.log('RPC não existe, usando query direta');
    // Fallback para query direta
    return await getConversationStatsDirectQuery(supabase);
  }
  
  return statsData;
}

async function getConversationStatsDirectQuery(supabase: any): Promise<ConversationStats> {
  // Buscar todas as conversas com suas estatísticas de mensagens
  const { data: conversations, error } = await supabase
    .from('whatsapp_conversations')
    .select(`
      id,
      profile_name,
      phone,
      status,
      created_at,
      whatsapp_messages (
        id,
        direction,
        created_at,
        content
      )
    `);

  if (error) throw error;

  let semResposta = 0;
  let aguardandoResposta = 0;
  let respondidas = 0;
  let conversasVazias = 0;
  let temposResposta: number[] = [];
  const porTempoResposta = {
    ate5min: 0,
    ate30min: 0,
    ate1h: 0,
    ate24h: 0,
    mais24h: 0,
    nuncaRespondido: 0,
  };
  const conversasCriticas: ConversationStats['conversasCriticas'] = [];

  for (const conv of conversations || []) {
    const messages = conv.whatsapp_messages || [];
    const inbound = messages.filter((m: any) => m.direction === 'inbound');
    const outbound = messages.filter((m: any) => m.direction === 'outbound');
    
    const msgsCliente = inbound.length;
    const msgsAtendente = outbound.length;

    if (msgsCliente === 0 && msgsAtendente === 0) {
      conversasVazias++;
      continue;
    }

    if (msgsAtendente === 0 && msgsCliente > 0) {
      semResposta++;
      porTempoResposta.nuncaRespondido++;
      conversasCriticas.push({
        id: conv.id,
        profileName: conv.profile_name,
        phone: conv.phone,
        situacao: 'Nunca respondido',
        ultimaMsgCliente: inbound[inbound.length - 1]?.created_at || null,
        totalMsgsCliente: msgsCliente,
      });
      continue;
    }

    // Calcular tempo de primeira resposta
    const primeiraIn = inbound.sort((a: any, b: any) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
    const primeiraOut = outbound.sort((a: any, b: any) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
    
    if (primeiraIn && primeiraOut) {
      const tempoRespostaMs = new Date(primeiraOut.created_at).getTime() - new Date(primeiraIn.created_at).getTime();
      const tempoRespostaMin = tempoRespostaMs / (1000 * 60);
      
      if (tempoRespostaMin > 0) {
        temposResposta.push(tempoRespostaMin);
        
        if (tempoRespostaMin <= 5) porTempoResposta.ate5min++;
        else if (tempoRespostaMin <= 30) porTempoResposta.ate30min++;
        else if (tempoRespostaMin <= 60) porTempoResposta.ate1h++;
        else if (tempoRespostaMin <= 1440) porTempoResposta.ate24h++;
        else porTempoResposta.mais24h++;
      }
    }

    // Verificar última mensagem
    const ultimaIn = inbound.sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    const ultimaOut = outbound.sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];

    if (ultimaIn && ultimaOut) {
      if (new Date(ultimaIn.created_at) > new Date(ultimaOut.created_at)) {
        aguardandoResposta++;
        conversasCriticas.push({
          id: conv.id,
          profileName: conv.profile_name,
          phone: conv.phone,
          situacao: 'Aguardando resposta',
          ultimaMsgCliente: ultimaIn.created_at,
          totalMsgsCliente: msgsCliente,
        });
      } else {
        respondidas++;
      }
    } else if (ultimaOut) {
      respondidas++;
    }
  }

  const totalConversas = (conversations || []).length;
  const taxaResposta = totalConversas > 0 ? ((respondidas + aguardandoResposta) / (totalConversas - conversasVazias)) * 100 : 0;
  const tempoMedioRespostaMinutos = temposResposta.length > 0 
    ? temposResposta.reduce((a, b) => a + b, 0) / temposResposta.length 
    : 0;

  return {
    semResposta,
    aguardandoResposta,
    respondidas,
    conversasVazias,
    totalConversas,
    taxaResposta: Math.round(taxaResposta * 10) / 10,
    tempoMedioRespostaMinutos: Math.round(tempoMedioRespostaMinutos * 10) / 10,
    porTempoResposta,
    conversasCriticas: conversasCriticas.slice(0, 20), // Limitar a 20 mais críticas
  };
}

async function getMessageSamples(supabase: any): Promise<string[]> {
  // Buscar amostra de primeiras mensagens dos clientes
  const { data, error } = await supabase
    .from('whatsapp_messages')
    .select('content')
    .eq('direction', 'inbound')
    .not('content', 'ilike', '%[Mídia]%')
    .gt('content', '')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('Erro ao buscar mensagens:', error);
    return [];
  }

  return (data || [])
    .map((m: any) => m.content)
    .filter((c: string) => c && c.length > 5 && c.length < 500);
}

function buildSystemPrompt(analysisType: AnalysisType): string {
  return `Você é ANGELL, uma IA especializada em análise de funil de vendas e conversão para clínicas de cirurgia plástica.

Sua função é analisar dados de conversas do WhatsApp e fornecer insights acionáveis para melhorar a taxa de conversão de leads em consultas e procedimentos.

DIRETRIZES:
- Seja direto e objetivo
- Forneça números específicos sempre que possível
- Priorize ações por impacto potencial
- Considere o contexto de uma clínica de cirurgia plástica
- Use emojis com moderação para destacar pontos importantes
- Estruture a resposta com títulos e bullet points
- Foque em soluções práticas que a secretária pode implementar

FORMATO DE RESPOSTA:
Use Markdown formatado com:
- Títulos com ## e ###
- Listas com - ou números
- **Negrito** para métricas importantes
- Seções claras e organizadas`;
}

function buildUserPrompt(stats: ConversationStats, messageSamples: string[], analysisType: AnalysisType): string {
  const baseData = `
## DADOS ATUAIS DAS CONVERSAS

### Resumo Geral
- **Total de conversas:** ${stats.totalConversas}
- **Conversas sem nenhuma resposta:** ${stats.semResposta} (${((stats.semResposta / stats.totalConversas) * 100).toFixed(1)}%)
- **Conversas aguardando resposta (cliente esperando):** ${stats.aguardandoResposta} (${((stats.aguardandoResposta / stats.totalConversas) * 100).toFixed(1)}%)
- **Conversas respondidas:** ${stats.respondidas}
- **Conversas vazias (sem mensagens):** ${stats.conversasVazias}
- **Taxa de resposta:** ${stats.taxaResposta}%
- **Tempo médio de primeira resposta:** ${stats.tempoMedioRespostaMinutos.toFixed(0)} minutos

### Distribuição por Tempo de Primeira Resposta
- Até 5 minutos: ${stats.porTempoResposta.ate5min} conversas
- 5-30 minutos: ${stats.porTempoResposta.ate30min} conversas
- 30-60 minutos: ${stats.porTempoResposta.ate1h} conversas
- 1-24 horas: ${stats.porTempoResposta.ate24h} conversas
- Mais de 24 horas: ${stats.porTempoResposta.mais24h} conversas
- Nunca respondido: ${stats.porTempoResposta.nuncaRespondido} conversas

### Conversas Críticas (amostra)
${stats.conversasCriticas.slice(0, 10).map(c => 
  `- ${c.profileName || 'Sem nome'} (${c.phone}): ${c.situacao} - ${c.totalMsgsCliente} msgs do cliente`
).join('\n')}

### Amostra de Primeiras Mensagens dos Clientes
${messageSamples.slice(0, 15).map(m => `- "${m.substring(0, 100)}${m.length > 100 ? '...' : ''}"`).join('\n')}
`;

  const promptsByType: Record<AnalysisType, string> = {
    abandono: `${baseData}

## ANÁLISE SOLICITADA: ABANDONO DE CONVERSAS

Por favor, analise:
1. **Quantificação do Problema**: Quantas conversas foram abandonadas e em que estágio?
2. **Padrões de Abandono**: Existe um padrão nos horários ou dias em que as conversas são abandonadas?
3. **Motivos Prováveis**: Com base nas mensagens, quais podem ser os motivos do abandono?
4. **Impacto Financeiro**: Estime o impacto em consultas/procedimentos perdidos
5. **Ações de Recuperação**: Liste 5 ações prioritárias para recuperar leads abandonados
6. **Mensagens de Reengajamento**: Sugira 3 modelos de mensagens para reengajar leads inativos`,

    conversao: `${baseData}

## ANÁLISE SOLICITADA: CONVERSÃO DE LEADS

Por favor, analise:
1. **Taxa de Conversão Atual**: Estime a taxa de conversão baseada nos dados
2. **Padrões de Sucesso**: O que as conversas respondidas rapidamente têm em comum?
3. **Gargalos do Funil**: Onde estão os principais pontos de perda?
4. **Oportunidades**: Identifique leads quentes que podem ser convertidos com uma ação rápida
5. **Melhores Práticas**: Liste 5 práticas que aumentariam a conversão
6. **Script de Atendimento**: Sugira um script otimizado para a primeira resposta`,

    tempo_resposta: `${baseData}

## ANÁLISE SOLICITADA: TEMPO DE RESPOSTA

Por favor, analise:
1. **Impacto do Tempo**: Como o tempo de resposta afeta a conversão?
2. **Horários Críticos**: Em quais horários as respostas mais demoram?
3. **Meta de Tempo**: Qual deveria ser o tempo máximo de resposta?
4. **Automação**: Onde a automação poderia ajudar?
5. **Escala de Atendimento**: Sugira uma escala otimizada para a secretária
6. **Respostas Automáticas**: Sugira mensagens automáticas para fora do horário`,

    completa: `${baseData}

## ANÁLISE COMPLETA SOLICITADA

Por favor, forneça uma análise executiva completa incluindo:

### 1. DIAGNÓSTICO GERAL
- Resumo da situação atual
- Principais problemas identificados
- Métricas que precisam melhorar

### 2. ANÁLISE DE ABANDONO
- Quantas conversas sem resposta e aguardando
- Impacto estimado em consultas perdidas

### 3. ANÁLISE DE CONVERSÃO
- Onde estão os maiores fechamentos
- Padrões das conversas bem-sucedidas

### 4. ANÁLISE DE TEMPO DE RESPOSTA
- Impacto do tempo na conversão
- Horários problemáticos

### 5. FALHAS IDENTIFICADAS
- Lista das principais falhas no funil de atendimento
- Priorização por impacto

### 6. PLANO DE AÇÃO (PRIORIZADO)
- Top 5 ações imediatas (esta semana)
- Top 5 ações de curto prazo (este mês)
- Melhorias estruturais (longo prazo)

### 7. SUGESTÕES DE MENSAGENS
- Template para primeira resposta
- Template para follow-up
- Template para reengajamento

### 8. MÉTRICAS PARA ACOMPANHAR
- KPIs que devem ser monitorados
- Metas sugeridas`
  };

  return promptsByType[analysisType];
}
