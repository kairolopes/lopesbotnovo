import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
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
  Sparkles,
  Image,
  FileText,
  LogOut,
  Workflow,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  isMobile: boolean;
}

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: MessageCircle, label: 'WhatsApp', path: '/whatsapp', badge: 12 },
  { icon: Users, label: 'Pacientes', path: '/pacientes' },
  { icon: Calendar, label: 'Agenda', path: '/agenda' },
  { icon: Columns3, label: 'Kanban', path: '/kanban' },
  { icon: Stethoscope, label: 'Procedimentos', path: '/procedimentos' },
  { icon: FileText, label: 'Exames', path: '/exames' },
  { icon: Image, label: 'Galeria', path: '/galeria' },
  { icon: DollarSign, label: 'Financeiro', path: '/financeiro' },
  { icon: Workflow, label: 'Fluxos', path: '/fluxos' },
  { icon: BarChart3, label: 'Relatórios', path: '/relatorios' },
  { icon: Settings, label: 'Configurações', path: '/configuracoes' },
];

export function Sidebar({ open, onClose, isMobile }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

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

  // Hide sidebar on mobile when closed
  if (isMobile && !open) return null;

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-50 h-screen w-64 bg-sidebar flex flex-col border-r border-sidebar-border/30",
        "transform transition-transform duration-300 ease-out",
        isMobile && !open && "-translate-x-full",
        isMobile && open && "translate-x-0 shadow-2xl"
      )}
    >
      {/* Logo Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-sidebar-border/20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent to-accent-light flex items-center justify-center shadow-md shadow-accent/20">
            <Sparkles className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <span className="font-display font-bold text-xl text-sidebar-foreground tracking-tight">
            ANGELL
          </span>
        </div>
        
        {isMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 -mr-2"
          >
            <X className="w-5 h-5" />
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 overflow-y-auto scrollbar-thin">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={handleNavClick}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive 
                      ? "bg-sidebar-accent text-sidebar-primary" 
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5 flex-shrink-0",
                    isActive ? "text-sidebar-primary" : ""
                  )} />
                  <span className="flex-1">{item.label}</span>
                  
                  {item.badge && (
                    <span className="bg-destructive text-destructive-foreground text-xs font-semibold px-2 py-0.5 rounded-full min-w-[24px] text-center">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-3 border-t border-sidebar-border/20">
        <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-sidebar-accent/30 transition-colors cursor-pointer mb-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent to-accent-light flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="text-sm font-semibold text-sidebar-primary-foreground">{userInitials}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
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
          className="w-full justify-start gap-3 text-sidebar-foreground/60 hover:text-destructive hover:bg-sidebar-accent/30 h-10"
        >
          <LogOut className="w-4 h-4" />
          <span className="text-sm">Sair</span>
        </Button>
      </div>
    </aside>
  );
}
