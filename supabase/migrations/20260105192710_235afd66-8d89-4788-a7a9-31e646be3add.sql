-- Add whatsapp_signature field to profiles
-- NULL = use default signature (title + name)
-- Empty string = disabled
-- Custom text = use custom signature
ALTER TABLE public.profiles 
ADD COLUMN whatsapp_signature text DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.whatsapp_signature IS 'Custom WhatsApp signature. NULL=default, empty=disabled, text=custom';