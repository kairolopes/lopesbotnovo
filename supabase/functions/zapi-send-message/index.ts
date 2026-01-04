import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendMessageRequest {
  phone: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'document' | 'location';
  content?: string;
  mediaUrl?: string;
  caption?: string;
  latitude?: number;
  longitude?: number;
  name?: string;
  address?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ZAPI_INSTANCE_ID = Deno.env.get('ZAPI_INSTANCE_ID');
    const ZAPI_TOKEN = Deno.env.get('ZAPI_TOKEN');
    const ZAPI_CLIENT_TOKEN = Deno.env.get('ZAPI_CLIENT_TOKEN');

    if (!ZAPI_INSTANCE_ID || !ZAPI_TOKEN || !ZAPI_CLIENT_TOKEN) {
      console.error('Z-API credentials not configured');
      return new Response(
        JSON.stringify({ error: 'Z-API credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body: SendMessageRequest = await req.json();
    const { phone, type, content, mediaUrl, caption, latitude, longitude, name, address } = body;

    // Normalize phone number (remove non-digits)
    const normalizedPhone = phone.replace(/\D/g, '');
    
    const baseUrl = `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}`;
    let endpoint = '';
    let payload: Record<string, unknown> = {};

    switch (type) {
      case 'text':
        endpoint = '/send-text';
        payload = {
          phone: normalizedPhone,
          message: content,
        };
        break;

      case 'image':
        endpoint = '/send-image';
        payload = {
          phone: normalizedPhone,
          image: mediaUrl,
          caption: caption || '',
        };
        break;

      case 'video':
        endpoint = '/send-video';
        payload = {
          phone: normalizedPhone,
          video: mediaUrl,
          caption: caption || '',
        };
        break;

      case 'audio':
        endpoint = '/send-audio';
        payload = {
          phone: normalizedPhone,
          audio: mediaUrl,
        };
        break;

      case 'document':
        endpoint = '/send-document';
        payload = {
          phone: normalizedPhone,
          document: mediaUrl,
          fileName: name || 'document',
        };
        break;

      case 'location':
        endpoint = '/send-location';
        payload = {
          phone: normalizedPhone,
          latitude: latitude,
          longitude: longitude,
          name: name || '',
          address: address || '',
        };
        break;

      default:
        return new Response(
          JSON.stringify({ error: `Unsupported message type: ${type}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    console.log(`Sending ${type} message to ${normalizedPhone}`);

    const response = await fetch(`${baseUrl}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Client-Token': ZAPI_CLIENT_TOKEN,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('Z-API error:', result);
      return new Response(
        JSON.stringify({ error: 'Failed to send message', details: result }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Message sent successfully:', result);

    return new Response(
      JSON.stringify({ success: true, messageId: result.zapiMessageId || result.messageId, result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in zapi-send-message:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
