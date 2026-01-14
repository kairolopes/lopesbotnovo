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
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useHeaderNotifications } from '@/hooks/useHeaderNotifications';
import { motion, AnimatePresence } from 'framer-motion';

interface HeaderProps {
  onToggleSidebar: () => void;
}

const quickActions = [
  { icon: User, label: 'Novo Paciente', description: 'Cadastrar paciente', color: 'bg-info/10 text-info' },
  { icon: Calendar, label: 'Agendar', description: 'Nova consulta', color: 'bg-success/10 text-success' },
  { icon: MessageCircle, label: 'Mensagem', description: 'Enviar WhatsApp', color: 'bg-primary/10 text-primary' },
  { icon: DollarSign, label: 'Lançamento', description: 'Registrar receita', color: 'bg-warning/10 text-warning' },
];

export function Header({ onToggleSidebar }: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useHeaderNotifications();

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'lead':
        return '🎉';
      case 'appointment_confirmed':
        return '✅';
      case 'appointment_new':
        return '📅';
      default:
        return '🔔';
    }
  };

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
                <AnimatePresence>
                  {unreadCount > 0 && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                      className="absolute -top-1 -right-1"
                    >
                      <Badge 
                        variant="destructive" 
                        className="h-5 min-w-5 px-1.5 text-[10px] font-bold rounded-full flex items-center justify-center shadow-lg"
                      >
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </Badge>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-2 rounded-xl">
              <DropdownMenuLabel className="flex items-center justify-between px-2 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Notificações</span>
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                      {unreadCount} nova{unreadCount > 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>
                {unreadCount > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={(e) => {
                      e.preventDefault();
                      markAllAsRead();
                    }}
                    className="h-auto p-1 text-xs text-primary hover:text-primary/80 font-medium gap-1"
                  >
                    <Check className="w-3 h-3" />
                    Marcar lidas
                  </Button>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="my-1" />
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">Nenhuma notificação</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      Novas notificações aparecerão aqui
                    </p>
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {notifications.map((notification, index) => (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ delay: index * 0.05 }}
                      >
                        <DropdownMenuItem
                          onClick={() => markAsRead(notification.id)}
                          className={cn(
                            "flex flex-col items-start gap-1.5 p-3 cursor-pointer rounded-lg my-0.5 transition-colors",
                            notification.unread && "bg-primary/5 hover:bg-primary/10"
                          )}
                        >
                          <div className="flex items-center justify-between w-full gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-base">{getNotificationIcon(notification.type)}</span>
                              <span className="font-medium text-sm">{notification.title.replace(/^[^\s]+\s/, '')}</span>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-xs text-muted-foreground">{notification.time}</span>
                              {notification.unread && (
                                <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                              )}
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground line-clamp-2 pl-6">
                            {notification.description}
                          </span>
                        </DropdownMenuItem>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>
              {notifications.length > 0 && (
                <>
                  <DropdownMenuSeparator className="my-1" />
                  <DropdownMenuItem className="justify-center text-sm text-primary cursor-pointer font-medium p-2 rounded-lg">
                    Ver todas as notificações
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
