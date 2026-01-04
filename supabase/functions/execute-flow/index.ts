import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FlowStep {
  id: string;
  position: number;
  message_type: string;
  content: string | null;
  media_url: string | null;
  delay_seconds: number | null;
  typing_simulation: boolean | null;
}

// Sleep utility
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { flowId, phone, conversationId } = await req.json();

    if (!flowId || !phone) {
      return new Response(
        JSON.stringify({ error: 'flowId and phone are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Executing flow ${flowId} for phone ${phone}`);

    // Get flow details
    const { data: flow, error: flowError } = await supabase
      .from('whatsapp_flows')
      .select('*')
      .eq('id', flowId)
      .single();

    if (flowError || !flow) {
      console.error('Flow not found:', flowError);
      return new Response(
        JSON.stringify({ error: 'Flow not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get flow steps ordered by position
    const { data: steps, error: stepsError } = await supabase
      .from('whatsapp_flow_steps')
      .select('*')
      .eq('flow_id', flowId)
      .order('position', { ascending: true });

    if (stepsError || !steps || steps.length === 0) {
      console.error('No steps found for flow:', stepsError);
      return new Response(
        JSON.stringify({ error: 'No steps found for flow' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${steps.length} steps to execute`);

    const executionResults: Array<{ stepId: string; success: boolean; error?: string }> = [];
    const sendUrl = `${SUPABASE_URL}/functions/v1/zapi-send-message`;

    for (const step of steps as FlowStep[]) {
      try {
        // Apply delay if specified
        const delayMs = (step.delay_seconds || 0) * 1000;
        if (delayMs > 0) {
          console.log(`Waiting ${step.delay_seconds}s before step ${step.position}`);
          await sleep(delayMs);
        }

        // Prepare message payload based on type
        let payload: Record<string, unknown> = { phone };

        switch (step.message_type) {
          case 'text':
            payload.type = 'text';
            payload.content = step.content;
            break;

          case 'image':
            payload.type = 'image';
            payload.mediaUrl = step.media_url;
            payload.caption = step.content || '';
            break;

          case 'video':
            payload.type = 'video';
            payload.mediaUrl = step.media_url;
            payload.caption = step.content || '';
            break;

          case 'audio':
            payload.type = 'audio';
            payload.mediaUrl = step.media_url;
            break;

          case 'document':
            payload.type = 'document';
            payload.mediaUrl = step.media_url;
            payload.name = step.content || 'document';
            break;

          case 'location':
            // Parse location from content (format: "lat,lng|name|address")
            if (step.content) {
              const parts = step.content.split('|');
              const coords = parts[0]?.split(',');
              payload.type = 'location';
              payload.latitude = parseFloat(coords?.[0] || '0');
              payload.longitude = parseFloat(coords?.[1] || '0');
              payload.name = parts[1] || '';
              payload.address = parts[2] || '';
            }
            break;

          default:
            console.log(`Unknown message type: ${step.message_type}`);
            continue;
        }

        console.log(`Sending step ${step.position}: ${step.message_type}`);

        // Send message
        const response = await fetch(sendUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          },
          body: JSON.stringify(payload),
        });

        const result = await response.json();

        if (response.ok && result.success) {
          // Save sent message to database if we have a conversationId
          if (conversationId) {
            await supabase.from('whatsapp_messages').insert({
              conversation_id: conversationId,
              content: step.content || `[${step.message_type}]`,
              direction: 'outbound',
              message_type: step.message_type,
              media_url: step.media_url,
              status: 'sent',
              wa_message_id: result.messageId,
            });
          }

          executionResults.push({ stepId: step.id, success: true });
          console.log(`Step ${step.position} sent successfully`);
        } else {
          executionResults.push({ stepId: step.id, success: false, error: result.error });
          console.error(`Step ${step.position} failed:`, result.error);
        }

      } catch (stepError: unknown) {
        const errorMessage = stepError instanceof Error ? stepError.message : 'Unknown error';
        console.error(`Error executing step ${step.position}:`, stepError);
        executionResults.push({ stepId: step.id, success: false, error: errorMessage });
      }
    }

    const successCount = executionResults.filter(r => r.success).length;
    console.log(`Flow execution complete: ${successCount}/${steps.length} steps successful`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        flowId,
        phone,
        totalSteps: steps.length,
        successfulSteps: successCount,
        results: executionResults,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in execute-flow:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
