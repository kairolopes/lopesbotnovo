-- Add profile_photo_url to patients table for WhatsApp profile pictures
ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS profile_photo_url text;

COMMENT ON COLUMN patients.profile_photo_url IS 'URL da foto de perfil do WhatsApp';

-- Create index for faster phone lookups
CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone);