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
  { icon: User, label: 'Novo Paciente', color: 'text-info' },
  { icon: Calendar, label: 'Agendar', color: 'text-success' },
  { icon: MessageCircle, label: 'Enviar Mensagem', color: 'text-accent' },
  { icon: DollarSign, label: 'Lançamento', color: 'text-warning' },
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
    <header className="h-16 border-b border-border/50 bg-card/80 backdrop-blur-md sticky top-0 z-30">
      <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
        {/* Left Section */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="lg:hidden text-muted-foreground hover:text-foreground"
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Search - Desktop */}
          <div className="hidden md:block relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar paciente, telefone..."
              className="w-72 lg:w-80 pl-9 h-10 bg-secondary/50 border-transparent focus:border-primary/30 focus:bg-background transition-all"
            />
          </div>

          {/* Search - Mobile Toggle */}
          <div className="md:hidden">
            {searchOpen ? (
              <div className="absolute inset-x-0 top-0 h-16 bg-card/95 backdrop-blur-md px-4 flex items-center gap-2 z-50">
                <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <Input
                  placeholder="Buscar..."
                  className="flex-1 h-10 bg-secondary/50 border-transparent focus:border-primary/30"
                  autoFocus
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSearchOpen(false)}
                  className="flex-shrink-0"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSearchOpen(true)}
                className="text-muted-foreground hover:text-foreground"
              >
                <Search className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2">
          {/* Quick Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="gap-2 h-9 px-3 bg-primary hover:bg-primary-light shadow-sm">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline text-sm font-medium">Novo</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs text-muted-foreground font-medium">Ações Rápidas</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {quickActions.map((action) => (
                <DropdownMenuItem key={action.label} className="gap-3 cursor-pointer">
                  <action.icon className={cn("w-4 h-4", action.color)} />
                  <span className="text-sm">{action.label}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative h-9 w-9">
                <Bell className="w-5 h-5 text-muted-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-semibold rounded-full flex items-center justify-center shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span className="text-sm font-semibold">Notificações</span>
                <Button variant="ghost" size="sm" className="h-auto p-0 text-xs text-primary hover:text-primary-light">
                  Marcar como lidas
                </Button>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                {notifications.map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    className={cn(
                      "flex flex-col items-start gap-1 p-3 cursor-pointer",
                      notification.unread && "bg-primary/5"
                    )}
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="font-medium text-sm text-foreground">{notification.title}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{notification.time}</span>
                    </div>
                    <span className="text-xs text-muted-foreground line-clamp-1">{notification.description}</span>
                  </DropdownMenuItem>
                ))}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="justify-center text-sm text-primary cursor-pointer font-medium">
                Ver todas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
