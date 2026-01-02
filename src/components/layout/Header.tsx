import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  sidebarCollapsed: boolean;
  isMobile: boolean;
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

export function Header({ onToggleSidebar, isMobile }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className="h-14 sm:h-16 border-b border-border/60 bg-card/95 backdrop-blur-md sticky top-0 z-30">
      <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left Section */}
        <div className="flex items-center gap-3">
          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className={cn(
              "text-muted-foreground hover:text-foreground",
              !isMobile && "lg:hidden"
            )}
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Search */}
          <div className="relative">
            <AnimatePresence mode="wait">
              {searchOpen ? (
                <motion.div
                  key="search-input"
                  initial={{ width: 200, opacity: 0 }}
                  animate={{ width: isMobile ? 200 : 320, opacity: 1 }}
                  exit={{ width: 40, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="relative"
                >
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar paciente, telefone..."
                    className="pl-9 pr-9 h-9 sm:h-10 bg-secondary/50 border-border/50 focus:bg-background focus:border-primary/30"
                    autoFocus
                    onBlur={() => setSearchOpen(false)}
                  />
                  <button
                    onClick={() => setSearchOpen(false)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="search-button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSearchOpen(true)}
                    className="gap-2 text-muted-foreground hover:text-foreground h-9"
                  >
                    <Search className="w-4 h-4" />
                    <span className="hidden sm:inline text-sm">Buscar</span>
                    <kbd className="hidden lg:inline-flex h-5 items-center gap-1 rounded border border-border bg-muted/50 px-1.5 font-mono text-[10px] text-muted-foreground">
                      ⌘K
                    </kbd>
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Quick Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="gap-2 h-8 sm:h-9 px-2.5 sm:px-4 bg-primary hover:bg-primary-light shadow-sm">
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline text-sm">Ação Rápida</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-popover/95 backdrop-blur-md">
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
              <Button variant="ghost" size="icon" className="relative h-8 w-8 sm:h-9 sm:w-9">
                <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 sm:w-5 sm:h-5 bg-destructive text-destructive-foreground text-[10px] sm:text-xs font-medium rounded-full flex items-center justify-center shadow-sm">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 bg-popover/95 backdrop-blur-md">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span className="text-sm font-medium">Notificações</span>
                <Button variant="ghost" size="sm" className="h-auto p-0 text-xs text-primary hover:text-primary-light">
                  Marcar todas como lidas
                </Button>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-[320px] overflow-y-auto scrollbar-thin">
                {notifications.map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    className={cn(
                      "flex flex-col items-start gap-1 p-3 cursor-pointer focus:bg-secondary/80",
                      notification.unread && "bg-primary/5"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-medium text-sm text-foreground">{notification.title}</span>
                      <span className="text-xs text-muted-foreground">{notification.time}</span>
                    </div>
                    <span className="text-xs text-muted-foreground line-clamp-1">{notification.description}</span>
                  </DropdownMenuItem>
                ))}
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="justify-center text-sm text-primary cursor-pointer hover:text-primary-light">
                Ver todas as notificações
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
