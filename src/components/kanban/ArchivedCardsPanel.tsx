import { ArchiveRestore, Calendar, DollarSign, User, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useArchivedCards, useArchiveKanbanCard } from '@/hooks/useKanban';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

function formatCurrency(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

interface ArchivedCardsPanelProps {
  trigger: React.ReactNode;
}

export function ArchivedCardsPanel({ trigger }: ArchivedCardsPanelProps) {
  const { data: archivedCards, isLoading } = useArchivedCards();
  const restoreMutation = useArchiveKanbanCard();

  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[540px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ArchiveRestore className="w-5 h-5" />
            Cards Arquivados
          </SheetTitle>
          <SheetDescription>
            {archivedCards?.length || 0} cards arquivados
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-120px)] mt-6 pr-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : archivedCards?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ArchiveRestore className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Nenhum card arquivado</p>
            </div>
          ) : (
            <div className="space-y-3">
              {archivedCards?.map((card) => (
                <div
                  key={card.id}
                  className="p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-accent flex items-center justify-center">
                        <span className="text-xs font-semibold text-primary">
                          {card.patient?.full_name
                            ? getInitials(card.patient.full_name)
                            : 'N/A'}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {card.patient?.full_name || card.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {card.procedure?.name || 'Sem procedimento'}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        restoreMutation.mutate({ cardId: card.id, archive: false })
                      }
                      disabled={restoreMutation.isPending}
                      className="gap-1"
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      Restaurar
                    </Button>
                  </div>

                  {/* Original column badge */}
                  {card.column && (
                    <Badge
                      variant="outline"
                      className="mb-2"
                      style={{
                        borderColor: card.column.color || undefined,
                        color: card.column.color || undefined,
                      }}
                    >
                      {card.column.name}
                    </Badge>
                  )}

                  {/* Meta */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {card.estimated_value && (
                      <div className="flex items-center gap-1 text-success">
                        <DollarSign className="w-3.5 h-3.5" />
                        {formatCurrency(card.estimated_value)}
                      </div>
                    )}
                    {card.due_date && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {format(new Date(card.due_date), 'dd/MM/yyyy')}
                      </div>
                    )}
                    {card.assigned?.full_name && (
                      <div className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {card.assigned.full_name}
                      </div>
                    )}
                  </div>

                  {/* Archived date */}
                  {card.archived_at && (
                    <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                      Arquivado em {format(new Date(card.archived_at), 'dd/MM/yyyy HH:mm')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
