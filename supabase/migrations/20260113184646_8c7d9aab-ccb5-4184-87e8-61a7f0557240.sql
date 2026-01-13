-- Create tracking_links table
CREATE TABLE public.tracking_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  source VARCHAR(50) NOT NULL,
  utm_source VARCHAR(100),
  utm_medium VARCHAR(100),
  utm_campaign VARCHAR(100),
  procedure_id UUID REFERENCES public.procedures(id),
  default_message TEXT,
  whatsapp_number VARCHAR(20) NOT NULL,
  clicks INTEGER DEFAULT 0,
  leads_generated INTEGER DEFAULT 0,
  conversions INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add tracking fields to whatsapp_conversations
ALTER TABLE public.whatsapp_conversations
ADD COLUMN IF NOT EXISTS tracking_link_id UUID REFERENCES public.tracking_links(id),
ADD COLUMN IF NOT EXISTS lead_source VARCHAR(50);

-- Enable RLS
ALTER TABLE public.tracking_links ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tracking_links
CREATE POLICY "Authenticated users can view tracking_links"
ON public.tracking_links FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage tracking_links"
ON public.tracking_links FOR ALL
USING (has_any_role(auth.uid(), ARRAY['master'::user_role, 'admin'::user_role, 'marketing'::user_role]));

-- Create trigger for updated_at
CREATE TRIGGER update_tracking_links_updated_at
BEFORE UPDATE ON public.tracking_links
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Create index for faster lookups
CREATE INDEX idx_tracking_links_code ON public.tracking_links(code);
CREATE INDEX idx_tracking_links_source ON public.tracking_links(source);
CREATE INDEX idx_whatsapp_conversations_tracking ON public.whatsapp_conversations(tracking_link_id);