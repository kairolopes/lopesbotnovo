import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { 
  StickyNote, 
  UserPlus, 
  CheckCircle, 
  ArrowRight, 
  FileText, 
  Archive,
  Trash2,
  Edit
} from 'lucide-react';
import { KanbanCardWithRelations } from '@/hooks/useKanban';

interface KanbanCardActionsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: KanbanCardWithRelations | null;
  onAddNote: () => void;
  onTransfer: () => void;
  onResolve: () => void;
  onMoveToColumn: () => void;
  onViewDetails: () => void;
  onArchive: () => void;
  onEdit: () => void;
}

export function KanbanCardActionsSheet({
  open,
  onOpenChange,
  card,
  onAddNote,
  onTransfer,
  onResolve,
  onMoveToColumn,
  onViewDetails,
  onArchive,
  onEdit,
}: KanbanCardActionsSheetProps) {
  if (!card) return null;

  const actions = [
    {
      icon: Edit,
      label: 'Editar Card',
      description: 'Modificar título, descrição e dados',
      onClick: onEdit,
      color: 'text-blue-500',
    },
    {
      icon: StickyNote,
      label: 'Adicionar Anotação',
      description: 'Criar nota destacada em amarelo',
      onClick: onAddNote,
      color: 'text-yellow-500',
    },
    {
      icon: UserPlus,
      label: 'Transferir Responsável',
      description: 'Atribuir a outro usuário',
      onClick: onTransfer,
      color: 'text-purple-500',
    },
    {
      icon: CheckCircle,
      label: 'Marcar como Resolvido',
      description: 'Concluir esta tarefa',
      onClick: onResolve,
      color: 'text-green-500',
    },
    {
      icon: ArrowRight,
      label: 'Mover para Coluna',
      description: 'Transferir para outra etapa',
      onClick: onMoveToColumn,
      color: 'text-indigo-500',
    },
    {
      icon: FileText,
      label: 'Ver Detalhes',
      description: 'Abrir visão completa do card',
      onClick: onViewDetails,
      color: 'text-slate-500',
    },
    {
      icon: Archive,
      label: 'Arquivar',
      description: 'Mover para arquivados',
      onClick: onArchive,
      color: 'text-orange-500',
    },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader className="pb-4">
          <SheetTitle className="text-left line-clamp-1">{card.title}</SheetTitle>
        </SheetHeader>
        
        <div className="space-y-1 pb-6">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant="ghost"
              className="w-full justify-start h-auto py-3 px-4"
              onClick={() => {
                onOpenChange(false);
                action.onClick();
              }}
            >
              <action.icon className={`h-5 w-5 mr-4 ${action.color}`} />
              <div className="text-left">
                <div className="font-medium">{action.label}</div>
                <div className="text-xs text-muted-foreground">{action.description}</div>
              </div>
            </Button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
