-- ANGELL System Database Schema

-- 1. ENUM Types
CREATE TYPE public.user_role AS ENUM ('master', 'admin', 'secretaria', 'enfermagem', 'financeiro', 'medico', 'marketing', 'leitura');
CREATE TYPE public.patient_status AS ENUM ('lead', 'avaliacao', 'pre_op', 'pos_op', 'recuperacao', 'finalizado', 'arquivado');
CREATE TYPE public.appointment_type AS ENUM ('avaliacao', 'retorno', 'procedimento', 'pos_op', 'revisao');
CREATE TYPE public.appointment_status AS ENUM ('agendado', 'confirmado', 'em_espera', 'em_atendimento', 'concluido', 'cancelado', 'falta');
CREATE TYPE public.transaction_type AS ENUM ('receita', 'despesa');
CREATE TYPE public.transaction_status AS ENUM ('pendente', 'pago', 'atrasado', 'cancelado');
CREATE TYPE public.conversation_status AS ENUM ('novo', 'em_atendimento', 'avaliacao_agendada', 'pre_op', 'pos_op', 'finalizado', 'arquivado');

-- 2. Profiles Table (linked to auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'leitura',
  phone TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Clinics / Units
CREATE TABLE public.clinics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  zip_code TEXT,
  phone TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;

-- 4. Procedures Catalog
CREATE TABLE public.procedures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER,
  recovery_days INTEGER,
  base_price DECIMAL(12,2),
  indications TEXT[],
  contraindications TEXT[],
  preparation TEXT[],
  faqs JSONB DEFAULT '[]'::jsonb,
  whatsapp_flow_id TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.procedures ENABLE ROW LEVEL SECURITY;

-- 5. Patients
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  birth_date DATE,
  gender TEXT,
  cpf TEXT,
  address JSONB DEFAULT '{}'::jsonb,
  health_insurance TEXT,
  allergies TEXT[],
  comorbidities TEXT[],
  medications TEXT[],
  responsible_name TEXT,
  responsible_phone TEXT,
  notes TEXT,
  status patient_status DEFAULT 'lead',
  origin TEXT,
  procedure_interest_id UUID REFERENCES public.procedures(id),
  assigned_to UUID REFERENCES public.profiles(id),
  clinic_id UUID REFERENCES public.clinics(id),
  consent_terms JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- 6. Patient Documents
CREATE TABLE public.patient_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.patient_documents ENABLE ROW LEVEL SECURITY;

-- 7. Appointments
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.profiles(id),
  clinic_id UUID REFERENCES public.clinics(id),
  procedure_id UUID REFERENCES public.procedures(id),
  type appointment_type NOT NULL DEFAULT 'avaliacao',
  status appointment_status NOT NULL DEFAULT 'agendado',
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  notes TEXT,
  cancellation_reason TEXT,
  confirmed_at TIMESTAMPTZ,
  checked_in_at TIMESTAMPTZ,
  checked_out_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- 8. Exams
CREATE TABLE public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  appointment_id UUID REFERENCES public.appointments(id),
  name TEXT NOT NULL,
  status TEXT DEFAULT 'solicitado',
  requested_at TIMESTAMPTZ DEFAULT now(),
  received_at TIMESTAMPTZ,
  result_url TEXT,
  notes TEXT,
  requested_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;

-- 9. WhatsApp Conversations
CREATE TABLE public.whatsapp_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id),
  phone TEXT NOT NULL,
  profile_name TEXT,
  profile_photo_url TEXT,
  status conversation_status DEFAULT 'novo',
  ai_enabled BOOLEAN DEFAULT true,
  assigned_to UUID REFERENCES public.profiles(id),
  tags TEXT[],
  last_message_at TIMESTAMPTZ,
  unread_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.whatsapp_conversations ENABLE ROW LEVEL SECURITY;

-- 10. WhatsApp Messages
CREATE TABLE public.whatsapp_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.whatsapp_conversations(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text',
  media_url TEXT,
  status TEXT DEFAULT 'sent',
  wa_message_id TEXT,
  sent_by UUID REFERENCES public.profiles(id),
  is_ai_response BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.whatsapp_messages ENABLE ROW LEVEL SECURITY;

-- 11. Financial Categories
CREATE TABLE public.financial_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type transaction_type NOT NULL,
  parent_id UUID REFERENCES public.financial_categories(id),
  active BOOLEAN DEFAULT true
);

ALTER TABLE public.financial_categories ENABLE ROW LEVEL SECURITY;

-- 12. Financial Transactions
CREATE TABLE public.financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type transaction_type NOT NULL,
  category_id UUID REFERENCES public.financial_categories(id),
  patient_id UUID REFERENCES public.patients(id),
  appointment_id UUID REFERENCES public.appointments(id),
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  due_date DATE,
  paid_date DATE,
  status transaction_status DEFAULT 'pendente',
  payment_method TEXT,
  installment_number INTEGER,
  total_installments INTEGER,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

-- 13. Kanban Columns
CREATE TABLE public.kanban_columns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  color TEXT DEFAULT '#3b82f6',
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.kanban_columns ENABLE ROW LEVEL SECURITY;

