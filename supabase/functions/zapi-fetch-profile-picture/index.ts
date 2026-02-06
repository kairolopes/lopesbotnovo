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
    const ZAPI_INSTANCE_ID = Deno.env.get('ZAPI_INSTANCE_ID')!;
    const ZAPI_TOKEN = Deno.env.get('ZAPI_TOKEN')!;
    const ZAPI_CLIENT_TOKEN = Deno.env.get('ZAPI_CLIENT_TOKEN')!;

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { phone, conversationId } = await req.json();

    if (!phone) {
      return new Response(
        JSON.stringify({ error: 'Phone is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Normalize phone (remove non-digits)
    const normalizedPhone = phone.replace(/\D/g, '');
    
    console.log('Fetching profile picture for:', normalizedPhone);

    // Call Z-API to get profile picture
    const zapiUrl = `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}/profile-picture/${normalizedPhone}`;
    
    const response = await fetch(zapiUrl, {
      method: 'GET',
      headers: {
        'Client-Token': ZAPI_CLIENT_TOKEN,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Z-API error:', response.status, errorText);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch profile picture', details: errorText }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    console.log('Z-API response:', JSON.stringify(data));

    // Z-API returns { link: "https://..." } or { error: true }
    const profilePhotoUrl = data.link || data.imgUrl || null;

    if (!profilePhotoUrl) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Foto não disponível (perfil privado ou sem foto)' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update conversation with new photo
    if (conversationId) {
      const { error: convError } = await supabase
        .from('whatsapp_conversations')
        .update({ profile_photo_url: profilePhotoUrl })
        .eq('id', conversationId);

      if (convError) {
        console.error('Error updating conversation:', convError);
      }

      // Also update linked patient
      const { data: conversation } = await supabase
        .from('whatsapp_conversations')
        .select('patient_id')
        .eq('id', conversationId)
        .single();

      if (conversation?.patient_id) {
        const { error: patientError } = await supabase
          .from('patients')
          .update({ profile_photo_url: profilePhotoUrl })
          .eq('id', conversation.patient_id);

        if (patientError) {
          console.error('Error updating patient:', patientError);
        }
      }
    } else {
      // Update by phone
      const { error: convError } = await supabase
        .from('whatsapp_conversations')
        .update({ profile_photo_url: profilePhotoUrl })
        .eq('phone', normalizedPhone);

      if (convError) {
        console.error('Error updating conversation by phone:', convError);
      }

      const { error: patientError } = await supabase
        .from('patients')
        .update({ profile_photo_url: profilePhotoUrl })
        .eq('phone', normalizedPhone);

      if (patientError) {
        console.error('Error updating patient by phone:', patientError);
      }
    }

    console.log('Profile photo updated successfully:', profilePhotoUrl);

    return new Response(
      JSON.stringify({ 
        success: true, 
        profilePhotoUrl,
        message: 'Foto atualizada com sucesso!' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in zapi-fetch-profile-picture:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
