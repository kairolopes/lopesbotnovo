-- Limpar colunas duplicadas e criar as definitivas
DELETE FROM kanban_columns;

-- Criar colunas do Kanban com os status corretos
INSERT INTO kanban_columns (id, name, color, position) VALUES
  (gen_random_uuid(), 'Novo Lead', '#6366f1', 0),
  (gen_random_uuid(), 'Em Contato', '#f59e0b', 1),
  (gen_random_uuid(), 'Avaliação Agendada', '#3b82f6', 2),
  (gen_random_uuid(), 'Consulta', '#8b5cf6', 3),
  (gen_random_uuid(), 'Cirurgia', '#10b981', 4),
  (gen_random_uuid(), 'Retorno', '#0ea5e9', 5),
  (gen_random_uuid(), 'Outro', '#6b7280', 6);

-- Criar categorias financeiras de receita
INSERT INTO financial_categories (id, name, type, active) VALUES
  (gen_random_uuid(), 'Consulta', 'receita', true),
  (gen_random_uuid(), 'Cirurgia', 'receita', true),
  (gen_random_uuid(), 'Retorno', 'receita', true),
  (gen_random_uuid(), 'Procedimento Estético', 'receita', true),
  (gen_random_uuid(), 'Exames', 'receita', true),
  (gen_random_uuid(), 'Outros', 'receita', true);

-- Criar categorias financeiras de despesa (úteis para gestão)
INSERT INTO financial_categories (id, name, type, active) VALUES
  (gen_random_uuid(), 'Materiais', 'despesa', true),
  (gen_random_uuid(), 'Equipamentos', 'despesa', true),
  (gen_random_uuid(), 'Salários', 'despesa', true),
  (gen_random_uuid(), 'Aluguel', 'despesa', true),
  (gen_random_uuid(), 'Marketing', 'despesa', true),
  (gen_random_uuid(), 'Impostos', 'despesa', true),
  (gen_random_uuid(), 'Outros', 'despesa', true);