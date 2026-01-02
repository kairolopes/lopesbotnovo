import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  Calendar as CalendarIcon,
  User,
  Stethoscope,
  MapPin,
  Video,
  MessageSquare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useAppointments, useDoctors, useConfirmAppointment, useCancelAppointment } from '@/hooks/useAppointments';
import { format, addDays, subDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, isToday, addWeeks, subWeeks, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { AppointmentFormDialog } from '@/components/appointments/AppointmentFormDialog';

const hours = Array.from({ length: 12 }, (_, i) => i + 8); // 8h - 19h

const typeConfig: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  avaliacao: { 
    label: 'Avaliação', 
    color: 'text-blue-700 dark:text-blue-300',
    bgColor: 'bg-blue-50 dark:bg-blue-950/50',
    borderColor: 'border-l-blue-500'
  },
  retorno: { 
    label: 'Retorno', 
    color: 'text-emerald-700 dark:text-emerald-300',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/50',
    borderColor: 'border-l-emerald-500'
  },
  procedimento: { 
    label: 'Procedimento', 
    color: 'text-rose-700 dark:text-rose-300',
    bgColor: 'bg-rose-50 dark:bg-rose-950/50',
    borderColor: 'border-l-rose-500'
  },
  pos_op: { 
    label: 'Pós-op', 
    color: 'text-amber-700 dark:text-amber-300',
    bgColor: 'bg-amber-50 dark:bg-amber-950/50',
    borderColor: 'border-l-amber-500'
  },
  revisao: { 
    label: 'Revisão', 
    color: 'text-purple-700 dark:text-purple-300',
    bgColor: 'bg-purple-50 dark:bg-purple-950/50',
    borderColor: 'border-l-purple-500'
  },
};

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
  agendado: { label: 'Agendado', variant: 'secondary' },
  confirmado: { label: 'Confirmado', variant: 'default' },
  em_espera: { label: 'Em Espera', variant: 'outline' },
  em_atendimento: { label: 'Em Atendimento', variant: 'default' },
  concluido: { label: 'Concluído', variant: 'secondary' },
  cancelado: { label: 'Cancelado', variant: 'destructive' },
  falta: { label: 'Falta', variant: 'destructive' },
};

