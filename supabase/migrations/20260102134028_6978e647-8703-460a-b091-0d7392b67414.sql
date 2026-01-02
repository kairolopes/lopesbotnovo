-- 1. Create user_roles table (roles stored separately from profiles for security)
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role user_role NOT NULL DEFAULT 'leitura'::user_role,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE (user_id, role)
);

-- 2. Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Create secure function to check if user has specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role user_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 4. Update has_any_role to use new table
CREATE OR REPLACE FUNCTION public.has_any_role(user_id uuid, allowed_roles user_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = has_any_role.user_id 
    AND role = ANY(allowed_roles)
  );
$$;

-- 5. Migrate existing roles from profiles to user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT id, role FROM public.profiles
WHERE id IN (SELECT id FROM auth.users)
ON CONFLICT (user_id, role) DO NOTHING;

-- 6. RLS policies for user_roles table
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Only master/admin can manage roles"
ON public.user_roles
FOR ALL
USING (has_role(auth.uid(), 'master') OR has_role(auth.uid(), 'admin'));

-- 7. Update handle_new_user trigger to insert into user_roles instead
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert into profiles (without role)
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email),
    NEW.email
  );
  
  -- Insert default role into user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'leitura'::user_role);
  
  RETURN NEW;
END;
$$;

-- 8. Create master user role for kairolopes@gmail.com if exists
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'master'::user_role 
FROM auth.users 
WHERE email = 'kairolopes@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;