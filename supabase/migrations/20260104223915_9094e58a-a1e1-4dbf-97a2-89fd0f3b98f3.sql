-- Add sent_by_name to whatsapp_messages for denormalized sender info (for performance)
-- The sent_by field already exists, let's make sure we're using it properly

-- Create marketing_leads table to track lead sources and conversion
CREATE TABLE IF NOT EXISTS public.marketing_leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID REFERENCES public.patients(id),
  conversation_id UUID REFERENCES public.whatsapp_conversations(id),
  source VARCHAR(100) NOT NULL DEFAULT 'direto', -- instagram, google, indicacao, facebook, tiktok, etc
  campaign_name VARCHAR(255),
  utm_source VARCHAR(100),
  utm_medium VARCHAR(100),
  utm_campaign VARCHAR(100),
  procedure_interest_id UUID REFERENCES public.procedures(id),
  status VARCHAR(50) NOT NULL DEFAULT 'novo', -- novo, qualificado, agendado, convertido, perdido
  first_contact_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  qualified_at TIMESTAMP WITH TIME ZONE,
  converted_at TIMESTAMP WITH TIME ZONE,
  lost_at TIMESTAMP WITH TIME ZONE,
  lost_reason VARCHAR(255),
  estimated_value DECIMAL(12,2),
  actual_value DECIMAL(12,2),
  notes TEXT,
  assigned_to UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create marketing_columns table for kanban
CREATE TABLE IF NOT EXISTS public.marketing_columns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  color VARCHAR(50),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create marketing_cards table for kanban cards
CREATE TABLE IF NOT EXISTS public.marketing_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  column_id UUID NOT NULL REFERENCES public.marketing_columns(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.marketing_leads(id),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  priority VARCHAR(20) DEFAULT 'medium',
  assigned_to UUID REFERENCES public.profiles(id),
  due_date DATE,
  tags TEXT[],
  engagement_score INTEGER DEFAULT 0, -- 0-100 based on interactions
  response_time_avg INTEGER, -- average response time in minutes
  message_count INTEGER DEFAULT 0,
  last_activity_at TIMESTAMP WITH TIME ZONE,
  archived BOOLEAN DEFAULT false,
  archived_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add column to whatsapp_conversations for assigned notes/instructions
ALTER TABLE public.whatsapp_conversations
ADD COLUMN IF NOT EXISTS internal_notes TEXT,
ADD COLUMN IF NOT EXISTS instructions TEXT;

-- Insert default marketing columns
INSERT INTO public.marketing_columns (name, color, position) VALUES
  ('Novos Leads', '#3b82f6', 0),
  ('Em Qualificação', '#f59e0b', 1),
  ('Agendamento', '#8b5cf6', 2),
  ('Convertidos', '#22c55e', 3),
  ('Perdidos', '#ef4444', 4)
ON CONFLICT DO NOTHING;

-- Enable RLS
ALTER TABLE public.marketing_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_cards ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for marketing tables
CREATE POLICY "Authenticated users can view marketing_leads" 
ON public.marketing_leads FOR SELECT 
TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert marketing_leads" 
ON public.marketing_leads FOR INSERT 
TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update marketing_leads" 
ON public.marketing_leads FOR UPDATE 
TO authenticated USING (true);

CREATE POLICY "Authenticated users can view marketing_columns" 
ON public.marketing_columns FOR SELECT 
TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert marketing_columns" 
ON public.marketing_columns FOR INSERT 
TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update marketing_columns" 
ON public.marketing_columns FOR UPDATE 
TO authenticated USING (true);

CREATE POLICY "Authenticated users can view marketing_cards" 
ON public.marketing_cards FOR SELECT 
TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert marketing_cards" 
ON public.marketing_cards FOR INSERT 
TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update marketing_cards" 
ON public.marketing_cards FOR UPDATE 
TO authenticated USING (true);

CREATE POLICY "Authenticated users can delete marketing_cards" 
ON public.marketing_cards FOR DELETE 
TO authenticated USING (true);

-- Enable realtime for marketing cards
ALTER PUBLICATION supabase_realtime ADD TABLE public.marketing_cards;
ALTER PUBLICATION supabase_realtime ADD TABLE public.marketing_leads;