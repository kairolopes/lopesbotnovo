-- Add professional_title column to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS professional_title TEXT;

-- Update the profile for kairolopes@gmail.com
UPDATE profiles 
SET full_name = 'Kairo Lopes'
WHERE email = 'kairolopes@gmail.com';