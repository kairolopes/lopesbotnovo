import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadConversationsCount } from '@/hooks/useUnreadConversationsCount';
import {
  LayoutDashboard,
  MessageCircle,
  Users,
  Calendar,
  Columns3,
  Stethoscope,
  DollarSign,
  BarChart3,
  Settings,
  Image,
  FileText,
  LogOut,
  Workflow,
  X,
  ChevronRight,
  TrendingUp,
  Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import drAlexandreLogo from '@/assets/dr-alexandre-logo.png';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  isMobile: boolean;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: MessageCircle, label: 'WhatsApp', path: '/whatsapp' },
  { icon: Users, label: 'Pacientes', path: '/pacientes' },
  { icon: Calendar, label: 'Agenda', path: '/agenda' },
  { icon: Columns3, label: 'Kanban', path: '/kanban' },
  { icon: TrendingUp, label: 'Marketing', path: '/marketing' },
  { icon: Stethoscope, label: 'Procedimentos', path: '/procedimentos' },
  { icon: FileText, label: 'Exames', path: '/exames' },
  { icon: Image, label: 'Galeria', path: '/galeria' },
  { icon: DollarSign, label: 'Financeiro', path: '/financeiro' },
  { icon: Workflow, label: 'Fluxos', path: '/fluxos' },
  { icon: BarChart3, label: 'Relatórios', path: '/relatorios' },
  { icon: Settings, label: 'Configurações', path: '/configuracoes' },
  { icon: Shield, label: 'Usuários', path: '/usuarios' },
];

export function Sidebar({ open, onClose, isMobile }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { unreadCount } = useUnreadConversationsCount();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleNavClick = () => {
    if (isMobile) {
      onClose();
    }
  };

  const userInitials = user?.user_metadata?.full_name
    ? user.user_metadata.full_name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  const userName = user?.user_metadata?.full_name || user?.email || 'Usuário';

  if (isMobile && !open) return null;

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-50 h-screen w-72 bg-sidebar flex flex-col",
        "transform transition-transform duration-300 ease-out",
        isMobile && !open && "-translate-x-full",
        isMobile && open && "translate-x-0 shadow-2xl"
      )}
    >
      {/* Logo */}
      <div className="h-20 flex items-center justify-between px-6 border-b border-sidebar-border/30">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-sm p-1.5 shadow-lg shadow-primary/20">
            <img 
              src={drAlexandreLogo} 
              alt="Dr. Alexandre Engell" 
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="font-display font-bold text-xl text-sidebar-foreground tracking-tight">
              ANGELL
            </span>
            <p className="text-[10px] text-sidebar-foreground/50 uppercase tracking-widest">
              Cirurgia Plástica
            </p>
          </div>
        </div>
        
        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
          >
            <X className="w-5 h-5" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-4 overflow-y-auto scrollbar-thin">
        <div className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={handleNavClick}
                className={cn(
                  "nav-item group relative",
                  isActive && "nav-item-active"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-sidebar-primary rounded-r-full" />
                )}
                <item.icon className={cn(
                  "w-5 h-5 flex-shrink-0 transition-colors",
                  isActive ? "text-sidebar-primary" : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground"
                )} />
                <span className={cn(
                  "flex-1 transition-colors",
                  isActive ? "text-sidebar-primary font-semibold" : "text-sidebar-foreground/80 group-hover:text-sidebar-foreground"
                )}>
                  {item.label}
                </span>
                
                <AnimatePresence mode="wait">
                  {item.path === '/whatsapp' && unreadCount > 0 ? (
                    <motion.span
                      key={unreadCount}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      className="bg-accent text-accent-foreground text-xs font-bold px-2.5 py-1 rounded-full min-w-[28px] text-center"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </motion.span>
                  ) : (
                    <ChevronRight className={cn(
                      "w-4 h-4 opacity-0 group-hover:opacity-50 transition-opacity",
                      isActive && "opacity-50"
                    )} />
                  )}
                </AnimatePresence>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-sidebar-border/30">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-sidebar-accent/30 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-bold text-white">{userInitials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-sidebar-foreground truncate">
              {userName}
            </p>
            <p className="text-xs text-sidebar-foreground/50 truncate">
              {user?.email}
            </p>
          </div>
        </div>
        
        <Button
          variant="ghost"
          onClick={handleSignOut}
          className="w-full justify-start gap-3 text-sidebar-foreground/60 hover:text-destructive hover:bg-destructive/10 h-11 rounded-xl"
        >
          <LogOut className="w-4 h-4" />
          <span className="text-sm font-medium">Sair da conta</span>
        </Button>
      </div>
    </aside>
  );
}
