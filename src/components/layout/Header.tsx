import { useState } from 'react';
import { 
  Search, 
  Bell, 
  Menu,
  Plus,
  MessageCircle,
  Calendar,
  User,
  DollarSign,
  X,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface HeaderProps {
  onToggleSidebar: () => void;
}

const quickActions = [
  { icon: User, label: 'Novo Paciente', description: 'Cadastrar paciente', color: 'bg-info/10 text-info' },
  { icon: Calendar, label: 'Agendar', description: 'Nova consulta', color: 'bg-success/10 text-success' },
  { icon: MessageCircle, label: 'Mensagem', description: 'Enviar WhatsApp', color: 'bg-primary/10 text-primary' },
  { icon: DollarSign, label: 'Lançamento', description: 'Registrar receita', color: 'bg-warning/10 text-warning' },
];

const notifications = [
  { id: 1, title: 'Nova mensagem', description: 'Maria Silva enviou uma mensagem', time: '2 min', unread: true },
  { id: 2, title: 'Consulta confirmada', description: 'João Santos confirmou para amanhã', time: '15 min', unread: true },
  { id: 3, title: 'Exame pendente', description: 'Resultados de Ana Costa chegaram', time: '1h', unread: false },
  { id: 4, title: 'Pagamento recebido', description: 'R$ 5.000 - Lipoescultura', time: '2h', unread: false },
];

export function Header({ onToggleSidebar }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className="h-16 lg:h-[72px] border-b border-border/40 bg-card/60 backdrop-blur-xl sticky top-0 z-30">
      <div className="h-full px-4 lg:px-8 flex items-center justify-between gap-4">
        {/* Left */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="lg:hidden text-muted-foreground hover:text-foreground rounded-xl"
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Search - Desktop */}
          <div className="hidden md:block relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar pacientes, consultas..."
              className="w-80 lg:w-96 pl-11 h-11 input-modern rounded-xl"
            />
          </div>

          {/* Search - Mobile */}
          <div className="md:hidden">
            {searchOpen ? (
              <div className="fixed inset-x-0 top-0 h-16 bg-card/95 backdrop-blur-xl px-4 flex items-center gap-3 z-50 border-b border-border/40">
                <Search className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                <Input
                  placeholder="Buscar..."
                  className="flex-1 h-11 input-modern"
                  autoFocus
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSearchOpen(false)}
                  className="flex-shrink-0 rounded-xl"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSearchOpen(true)}
                className="text-muted-foreground hover:text-foreground rounded-xl"
              >
                <Search className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2 lg:gap-3">
          {/* Quick Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="gap-2 h-10 lg:h-11 px-4 lg:px-5 bg-gradient-primary hover:opacity-90 rounded-xl shadow-md glow-primary">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline text-sm font-semibold">Novo</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 p-2 rounded-xl">
              <DropdownMenuLabel className="text-xs text-muted-foreground font-medium px-2 pb-2">
                Ações Rápidas
              </DropdownMenuLabel>
              {quickActions.map((action) => (
                <DropdownMenuItem key={action.label} className="gap-3 cursor-pointer p-3 rounded-lg">
                  <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", action.color)}>
                    <action.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{action.label}</p>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* AI Assistant */}
          <Button
            variant="outline"
            size="icon"
            className="hidden lg:flex h-11 w-11 rounded-xl border-primary/20 hover:bg-primary/5 hover:border-primary/40"
          >
            <Sparkles className="w-5 h-5 text-primary" />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-10 w-10 lg:h-11 lg:w-11 rounded-xl">
                <Bell className="w-5 h-5 text-muted-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-2 rounded-xl">
              <DropdownMenuLabel className="flex items-center justify-between px-2 pb-2">
                <span className="text-sm font-semibold">Notificações</span>
                <Button variant="ghost" size="sm" className="h-auto p-0 text-xs text-primary hover:text-primary-light font-medium">
                  Marcar como lidas
                </Button>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="my-1" />
              <div className="max-h-80 overflow-y-auto">
                {notifications.map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    className={cn(
                      "flex flex-col items-start gap-1 p-3 cursor-pointer rounded-lg my-0.5",
                      notification.unread && "bg-primary/5"
                    )}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="font-medium text-sm">{notification.title}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{notification.time}</span>
                    </div>
                    <span className="text-xs text-muted-foreground line-clamp-1">{notification.description}</span>
                  </DropdownMenuItem>
                ))}
              </div>
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem className="justify-center text-sm text-primary cursor-pointer font-medium p-2 rounded-lg">
                Ver todas as notificações
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
