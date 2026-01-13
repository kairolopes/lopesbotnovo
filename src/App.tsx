import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/layout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import WhatsAppInbox from "./pages/WhatsAppInbox";
import Pacientes from "./pages/Pacientes";
import Agenda from "./pages/Agenda";
import Kanban from "./pages/Kanban";
import Procedimentos from "./pages/Procedimentos";
import Financeiro from "./pages/Financeiro";
import Fluxos from "./pages/Fluxos";
import Marketing from "./pages/Marketing";
import Configuracoes from "./pages/Configuracoes";
import Usuarios from "./pages/Usuarios";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import TrackingRedirect from "./pages/TrackingRedirect";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/t/:code" element={<TrackingRedirect />} />
          <Route element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }>
            <Route path="/" element={<Dashboard />} />
            <Route path="/whatsapp" element={<WhatsAppInbox />} />
            <Route path="/pacientes" element={<Pacientes />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/kanban" element={<Kanban />} />
            <Route path="/procedimentos" element={<Procedimentos />} />
            <Route path="/financeiro" element={<Financeiro />} />
            <Route path="/fluxos" element={<Fluxos />} />
            <Route path="/marketing" element={<Marketing />} />
            <Route path="/exames" element={<Dashboard />} />
            <Route path="/galeria" element={<Dashboard />} />
            <Route path="/relatorios" element={<Dashboard />} />
            <Route path="/configuracoes" element={<Configuracoes />} />
            <Route path="/usuarios" element={<Usuarios />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
