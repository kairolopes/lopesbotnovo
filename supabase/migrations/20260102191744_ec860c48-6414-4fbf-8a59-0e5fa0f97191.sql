-- Criar tabela de fluxos de WhatsApp
CREATE TABLE public.whatsapp_flows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'geral',
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Criar tabela de passos do fluxo
CREATE TABLE public.whatsapp_flow_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  flow_id UUID NOT NULL REFERENCES public.whatsapp_flows(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text', -- 'text', 'image', 'video', 'audio', 'delay'
  content TEXT, -- mensagem de texto ou descrição
  media_url TEXT, -- URL da mídia no storage
  delay_seconds INTEGER DEFAULT 0, -- pausa antes de enviar
  typing_simulation BOOLEAN DEFAULT true, -- simular digitação
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.whatsapp_flows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_flow_steps ENABLE ROW LEVEL SECURITY;

-- Políticas para whatsapp_flows
CREATE POLICY "Usuários autenticados podem ver fluxos"
  ON public.whatsapp_flows FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem criar fluxos"
  ON public.whatsapp_flows FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem atualizar fluxos"
  ON public.whatsapp_flows FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem deletar fluxos"
  ON public.whatsapp_flows FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- Políticas para whatsapp_flow_steps
CREATE POLICY "Usuários autenticados podem ver passos"
  ON public.whatsapp_flow_steps FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem criar passos"
  ON public.whatsapp_flow_steps FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem atualizar passos"
  ON public.whatsapp_flow_steps FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem deletar passos"
  ON public.whatsapp_flow_steps FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- Trigger para updated_at
CREATE TRIGGER update_whatsapp_flows_updated_at
  BEFORE UPDATE ON public.whatsapp_flows
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Criar bucket para mídias dos fluxos
INSERT INTO storage.buckets (id, name, public)
VALUES ('flow-media', 'flow-media', true);

-- Políticas de storage para o bucket
CREATE POLICY "Usuários autenticados podem fazer upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'flow-media' AND auth.uid() IS NOT NULL);

CREATE POLICY "Qualquer um pode ver mídias do fluxo"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'flow-media');

CREATE POLICY "Usuários autenticados podem deletar mídias"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'flow-media' AND auth.uid() IS NOT NULL);