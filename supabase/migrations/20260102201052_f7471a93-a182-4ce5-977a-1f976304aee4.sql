-- Add trigger_keyword column to whatsapp_flows table
ALTER TABLE public.whatsapp_flows
ADD COLUMN trigger_keyword text UNIQUE;