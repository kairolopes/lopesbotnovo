import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MoreVertical,
  Check,
  X,
  Phone,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAppointments, useDoctors, useConfirmAppointment, useCancelAppointment } from '@/hooks/useAppointments';
import { format, addDays, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AppointmentFormDialog } from '@/components/appointments/AppointmentFormDialog';

const hours = Array.from({ length: 12 }, (_, i) => i + 8); // 8h - 19h

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const typeColors: Record<string, string> = {
  avaliacao: 'bg-info',
  retorno: 'bg-success',
  procedimento: 'bg-destructive',
  pos_op: 'bg-warning',
  revisao: 'bg-accent',
};

const typeLabels: Record<string, string> = {
  avaliacao: 'Avaliação',
  retorno: 'Retorno',
  procedimento: 'Procedimento',
  pos_op: 'Pós-op',
  revisao: 'Revisão',
};

export default function Agenda() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<'day' | 'week'>('day');
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: appointments, isLoading } = useAppointments(currentDate, selectedDoctor || undefined);
  const { data: doctors } = useDoctors();
  const confirmMutation = useConfirmAppointment();
  const cancelMutation = useCancelAppointment();

  const formatDate = (date: Date) => {
    return format(date, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });
  };

  const getTimePosition = (scheduledAt: string) => {
    const date = new Date(scheduledAt);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return ((hours - 8) * 60 + minutes) / 60;
  };

  const filteredAppointments = selectedDoctor
    ? (appointments || []).filter((apt: any) => apt.doctor?.id === selectedDoctor || apt.doctor?.full_name === selectedDoctor)
    : (appointments || []);

  const handlePrevDay = () => setCurrentDate(subDays(currentDate, 1));
  const handleNextDay = () => setCurrentDate(addDays(currentDate, 1));
  const handleToday = () => setCurrentDate(new Date());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Agenda
          </h1>
          <p className="text-muted-foreground mt-1 capitalize">
            {formatDate(currentDate)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex items-center bg-secondary rounded-lg p-1">
            <button
              onClick={() => setView('day')}
              className={cn(
                "px-3 py-1.5 text-sm rounded-md transition-colors",
                view === 'day'
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Dia
            </button>
            <button
              onClick={() => setView('week')}
              className={cn(
                "px-3 py-1.5 text-sm rounded-md transition-colors",
                view === 'week'
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Semana
            </button>
          </div>

          {/* Date Navigation */}
          <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handlePrevDay}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={handleToday}
            >
              Hoje
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleNextDay}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Button 
            className="gap-2 bg-primary hover:bg-primary-light"
            onClick={() => setIsFormOpen(true)}
          >
            <Plus className="w-4 h-4" />
            Novo Agendamento
          </Button>
        </div>
      </div>

      <AppointmentFormDialog 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen}
        defaultDate={currentDate}
      />

      {/* Doctor Filter */}
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">Médico:</span>
        <div className="flex gap-2">
          <Button
            variant={selectedDoctor === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedDoctor(null)}
          >
            Todos
          </Button>
          {(doctors || []).map((doctor) => (
            <Button
              key={doctor.id}
              variant={selectedDoctor === doctor.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedDoctor(doctor.id)}
              className="gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-primary" />
              {doctor.full_name}
            </Button>
          ))}
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="card-elevated overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="flex">
            {/* Time Column */}
            <div className="w-20 flex-shrink-0 border-r border-border">
              <div className="h-12 border-b border-border" />
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="h-20 border-b border-border px-3 py-1 text-right"
                >
                  <span className="text-xs text-muted-foreground">
                    {hour.toString().padStart(2, '0')}:00
                  </span>
                </div>
              ))}
            </div>

            {/* Day Column(s) */}
            <div className="flex-1 relative">
              {/* Header */}
              <div className="h-12 border-b border-border flex items-center justify-center sticky top-0 bg-card z-10">
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {currentDate.getDate()}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {weekDays[currentDate.getDay()]}
                  </p>
                </div>
              </div>

              {/* Time Slots */}
              <div className="relative">
                {hours.map((hour) => (
                  <div
                    key={hour}
                    className="h-20 border-b border-border hover:bg-secondary/30 transition-colors"
                  />
                ))}

                {/* Appointments */}
                {filteredAppointments.map((apt: any) => {
                  const top = getTimePosition(apt.scheduled_at) * 80 + 48;
                  const height = ((apt.duration_minutes || 60) / 60) * 80;

                  return (
                    <motion.div
                      key={apt.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={cn(
                        "absolute left-1 right-1 rounded-lg p-2 cursor-pointer overflow-hidden",
                        typeColors[apt.type] || 'bg-primary',
                        "text-white"
                      )}
                      style={{ top, height: Math.max(height, 40) }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {apt.patient?.full_name || 'Paciente'}
                          </p>
                          <p className="text-xs opacity-90">{typeLabels[apt.type] || apt.type}</p>
                          <div className="flex items-center gap-1 mt-1 text-xs opacity-80">
                            <Clock className="w-3 h-3" />
                            {format(new Date(apt.scheduled_at), 'HH:mm')} • {apt.duration_minutes || 60}min
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-white/80 hover:text-white hover:bg-white/20"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem 
                              className="gap-2"
                              onClick={() => confirmMutation.mutate(apt.id)}
                            >
                              <Check className="w-4 h-4" />
                              Confirmar
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-2">
                              <Phone className="w-4 h-4" />
                              Ligar
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="gap-2 text-destructive"
                              onClick={() => cancelMutation.mutate({ id: apt.id })}
                            >
                              <X className="w-4 h-4" />
                              Cancelar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {height > 60 && apt.doctor?.full_name && (
                        <p className="text-xs opacity-80 mt-1">{apt.doctor.full_name}</p>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-info" />
          <span className="text-muted-foreground">Avaliação</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-success" />
          <span className="text-muted-foreground">Retorno</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-warning" />
          <span className="text-muted-foreground">Pós-op</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-destructive" />
          <span className="text-muted-foreground">Procedimento</span>
        </div>
      </div>
    </div>
  );
}
