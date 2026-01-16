-- Create lead_analysis table for storing AI-analyzed lead data
CREATE TABLE public.lead_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE,
  funnel_stage TEXT NOT NULL DEFAULT 'primeiro_contato',
  procedure_interest TEXT,
  objection_type TEXT,
  reactivation_score INTEGER DEFAULT 0 CHECK (reactivation_score >= 0 AND reactivation_score <= 100),
  days_inactive INTEGER DEFAULT 0,
  message_count INTEGER DEFAULT 0,
  last_message_direction TEXT,
  suggested_action TEXT,
  analysis_summary TEXT,
  last_analyzed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(conversation_id)
);

-- Enable RLS
ALTER TABLE public.lead_analysis ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users
CREATE POLICY "Authenticated users can view lead analysis"
ON public.lead_analysis
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can insert lead analysis"
ON public.lead_analysis
FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update lead analysis"
ON public.lead_analysis
FOR UPDATE
TO authenticated
USING (true);

-- Create index for faster queries
CREATE INDEX idx_lead_analysis_conversation_id ON public.lead_analysis(conversation_id);
CREATE INDEX idx_lead_analysis_funnel_stage ON public.lead_analysis(funnel_stage);
CREATE INDEX idx_lead_analysis_reactivation_score ON public.lead_analysis(reactivation_score DESC);
CREATE INDEX idx_lead_analysis_procedure_interest ON public.lead_analysis(procedure_interest);

-- Create trigger for updated_at using existing function
CREATE TRIGGER update_lead_analysis_updated_at
BEFORE UPDATE ON public.lead_analysis
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Enable realtime for lead_analysis
ALTER PUBLICATION supabase_realtime ADD TABLE public.lead_analysis;