export default function Agenda() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { data: appointments, isLoading } = useAppointments(selectedDate, selectedDoctor || undefined);
  const { data: doctors } = useDoctors();
  const confirmMutation = useConfirmAppointment();
  const cancelMutation = useCancelAppointment();

  const formatDate = (date: Date) => {
    return format(date, "EEEE, d 'de' MMMM", { locale: ptBR });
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

  const handlePrevDay = () => {
    if (view === 'month') {
      setCurrentDate(subWeeks(currentDate, 4));
    } else if (view === 'week') {
      setCurrentDate(subWeeks(currentDate, 1));
      setSelectedDate(subWeeks(selectedDate, 1));
    } else {
      setSelectedDate(subDays(selectedDate, 1));
      setCurrentDate(subDays(selectedDate, 1));
    }
  };

  const handleNextDay = () => {
    if (view === 'month') {
      setCurrentDate(addWeeks(currentDate, 4));
    } else if (view === 'week') {
      setCurrentDate(addWeeks(currentDate, 1));
      setSelectedDate(addWeeks(selectedDate, 1));
    } else {
      setSelectedDate(addDays(selectedDate, 1));
      setCurrentDate(addDays(selectedDate, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
    setSelectedDate(new Date());
  };

  // Generate mini calendar days
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Get appointments for a specific day
  const getAppointmentsForDay = (date: Date) => {
    return (appointments || []).filter((apt: any) => 
      isSameDay(new Date(apt.scheduled_at), date)
    );
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-primary" />
            </div>
            Agenda Médica
          </h1>
          <p className="text-muted-foreground mt-1 capitalize">
            {formatDate(selectedDate)}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* View Toggle */}
          <div className="flex items-center bg-muted/50 rounded-xl p-1">
            {['day', 'week', 'month'].map((v) => (
              <button
                key={v}
                onClick={() => setView(v as 'day' | 'week' | 'month')}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
                  view === v
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {v === 'day' ? 'Dia' : v === 'week' ? 'Semana' : 'Mês'}
              </button>
            ))}
          </div>

          {/* Date Navigation */}
          <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-lg"
              onClick={handlePrevDay}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-9 px-4 rounded-lg font-medium"
              onClick={handleToday}
            >
              Hoje
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-lg"
              onClick={handleNextDay}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <Button 
            className="gap-2 rounded-xl shadow-md hover:shadow-lg transition-shadow"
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
        defaultDate={selectedDate}
      />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Left Panel - Mini Calendar & Doctors */}
        <div className="xl:col-span-1 space-y-6">
          {/* Mini Calendar */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-elevated p-4"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">
                {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
              </h3>
              <div className="flex gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={() => setCurrentDate(subWeeks(currentDate, 4))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onClick={() => setCurrentDate(addWeeks(currentDate, 4))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, i) => (
                <div key={i} className="text-center text-xs font-medium text-muted-foreground py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const dayAppointments = getAppointmentsForDay(day);
                const hasAppointments = dayAppointments.length > 0;
                
                return (
                  <button
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className={cn(
                      "relative aspect-square rounded-lg text-sm transition-all duration-200 hover:bg-muted",
                      !isSameMonth(day, currentDate) && "text-muted-foreground/40",
                      isSameDay(day, selectedDate) && "bg-primary text-primary-foreground hover:bg-primary",
                      isToday(day) && !isSameDay(day, selectedDate) && "ring-2 ring-primary/30"
                    )}
                  >
                    {day.getDate()}
                    {hasAppointments && !isSameDay(day, selectedDate) && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Doctors Filter */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card-elevated p-4"
          >
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-primary" />
              Médicos
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => setSelectedDoctor(null)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                  selectedDoctor === null 
                    ? "bg-primary/10 text-primary" 
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium",
                  selectedDoctor === null ? "bg-primary text-primary-foreground" : "bg-muted"
                )}>
                  <User className="w-4 h-4" />
                </div>
                <span className="font-medium">Todos os médicos</span>
              </button>

              {(doctors || []).map((doctor) => (
                <button
                  key={doctor.id}
                  onClick={() => setSelectedDoctor(doctor.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                    selectedDoctor === doctor.id 
                      ? "bg-primary/10 text-primary" 
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={doctor.avatar_url || ''} />
                    <AvatarFallback className={cn(
                      "text-xs font-medium",
                      selectedDoctor === doctor.id && "bg-primary text-primary-foreground"
                    )}>
                      {getInitials(doctor.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="font-medium truncate">{doctor.full_name}</span>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Legend */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card-elevated p-4"
          >
            <h3 className="font-semibold text-foreground mb-4">Tipos de Consulta</h3>
            <div className="space-y-2">
              {Object.entries(typeConfig).map(([key, config]) => (
                <div key={key} className="flex items-center gap-3">
                  <div className={cn("w-3 h-3 rounded-full", config.bgColor, "ring-2", config.borderColor.replace('border-l-', 'ring-'))} />
                  <span className="text-sm text-muted-foreground">{config.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Panel - Schedule */}
        <div className="xl:col-span-3">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-elevated overflow-hidden"
          >
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="flex">
                {/* Time Column */}
                <div className="w-20 flex-shrink-0 border-r border-border bg-muted/30">
                  <div className="h-16 border-b border-border" />
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="h-24 border-b border-border px-3 py-2 text-right"
                    >
                      <span className="text-xs font-medium text-muted-foreground">
                        {hour.toString().padStart(2, '0')}:00
                      </span>
                    </div>
                  ))}
                </div>

                {/* Day Column */}
                <div className="flex-1 relative">
                  {/* Header */}
                  <div className="h-16 border-b border-border flex items-center justify-center sticky top-0 bg-gradient-to-b from-background to-muted/30 z-10">
                    <div className="text-center">
                      <p className={cn(
                        "text-2xl font-bold",
                        isToday(selectedDate) ? "text-primary" : "text-foreground"
                      )}>
                        {selectedDate.getDate()}
                      </p>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        {format(selectedDate, 'EEE', { locale: ptBR })}
                      </p>
                    </div>
                  </div>

                  {/* Time Slots */}
                  <div className="relative">
                    {hours.map((hour) => (
                      <div
                        key={hour}
                        className="h-24 border-b border-border/50 hover:bg-primary/5 transition-colors cursor-pointer"
                        onClick={() => setIsFormOpen(true)}
                      />
                    ))}

                    {/* Current Time Indicator */}
                    {isToday(selectedDate) && (
                      <div 
                        className="absolute left-0 right-0 flex items-center z-20 pointer-events-none"
                        style={{ 
                          top: `${((new Date().getHours() - 8) * 60 + new Date().getMinutes()) / 60 * 96 + 64}px` 
                        }}
                      >
                        <div className="w-3 h-3 rounded-full bg-destructive -ml-1.5" />
                        <div className="flex-1 h-0.5 bg-destructive/50" />
                      </div>
                    )}

                    {/* Appointments */}
                    <AnimatePresence>
                      {filteredAppointments.map((apt: any) => {
                        const top = getTimePosition(apt.scheduled_at) * 96 + 64;
                        const height = ((apt.duration_minutes || 60) / 60) * 96;
                        const config = typeConfig[apt.type] || typeConfig.avaliacao;
                        const status = statusConfig[apt.status] || statusConfig.agendado;

                        return (
                          <motion.div
                            key={apt.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className={cn(
                              "absolute left-2 right-2 rounded-xl border-l-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden group",
                              config.bgColor,
                              config.borderColor
                            )}
                            style={{ top, height: Math.max(height, 60) }}
                          >
                            <div className="h-full p-3 flex flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <Avatar className="h-8 w-8 ring-2 ring-background">
                                    <AvatarFallback className={cn("text-xs font-semibold", config.color, config.bgColor)}>
                                      {getInitials(apt.patient?.full_name || 'P')}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="min-w-0">
                                    <p className={cn("text-sm font-semibold truncate", config.color)}>
                                      {apt.patient?.full_name || 'Paciente'}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{config.label}</p>
                                  </div>
                                </div>
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem 
                                      className="gap-2"
                                      onClick={() => confirmMutation.mutate(apt.id)}
                                    >
                                      <Check className="w-4 h-4 text-emerald-500" />
                                      Confirmar consulta
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="gap-2">
                                      <Phone className="w-4 h-4 text-blue-500" />
                                      Ligar para paciente
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="gap-2">
                                      <MessageSquare className="w-4 h-4 text-green-500" />
                                      Enviar WhatsApp
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="gap-2">
                                      <Video className="w-4 h-4 text-purple-500" />
                                      Iniciar teleconsulta
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="gap-2 text-destructive focus:text-destructive"
                                      onClick={() => cancelMutation.mutate({ id: apt.id })}
                                    >
                                      <X className="w-4 h-4" />
                                      Cancelar consulta
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>

                              {height > 80 && (
                                <div className="mt-auto pt-2 flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>{format(new Date(apt.scheduled_at), 'HH:mm')} - {apt.duration_minutes || 60}min</span>
                                  </div>
                                  <Badge variant={status.variant} className="text-xs">
                                    {status.label}
                                  </Badge>
                                </div>
                              )}

                              {height <= 80 && (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{format(new Date(apt.scheduled_at), 'HH:mm')}</span>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {[
              { label: 'Total', value: filteredAppointments.length, color: 'text-foreground', bg: 'bg-muted/50' },
              { label: 'Confirmados', value: filteredAppointments.filter((a: any) => a.status === 'confirmado').length, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
              { label: 'Pendentes', value: filteredAppointments.filter((a: any) => a.status === 'agendado').length, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30' },
              { label: 'Cancelados', value: filteredAppointments.filter((a: any) => a.status === 'cancelado').length, color: 'text-rose-600', bg: 'bg-rose-50 dark:bg-rose-950/30' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i }}
                className={cn("rounded-xl p-4", stat.bg)}
              >
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className={cn("text-2xl font-bold mt-1", stat.color)}>{stat.value}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
