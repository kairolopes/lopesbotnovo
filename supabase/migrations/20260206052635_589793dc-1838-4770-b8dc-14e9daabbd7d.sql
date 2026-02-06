-- Adicionar novos campos para thumbnails e metadados de mídia
ALTER TABLE whatsapp_messages
ADD COLUMN IF NOT EXISTS thumbnail_url TEXT,
ADD COLUMN IF NOT EXISTS media_mime_type TEXT,
ADD COLUMN IF NOT EXISTS media_width INTEGER,
ADD COLUMN IF NOT EXISTS media_height INTEGER,
ADD COLUMN IF NOT EXISTS is_view_once BOOLEAN DEFAULT FALSE;