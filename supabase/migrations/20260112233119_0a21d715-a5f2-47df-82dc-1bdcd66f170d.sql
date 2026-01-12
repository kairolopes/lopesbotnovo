-- Add external_id and import_source columns to marketing_leads table
ALTER TABLE public.marketing_leads ADD COLUMN IF NOT EXISTS external_id TEXT;
ALTER TABLE public.marketing_leads ADD COLUMN IF NOT EXISTS import_source TEXT DEFAULT 'manual';

-- Create index for faster lookups on external_id
CREATE INDEX IF NOT EXISTS idx_marketing_leads_external_id ON public.marketing_leads(external_id);

-- Add external_id to whatsapp_conversations for tracking imported conversations
ALTER TABLE public.whatsapp_conversations ADD COLUMN IF NOT EXISTS external_id TEXT;
CREATE INDEX IF NOT EXISTS idx_whatsapp_conversations_external_id ON public.whatsapp_conversations(external_id);