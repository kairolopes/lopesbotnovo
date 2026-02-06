

# Plano: Exibir Fotos de Perfil e Previews de Mídias do WhatsApp

## Objetivo
Implementar a captura e exibição completa de fotos de perfil do WhatsApp e thumbnails/previews das mídias conforme a documentação oficial da Z-API.

## Análise Atual

### O que a Z-API fornece (documentação oficial):

**Dados do Contato:**
- `senderName` - Nome do perfil WhatsApp
- `senderPhoto` / `photo` - URL da foto de perfil (expira em 30 dias)
- `senderLid` - ID único do contato

**Thumbnails de Mídias:**
- `image.thumbnailUrl` - Preview pequeno da imagem
- `document.thumbnailUrl` - Preview do documento
- `location.thumbnailUrl` - Preview do mapa

### O que está implementado:
- senderName e senderPhoto estao sendo capturados
- Fotos de perfil salvas em `profile_photo_url`
- URLs de mídias principais salvas em `media_url`

### O que falta:
- Thumbnails de mídias NAO estao sendo salvos
- Suporte a stickers nao existe
- Metadados das mídias (width, height, mimeType) nao estao salvos

---

## Plano de Implementacao

### Fase 1: Atualizar Schema do Banco de Dados

Adicionar novos campos na tabela `whatsapp_messages`:

```text
+------------------------+------------+--------------------------------+
| Campo                  | Tipo       | Descricao                      |
+------------------------+------------+--------------------------------+
| thumbnail_url          | TEXT       | URL do thumbnail da midia      |
| media_mime_type        | TEXT       | Tipo MIME (image/jpeg, etc)    |
| media_width            | INTEGER    | Largura da imagem/video        |
| media_height           | INTEGER    | Altura da imagem/video         |
| is_view_once           | BOOLEAN    | Mensagem visualizacao unica    |
+------------------------+------------+--------------------------------+
```

### Fase 2: Atualizar o Webhook zapi-webhook

Modificar `supabase/functions/zapi-webhook/index.ts` para:

1. Extrair thumbnails da Z-API:
   - `image.thumbnailUrl`
   - `document.thumbnailUrl`
   - `location.thumbnailUrl`

2. Extrair metadados das midias:
   - `mimeType`, `width`, `height`, `viewOnce`

3. Adicionar suporte a stickers:
   - `sticker.stickerUrl`
   - `sticker.mimeType`

4. Salvar todos os novos campos na tabela

### Fase 3: Atualizar a Interface (Lista de Conversas)

Modificar `ConversationListItem.tsx`:

1. Exibir foto de perfil (ja implementado)
2. Mostrar thumbnail da ultima mensagem de midia no preview
3. Adicionar fallback para foto padrao do WhatsApp

### Fase 4: Atualizar a Interface (Chat/Mensagens)

Atualizar componentes de renderizacao de mensagens para:

1. Usar thumbnails como preview enquanto midia carrega
2. Exibir indicador de "visualizacao unica"
3. Mostrar dimensoes corretas das imagens
4. Renderizar stickers corretamente

---

## Codigo Atualizado do Webhook

Principais alteracoes no `zapi-webhook/index.ts`:

```text
// Extrair dados completos de imagem
if (image) {
  messageContent = image.caption || '[Imagem]';
  messageType = 'image';
  mediaUrl = image.imageUrl;
  thumbnailUrl = image.thumbnailUrl;      // NOVO
  mediaMimeType = image.mimeType;          // NOVO
  mediaWidth = image.width;                // NOVO
  mediaHeight = image.height;              // NOVO
  isViewOnce = image.viewOnce || false;    // NOVO
}

// Adicionar suporte a sticker
if (sticker) {
  messageContent = '[Sticker]';
  messageType = 'sticker';
  mediaUrl = sticker.stickerUrl;
  mediaMimeType = sticker.mimeType;
}

// Salvar na tabela com novos campos
await supabase.from('whatsapp_messages').insert({
  ...campos_existentes,
  thumbnail_url: thumbnailUrl,
  media_mime_type: mediaMimeType,
  media_width: mediaWidth,
  media_height: mediaHeight,
  is_view_once: isViewOnce,
});
```

---

## Preview Visual das Mudancas

### Lista de Conversas (ConversationListItem)
```text
+--------------------------------------------------+
| [Foto Perfil]  Nome do Contato         12:30     |
|                [Thumbnail] Legenda...   (1)      |
+--------------------------------------------------+
```

### Mensagem de Imagem no Chat
```text
+--------------------------------+
| [Thumbnail carregando...]      |
|        ou                      |
| [Imagem completa]              |
| "Legenda da imagem"            |
+--------------------------------+
```

---

## Arquivos a Serem Modificados

| Arquivo | Modificacao |
|---------|-------------|
| `supabase/functions/zapi-webhook/index.ts` | Capturar thumbnails, stickers e metadados |
| `src/components/whatsapp/ConversationListItem.tsx` | Exibir thumbnail no preview da mensagem |
| `src/hooks/useWhatsAppConversations.ts` | Incluir novos campos na query |
| Componentes de chat (se existirem) | Usar thumbnails na renderizacao |

---

## Secao Tecnica

### Migracao SQL

```sql
ALTER TABLE whatsapp_messages
ADD COLUMN thumbnail_url TEXT,
ADD COLUMN media_mime_type TEXT,
ADD COLUMN media_width INTEGER,
ADD COLUMN media_height INTEGER,
ADD COLUMN is_view_once BOOLEAN DEFAULT FALSE;
```

### Campos Z-API Completos Suportados

```text
{
  "senderName": "Nome do Contato",
  "senderPhoto": "https://pps.whatsapp.net/...",
  "photo": "https://pps.whatsapp.net/...",
  "image": {
    "imageUrl": "https://...",
    "thumbnailUrl": "https://...",
    "caption": "Legenda",
    "mimeType": "image/jpeg",
    "width": 800,
    "height": 600,
    "viewOnce": false
  },
  "sticker": {
    "stickerUrl": "https://...",
    "mimeType": "image/webp"
  }
}
```

### Nota sobre Expiracao

Conforme documentacao Z-API: URLs de midia expiram em **30 dias**. Para persistir permanentemente, seria necessario baixar e salvar no storage do Lovable Cloud.

