import { useState } from 'react';
import { Loader2, Calendar, Clock, User } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useProfiles } from '@/hooks/useUserProfile';

interface ScheduleEvaluationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  patientId: string | null;
  patientName?: string;
  onScheduled?: () => void;
}

export function ScheduleEvaluationDialog({
  open,
  onOpenChange,
  conversationId,
  patientId,
  patientName,
  onScheduled,
}: ScheduleEvaluationDialogProps) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [notes, setNotes] = useState('');
  
  const { profiles, isLoading: isLoadingProfiles } = useProfiles();
  const queryClient = useQueryClient();

  const doctors = profiles?.filter(p => p.role === 'medico') || [];

  const createAppointmentMutation = useMutation({
    mutationFn: async () => {
      if (!patientId) {
        throw new Error('Paciente não vinculado à conversa');
      }

      const scheduledAt = new Date(`${date}T${time}`).toISOString();

      // Create appointment
      const { error: appointmentError } = await supabase
        .from('appointments')
        .insert({
          patient_id: patientId,
          scheduled_at: scheduledAt,
          type: 'avaliacao',
          status: 'agendado',
          doctor_id: doctorId || null,
          notes: notes || null,
          duration_minutes: 60,
        });

      if (appointmentError) throw appointmentError;

      // Update conversation status
      await supabase
        .from('whatsapp_conversations')
        .update({ status: 'avaliacao_agendada' })
        .eq('id', conversationId);
    },
    onSuccess: () => {
      toast.success('Avaliação agendada com sucesso!');
      queryClient.invalidateQueries({ queryKey: ['whatsapp-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      onScheduled?.();
      onOpenChange(false);
      // Reset form
      setDate('');
      setTime('');
      setDoctorId('');
      setNotes('');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao agendar avaliação');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) {
      toast.error('Preencha data e horário');
      return;
    }
    createAppointmentMutation.mutate();
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-card/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Agendar Avaliação
          </DialogTitle>
          <DialogDescription>
            {patientName ? (
              <>Agendar avaliação para <strong>{patientName}</strong></>
            ) : patientId ? (
              'Agendar avaliação para o paciente'
            ) : (
              <span className="text-warning">
                ⚠️ Vincule um paciente à conversa antes de agendar
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {!patientId ? (
          <div className="py-8 text-center">
            <User className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground mb-4">
              Para agendar uma avaliação, primeiro é necessário criar ou vincular um paciente a esta conversa.
            </p>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">Data *</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  min={today}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">Horário *</Label>
                <Input
                  id="time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Médico</Label>
              <Select value={doctorId} onValueChange={setDoctorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um médico (opcional)" />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingProfiles ? (
                    <div className="p-2 text-center">
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    </div>
                  ) : doctors.length === 0 ? (
                    <div className="p-2 text-sm text-muted-foreground text-center">
                      Nenhum médico cadastrado
                    </div>
                  ) : (
                    doctors.map((doctor) => (
                      <SelectItem key={doctor.id} value={doctor.id}>
                        {doctor.full_name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas sobre a avaliação..."
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createAppointmentMutation.isPending}>
                {createAppointmentMutation.isPending && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Agendar
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
