-- Add archived column to kanban_cards
ALTER TABLE public.kanban_cards 
ADD COLUMN archived boolean NOT NULL DEFAULT false;

-- Add archived_at timestamp
ALTER TABLE public.kanban_cards 
ADD COLUMN archived_at timestamp with time zone;

-- Create index for faster queries on archived cards
CREATE INDEX idx_kanban_cards_archived ON public.kanban_cards(archived);