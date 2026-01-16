-- 1. Remover políticas antigas do WhatsApp
DROP POLICY IF EXISTS "Staff can view conversations" ON whatsapp_conversations;
DROP POLICY IF EXISTS "Staff can manage conversations" ON whatsapp_conversations;
DROP POLICY IF EXISTS "Staff can view messages" ON whatsapp_messages;
DROP POLICY IF EXISTS "Staff can send messages" ON whatsapp_messages;
DROP POLICY IF EXISTS "Staff can update messages" ON whatsapp_messages;

-- 2. Criar novas políticas incluindo 'medico'

-- Conversas: VER (master, admin, secretaria, marketing, medico)
CREATE POLICY "Staff can view conversations" ON whatsapp_conversations
FOR SELECT TO authenticated
USING (has_any_role(auth.uid(), ARRAY[
  'master'::user_role, 
  'admin'::user_role, 
  'secretaria'::user_role, 
  'marketing'::user_role, 
  'medico'::user_role
]));

-- Conversas: GERENCIAR (master, admin, secretaria, medico)
CREATE POLICY "Staff can manage conversations" ON whatsapp_conversations
FOR ALL TO authenticated
USING (has_any_role(auth.uid(), ARRAY[
  'master'::user_role, 
  'admin'::user_role, 
  'secretaria'::user_role, 
  'medico'::user_role
]));

-- Mensagens: VER (master, admin, secretaria, marketing, medico)
CREATE POLICY "Staff can view messages" ON whatsapp_messages
FOR SELECT TO authenticated
USING (has_any_role(auth.uid(), ARRAY[
  'master'::user_role, 
  'admin'::user_role, 
  'secretaria'::user_role, 
  'marketing'::user_role, 
  'medico'::user_role
]));

-- Mensagens: ENVIAR (master, admin, secretaria, medico)
CREATE POLICY "Staff can send messages" ON whatsapp_messages
FOR INSERT TO authenticated
WITH CHECK (has_any_role(auth.uid(), ARRAY[
  'master'::user_role, 
  'admin'::user_role, 
  'secretaria'::user_role, 
  'medico'::user_role
]));

-- Mensagens: ATUALIZAR STATUS (master, admin, secretaria, medico)
CREATE POLICY "Staff can update messages" ON whatsapp_messages
FOR UPDATE TO authenticated
USING (has_any_role(auth.uid(), ARRAY[
  'master'::user_role, 
  'admin'::user_role, 
  'secretaria'::user_role, 
  'medico'::user_role
]))
WITH CHECK (has_any_role(auth.uid(), ARRAY[
  'master'::user_role, 
  'admin'::user_role, 
  'secretaria'::user_role, 
  'medico'::user_role
]));