import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Interface corrigida baseada na resposta real da API NicoChat
interface NicoChatSubscriber {
  user_ns: string           // ID único do subscriber (ex: "f198387u468047565")
  user_id: string           // Telefone/ID do usuário
  name?: string
  first_name?: string
  last_name?: string
  phone?: string
  email?: string
  subscribed?: string
  last_interaction?: string
  status?: string
  channel?: string
  tags?: string[]
  labels?: string[]
  user_fields?: Array<{
    name: string
    value: string
  }>
}

interface NicoChatMessage {
  id: string
  content?: string
  type?: string
  direction?: string
  created_at?: string
  media_url?: string
}

interface NicoChatApiResponse {
  data?: NicoChatSubscriber[]
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
  links?: {
    first?: string
    last?: string
    next?: string | null
    prev?: string | null
  }
}

interface FetchOptions {
  agentId?: string;
  workspaceId?: string;
  channel?: string;
  status?: string;
}

// Valores conhecidos para status (baseado na API NicoChat)
const VALID_STATUSES = ['open', 'paused'];
// Canais conhecidos
const KNOWN_CHANNELS = ['waapi', 'whatsapp', 'messenger', 'instagram', 'telegram'];

// Função para listar bots/flows disponíveis
async function listBots(apiKey: string): Promise<any[]> {
  console.log('=== LISTANDO BOTS/FLOWS DISPONÍVEIS ===')
  
  const endpoints = [
    '/api/team-bot-users?page=1&per_page=1', // TODOS os usuários do workspace
    '/api/subscribers?page=1&per_page=1',     // Usuários do bot específico
    '/api/team-flows',     // Bots/flows do workspace
    '/api/team-info',      // Info do workspace
    '/api/me',             // Info da conta atual
    '/api/flow/agents',    // Agentes disponíveis
  ]
  
  const results: any[] = []
  
  for (const endpoint of endpoints) {
    try {
      const url = `https://app.nicochat.com.br${endpoint}`
      console.log(`[TENTATIVA] Testando endpoint: ${url}`)
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      })
      
      console.log(`[RESPOSTA] ${endpoint}: Status ${response.status}`)
      
      // Log todos os headers
      const headers: Record<string, string> = {}
      response.headers.forEach((value, key) => {
        headers[key] = value
      })
      console.log(`[HEADERS] ${endpoint}:`, JSON.stringify(headers))
      
      if (response.ok) {
        const data = await response.json()
        console.log(`[SUCESSO] ${endpoint}:`, JSON.stringify(data).substring(0, 1000))
        
        // Mostrar meta.total se existir para facilitar diagnóstico
        if (data.meta?.total) {
          console.log(`[TOTAL] ${endpoint}: ${data.meta.total} registros`)
        }
        
        results.push({ 
          endpoint: endpoint.split('?')[0], 
          status: response.status, 
          total: data.meta?.total || (Array.isArray(data.data) ? data.data.length : 'N/A'),
          data: data.meta || data
        })
      } else {
        const text = await response.text()
        console.log(`[ERRO] ${endpoint}: ${text.substring(0, 200)}`)
        results.push({ endpoint: endpoint.split('?')[0], status: response.status, error: text.substring(0, 200) })
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err)
      console.log(`[EXCEÇÃO] ${endpoint}:`, errorMsg)
      results.push({ endpoint, error: errorMsg })
    }
  }
  
  return results
}

