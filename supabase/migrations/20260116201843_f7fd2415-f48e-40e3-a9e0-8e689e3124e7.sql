-- Tabela para anotações/sticky notes nos cards
CREATE TABLE public.kanban_card_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.kanban_cards(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  color TEXT DEFAULT 'yellow',
  is_pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela para histórico de transferências
CREATE TABLE public.kanban_card_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.kanban_cards(id) ON DELETE CASCADE,
  from_user_id UUID REFERENCES public.profiles(id),
  to_user_id UUID NOT NULL REFERENCES public.profiles(id),
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Adicionar colunas de resolução na tabela kanban_cards
ALTER TABLE public.kanban_cards
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS resolved_by UUID REFERENCES public.profiles(id),
ADD COLUMN IF NOT EXISTS resolution_note TEXT;

-- Enable RLS
ALTER TABLE public.kanban_card_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kanban_card_transfers ENABLE ROW LEVEL SECURITY;

-- Policies para kanban_card_notes
CREATE POLICY "Users can view all notes" 
ON public.kanban_card_notes 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create notes" 
ON public.kanban_card_notes 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own notes" 
ON public.kanban_card_notes 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notes" 
ON public.kanban_card_notes 
FOR DELETE 
USING (auth.uid() = user_id);

-- Policies para kanban_card_transfers
CREATE POLICY "Users can view all transfers" 
ON public.kanban_card_transfers 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create transfers" 
ON public.kanban_card_transfers 
FOR INSERT 
WITH CHECK (auth.uid() = from_user_id);

-- Indexes for performance
CREATE INDEX idx_kanban_card_notes_card_id ON public.kanban_card_notes(card_id);
CREATE INDEX idx_kanban_card_transfers_card_id ON public.kanban_card_transfers(card_id);
CREATE INDEX idx_kanban_card_transfers_to_user ON public.kanban_card_transfers(to_user_id);