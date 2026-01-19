-- Adiciona coluna shortcut para atalhos de comando
ALTER TABLE whatsapp_flows ADD COLUMN IF NOT EXISTS shortcut TEXT;

-- Popula atalhos baseados nos nomes dos fluxos existentes
UPDATE whatsapp_flows SET shortcut = 'endereco' WHERE name ILIKE '%Endereço%' OR name ILIKE '%Endereco%' OR name ILIKE '%Localização%';
UPDATE whatsapp_flows SET shortcut = 'lipo' WHERE name ILIKE '%Lipoescultura%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'silicone' WHERE name ILIKE '%Silicone%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'mamoplastia' WHERE name ILIKE '%Mamoplastia%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'abdominoplastia' WHERE name ILIKE '%Abdominoplastia%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'agendar' WHERE name ILIKE '%Agendar%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'pagamento' WHERE name ILIKE '%Pagamento%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'preop' WHERE name ILIKE '%Pre-Operatorio%' OR name ILIKE '%Pré-Operatório%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'posop' WHERE name ILIKE '%Pos-Operatorio%' OR name ILIKE '%Pós-Operatório%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'doutor' WHERE name ILIKE '%Dr.%Alexandre%' OR name ILIKE '%Doutor%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'recuperacao' WHERE name ILIKE '%Recuperação%' OR name ILIKE '%Recuperacao%' AND shortcut IS NULL;
UPDATE whatsapp_flows SET shortcut = 'duvidas' WHERE name ILIKE '%Dúvidas%' OR name ILIKE '%Duvidas%' AND shortcut IS NULL;