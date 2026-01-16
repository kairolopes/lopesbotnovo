import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();
  const location = useLocation();
  const isWhatsAppRoute = location.pathname === '/whatsapp';

  useEffect(() => {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }, [isMobile]);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Mobile Overlay */}
      {sidebarOpen && isMobile && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 transition-opacity"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar 
        open={sidebarOpen}
        onClose={closeSidebar}
        isMobile={isMobile}
      />

      {/* Main Content */}
      <div className={`
        min-h-screen flex flex-col transition-all duration-300
        ${isMobile ? 'ml-0' : 'ml-72'}
      `}>
        <Header onToggleSidebar={toggleSidebar} />

        <main className="flex-1 overflow-auto">
          <div className={cn(
            "container-padding",
            isWhatsAppRoute ? "p-2 sm:px-4 lg:px-6 py-2 lg:py-4" : "py-6 lg:py-8"
          )}>
            <div className={cn(
              "mx-auto animate-in",
              isWhatsAppRoute ? "max-w-full h-full" : "max-w-7xl"
            )}>
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
