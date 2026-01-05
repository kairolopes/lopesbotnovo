-- Tabela para solicitações de ajuda/chamada de médico
CREATE TABLE conversation_assistance_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES whatsapp_conversations(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES profiles(id),
  requested_to UUID NOT NULL REFERENCES profiles(id),
  reason TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- Habilitar RLS
ALTER TABLE conversation_assistance_requests ENABLE ROW LEVEL SECURITY;

-- Policies para solicitações de ajuda
CREATE POLICY "Users can view requests they're involved in" 
ON conversation_assistance_requests
FOR SELECT TO authenticated
USING (requested_by = auth.uid() OR requested_to = auth.uid());

CREATE POLICY "Staff can view all requests" 
ON conversation_assistance_requests
FOR SELECT TO authenticated
USING (has_any_role(auth.uid(), ARRAY['master'::user_role, 'admin'::user_role]));

CREATE POLICY "Users can create requests" 
ON conversation_assistance_requests
FOR INSERT TO authenticated
WITH CHECK (requested_by = auth.uid());

CREATE POLICY "Users can update requests they're involved in" 
ON conversation_assistance_requests
FOR UPDATE TO authenticated
USING (requested_by = auth.uid() OR requested_to = auth.uid());

-- Habilitar Realtime para notificações em tempo real
ALTER PUBLICATION supabase_realtime ADD TABLE conversation_assistance_requests;

-- Vincular conversa ao card do Kanban (para filtro "Meus Pacientes")
ALTER TABLE whatsapp_conversations
ADD COLUMN IF NOT EXISTS kanban_card_id UUID REFERENCES kanban_cards(id);

-- Campo para mensagens de sistema (quando médico entra na conversa)
ALTER TABLE whatsapp_messages
ADD COLUMN IF NOT EXISTS is_system_message BOOLEAN DEFAULT false;