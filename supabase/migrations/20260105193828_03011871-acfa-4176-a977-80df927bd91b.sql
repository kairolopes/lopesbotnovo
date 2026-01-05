-- Allow staff to update whatsapp messages (for status updates)
CREATE POLICY "Staff can update messages"
ON public.whatsapp_messages
FOR UPDATE
USING (has_any_role(auth.uid(), ARRAY['master'::user_role, 'admin'::user_role, 'secretaria'::user_role]))
WITH CHECK (has_any_role(auth.uid(), ARRAY['master'::user_role, 'admin'::user_role, 'secretaria'::user_role]));