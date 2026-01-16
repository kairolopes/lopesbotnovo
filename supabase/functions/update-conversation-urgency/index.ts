import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    console.log('Starting conversation urgency update...');

    // Get all non-archived conversations
    const { data: conversations, error: fetchError } = await supabase
      .from('whatsapp_conversations')
      .select(`
        id,
        last_message_at,
        last_human_response_at,
        status
      `)
      .neq('status', 'arquivado');

    if (fetchError) {
      console.error('Error fetching conversations:', fetchError);
      throw fetchError;
    }

    console.log(`Processing ${conversations?.length || 0} conversations...`);

    let updatedCount = 0;
    const now = new Date();

    for (const conv of conversations || []) {
      // Get the last message to determine direction
      const { data: lastMessage } = await supabase
        .from('whatsapp_messages')
        .select('direction, created_at')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!lastMessage) continue;

      const lastMessageDate = new Date(lastMessage.created_at);
      const hoursSinceLastMessage = Math.floor(
        (now.getTime() - lastMessageDate.getTime()) / (1000 * 60 * 60)
      );

      // Determine urgency level based on:
      // - Who sent the last message (inbound = patient waiting, outbound = we're waiting)
      // - How long since last message
      let urgencyLevel = 'normal';
      let hoursWithoutResponse = 0;

      if (lastMessage.direction === 'inbound') {
        // Patient sent last message - they're waiting for us
        hoursWithoutResponse = hoursSinceLastMessage;
        
        if (hoursSinceLastMessage >= 24) {
          urgencyLevel = 'critical'; // More than 24h without response
        } else if (hoursSinceLastMessage >= 3) {
          urgencyLevel = 'high'; // More than 3h without response
        } else if (hoursSinceLastMessage >= 1) {
          urgencyLevel = 'warning'; // More than 1h without response
        }
      } else {
        // We sent last message - waiting for patient
        if (hoursSinceLastMessage >= 48) {
          urgencyLevel = 'stale'; // Patient hasn't responded for 48h+
        } else if (hoursSinceLastMessage >= 24) {
          urgencyLevel = 'warning'; // Patient hasn't responded for 24h
        }
      }

      // Update conversation
      const { error: updateError } = await supabase
        .from('whatsapp_conversations')
        .update({
          urgency_level: urgencyLevel,
          hours_without_response: hoursWithoutResponse,
        })
        .eq('id', conv.id);

      if (!updateError) {
        updatedCount++;
      } else {
        console.error(`Error updating conversation ${conv.id}:`, updateError);
      }
    }

    console.log(`Updated ${updatedCount} conversations`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        updated: updatedCount,
        total: conversations?.length || 0 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in update-conversation-urgency:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
