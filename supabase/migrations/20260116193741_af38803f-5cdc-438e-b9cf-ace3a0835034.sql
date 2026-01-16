-- Permitir que master e admin vejam todos os roles (necessário para a página de usuários)
CREATE POLICY "Masters and admins can view all roles" ON user_roles
FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'master'::user_role) OR 
  has_role(auth.uid(), 'admin'::user_role)
);