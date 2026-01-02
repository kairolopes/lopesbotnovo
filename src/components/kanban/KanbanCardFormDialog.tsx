import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { usePatientsList } from '@/hooks/usePatientsList';
import { useProcedures } from '@/hooks/useProcedures';
import { useKanbanColumns, useCreateKanbanCard } from '@/hooks/useKanban';
import { Loader2 } from 'lucide-react';

const cardFormSchema = z.object({
  patient_id: z.string().min(1, 'Selecione um paciente'),
  column_id: z.string().min(1, 'Selecione uma coluna'),
  procedure_id: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']),
  estimated_value: z.string().optional(),
  due_date: z.string().optional(),
  description: z.string().max(500, 'Descrição muito longa').optional(),
});

type CardFormData = z.infer<typeof cardFormSchema>;

interface KanbanCardFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultColumnId?: string;
}

export function KanbanCardFormDialog({ 
  open, 
  onOpenChange,
  defaultColumnId 
}: KanbanCardFormDialogProps) {
  const { data: patients, isLoading: loadingPatients } = usePatientsList();
  const { data: procedures, isLoading: loadingProcedures } = useProcedures();
  const { data: columns, isLoading: loadingColumns } = useKanbanColumns();
  const createCard = useCreateKanbanCard();

  const form = useForm<CardFormData>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: {
      patient_id: '',
      column_id: defaultColumnId || '',
      procedure_id: '',
      priority: 'medium',
      estimated_value: '',
      due_date: '',
      description: '',
    },
  });

  const onSubmit = async (data: CardFormData) => {
    const selectedPatient = patients?.find(p => p.id === data.patient_id);
    const selectedProcedure = procedures?.find(p => p.id === data.procedure_id);
    
    // Get the highest position in the selected column
    const targetColumn = columns?.find(c => c.id === data.column_id);
    const maxPosition = targetColumn?.cards.length || 0;

    await createCard.mutateAsync({
      title: `${selectedPatient?.full_name || 'Novo Card'} - ${selectedProcedure?.name || 'Sem procedimento'}`,
      patient_id: data.patient_id,
      column_id: data.column_id,
      procedure_id: data.procedure_id || null,
      priority: data.priority,
      estimated_value: data.estimated_value ? parseFloat(data.estimated_value) : null,
      due_date: data.due_date || null,
      description: data.description || null,
      position: maxPosition,
    });

    form.reset();
    onOpenChange(false);
  };

  const isLoading = loadingPatients || loadingProcedures || loadingColumns;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Novo Card no Kanban</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="patient_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Paciente *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o paciente" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {patients?.map((patient) => (
                          <SelectItem key={patient.id} value={patient.id}>
                            {patient.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="column_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coluna *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a coluna" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {columns?.map((column) => (
                          <SelectItem key={column.id} value={column.id}>
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: column.color || '#3b82f6' }}
                              />
                              {column.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="procedure_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Procedimento de Interesse</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o procedimento" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {procedures?.map((proc) => (
                          <SelectItem key={proc.id} value={proc.id}>
                            {proc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prioridade</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Baixa</SelectItem>
                          <SelectItem value="medium">Média</SelectItem>
                          <SelectItem value="high">Alta</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="estimated_value"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valor Estimado (R$)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0,00"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="due_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data Limite</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Informações adicionais..."
                        className="resize-none"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createCard.isPending}
                  className="bg-primary hover:bg-primary-light"
                >
                  {createCard.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Criando...
                    </>
                  ) : (
                    'Criar Card'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