async function fetchAllSubscribers(apiKey: string, options: FetchOptions = {}): Promise<NicoChatSubscriber[]> {
  const allSubscribers: NicoChatSubscriber[] = []
  let page = 1
  let hasMore = true
  const perPage = 100

  console.log('=== INICIANDO BUSCA DE SUBSCRIBERS ===')
  console.log('[FILTROS] Opções recebidas:', JSON.stringify(options))
  
  // Usar /team-bot-users para buscar TODOS os contatos do workspace
  // Em vez de /subscribers que só retorna contatos de um bot específico
  const useTeamEndpoint = !options.agentId // Se não tiver agentId, usar endpoint do team

  while (hasMore) {
    console.log(`[PAGINAÇÃO] Buscando página ${page}...`)
    
    // Construir URL com parâmetros opcionais
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage)
    })
    
    // Adicionar filtros opcionais se fornecidos e válidos
    if (options.agentId) {
      params.append('agent_id', options.agentId)
      console.log(`[FILTRO] Usando agent_id: ${options.agentId}`)
    }
    if (options.workspaceId) {
      params.append('workspace_id', options.workspaceId)
      console.log(`[FILTRO] Usando workspace_id: ${options.workspaceId}`)
    }
    if (options.channel) {
      params.append('channel', options.channel)
      console.log(`[FILTRO] Usando channel: ${options.channel}`)
    }
    // Validar status antes de enviar - API NicoChat só aceita valores específicos
    if (options.status && VALID_STATUSES.includes(options.status.toLowerCase())) {
      params.append('status', options.status.toLowerCase())
      console.log(`[FILTRO] Usando status: ${options.status}`)
    } else if (options.status) {
      console.log(`[AVISO] Status '${options.status}' ignorado - valores válidos: ${VALID_STATUSES.join(', ')}`)
    }
    
    // Escolher endpoint: /team-bot-users (todos do workspace) ou /subscribers (do bot específico)
    const endpoint = useTeamEndpoint ? 'team-bot-users' : 'subscribers'
    const url = `https://app.nicochat.com.br/api/${endpoint}?${params.toString()}`
    console.log(`[REQUEST] URL: ${url}`)
    
    // Na primeira página, comparar totais dos dois endpoints para diagnóstico
    if (page === 1) {
      console.log('[DEBUG] Verificando totais nos dois endpoints...')
      try {
        // Verificar /subscribers
        const subscribersResponse = await fetch(`https://app.nicochat.com.br/api/subscribers?page=1&per_page=1`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/json'
          }
        })
        if (subscribersResponse.ok) {
          const subscribersData = await subscribersResponse.json() as NicoChatApiResponse
          console.log(`[DEBUG] TOTAL em /subscribers: ${subscribersData.meta?.total || 'N/A'}`)
        }
        
        // Verificar /team-bot-users
        const teamResponse = await fetch(`https://app.nicochat.com.br/api/team-bot-users?page=1&per_page=1`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Accept': 'application/json'
          }
        })
        if (teamResponse.ok) {
          const teamData = await teamResponse.json() as NicoChatApiResponse
          console.log(`[DEBUG] TOTAL em /team-bot-users: ${teamData.meta?.total || 'N/A'}`)
        }
      } catch (e) {
        const errMsg = e instanceof Error ? e.message : String(e)
        console.log('[DEBUG] Erro ao comparar endpoints:', errMsg)
      }
    }
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    })

    console.log(`[RESPONSE] Status: ${response.status}`)
    
    // Log headers de resposta para debug
    const responseHeaders: Record<string, string> = {}
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value
    })
    console.log('[HEADERS RESPOSTA]', JSON.stringify(responseHeaders))

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[ERRO] API NicoChat retornou erro: ${errorText}`)
      throw new Error(`Erro API NicoChat: ${response.status} - ${errorText}`)
    }

    const responseData: NicoChatApiResponse = await response.json()
    
    // Log detalhado da estrutura da resposta
    console.log(`[DEBUG] Estrutura da resposta:`, JSON.stringify({
      hasData: !!responseData.data,
      isArray: Array.isArray(responseData.data),
      dataLength: responseData.data?.length,
      hasMeta: !!responseData.meta,
      metaCurrentPage: responseData.meta?.current_page,
      metaLastPage: responseData.meta?.last_page,
      metaTotal: responseData.meta?.total,
      hasLinks: !!responseData.links,
      hasNextLink: !!responseData.links?.next,
      responseKeys: Object.keys(responseData)
    }))

    // Extrair subscribers da resposta
    let subscribers: NicoChatSubscriber[] = []
    
    if (responseData.data && Array.isArray(responseData.data)) {
      subscribers = responseData.data
    } else if (Array.isArray(responseData)) {
      subscribers = responseData as unknown as NicoChatSubscriber[]
    }

    console.log(`[PÁGINA ${page}] Encontrados ${subscribers.length} subscribers`)
    
    // Log do primeiro subscriber para debug da estrutura real
    if (subscribers.length > 0 && page === 1) {
      console.log(`[DEBUG] Estrutura completa do 1º subscriber:`, JSON.stringify(subscribers[0], null, 2))
      console.log(`[DEBUG] Campos disponíveis:`, Object.keys(subscribers[0]))
    }

    allSubscribers.push(...subscribers)

    // Verificar paginação usando meta (estrutura Laravel padrão)
    if (responseData.meta) {
      const { current_page, last_page, total } = responseData.meta
      hasMore = current_page < last_page
      console.log(`[PAGINAÇÃO] Página ${current_page}/${last_page} - Total: ${total} - Continuar: ${hasMore}`)
    } else if (responseData.links?.next) {
      hasMore = true
      console.log(`[PAGINAÇÃO] links.next encontrado, continuando...`)
    } else if (subscribers.length >= perPage) {
      hasMore = true
      console.log(`[PAGINAÇÃO] Retornou ${subscribers.length} (máximo), tentando próxima página...`)
    } else {
      hasMore = false
      console.log(`[PAGINAÇÃO] Fim da paginação - retornou ${subscribers.length} < ${perPage}`)
    }

    page++

    // Limite de segurança
    if (page > 100) {
      console.warn('[AVISO] Limite de 100 páginas atingido, parando...')
      hasMore = false
    }

    // Delay para não sobrecarregar a API
    if (hasMore) {
      await new Promise(resolve => setTimeout(resolve, 200))
    }
  }

  console.log(`=== TOTAL DE SUBSCRIBERS ENCONTRADOS: ${allSubscribers.length} ===`)
  return allSubscribers
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  const startTime = Date.now()
  console.log('=== INICIANDO IMPORTAÇÃO NICOCHAT ===')
  console.log(`[TIMESTAMP] ${new Date().toISOString()}`)

  try {
    const NICOCHAT_API_KEY = Deno.env.get('NICOCHAT_API_KEY')
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    if (!NICOCHAT_API_KEY) {
      console.error('[ERRO] NICOCHAT_API_KEY não configurada')
      return new Response(
        JSON.stringify({ error: 'NICOCHAT_API_KEY não configurada' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[CONFIG] API Key configurada (primeiros 10 chars):', NICOCHAT_API_KEY.substring(0, 10) + '...')

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    const authHeader = req.headers.get('Authorization')
    
    if (!authHeader) {
      console.error('[ERRO] Header de autorização ausente')
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      console.error('[ERRO] Falha na autenticação:', authError?.message)
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[AUTH] Usuário autenticado:', user.email)

    const body = await req.json()
    const { action = 'import', options = {} } = body
    const { updateExisting = false, importMessages = true, agentId, workspaceId, channel, status } = options

    // Opções de filtro para a API NicoChat
    const fetchOptions: FetchOptions = {}
    if (agentId) fetchOptions.agentId = agentId
    if (workspaceId) fetchOptions.workspaceId = workspaceId
    if (channel) fetchOptions.channel = channel
    if (status) fetchOptions.status = status

    console.log('[OPTIONS] Configurações:', { action, updateExisting, importMessages, agentId, workspaceId, channel, status })

    // Modo de descoberta de endpoints disponíveis
    if (action === 'discover') {
      console.log('[DISCOVER] Descobrindo endpoints disponíveis...')
      const endpointResults = await listBots(NICOCHAT_API_KEY)
      return new Response(
        JSON.stringify({ success: true, endpoints: endpointResults }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Handle count-only action
    if (action === 'count') {
      console.log('[COUNT] Buscando total de subscribers...')
      const subscribers = await fetchAllSubscribers(NICOCHAT_API_KEY, fetchOptions)
      console.log(`[COUNT] Total encontrado: ${subscribers.length}`)
      return new Response(
        JSON.stringify({ success: true, totalContacts: subscribers.length }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const results = {
      patients: { created: 0, updated: 0, errors: 0, skipped: 0 },
      leads: { created: 0, updated: 0, errors: 0, skipped: 0 },
      conversations: { created: 0, updated: 0, errors: 0 },
      messages: { created: 0, errors: 0 },
      totalContacts: 0,
      processedContacts: 0,
      skippedNoPhone: 0
    }

    const subscribers = await fetchAllSubscribers(NICOCHAT_API_KEY, fetchOptions)
    results.totalContacts = subscribers.length

    console.log(`[PROCESSAMENTO] Iniciando processamento de ${subscribers.length} subscribers...`)

    // Get first marketing column for new leads
    const { data: firstColumn, error: columnError } = await supabase
      .from('marketing_columns')
      .select('id')
      .order('position', { ascending: true })
      .limit(1)
      .single()

    if (columnError) {
      console.warn('[AVISO] Erro ao buscar coluna de marketing:', columnError.message)
    } else {
      console.log('[CONFIG] Primeira coluna de marketing:', firstColumn?.id)
    }

    for (let i = 0; i < subscribers.length; i++) {
      const subscriber = subscribers[i]
      const progress = `[${i + 1}/${subscribers.length}]`
      const progressPercent = Math.round(((i + 1) / subscribers.length) * 100)
      
      // Log de progresso a cada 10 contatos
      if ((i + 1) % 10 === 0 || i === 0) {
        const elapsed = (Date.now() - startTime) / 1000
        const estimatedTotal = (elapsed / (i + 1)) * subscribers.length
        const remaining = estimatedTotal - elapsed
        console.log(`[PROGRESSO] ${progressPercent}% - ${i + 1}/${subscribers.length} - Tempo restante: ~${Math.round(remaining)}s`)
      }
      
      try {
        // CORREÇÃO: Usar user_ns como identificador único
        const subscriberId = subscriber.user_ns
        if (!subscriberId) {
          console.log(`${progress} [SKIP] Subscriber sem user_ns:`, JSON.stringify(subscriber))
          results.skippedNoPhone++
          continue
        }
        
        const externalId = `nicochat_${subscriberId}`
        
        // CORREÇÃO: Extrair telefone corretamente
        // user_id pode conter o telefone, ou phone diretamente
        let phone = subscriber.phone || subscriber.user_id || ''
        
        // Verificar user_fields se phone estiver vazio
        if (!phone && subscriber.user_fields) {
          const phoneField = subscriber.user_fields.find(f => 
            ['phone', 'telefone', 'whatsapp', 'celular'].includes(f.name.toLowerCase())
          )
          if (phoneField) {
            phone = phoneField.value
          }
        }
        
        // Limpar telefone - manter apenas números
        phone = phone.replace(/\D/g, '')
        
        if (!phone) {
          console.log(`${progress} [SKIP] Subscriber ${subscriberId} sem telefone válido`)
          results.skippedNoPhone++
          continue
        }

        // CORREÇÃO: Extrair nome corretamente
        const subscriberName = subscriber.name || 
          `${subscriber.first_name || ''} ${subscriber.last_name || ''}`.trim() || 
          `Contato ${phone}`

        console.log(`${progress} [PROCESSANDO] ${subscriberName} - Tel: ${phone} - ID: ${subscriberId}`)
        results.processedContacts++

        // 1. Check/Create Patient
        let patientId: string | null = null
        const { data: existingPatient } = await supabase
          .from('patients')
          .select('id, full_name')
          .eq('phone', phone)
          .maybeSingle()

        if (existingPatient) {
          patientId = existingPatient.id
          console.log(`${progress} [PACIENTE] Já existe: ${existingPatient.full_name}`)
          
          if (updateExisting) {
            const { error: updateError } = await supabase
              .from('patients')
              .update({
                full_name: subscriberName,
                email: subscriber.email || null,
                updated_at: new Date().toISOString()
              })
              .eq('id', patientId)
            
            if (updateError) {
              console.error(`${progress} [ERRO] Atualizar paciente:`, updateError.message)
              results.patients.errors++
            } else {
              results.patients.updated++
            }
          } else {
            results.patients.skipped++
          }
        } else {
          const { data: newPatient, error: patientError } = await supabase
            .from('patients')
            .insert({
              full_name: subscriberName,
              phone: phone,
              email: subscriber.email || null,
              status: 'lead',
              origin: 'nicochat'
            })
            .select('id')
            .single()

          if (patientError) {
            console.error(`${progress} [ERRO] Criar paciente:`, patientError.message)
            results.patients.errors++
          } else {
            patientId = newPatient.id
            console.log(`${progress} [PACIENTE] Criado: ${newPatient.id}`)
            results.patients.created++
          }
        }

        // 2. Check/Create Marketing Lead
        const { data: existingLead } = await supabase
          .from('marketing_leads')
          .select('id')
          .eq('external_id', externalId)
          .maybeSingle()

        if (existingLead) {
          console.log(`${progress} [LEAD] Já existe: ${existingLead.id}`)
          if (updateExisting) {
            await supabase
              .from('marketing_leads')
              .update({
                patient_id: patientId,
                updated_at: new Date().toISOString()
              })
              .eq('id', existingLead.id)
            results.leads.updated++
          } else {
            results.leads.skipped++
          }
        } else {
          const { data: newLead, error: leadError } = await supabase
            .from('marketing_leads')
            .insert({
              external_id: externalId,
              import_source: 'nicochat',
              patient_id: patientId,
              source: 'nicochat',
              status: 'novo',
              first_contact_at: subscriber.subscribed || new Date().toISOString()
            })
            .select('id')
            .single()

          if (leadError) {
            console.error(`${progress} [ERRO] Criar lead:`, leadError.message)
            results.leads.errors++
          } else {
            console.log(`${progress} [LEAD] Criado: ${newLead.id}`)
            results.leads.created++

            // Create marketing card for the lead
            if (firstColumn) {
              const { data: maxPosition } = await supabase
                .from('marketing_cards')
                .select('position')
                .eq('column_id', firstColumn.id)
                .order('position', { ascending: false })
                .limit(1)
                .maybeSingle()

              const { error: cardError } = await supabase
                .from('marketing_cards')
                .insert({
                  column_id: firstColumn.id,
                  lead_id: newLead.id,
                  title: subscriberName,
                  position: (maxPosition?.position || 0) + 1,
                  priority: 'medium'
                })

              if (cardError) {
                console.error(`${progress} [ERRO] Criar card:`, cardError.message)
              }
            }
          }
        }

        // 3. Check/Create WhatsApp Conversation
        if (importMessages && patientId) {
          const { data: existingConvo } = await supabase
            .from('whatsapp_conversations')
            .select('id')
            .eq('external_id', externalId)
            .maybeSingle()

          let conversationId: string | null = null

          if (existingConvo) {
            conversationId = existingConvo.id
            if (updateExisting) {
              results.conversations.updated++
            }
          } else {
            const { data: newConvo, error: convoError } = await supabase
              .from('whatsapp_conversations')
              .insert({
                external_id: externalId,
                phone: phone,
                patient_id: patientId,
                profile_name: subscriberName,
                status: 'novo',
                ai_enabled: false
              })
              .select('id')
              .single()

            if (convoError) {
              console.error(`${progress} [ERRO] Criar conversa:`, convoError.message)
              results.conversations.errors++
            } else {
              conversationId = newConvo.id
              console.log(`${progress} [CONVERSA] Criada: ${conversationId}`)
              results.conversations.created++
            }
          }

          // 4. Import Messages - CORREÇÃO: usar user_ns no endpoint
          if (conversationId) {
            try {
              console.log(`${progress} [MENSAGENS] Buscando mensagens do subscriber ${subscriberId}...`)
              
              const messagesResponse = await fetch(
                `https://app.nicochat.com.br/api/subscriber/${subscriberId}/chat-messages`,
                {
                  method: 'GET',
                  headers: {
                    'Authorization': `Bearer ${NICOCHAT_API_KEY}`,
                    'Accept': 'application/json'
                  }
                }
              )

              if (messagesResponse.ok) {
                const messagesData = await messagesResponse.json()
                const messages: NicoChatMessage[] = messagesData.data || messagesData.messages || messagesData || []
                
                console.log(`${progress} [MENSAGENS] Encontradas ${messages.length} mensagens`)

                let messagesImported = 0
                for (const msg of messages) {
                  const waMessageId = `nicochat_msg_${msg.id}`
                  
                  const { data: existingMsg } = await supabase
                    .from('whatsapp_messages')
                    .select('id')
                    .eq('wa_message_id', waMessageId)
                    .maybeSingle()

                  if (!existingMsg) {
                    const { error: msgError } = await supabase
                      .from('whatsapp_messages')
                      .insert({
                        conversation_id: conversationId,
                        wa_message_id: waMessageId,
                        content: msg.content || '[Mensagem sem conteúdo]',
                        direction: msg.direction === 'outgoing' || msg.direction === 'out' ? 'outgoing' : 'incoming',
                        message_type: msg.type || 'text',
                        media_url: msg.media_url || null,
                        created_at: msg.created_at || new Date().toISOString(),
                        status: 'delivered'
                      })

                    if (msgError) {
                      results.messages.errors++
                    } else {
                      messagesImported++
                      results.messages.created++
                    }
                  }
                }
                
                if (messagesImported > 0) {
                  console.log(`${progress} [MENSAGENS] ${messagesImported} mensagens importadas`)
                }
              } else {
                const errorStatus = messagesResponse.status
                console.log(`${progress} [MENSAGENS] Erro ao buscar: HTTP ${errorStatus}`)
              }
            } catch (msgFetchError) {
              console.error(`${progress} [ERRO] Buscar mensagens:`, msgFetchError)
            }
          }
        }

        // Log parcial a cada 50 contatos
        if ((i + 1) % 50 === 0) {
          console.log(`[PARCIAL ${i + 1}/${subscribers.length}]`, JSON.stringify(results))
        }

      } catch (subscriberError) {
        console.error(`${progress} [ERRO] Processar subscriber:`, subscriberError)
        results.patients.errors++
      }
    }

    const duration = (Date.now() - startTime) / 1000
    console.log('=== IMPORTAÇÃO CONCLUÍDA ===')
    console.log(`[DURAÇÃO] ${duration.toFixed(2)} segundos`)
    console.log('[RESULTADOS FINAIS]', JSON.stringify(results, null, 2))

    return new Response(
      JSON.stringify({ 
        success: true, 
        results,
        duration: `${duration.toFixed(2)}s`
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    const duration = (Date.now() - startTime) / 1000
    console.error('=== ERRO NA IMPORTAÇÃO ===')
    console.error('[ERRO]', error)
    console.error(`[DURAÇÃO] ${duration.toFixed(2)} segundos`)
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        duration: `${duration.toFixed(2)}s`
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
