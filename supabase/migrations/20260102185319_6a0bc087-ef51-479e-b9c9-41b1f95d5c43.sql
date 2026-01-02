-- Create kanban automation types
CREATE TYPE public.automation_trigger AS ENUM (
  'checklist_complete',
  'card_overdue',
  'days_in_column',
  'card_moved_to_column'
);

CREATE TYPE public.automation_action AS ENUM (
  'move_to_column',
  'send_whatsapp',
  'change_priority',
  'assign_user'
);

-- Create kanban automations table
CREATE TABLE public.kanban_automations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  trigger_type automation_trigger NOT NULL,
  trigger_config jsonb NOT NULL DEFAULT '{}',
  action_type automation_action NOT NULL,
  action_config jsonb NOT NULL DEFAULT '{}',
  source_column_id uuid REFERENCES public.kanban_columns(id) ON DELETE CASCADE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.kanban_automations ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins can manage automations" 
ON public.kanban_automations 
FOR ALL 
USING (has_any_role(auth.uid(), ARRAY['master'::user_role, 'admin'::user_role]));

CREATE POLICY "Staff can view automations" 
ON public.kanban_automations 
FOR SELECT 
USING (true);

-- Create automation logs table
CREATE TABLE public.kanban_automation_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  automation_id uuid REFERENCES public.kanban_automations(id) ON DELETE CASCADE NOT NULL,
  card_id uuid REFERENCES public.kanban_cards(id) ON DELETE CASCADE NOT NULL,
  trigger_data jsonb,
  action_result jsonb,
  success boolean NOT NULL DEFAULT true,
  error_message text,
  executed_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.kanban_automation_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for logs
CREATE POLICY "Staff can view automation logs" 
ON public.kanban_automation_logs 
FOR SELECT 
USING (true);

CREATE POLICY "System can insert automation logs" 
ON public.kanban_automation_logs 
FOR INSERT 
WITH CHECK (true);

-- Add trigger for updated_at
CREATE TRIGGER update_kanban_automations_updated_at
BEFORE UPDATE ON public.kanban_automations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();