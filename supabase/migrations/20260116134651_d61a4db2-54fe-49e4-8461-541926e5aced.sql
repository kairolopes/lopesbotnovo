-- Create reactivation campaigns table
CREATE TABLE public.reactivation_campaigns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'ativa', 'pausada', 'concluida')),
  target_funnel_stages TEXT[] DEFAULT '{}',
  target_objection_types TEXT[] DEFAULT '{}',
  target_procedure_interests TEXT[] DEFAULT '{}',
  min_score INTEGER DEFAULT 0,
  max_score INTEGER DEFAULT 100,
  min_days_inactive INTEGER DEFAULT 0,
  max_days_inactive INTEGER DEFAULT 365,
  message_template TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create campaign messages table (individual messages to leads)
CREATE TABLE public.reactivation_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES public.reactivation_campaigns(id) ON DELETE CASCADE,
  lead_analysis_id UUID NOT NULL REFERENCES public.lead_analysis(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE,
  generated_message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'enviada', 'entregue', 'lida', 'respondida', 'erro')),
  sent_at TIMESTAMP WITH TIME ZONE,
  response_received_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.reactivation_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reactivation_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for campaigns
CREATE POLICY "Authenticated users can view campaigns"
ON public.reactivation_campaigns FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can create campaigns"
ON public.reactivation_campaigns FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update campaigns"
ON public.reactivation_campaigns FOR UPDATE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can delete their campaigns"
ON public.reactivation_campaigns FOR DELETE
USING (auth.uid() = created_by OR public.has_any_role(auth.uid(), ARRAY['admin', 'master']::user_role[]));

-- RLS policies for messages
CREATE POLICY "Authenticated users can view messages"
ON public.reactivation_messages FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert messages"
ON public.reactivation_messages FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update messages"
ON public.reactivation_messages FOR UPDATE
USING (auth.uid() IS NOT NULL);

-- Create indexes
CREATE INDEX idx_reactivation_campaigns_status ON public.reactivation_campaigns(status);
CREATE INDEX idx_reactivation_messages_campaign ON public.reactivation_messages(campaign_id);
CREATE INDEX idx_reactivation_messages_status ON public.reactivation_messages(status);
CREATE INDEX idx_reactivation_messages_conversation ON public.reactivation_messages(conversation_id);

-- Trigger for updated_at
CREATE TRIGGER update_reactivation_campaigns_updated_at
BEFORE UPDATE ON public.reactivation_campaigns
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.reactivation_messages;