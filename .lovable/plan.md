

# Plano: Redesign WhatsApp Inbox - Fidelidade ao WhatsApp Nativo

## Diferenças Identificadas (Referência vs Atual)

Analisando a screenshot do WhatsApp Desktop fornecida, identifiquei as seguintes diferenças principais:

### Lista de Conversas (Sidebar Esquerda)

| Elemento | WhatsApp Nativo | Implementação Atual |
|----------|-----------------|---------------------|
| **Header** | "WhatsApp" + ícones de ação (novo chat, menu) | Apenas busca e filtros |
| **Abas de filtro** | "Tudo", "Não lidas", "Favoritas", "Grupos" | Filtros mais complexos em dropdown |
| **Avatar** | Circular, ~50px, sem bordas extras | Similar, mas com rings de urgência |
| **Nome** | Negrito se não lido, preto | Ok, mas vermelho para urgentes |
| **Horário** | Direita, verde se não lido | Ok, mas formato diferente |
| **Última mensagem** | Checkmarks azuis/cinza + preview | Checkmarks ok, preview precisa ajuste |
| **Badge não lido** | Verde (#25d366), arredondado | Ok |
| **Ícone mudo** | Ao lado do badge | Não implementado |
| **Seleção ativa** | Fundo cinza claro | Fundo azul claro |

### Área do Chat (Lado Direito)

| Elemento | WhatsApp Nativo | Implementação Atual |
|----------|-----------------|---------------------|
| **Header do chat** | Nome + "online/digitando" + ícones | Ok, mas sem status "online" |
| **Background** | Padrão bege característico (#e5ddd5) | Ok (whatsapp-chat-bg) |
| **Separadores de data** | Pill centralizada: "Hoje", "Monday" | Ok |
| **Bolha enviada** | Verde claro (#dcf8c6), alinhada direita | Ok |
| **Bolha recebida** | Branca, alinhada esquerda | Ok |
| **Rabinhos** | Cantos arredondados com tail | Ok (CSS já implementado) |
| **Horário** | Pequeno, canto inferior direito | Ok |
| **Checkmarks** | Duplo azul (lido), duplo cinza (entregue) | Ok |
| **Input** | Emoji + campo + clipe + mic | Ok |

---

## Mudanças Necessárias

### 1. Adicionar Abas de Filtro Simples (WhatsApp-style)

Substituir os filtros complexos por abas simples como no WhatsApp:
- **Tudo** - Todas as conversas
- **Não lidas** - Conversas com mensagens não lidas
- **Favoritas** - Conversas marcadas como favoritas (opcional)
- **Pacientes** - Filtro por pacientes cadastrados

```text
┌─────────────────────────────────────────┐
│  🔍 Buscar conversa...                  │
├─────────────────────────────────────────┤
│  [Tudo] [Não lidas] [Pacientes] [Mais ▾]│
└─────────────────────────────────────────┘
```

### 2. Melhorar Itens da Lista de Conversas

- Remover badges de status muito detalhados (simplificar)
- Manter apenas: nome, preview, horário, badge não lido
- Ícone de mudo (se conversa silenciada)
- Conversa selecionada = fundo cinza claro (não azul)

### 3. Adicionar Status "online" no Header do Chat

Como no WhatsApp: mostrar "online" ou "última vez às XX:XX" abaixo do nome.

### 4. Ajustar Preview de Mídia na Lista

- 📷 Foto (não "Imagem")
- 🎵 Áudio
- 📹 Vídeo
- 📄 Documento

### 5. Melhorar Responsividade Mobile

- Lista de conversas ocupa 100% da tela quando ativa
- Chat ocupa 100% quando ativo
- Transição suave entre os dois
- Input de mensagem sempre visível e acessível

---

## Arquivos a Modificar

| Arquivo | Alterações |
|---------|------------|
| `src/pages/WhatsAppInbox.tsx` | Redesenhar lista de conversas com abas simples, simplificar itens, adicionar status "online", melhorar responsividade |
| `src/index.css` | Adicionar novas classes para tabs WhatsApp-style, ajustar cores de seleção |
| `src/components/whatsapp/WhatsAppFilters.tsx` | Simplificar para abas no estilo WhatsApp (ou mover filtros avançados para um menu) |

---

## Detalhes de Implementação

### Novas Abas de Filtro

```typescript
// Abas simples no topo da lista
<div className="flex items-center gap-1 p-2 border-b overflow-x-auto">
  <button className={cn(
    "px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap",
    activeTab === 'all' 
      ? "bg-[#25d366]/15 text-[#25d366]" 
      : "text-muted-foreground hover:bg-muted"
  )}>
    Tudo
  </button>
  <button className={cn(/* ... */)}>Não lidas</button>
  <button className={cn(/* ... */)}>Pacientes</button>
  {/* Menu dropdown para filtros avançados */}
  <DropdownMenu>...</DropdownMenu>
</div>
```

### Item de Conversa Simplificado

```typescript
<div className={cn(
  "flex items-center gap-3 px-3 py-2.5 cursor-pointer",
  isActive ? "bg-[#f0f2f5]" : "hover:bg-[#f5f6f6]"
)}>
  <Avatar className="w-[50px] h-[50px]" />
  
  <div className="flex-1 min-w-0 border-b border-border/20 pb-2.5">
    <div className="flex justify-between items-baseline">
      <span className={cn(
        "text-[17px] truncate",
        hasUnread ? "font-semibold" : "font-normal"
      )}>
        {name}
      </span>
      <span className={cn(
        "text-xs ml-2",
        hasUnread ? "text-[#25d366]" : "text-muted-foreground"
      )}>
        {time}
      </span>
    </div>
    
    <div className="flex justify-between items-center mt-0.5">
      <p className="text-sm text-muted-foreground truncate flex-1">
        {checkmarks} {lastMessage}
      </p>
      {hasUnread && (
        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25d366] text-white text-[11px]">
          {unreadCount}
        </span>
      )}
    </div>
  </div>
</div>
```

### Header do Chat com Status

```typescript
<div className="px-4 py-3 border-b flex items-center gap-3">
  <Avatar />
  <div>
    <h3 className="font-medium">{name}</h3>
    <p className="text-xs text-muted-foreground">
      {isOnline ? "online" : `última vez às ${lastSeen}`}
    </p>
  </div>
</div>
```

---

## Resultado Esperado

1. Interface visualmente muito mais próxima do WhatsApp Desktop
2. Filtros simplificados com abas fáceis de usar
3. Lista de conversas limpa e fácil de escanear
4. Status de "online" visível no chat
5. Mobile-first design com transições suaves
6. Separação clara entre lido/não lido com cores do WhatsApp

