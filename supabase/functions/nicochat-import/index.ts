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
      
      if (response.ok) {
        const data = await response.json()
        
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

// Buscar subscribers com paginação específica (para batch)
async function fetchSubscribersBatch(apiKey: string, options: FetchOptions = {}, page: number, perPage: number): Promise<{ subscribers: NicoChatSubscriber[], total: number, hasMore: boolean }> {
  console.log(`[BATCH] Buscando página ${page} (${perPage} por página)...`)
  
  // Usar /team-bot-users para buscar TODOS os contatos do workspace
  const useTeamEndpoint = !options.agentId
  
  // Construir URL com parâmetros
  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage)
  })
  
  // Adicionar filtros opcionais
  if (options.agentId) params.append('agent_id', options.agentId)
  if (options.workspaceId) params.append('workspace_id', options.workspaceId)
  if (options.channel) params.append('channel', options.channel)
  if (options.status && VALID_STATUSES.includes(options.status.toLowerCase())) {
    params.append('status', options.status.toLowerCase())
  }
  
  const endpoint = useTeamEndpoint ? 'team-bot-users' : 'subscribers'
  const url = `https://app.nicochat.com.br/api/${endpoint}?${params.toString()}`
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    }
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Erro API NicoChat: ${response.status} - ${errorText}`)
  }

  const responseData: NicoChatApiResponse = await response.json()
  
  let subscribers: NicoChatSubscriber[] = []
  if (responseData.data && Array.isArray(responseData.data)) {
    subscribers = responseData.data
  } else if (Array.isArray(responseData)) {
    subscribers = responseData as unknown as NicoChatSubscriber[]
  }

  const total = responseData.meta?.total || 0
  const lastPage = responseData.meta?.last_page || 1
  const hasMore = page < lastPage

  console.log(`[BATCH] Página ${page}/${lastPage} - ${subscribers.length} contatos - Total: ${total}`)
  
  return { subscribers, total, hasMore }
}

// Buscar total de contatos
async function fetchTotalCount(apiKey: string, options: FetchOptions = {}): Promise<number> {
  console.log('[COUNT] Buscando total de contatos...')
  
  const useTeamEndpoint = !options.agentId
  const params = new URLSearchParams({ page: '1', per_page: '1' })
  
  if (options.agentId) params.append('agent_id', options.agentId)
  if (options.workspaceId) params.append('workspace_id', options.workspaceId)
  if (options.channel) params.append('channel', options.channel)
  if (options.status && VALID_STATUSES.includes(options.status.toLowerCase())) {
    params.append('status', options.status.toLowerCase())
  }
  
  const endpoint = useTeamEndpoint ? 'team-bot-users' : 'subscribers'
  const url = `https://app.nicochat.com.br/api/${endpoint}?${params.toString()}`
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'application/json'
    }
  })

  if (!response.ok) {
    throw new Error(`Erro ao contar contatos: ${response.status}`)
  }

  const data: NicoChatApiResponse = await response.json()
  const total = data.meta?.total || 0
  
  console.log(`[COUNT] Total encontrado: ${total}`)
  return total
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

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    const authHeader = req.headers.get('Authorization')
    
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[AUTH] Usuário autenticado:', user.email)

    const body = await req.json()
    const { action = 'import', options = {} } = body
    const { 
      updateExisting = false, 
      importMessages = false, // Desabilitado por padrão pois endpoint de mensagens não funciona
      agentId, 
      workspaceId, 
      channel, 
      status,
      batchPage = 1       // Número da página para processamento em lotes (API retorna 10 por página)
    } = options

    // Opções de filtro para a API NicoChat
    const fetchOptions: FetchOptions = {}
    if (agentId) fetchOptions.agentId = agentId
    if (workspaceId) fetchOptions.workspaceId = workspaceId
    if (channel) fetchOptions.channel = channel
    if (status) fetchOptions.status = status

    console.log('[OPTIONS] Configurações:', { action, updateExisting, importMessages, batchPage })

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
      const totalContacts = await fetchTotalCount(NICOCHAT_API_KEY, fetchOptions)
      return new Response(
        JSON.stringify({ success: true, totalContacts }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // === IMPORTAÇÃO EM LOTES ===
    // A API NicoChat retorna sempre 10 contatos por página, ignorando per_page
    const API_PAGE_SIZE = 10
    
    const results = {
      patients: { created: 0, updated: 0, errors: 0, skipped: 0 },
      leads: { created: 0, updated: 0, errors: 0, skipped: 0 },
      conversations: { created: 0, updated: 0, errors: 0 },
      messages: { created: 0, errors: 0 },
      totalContacts: 0,
      processedContacts: 0,
      skippedNoPhone: 0,
      batchPage: batchPage,
      hasMore: false,
      lastPage: 1
    }
    
    console.log(`[BATCH] Processando página ${batchPage}`)
    
    // Buscar subscribers da página atual (API retorna sempre 10 por página)
    const { subscribers, total, hasMore } = await fetchSubscribersBatch(
      NICOCHAT_API_KEY, 
      fetchOptions, 
      batchPage, 
      API_PAGE_SIZE
    )
    
    results.totalContacts = total
    results.hasMore = hasMore
    results.lastPage = Math.ceil(total / API_PAGE_SIZE)

    const startIndex = (batchPage - 1) * API_PAGE_SIZE + 1
    const endIndex = startIndex + subscribers.length - 1
    console.log(`[BATCH] Página ${batchPage}/${results.lastPage} - Processando ${subscribers.length} contatos (${startIndex}-${endIndex} de ${total})`)

    // Get first marketing column for new leads
    const { data: firstColumn } = await supabase
      .from('marketing_columns')
      .select('id')
      .order('position', { ascending: true })
      .limit(1)
      .single()

    for (let i = 0; i < subscribers.length; i++) {
      const subscriber = subscribers[i]
      const globalIndex = (batchPage - 1) * API_PAGE_SIZE + i + 1
      const progress = `[${globalIndex}/${total}]`
      
      try {
        // Usar user_ns como identificador único
        const subscriberId = subscriber.user_ns
        if (!subscriberId) {
          console.log(`${progress} [SKIP] Subscriber sem user_ns`)
          results.skippedNoPhone++
          continue
        }
        
        const externalId = `nicochat_${subscriberId}`
        
        // Extrair telefone corretamente
        let phone = subscriber.phone || subscriber.user_id || ''
        
        // Verificar user_fields se phone estiver vazio
        if (!phone && subscriber.user_fields) {
          const phoneField = subscriber.user_fields.find(f => 
            ['phone', 'telefone', 'whatsapp', 'celular'].includes(f.name.toLowerCase())
          )
          if (phoneField) phone = phoneField.value
        }
        
        // Limpar telefone - manter apenas números
        phone = phone.replace(/\D/g, '')
        
        if (!phone) {
          console.log(`${progress} [SKIP] Subscriber ${subscriberId} sem telefone válido`)
          results.skippedNoPhone++
          continue
        }

        // Extrair nome corretamente
        const subscriberName = subscriber.name || 
          `${subscriber.first_name || ''} ${subscriber.last_name || ''}`.trim() || 
          `Contato ${phone}`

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
            results.patients.errors++
          } else {
            patientId = newPatient.id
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
            results.leads.errors++
          } else {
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

              await supabase
                .from('marketing_cards')
                .insert({
                  column_id: firstColumn.id,
                  lead_id: newLead.id,
                  title: subscriberName,
                  position: (maxPosition?.position || 0) + 1,
                  priority: 'medium'
                })
            }
          }
        }

        // 3. Check/Create WhatsApp Conversation (sem importar mensagens)
        if (patientId) {
          const { data: existingConvo } = await supabase
            .from('whatsapp_conversations')
            .select('id')
            .eq('external_id', externalId)
            .maybeSingle()

          if (existingConvo) {
            if (updateExisting) {
              results.conversations.updated++
            }
          } else {
            const { error: convoError } = await supabase
              .from('whatsapp_conversations')
              .insert({
                external_id: externalId,
                phone: phone,
                patient_id: patientId,
                profile_name: subscriberName,
                status: 'novo',
                ai_enabled: false
              })

            if (convoError) {
              results.conversations.errors++
            } else {
              results.conversations.created++
            }
          }
        }

      } catch (subscriberError) {
        console.error(`${progress} [ERRO] Processar subscriber:`, subscriberError)
        results.patients.errors++
      }
    }

    const duration = Date.now() - startTime
    console.log(`[BATCH COMPLETO] ${results.processedContacts} processados em ${duration}ms`)
    console.log('[RESULTADOS]', JSON.stringify(results))

    return new Response(
      JSON.stringify({ 
        success: true, 
        results,
        duration
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    const duration = Date.now() - startTime
    console.error('=== ERRO NA IMPORTAÇÃO ===')
    console.error('[ERRO]', error)
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Erro desconhecido',
        duration
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
