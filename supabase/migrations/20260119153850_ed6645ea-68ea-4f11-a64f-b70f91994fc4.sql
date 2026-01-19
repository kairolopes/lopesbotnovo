-- Desativa trigger_keywords de todos os fluxos para evitar mensagens automáticas
UPDATE whatsapp_flows 
SET trigger_keyword = NULL 
WHERE trigger_keyword IS NOT NULL;