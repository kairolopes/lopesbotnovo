import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  ChevronLeft,
  Sparkles,
  Image,
  FileText,
  LogOut,
  Workflow,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SidebarProps {
  collapsed: boolean;
  open: boolean;
  onToggle: () => void;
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

export function Sidebar({ collapsed, open, onToggle, onClose, isMobile }: SidebarProps) {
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

  const sidebarWidth = collapsed && !isMobile ? 72 : 256;
  const showLabels = !collapsed || isMobile;

  // Don't render on mobile if closed
  if (isMobile && !open) return null;

  return (
    <TooltipProvider delayDuration={0}>
      <motion.aside
        initial={isMobile ? { x: -256 } : false}
        animate={{ 
          width: isMobile ? 280 : sidebarWidth,
          x: 0 
        }}
        exit={isMobile ? { x: -280 } : undefined}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className={cn(
          "h-screen bg-sidebar flex flex-col z-50",
          isMobile 
            ? "fixed left-0 top-0 shadow-xl" 
            : "fixed left-0 top-0"
        )}
      >
        {/* Logo Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border/50">
          <AnimatePresence mode="wait">
            {showLabels ? (
              <motion.div
                key="full-logo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-accent flex items-center justify-center shadow-sm">
                  <Sparkles className="w-5 h-5 text-primary" />
                </div>
                <span className="font-display font-bold text-xl text-sidebar-foreground tracking-tight">
                  ANGELL
                </span>
              </motion.div>
            ) : (
              <motion.div
                key="icon-logo"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="w-9 h-9 rounded-xl bg-gradient-accent flex items-center justify-center shadow-sm mx-auto"
              >
                <Sparkles className="w-5 h-5 text-primary" />
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Toggle/Close Button */}
          {isMobile ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            >
              <X className="w-5 h-5" />
            </Button>
          ) : (
            <button
              onClick={onToggle}
              className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200",
                "hover:bg-sidebar-accent/50 text-sidebar-foreground/60 hover:text-sidebar-foreground",
                collapsed && "mx-auto"
              )}
            >
              <ChevronLeft className={cn(
                "w-4 h-4 transition-transform duration-300",
                collapsed && "rotate-180"
              )} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 overflow-y-auto scrollbar-thin">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              
              const linkContent = (
                <NavLink
                  to={item.path}
                  onClick={handleNavClick}
                  className={cn(
                    "nav-item relative group",
                    isActive && "nav-item-active"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute inset-0 bg-sidebar-accent rounded-lg"
                      transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                    />
                  )}
                  <item.icon className={cn(
                    "w-5 h-5 relative z-10 transition-colors flex-shrink-0",
                    isActive ? "text-sidebar-primary" : "text-sidebar-foreground/70"
                  )} />
                  
                  {showLabels && (
                    <span className={cn(
                      "relative z-10 whitespace-nowrap flex-1",
                      isActive ? "text-sidebar-primary font-medium" : ""
                    )}>
                      {item.label}
                    </span>
                  )}
                  
                  {item.badge && showLabels && (
                    <span className="ml-auto relative z-10 bg-destructive text-destructive-foreground text-xs font-medium px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                  
                  {item.badge && !showLabels && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full" />
                  )}
                </NavLink>
              );

              // Wrap with tooltip when collapsed on desktop
              if (collapsed && !isMobile) {
                return (
                  <li key={item.path}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        {linkContent}
                      </TooltipTrigger>
                      <TooltipContent side="right" className="font-medium">
                        {item.label}
                        {item.badge && (
                          <span className="ml-2 bg-destructive text-destructive-foreground text-xs px-1.5 py-0.5 rounded-full">
                            {item.badge}
                          </span>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </li>
                );
              }

              return <li key={item.path}>{linkContent}</li>;
            })}
          </ul>
        </nav>

        {/* User Section */}
        <div className="p-3 border-t border-sidebar-border/50 space-y-2">
          <div className={cn(
            "flex items-center gap-3 p-2.5 rounded-lg",
            "hover:bg-sidebar-accent/50 transition-colors cursor-pointer",
            !showLabels && "justify-center"
          )}>
            <div className="w-9 h-9 rounded-full bg-gradient-accent flex items-center justify-center flex-shrink-0 shadow-sm">
              <span className="text-sm font-semibold text-primary">{userInitials}</span>
            </div>
            {showLabels && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {user?.user_metadata?.full_name || user?.email || 'Usuário'}
                </p>
                <p className="text-xs text-sidebar-foreground/50 truncate">
                  {user?.email}
                </p>
              </div>
            )}
          </div>
          
          {showLabels ? (
            <Button
              variant="ghost"
              onClick={handleSignOut}
              className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-destructive hover:bg-sidebar-accent/50"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm">Sair</span>
            </Button>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleSignOut}
                  className="w-full text-sidebar-foreground/70 hover:text-destructive hover:bg-sidebar-accent/50"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Sair</TooltipContent>
            </Tooltip>
          )}
        </div>
      </motion.aside>
    </TooltipProvider>
  );
}
