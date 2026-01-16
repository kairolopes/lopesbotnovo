-- Adicionar campos para classificação de urgência nas conversas
ALTER TABLE whatsapp_conversations 
ADD COLUMN IF NOT EXISTS urgency_level text DEFAULT 'normal',
ADD COLUMN IF NOT EXISTS hours_without_response integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_human_response_at timestamptz;

-- Criar índice para facilitar consultas por urgência
CREATE INDEX IF NOT EXISTS idx_conversations_urgency_level ON whatsapp_conversations(urgency_level);
CREATE INDEX IF NOT EXISTS idx_conversations_hours_without_response ON whatsapp_conversations(hours_without_response);