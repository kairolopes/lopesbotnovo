import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const KAIRO_PHONE = '5562985635204';
const TIMEOUT_MINUTES = 3;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const ZAPI_INSTANCE_ID = Deno.env.get('ZAPI_INSTANCE_ID');
    const ZAPI_TOKEN = Deno.env.get('ZAPI_TOKEN');

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    console.log('Checking for conversations waiting for response...');

    // Get all conversations with AI enabled that have internal_notes with AI_WAITING_SINCE
    const { data: conversations, error } = await supabase
      .from('whatsapp_conversations')
      .select(`
        id,
        phone,
        profile_name,
        internal_notes,
        assigned_to,
        patient:patients(full_name),
        assignee:profiles!whatsapp_conversations_assigned_to_fkey(full_name)
      `)
      .eq('ai_enabled', true)
      .like('internal_notes', 'AI_WAITING_SINCE:%');

    if (error) {
      console.error('Error fetching conversations:', error);
      throw error;
    }

    console.log(`Found ${conversations?.length || 0} conversations with AI waiting`);

    const now = new Date();
    const notificationsSent: string[] = [];

    for (const conv of conversations || []) {
      // Extract the timestamp from internal_notes
      const match = conv.internal_notes?.match(/AI_WAITING_SINCE:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z)/);
      if (!match) continue;

      const waitingSince = new Date(match[1]);
      const diffMinutes = (now.getTime() - waitingSince.getTime()) / (1000 * 60);

      console.log(`Conversation ${conv.id}: waiting for ${diffMinutes.toFixed(1)} minutes`);

      // Check if it's been more than 3 minutes
      if (diffMinutes >= TIMEOUT_MINUTES) {
        const patientData = conv.patient as { full_name: string }[] | null;
        const assigneeData = conv.assignee as { full_name: string }[] | null;
        const patientName = patientData?.[0]?.full_name || conv.profile_name || 'Paciente não identificado';
        const assigneeName = assigneeData?.[0]?.full_name || 'Ninguém atribuído';
        
        // Build notification message
        const message = `⚠️ *ALERTA DE TIMEOUT*\n\n` +
          `Um paciente não respondeu há mais de ${TIMEOUT_MINUTES} minutos.\n\n` +
          `👤 *Paciente:* ${patientName}\n` +
          `📱 *Telefone:* ${conv.phone}\n` +
          `👨‍💼 *Atendente:* ${assigneeName}\n` +
          `⏰ *Aguardando desde:* ${waitingSince.toLocaleString('pt-BR')}\n\n` +
          `_Verifique a conversa no sistema._`;

        console.log(`Sending timeout notification for conversation ${conv.id}`);

        // Send WhatsApp notification to Kairo
        if (ZAPI_INSTANCE_ID && ZAPI_TOKEN) {
          try {
            const zapiResponse = await fetch(
              `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}/send-text`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  phone: KAIRO_PHONE,
                  message: message,
                }),
              }
            );

            if (zapiResponse.ok) {
              console.log(`Notification sent successfully for ${conv.id}`);
              notificationsSent.push(conv.id);
              
              // Clear the AI_WAITING_SINCE so we don't send multiple notifications
              await supabase
                .from('whatsapp_conversations')
                .update({ 
                  internal_notes: `TIMEOUT_NOTIFIED:${new Date().toISOString()}`,
                  ai_enabled: false // Disable AI after timeout
                })
                .eq('id', conv.id);
            } else {
              console.error(`Failed to send notification for ${conv.id}:`, await zapiResponse.text());
            }
          } catch (zapiError) {
            console.error(`Error sending Z-API notification:`, zapiError);
          }
        } else {
          console.log('Z-API not configured, skipping notification');
          // Still mark as notified to prevent infinite loop
          await supabase
            .from('whatsapp_conversations')
            .update({ 
              internal_notes: `TIMEOUT_NOTIFIED:${new Date().toISOString()} (Z-API não configurado)`,
              ai_enabled: false
            })
            .eq('id', conv.id);
        }
      }
    }

    return new Response(JSON.stringify({ 
      success: true,
      checked: conversations?.length || 0,
      notificationsSent: notificationsSent.length,
      conversationsNotified: notificationsSent
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in check-response-timeout:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Erro interno" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
