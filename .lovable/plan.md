

# Plano: Corrigir Captura de Fotos de Perfil do WhatsApp

## Problema Identificado

Analisando o banco de dados, detectei que a maioria das conversas tem `profile_photo_url: null`:

| Contato | Foto |
|---------|------|
| Vanilda | null |
| Luzia | null |
| Ana Silvia | null |
| Elenice | null |
| Dr. Alexandre | Tem foto |
| Adrielly | Tem foto |

### Causa Raiz

Existe um bug no webhook que usa a variavel errada ao atualizar conversas existentes:

```text
Linha 229 do webhook (INCORRETO):
profile_photo_url: senderPhoto || conversation.profile_photo_url

Deveria ser:
profile_photo_url: profilePhoto || conversation.profile_photo_url
```

A variavel `profilePhoto` combina ambos os campos da Z-API (`photo || senderPhoto`), mas o codigo usa apenas `senderPhoto` direto.

---

## Solucao Proposta

### Fase 1: Corrigir Bug no Webhook

Alterar a linha 229 de `zapi-webhook/index.ts`:

```text
// ANTES (bug):
profile_photo_url: senderPhoto || conversation.profile_photo_url,

// DEPOIS (correto):
profile_photo_url: profilePhoto || conversation.profile_photo_url,
```

### Fase 2: Buscar Fotos Existentes via API Z-API

Como a Z-API nem sempre envia a foto em todas as mensagens, podemos criar uma funcao para buscar fotos de perfil sob demanda.

Endpoint Z-API para buscar foto:
```text
GET /profile-picture/{phone}
```

Criar edge function `zapi-fetch-profile-picture`:
- Recebe um telefone
- Chama a API da Z-API para buscar a foto
- Atualiza a conversa e o paciente com a foto obtida

### Fase 3: Adicionar Botao "Atualizar Foto" na Interface

Na PatientDataPanel ou no header do chat, adicionar opcao para forcar a busca da foto de perfil do WhatsApp.

---

## Arquivos a Modificar

| Arquivo | Alteracao |
|---------|-----------|
| `supabase/functions/zapi-webhook/index.ts` | Corrigir bug: usar `profilePhoto` em vez de `senderPhoto` |
| Nova edge function `zapi-fetch-profile-picture/index.ts` | Buscar foto via API Z-API |
| `src/components/whatsapp/PatientDataPanel.tsx` | Adicionar botao para atualizar foto |

---

## Secao Tecnica

### Correcao do Bug

```typescript
// Linha 227-232 do zapi-webhook/index.ts
const updateData: any = {
  profile_name: senderName || conversation.profile_name,
  profile_photo_url: profilePhoto || conversation.profile_photo_url, // CORRIGIDO
  unread_count: (conversation.unread_count || 0) + 1,
  last_message_at: new Date().toISOString(),
};
```

### Nova Edge Function para Buscar Foto

```typescript
// zapi-fetch-profile-picture/index.ts
const response = await fetch(
  `https://api.z-api.io/instances/${INSTANCE_ID}/token/${TOKEN}/profile-picture/${phone}`,
  { headers: { 'Client-Token': CLIENT_TOKEN } }
);
const data = await response.json();
// data.link contém a URL da foto
```

### Notas sobre a Z-API

- Fotos de perfil tem URLs que expiram em 30 dias
- A Z-API pode não enviar a foto em todas as mensagens
- Usuarios com privacidade restrita podem não ter foto acessível

