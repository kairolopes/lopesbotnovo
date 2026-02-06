import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const body = await req.json();
    console.log('Webhook received:', JSON.stringify(body, null, 2));

    // Z-API sends different event types and formats
    const { 
      phone, 
      isGroup, 
      isNewsletter,
      text,           // Z-API format: { message: "..." }
      image,          // Z-API format for images
      video,          // Z-API format for videos
      audio,          // Z-API format for audio
      document,       // Z-API format for documents
      location,       // Z-API format for location
      sticker,        // Z-API format for stickers
      senderName, 
      senderPhoto,
      photo,          // Alternative photo field
      fromMe,         // Z-API uses fromMe, not isFromMe
      momment, 
      messageId,
      type,           // Event type like "ReceivedCallback"
    } = body;

    // Ignore non-message events, group messages, newsletters, and messages sent by us
    if (type !== 'ReceivedCallback' || isGroup || isNewsletter || fromMe) {
      console.log('Ignoring:', { type, isGroup, isNewsletter, fromMe });
      return new Response(JSON.stringify({ success: true, ignored: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (!phone) {
      console.log('Missing phone');
      return new Response(JSON.stringify({ success: true, ignored: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Normalize phone (remove @c.us suffix if present)
    const normalizedPhone = phone.replace('@c.us', '').replace(/\D/g, '');
    
    // Get message content based on Z-API format
    let messageContent = '';
    let messageType = 'text';
    let mediaUrl: string | null = null;
    let thumbnailUrl: string | null = null;
    let mediaMimeType: string | null = null;
    let mediaWidth: number | null = null;
    let mediaHeight: number | null = null;
    let isViewOnce = false;

    if (text?.message) {
      // Text message: { text: { message: "content" } }
      messageContent = text.message;
      messageType = 'text';
    } else if (image) {
      // Image message with full metadata
      messageContent = image.caption || '[Imagem]';
      messageType = 'image';
      mediaUrl = image.imageUrl || image.url;
      thumbnailUrl = image.thumbnailUrl || null;
      mediaMimeType = image.mimeType || 'image/jpeg';
      mediaWidth = image.width || null;
      mediaHeight = image.height || null;
      isViewOnce = image.viewOnce || false;
    } else if (video) {
      // Video message with metadata
      messageContent = video.caption || '[Vídeo]';
      messageType = 'video';
      mediaUrl = video.videoUrl || video.url;
      thumbnailUrl = video.thumbnailUrl || null;
      mediaMimeType = video.mimeType || 'video/mp4';
      mediaWidth = video.width || null;
      mediaHeight = video.height || null;
      isViewOnce = video.viewOnce || false;
    } else if (audio) {
      // Audio message
      messageContent = '[Áudio]';
      messageType = 'audio';
      mediaUrl = audio.audioUrl || audio.url;
      mediaMimeType = audio.mimeType || 'audio/ogg';
    } else if (document) {
      // Document message with thumbnail
      messageContent = document.fileName || '[Documento]';
      messageType = 'document';
      mediaUrl = document.documentUrl || document.url;
      thumbnailUrl = document.thumbnailUrl || null;
      mediaMimeType = document.mimeType || 'application/pdf';
    } else if (sticker) {
      // Sticker message
      messageContent = '[Sticker]';
      messageType = 'sticker';
      mediaUrl = sticker.stickerUrl || sticker.url;
      mediaMimeType = sticker.mimeType || 'image/webp';
    } else if (location) {
      // Location message with thumbnail
      messageContent = `[Localização: ${location.name || 'Local'}]`;
      messageType = 'location';
      thumbnailUrl = location.thumbnailUrl || null;
    } else {
      console.log('Unsupported message type or empty message');
      return new Response(JSON.stringify({ success: true, ignored: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Use photo or senderPhoto for profile picture
    const profilePhoto = photo || senderPhoto || null;

    // Check for tracking link reference in message
    let trackingLinkId: string | null = null;
    let leadSource: string | null = null;
    let trackingLink: any = null;
    
    const refMatch = messageContent.match(/\[REF:([A-Z0-9]+)\]/i);
    if (refMatch) {
      const trackingCode = refMatch[1].toUpperCase();
      console.log('Found tracking reference:', trackingCode);
      
      const { data: foundLink } = await supabase
        .from('tracking_links')
        .select('*')
        .eq('code', trackingCode)
        .eq('is_active', true)
        .single();
      
      if (foundLink) {
        trackingLink = foundLink;
        trackingLinkId = foundLink.id;
        leadSource = foundLink.source;
        console.log('Matched tracking link:', foundLink.name, 'Source:', leadSource);
        
        // Increment leads_generated for this tracking link
        await supabase
          .from('tracking_links')
          .update({ leads_generated: (foundLink.leads_generated || 0) + 1 })
          .eq('id', foundLink.id);
      }
      
      // Remove the REF tag from the message content for cleaner display
      messageContent = messageContent.replace(/\s*\[REF:[A-Z0-9]+\]\s*/gi, '').trim();
    }

    // Find or create conversation
    let { data: conversation, error: convError } = await supabase
      .from('whatsapp_conversations')
      .select('*')
      .eq('phone', normalizedPhone)
      .single();

    if (convError && convError.code === 'PGRST116') {
      // Conversation doesn't exist, create it
      const { data: newConv, error: createError } = await supabase
        .from('whatsapp_conversations')
        .insert({
          phone: normalizedPhone,
          profile_name: senderName || null,
          profile_photo_url: profilePhoto,
          status: 'novo',
          ai_enabled: true,
          unread_count: 1,
          last_message_at: new Date().toISOString(),
          tracking_link_id: trackingLinkId,
          lead_source: leadSource,
        })
        .select()
        .single();

      if (createError) {
        console.error('Error creating conversation:', createError);
        throw createError;
      }
      conversation = newConv;
      console.log('Created new conversation:', conversation.id, 'with tracking:', trackingLinkId);
      
      // If we have a tracking link, update or create marketing lead
      if (trackingLink) {
        // Check if there's an existing marketing lead for this conversation
        const { data: existingLead } = await supabase
          .from('marketing_leads')
          .select('id')
          .eq('conversation_id', conversation.id)
          .single();
        
        if (!existingLead) {
          // Create new marketing lead with tracking data
          await supabase
            .from('marketing_leads')
            .insert({
              conversation_id: conversation.id,
              source: trackingLink.source,
              utm_source: trackingLink.utm_source,
              utm_medium: trackingLink.utm_medium,
              utm_campaign: trackingLink.utm_campaign,
              procedure_interest_id: trackingLink.procedure_id,
              campaign_name: trackingLink.name,
              status: 'novo',
            });
          console.log('Created marketing lead from tracking link');
        }
      }
    } else if (convError) {
      throw convError;
    } else {
      // Update existing conversation
      const updateData: any = {
        profile_name: senderName || conversation.profile_name,
        profile_photo_url: profilePhoto || conversation.profile_photo_url,
        unread_count: (conversation.unread_count || 0) + 1,
        last_message_at: new Date().toISOString(),
      };
      
      // Only set tracking data if not already set
      if (trackingLinkId && !conversation.tracking_link_id) {
        updateData.tracking_link_id = trackingLinkId;
        updateData.lead_source = leadSource;
        
        // Update marketing lead if exists
        if (trackingLink) {
          await supabase
            .from('marketing_leads')
            .update({
              source: trackingLink.source,
              utm_source: trackingLink.utm_source,
              utm_medium: trackingLink.utm_medium,
              utm_campaign: trackingLink.utm_campaign,
              procedure_interest_id: trackingLink.procedure_id,
              campaign_name: trackingLink.name,
            })
            .eq('conversation_id', conversation.id);
        }
      }
      
      const { error: updateError } = await supabase
        .from('whatsapp_conversations')
        .update(updateData)
        .eq('id', conversation.id);

      if (updateError) {
        console.error('Error updating conversation:', updateError);
      }
    }

    // Auto-capture patient data from WhatsApp
    let patientId = conversation.patient_id;
    
    // Search for existing patient by phone
    const { data: existingPatient } = await supabase
      .from('patients')
      .select('id, full_name, profile_photo_url')
      .eq('phone', normalizedPhone)
      .single();

    if (existingPatient) {
      // Patient exists - update missing data from WhatsApp
      const updates: Record<string, string> = {};
      
      // Update photo if patient doesn't have one and WhatsApp has
      if (!existingPatient.profile_photo_url && profilePhoto) {
        updates.profile_photo_url = profilePhoto;
      }
      
      // Update name if it's a generic placeholder and WhatsApp has a name
      if (senderName && (
        existingPatient.full_name?.startsWith('WhatsApp ') ||
        existingPatient.full_name?.startsWith('Novo ') ||
        existingPatient.full_name?.startsWith('Lead ')
      )) {
        updates.full_name = senderName;
      }
      
      if (Object.keys(updates).length > 0) {
        await supabase
          .from('patients')
          .update(updates)
          .eq('id', existingPatient.id);
        console.log('Patient updated with WhatsApp data:', updates);
      }
      
      patientId = existingPatient.id;
      
    } else {
      // Patient doesn't exist - create automatically from WhatsApp data
      const { data: newPatient, error: patientError } = await supabase
        .from('patients')
        .insert({
          full_name: senderName || `WhatsApp ${normalizedPhone.slice(-4)}`,
          phone: normalizedPhone,
          profile_photo_url: profilePhoto,
          status: 'lead',
          origin: leadSource || 'whatsapp',
        })
        .select()
        .single();
      
      if (newPatient) {
        patientId = newPatient.id;
        console.log('Auto-created patient from WhatsApp:', newPatient.id, 'Name:', newPatient.full_name);
      } else if (patientError) {
        console.error('Error creating patient:', patientError);
      }
    }

    // Link patient to conversation if not already linked
    if (patientId && !conversation.patient_id) {
      await supabase
        .from('whatsapp_conversations')
        .update({ patient_id: patientId })
        .eq('id', conversation.id);
      console.log('Linked conversation to patient:', patientId);
    }

    // Save the message with full metadata
    const { data: savedMessage, error: msgError } = await supabase
      .from('whatsapp_messages')
      .insert({
        conversation_id: conversation.id,
        content: messageContent,
        direction: 'inbound',
        message_type: messageType,
        media_url: mediaUrl,
        thumbnail_url: thumbnailUrl,
        media_mime_type: mediaMimeType,
        media_width: mediaWidth,
        media_height: mediaHeight,
        is_view_once: isViewOnce,
        wa_message_id: messageId || null,
        status: 'received',
      })
      .select()
      .single();

    if (msgError) {
      console.error('Error saving message:', msgError);
      throw msgError;
    }

    console.log('Message saved:', savedMessage.id);

    // Clear AI_WAITING_SINCE since patient responded
    if (conversation.internal_notes?.includes('AI_WAITING_SINCE:')) {
      await supabase
        .from('whatsapp_conversations')
        .update({ internal_notes: null })
        .eq('id', conversation.id);
      console.log('Cleared AI waiting status - patient responded');
    }

    // Check for keyword triggers for flows
    const lowerContent = messageContent.toLowerCase().trim();
    const { data: flows } = await supabase
      .from('whatsapp_flows')
      .select('id, trigger_keyword')
      .eq('is_active', true)
      .not('trigger_keyword', 'is', null);

    if (flows && flows.length > 0) {
      for (const flow of flows) {
        if (flow.trigger_keyword && lowerContent.includes(flow.trigger_keyword.toLowerCase())) {
          console.log(`Keyword match: "${flow.trigger_keyword}" - triggering flow ${flow.id}`);
          
          // Trigger the flow execution
          const executeFlowUrl = `${SUPABASE_URL}/functions/v1/execute-flow`;
          fetch(executeFlowUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({
              flowId: flow.id,
              phone: normalizedPhone,
              conversationId: conversation.id,
            }),
          }).catch(err => console.error('Error triggering flow:', err));
          
          break; // Only trigger first matching flow
        }
      }
    }

    // Trigger background lead intelligence analysis (non-blocking)
    // This replaces automatic AI responses - ANGELL now observes instead of responding
    console.log('Triggering background lead analysis...');
    
    const intelligenceUrl = `${SUPABASE_URL}/functions/v1/angell-lead-intelligence`;
    fetch(intelligenceUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        action: 'analyze_single',
        conversationId: conversation.id,
      }),
    }).catch(err => console.error('Background lead analysis error:', err));

    return new Response(
      JSON.stringify({ success: true, conversationId: conversation.id, messageId: savedMessage.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in zapi-webhook:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
