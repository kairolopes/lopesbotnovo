import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useIsMobile } from '@/hooks/use-mobile';
import { useDeviceType } from '@/hooks/useDeviceType';
import { cn } from '@/lib/utils';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isMobile = useIsMobile();
  const deviceType = useDeviceType();
  const location = useLocation();
  const isWhatsAppRoute = location.pathname === '/whatsapp';
  
  // Treat tablet portrait on WhatsApp route as mobile (collapse sidebar)
  const isTabletPortrait = deviceType === 'tablet-portrait';
  const shouldCollapseSidebar = isMobile || (isWhatsAppRoute && isTabletPortrait);

  useEffect(() => {
    if (shouldCollapseSidebar) {
      setSidebarOpen(false);
    }
  }, [shouldCollapseSidebar]);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary/20">
      {/* Mobile Overlay */}
      {sidebarOpen && shouldCollapseSidebar && (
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
        isMobile={shouldCollapseSidebar}
      />

      {/* Main Content */}
      <div className={`
        min-h-screen flex flex-col transition-all duration-300
        ${shouldCollapseSidebar ? 'ml-0' : 'ml-72'}
      `}>
        <Header onToggleSidebar={toggleSidebar} />

        <main className="flex-1 overflow-auto">
          <div className={cn(
            isWhatsAppRoute ? "px-2 sm:px-4 lg:px-6 py-2 lg:py-4" : "container-padding py-6 lg:py-8"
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