-- 14. Kanban Cards
CREATE TABLE public.kanban_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  column_id UUID NOT NULL REFERENCES public.kanban_columns(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES public.patients(id),
  procedure_id UUID REFERENCES public.procedures(id),
  title TEXT NOT NULL,
  description TEXT,
  estimated_value DECIMAL(12,2),
  assigned_to UUID REFERENCES public.profiles(id),
  due_date DATE,
  priority TEXT DEFAULT 'medium',
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.kanban_cards ENABLE ROW LEVEL SECURITY;

-- 15. Kanban Card Comments (Internal Chat)
CREATE TABLE public.kanban_card_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.kanban_cards(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  mentions UUID[],
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.kanban_card_comments ENABLE ROW LEVEL SECURITY;

-- 16. Kanban Card Checklist
CREATE TABLE public.kanban_checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.kanban_cards(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.kanban_checklist_items ENABLE ROW LEVEL SECURITY;

-- 17. WhatsApp Flow Templates
CREATE TABLE public.whatsapp_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  content TEXT NOT NULL,
  buttons JSONB DEFAULT '[]'::jsonb,
  media_url TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.whatsapp_templates ENABLE ROW LEVEL SECURITY;

-- 18. Gallery (Before/After)
CREATE TABLE public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.patients(id),
  procedure_id UUID REFERENCES public.procedures(id),
  before_image_url TEXT,
  after_image_url TEXT,
  description TEXT,
  has_consent BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false,
  taken_at DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;

-- 19. Audit Log
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to check user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = user_id;
$$;

-- Helper function to check if user has any of the specified roles
CREATE OR REPLACE FUNCTION public.has_any_role(user_id UUID, allowed_roles user_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = user_id AND role = ANY(allowed_roles)
  );
$$;

-- Auto-update updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON public.patients FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_procedures_updated_at BEFORE UPDATE ON public.procedures FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_appointments_updated_at BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON public.whatsapp_conversations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON public.financial_transactions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER update_kanban_cards_updated_at BEFORE UPDATE ON public.kanban_cards FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email),
    NEW.email,
    'leitura'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RLS Policies

-- Profiles: Users can view all profiles, update own
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());

-- Clinics: All authenticated users can view
CREATE POLICY "Authenticated users can view clinics" ON public.clinics FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage clinics" ON public.clinics FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin']::user_role[]));

-- Procedures: All authenticated users can view
CREATE POLICY "Authenticated users can view procedures" ON public.procedures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage procedures" ON public.procedures FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin']::user_role[]));

-- Patients: Staff can view and manage
CREATE POLICY "Staff can view patients" ON public.patients FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'enfermagem', 'medico']::user_role[]));
CREATE POLICY "Staff can manage patients" ON public.patients FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'medico']::user_role[]));

-- Patient Documents
CREATE POLICY "Staff can view patient documents" ON public.patient_documents FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'enfermagem', 'medico']::user_role[]));
CREATE POLICY "Staff can manage patient documents" ON public.patient_documents FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'medico']::user_role[]));

-- Appointments
CREATE POLICY "Staff can view appointments" ON public.appointments FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'enfermagem', 'medico']::user_role[]));
CREATE POLICY "Staff can manage appointments" ON public.appointments FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'medico']::user_role[]));

-- Exams
CREATE POLICY "Staff can view exams" ON public.exams FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'enfermagem', 'medico']::user_role[]));
CREATE POLICY "Staff can manage exams" ON public.exams FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'medico']::user_role[]));

-- WhatsApp Conversations
CREATE POLICY "Staff can view conversations" ON public.whatsapp_conversations FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'marketing']::user_role[]));
CREATE POLICY "Staff can manage conversations" ON public.whatsapp_conversations FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria']::user_role[]));

-- WhatsApp Messages
CREATE POLICY "Staff can view messages" ON public.whatsapp_messages FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'marketing']::user_role[]));
CREATE POLICY "Staff can send messages" ON public.whatsapp_messages FOR INSERT TO authenticated WITH CHECK (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria']::user_role[]));

-- Financial Categories
CREATE POLICY "Staff can view financial categories" ON public.financial_categories FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'financeiro']::user_role[]));
CREATE POLICY "Admins can manage financial categories" ON public.financial_categories FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin']::user_role[]));

-- Financial Transactions
CREATE POLICY "Finance staff can view transactions" ON public.financial_transactions FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'financeiro']::user_role[]));
CREATE POLICY "Finance staff can manage transactions" ON public.financial_transactions FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'financeiro']::user_role[]));

-- Kanban
CREATE POLICY "Staff can view kanban columns" ON public.kanban_columns FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage kanban columns" ON public.kanban_columns FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin']::user_role[]));

CREATE POLICY "Staff can view kanban cards" ON public.kanban_cards FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage kanban cards" ON public.kanban_cards FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'medico']::user_role[]));

CREATE POLICY "Staff can view card comments" ON public.kanban_card_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can add card comments" ON public.kanban_card_comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

CREATE POLICY "Staff can view checklist items" ON public.kanban_checklist_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage checklist items" ON public.kanban_checklist_items FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'medico']::user_role[]));

-- WhatsApp Templates
CREATE POLICY "Staff can view templates" ON public.whatsapp_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage templates" ON public.whatsapp_templates FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin']::user_role[]));

-- Gallery
CREATE POLICY "Staff can view gallery" ON public.gallery_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff can manage gallery" ON public.gallery_items FOR ALL TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin', 'secretaria', 'medico']::user_role[]));

-- Audit Logs
CREATE POLICY "Admins can view audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['master', 'admin']::user_role[]));