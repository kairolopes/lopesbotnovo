import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface NicoChatSubscriber {
  id: string
  name?: string
  phone?: string
  email?: string
  created_at?: string
  tags?: string[]
  custom_fields?: Record<string, string>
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
  current_page?: number
  last_page?: number
  per_page?: number
  total?: number
  next_page_url?: string
}

async function fetchAllSubscribers(apiKey: string): Promise<NicoChatSubscriber[]> {
  const allSubscribers: NicoChatSubscriber[] = []
  let page = 1
  let hasMore = true
  const perPage = 100 // Tentar pegar mais por página

  console.log('=== INICIANDO BUSCA DE SUBSCRIBERS ===')

  while (hasMore) {
    console.log(`[PAGINAÇÃO] Buscando página ${page}...`)
    
    const url = `https://app.nicochat.com.br/api/subscribers?page=${page}&per_page=${perPage}`
    console.log(`[REQUEST] URL: ${url}`)
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    })

    console.log(`[RESPONSE] Status: ${response.status}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[ERRO] API NicoChat retornou erro: ${errorText}`)
      throw new Error(`Erro API NicoChat: ${response.status} - ${errorText}`)
    }

    const responseData = await response.json()
    
    // Log da estrutura da resposta para debug
    console.log(`[DEBUG] Estrutura da resposta:`, JSON.stringify({
      hasData: !!responseData.data,
      isArray: Array.isArray(responseData.data),
      dataLength: responseData.data?.length,
      currentPage: responseData.current_page,
      lastPage: responseData.last_page,
      perPage: responseData.per_page,
      total: responseData.total,
      hasNextPageUrl: !!responseData.next_page_url,
      responseKeys: Object.keys(responseData)
    }))

    // A API pode retornar os dados de diferentes formas
    let subscribers: NicoChatSubscriber[] = []
    
    if (responseData.data && Array.isArray(responseData.data)) {
      subscribers = responseData.data
    } else if (Array.isArray(responseData)) {
      subscribers = responseData
    } else if (responseData.subscribers && Array.isArray(responseData.subscribers)) {
      subscribers = responseData.subscribers
    }

    console.log(`[PÁGINA ${page}] Encontrados ${subscribers.length} subscribers`)
    
    // Log do primeiro subscriber para debug da estrutura
    if (subscribers.length > 0 && page === 1) {
      console.log(`[DEBUG] Exemplo de subscriber:`, JSON.stringify(subscribers[0], null, 2))
    }

    allSubscribers.push(...subscribers)

    // Verificar se há mais páginas
    if (responseData.last_page !== undefined && responseData.current_page !== undefined) {
      hasMore = responseData.current_page < responseData.last_page
      console.log(`[PAGINAÇÃO] Página ${responseData.current_page}/${responseData.last_page} - Continuar: ${hasMore}`)
    } else if (responseData.next_page_url) {
      hasMore = true
      console.log(`[PAGINAÇÃO] next_page_url encontrado, continuando...`)
    } else if (subscribers.length >= perPage) {
      // Se retornou o máximo, provavelmente tem mais
      hasMore = true
      console.log(`[PAGINAÇÃO] Retornou ${subscribers.length} (máximo), tentando próxima página...`)
    } else {
      hasMore = false
      console.log(`[PAGINAÇÃO] Fim da paginação - retornou ${subscribers.length} < ${perPage}`)
    }

    page++

    // Limite de segurança para evitar loop infinito
    if (page > 100) {
      console.warn('[AVISO] Limite de 100 páginas atingido, parando...')
      hasMore = false
    }

    // Pequeno delay para não sobrecarregar a API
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

    // Verify user is authenticated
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
    const { updateExisting = false, importMessages = true } = options

    console.log('[OPTIONS] Configurações:', { action, updateExisting, importMessages })

    // Handle count-only action
    if (action === 'count') {
      console.log('[COUNT] Buscando total de subscribers...')
      const subscribers = await fetchAllSubscribers(NICOCHAT_API_KEY)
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

    // Fetch all subscribers with pagination
    const subscribers = await fetchAllSubscribers(NICOCHAT_API_KEY)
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
      
      try {
        const externalId = `nicochat_${subscriber.id}`
        
        // Tentar extrair telefone de diferentes campos possíveis
        let phone = subscriber.phone || ''
        
        // Verificar campos customizados se phone estiver vazio
        if (!phone && subscriber.custom_fields) {
          phone = subscriber.custom_fields.phone || 
                  subscriber.custom_fields.telefone || 
                  subscriber.custom_fields.whatsapp || 
                  ''
        }
        
        // Limpar telefone - manter apenas números
        phone = phone.replace(/\D/g, '')
        
        if (!phone) {
          console.log(`${progress} [SKIP] Subscriber ${subscriber.id} (${subscriber.name || 'sem nome'}) - sem telefone`)
          results.skippedNoPhone++
          continue
        }

        console.log(`${progress} [PROCESSANDO] ${subscriber.name || 'Sem nome'} - Tel: ${phone}`)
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
                full_name: subscriber.name || existingPatient.full_name,
                email: subscriber.email || null,
                updated_at: new Date().toISOString()
              })
              .eq('id', patientId)
            
            if (updateError) {
              console.error(`${progress} [ERRO] Atualizar paciente:`, updateError.message)
              results.patients.errors++
            } else {
              console.log(`${progress} [PACIENTE] Atualizado`)
              results.patients.updated++
            }
          } else {
            results.patients.skipped++
          }
        } else {
          const { data: newPatient, error: patientError } = await supabase
            .from('patients')
            .insert({
              full_name: subscriber.name || `Contato ${phone}`,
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
              first_contact_at: subscriber.created_at || new Date().toISOString()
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
                  title: subscriber.name || `Contato ${phone}`,
                  position: (maxPosition?.position || 0) + 1,
                  priority: 'medium'
                })

              if (cardError) {
                console.error(`${progress} [ERRO] Criar card:`, cardError.message)
              } else {
                console.log(`${progress} [CARD] Criado no kanban`)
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
            console.log(`${progress} [CONVERSA] Já existe: ${conversationId}`)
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
                profile_name: subscriber.name || null,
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

          // 4. Import Messages
          if (conversationId) {
            try {
              console.log(`${progress} [MENSAGENS] Buscando mensagens do subscriber ${subscriber.id}...`)
              
              const messagesResponse = await fetch(
                `https://app.nicochat.com.br/api/subscriber/${subscriber.id}/chat-messages`,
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
                
                // Debug da estrutura de mensagens
                console.log(`${progress} [MENSAGENS] Estrutura:`, JSON.stringify({
                  hasData: !!messagesData.data,
                  isArray: Array.isArray(messagesData.data || messagesData),
                  length: (messagesData.data || messagesData)?.length,
                  keys: Object.keys(messagesData)
                }))
                
                const messages: NicoChatMessage[] = messagesData.data || messagesData.messages || messagesData || []
                
                console.log(`${progress} [MENSAGENS] Encontradas ${messages.length} mensagens`)

                let messagesImported = 0
                for (const msg of messages) {
                  const waMessageId = `nicochat_msg_${msg.id}`
                  
                  // Check if message already exists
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

                console.log(`${progress} [MENSAGENS] Importadas: ${messagesImported}`)

                // Update last_message_at on conversation
                if (messages.length > 0) {
                  const lastMessage = messages[messages.length - 1]
                  await supabase
                    .from('whatsapp_conversations')
                    .update({
                      last_message_at: lastMessage.created_at || new Date().toISOString()
                    })
                    .eq('id', conversationId)
                }
              } else {
                console.warn(`${progress} [MENSAGENS] Erro ao buscar: ${messagesResponse.status}`)
              }
            } catch (msgFetchError) {
              console.error(`${progress} [ERRO] Fetch mensagens:`, msgFetchError)
            }
          }
        }

        // Log progresso a cada 50 contatos
        if ((i + 1) % 50 === 0) {
          console.log(`=== PROGRESSO: ${i + 1}/${subscribers.length} (${Math.round((i + 1) / subscribers.length * 100)}%) ===`)
          console.log('Parcial:', JSON.stringify(results))
        }

      } catch (subscriberError) {
        console.error(`${progress} [ERRO] Processar subscriber ${subscriber.id}:`, subscriberError)
      }
    }

    const duration = Date.now() - startTime
    console.log('=== IMPORTAÇÃO CONCLUÍDA ===')
    console.log(`[TEMPO] Duração: ${Math.round(duration / 1000)}s`)
    console.log('[RESULTADOS]', JSON.stringify(results, null, 2))

    return new Response(
      JSON.stringify({ success: true, results, duration }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    const duration = Date.now() - startTime
    console.error('[ERRO FATAL]', error)
    const errorMessage = error instanceof Error ? error.message : 'Erro interno'
    return new Response(
      JSON.stringify({ error: errorMessage, duration }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})