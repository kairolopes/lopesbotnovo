
# Plano: Redesenhar Interface do WhatsApp Inbox

## Problema Identificado
A interface atual do WhatsApp Inbox precisa de melhorias significativas para parecer mais com o WhatsApp nativo, especialmente em dispositivos móveis:

1. **Lista de conversas** - Difícil distinguir conversas lidas/não lidas
2. **MessageForwardDialog** - Usando Dialog sem estilização adequada de shadcn/ui
3. **Bolhas de mensagens** - Cores muito sutis, não parecem com WhatsApp
4. **Mobile UX** - Interface não otimizada para responder rapidamente
5. **Indicadores visuais** - Falta clareza visual sobre status das conversas

---

## Solução Proposta

### 1. Redesenhar Lista de Conversas (WhatsApp-like)

**Melhorias visuais:**
- Conversas não lidas: fundo mais destacado + nome em **negrito** + cor verde no contador
- Última mensagem: preview mais claro com ícones de mídia
- Horário: posição fixa, alinhado à direita
- Avatar: maior e mais destacado
- Indicador de "digitando..." quando aplicável

```text
┌─────────────────────────────────────────────┐
│ 🔍 Buscar conversa...                       │
├─────────────────────────────────────────────┤
│ [Avatar] **Maria Silva**         14:30      │
│          Você: Ok, combinado!    ✓✓  (2)   │
├─────────────────────────────────────────────┤
│ [Avatar] João Souza              Ontem      │
│          📷 Imagem                          │
├─────────────────────────────────────────────┤
│ [Avatar] Ana Costa               12:45      │
│          🎵 Áudio                           │
└─────────────────────────────────────────────┘
```

### 2. Redesenhar Bolhas de Mensagens (WhatsApp-like)

**Cores mais próximas do WhatsApp:**
- Mensagens enviadas: `#dcf8c6` (verde claro WhatsApp)
- Mensagens recebidas: `#ffffff` (branco)
- Bordas arredondadas com "tail" (rabinho) característico

**CSS atualizado:**
```css
.whatsapp-bubble-sent {
  background-color: #dcf8c6; /* Verde WhatsApp */
  border-radius: 8px 8px 0 8px;
  position: relative;
}

.whatsapp-bubble-received {
  background-color: #ffffff;
  border-radius: 8px 8px 8px 0;
  box-shadow: 0 1px 1px rgba(0,0,0,0.08);
}
```

### 3. Redesenhar MessageForwardDialog com Sheet (Mobile-first)

**De:** Dialog centralizado
**Para:** Sheet deslizante do bottom (mobile) / lado direito (desktop)

- Melhor UX para touch
- Lista de conversas com busca
- Preview da mensagem no topo
- Estilização consistente com shadcn/ui

### 4. Melhorar Indicadores de Status

**Conversas não lidas:**
- Badge verde vibrante com número
- Nome em negrito
- Fundo sutilmente diferenciado

**Conversas "sem resposta" (urgentes):**
- Borda vermelha pulsante
- Badge com tempo de espera
- Nome em vermelho

**Conversas normais:**
- Fonte regular
- Sem destaque especial

### 5. Otimizar Mobile UX

**Melhorias:**
- Área de toque maior para itens da lista
- Swipe mais responsivo
- Input de mensagem fixo no bottom com safe-area
- Header compacto mas funcional
- Transições mais suaves entre lista/chat

---

## Arquivos a Modificar

| Arquivo | Alterações |
|---------|------------|
| `src/index.css` | Atualizar cores das bolhas WhatsApp (verde/branco) |
| `src/pages/WhatsAppInbox.tsx` | Redesenhar lista de conversas e chat |
| `src/components/whatsapp/MessageForwardDialog.tsx` | Converter para Sheet + melhorar estilização |

---

## Detalhes Técnicos

### Cores WhatsApp Atualizadas (Light Mode)
```css
/* Bolha enviada - Verde WhatsApp */
--whatsapp-sent-bg: #dcf8c6;
--whatsapp-sent-text: #111111;

/* Bolha recebida - Branco */
--whatsapp-received-bg: #ffffff;
--whatsapp-received-text: #111111;

/* Background do chat */
--whatsapp-chat-bg: #e5ddd5;

/* Não lido - Verde */
--whatsapp-unread: #25d366;
```

### Lista de Conversas - Estrutura
```typescript
// Conversa não lida
<div className="flex items-center p-3 hover:bg-muted/50 cursor-pointer">
  <Avatar className="h-12 w-12 mr-3" />
  <div className="flex-1 min-w-0">
    <div className="flex justify-between items-baseline">
      <span className="font-semibold text-foreground truncate">
        {name}
      </span>
      <span className="text-xs text-muted-foreground ml-2">
        {time}
      </span>
    </div>
    <div className="flex justify-between items-center mt-0.5">
      <span className="text-sm text-muted-foreground truncate">
        {lastMessage}
      </span>
      {unreadCount > 0 && (
        <Badge className="bg-[#25d366] text-white rounded-full px-2">
          {unreadCount}
        </Badge>
      )}
    </div>
  </div>
</div>
```

### MessageForwardDialog como Sheet
```typescript
<Sheet open={open} onOpenChange={onOpenChange}>
  <SheetContent 
    side="bottom" 
    className="h-[85vh] sm:h-auto sm:max-h-[600px] rounded-t-2xl"
  >
    <SheetHeader>
      <SheetTitle>Encaminhar para</SheetTitle>
    </SheetHeader>
    
    {/* Preview da mensagem */}
    <div className="p-3 bg-muted rounded-lg mb-4">
      <p className="text-sm">{messagePreview}</p>
    </div>
    
    {/* Busca */}
    <div className="relative mb-4">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2" />
      <Input placeholder="Buscar..." className="pl-10" />
    </div>
    
    {/* Lista de conversas */}
    <ScrollArea className="h-[calc(100%-200px)]">
      {conversations.map(conv => (
        <ConversationItem key={conv.id} {...conv} />
      ))}
    </ScrollArea>
  </SheetContent>
</Sheet>
```

---

## Resultado Esperado

1. Interface visualmente idêntica ao WhatsApp nativo
2. Conversas não lidas claramente identificáveis
3. Mobile-first design com UX otimizada para touch
4. Bolhas de mensagens com cores características do WhatsApp
5. Transições suaves e responsivas
6. Dialog de encaminhamento intuitivo em qualquer dispositivo
