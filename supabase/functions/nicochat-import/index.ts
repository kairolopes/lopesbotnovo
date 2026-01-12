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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const NICOCHAT_API_KEY = Deno.env.get('NICOCHAT_API_KEY')
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    if (!NICOCHAT_API_KEY) {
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

    // Verify user is authenticated
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Usuário não autenticado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { action = 'import', options = {} } = await req.json()
    const { updateExisting = false, importMessages = true } = options

    const results = {
      patients: { created: 0, updated: 0, errors: 0 },
      leads: { created: 0, updated: 0, errors: 0 },
      conversations: { created: 0, updated: 0, errors: 0 },
      messages: { created: 0, errors: 0 },
      totalContacts: 0
    }

    // Fetch all subscribers from NicoChat
    console.log('Fetching subscribers from NicoChat...')
    const subscribersResponse = await fetch('https://app.nicochat.com.br/api/subscribers', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${NICOCHAT_API_KEY}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    })

    if (!subscribersResponse.ok) {
      const errorText = await subscribersResponse.text()
      console.error('NicoChat API error:', errorText)
      return new Response(
        JSON.stringify({ error: `Erro ao conectar com NicoChat: ${subscribersResponse.status}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const subscribersData = await subscribersResponse.json()
    const subscribers: NicoChatSubscriber[] = subscribersData.data || subscribersData || []
    results.totalContacts = subscribers.length

    console.log(`Found ${subscribers.length} subscribers`)

    for (const subscriber of subscribers) {
      try {
        const externalId = `nicochat_${subscriber.id}`
        const phone = subscriber.phone?.replace(/\D/g, '') || ''
        
        if (!phone) {
          console.log(`Skipping subscriber ${subscriber.id} - no phone`)
          continue
        }

        // 1. Check/Create Patient
        let patientId: string | null = null
        const { data: existingPatient } = await supabase
          .from('patients')
          .select('id')
          .eq('phone', phone)
          .maybeSingle()

        if (existingPatient) {
          patientId = existingPatient.id
          if (updateExisting) {
            await supabase
              .from('patients')
              .update({
                full_name: subscriber.name || existingPatient.id,
                email: subscriber.email || null,
                updated_at: new Date().toISOString()
              })
              .eq('id', patientId)
            results.patients.updated++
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
            console.error('Error creating patient:', patientError)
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
          }
        } else {
          // Get first marketing column for new leads
          const { data: firstColumn } = await supabase
            .from('marketing_columns')
            .select('id')
            .order('position', { ascending: true })
            .limit(1)
            .single()

          const { error: leadError } = await supabase
            .from('marketing_leads')
            .insert({
              external_id: externalId,
              import_source: 'nicochat',
              patient_id: patientId,
              source: 'nicochat',
              status: 'novo',
              first_contact_at: subscriber.created_at || new Date().toISOString()
            })

          if (leadError) {
            console.error('Error creating lead:', leadError)
            results.leads.errors++
          } else {
            results.leads.created++

            // Create marketing card for the lead
            if (firstColumn) {
              const { data: newLead } = await supabase
                .from('marketing_leads')
                .select('id')
                .eq('external_id', externalId)
                .single()

              if (newLead) {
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
                    title: subscriber.name || `Contato ${phone}`,
                    position: (maxPosition?.position || 0) + 1,
                    priority: 'medium'
                  })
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
                profile_name: subscriber.name || null,
                status: 'novo',
                ai_enabled: false
              })
              .select('id')
              .single()

            if (convoError) {
              console.error('Error creating conversation:', convoError)
              results.conversations.errors++
            } else {
              conversationId = newConvo.id
              results.conversations.created++
            }
          }

          // 4. Import Messages
          if (conversationId) {
            try {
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
                const messages: NicoChatMessage[] = messagesData.data || messagesData || []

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
                        direction: msg.direction === 'outgoing' ? 'outgoing' : 'incoming',
                        message_type: msg.type || 'text',
                        media_url: msg.media_url || null,
                        created_at: msg.created_at || new Date().toISOString(),
                        status: 'delivered'
                      })

                    if (msgError) {
                      console.error('Error creating message:', msgError)
                      results.messages.errors++
                    } else {
                      results.messages.created++
                    }
                  }
                }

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
              }
            } catch (msgFetchError) {
              console.error('Error fetching messages for subscriber:', subscriber.id, msgFetchError)
            }
          }
        }
      } catch (subscriberError) {
        console.error('Error processing subscriber:', subscriber.id, subscriberError)
      }
    }

    console.log('Import completed:', results)

    return new Response(
      JSON.stringify({ success: true, results }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Import error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Erro interno'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})