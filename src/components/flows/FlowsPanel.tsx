import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Play, 
  Edit, 
  Trash2, 
  MessageSquare,
  Image,
  Video,
  Clock,
  Loader2,
  Workflow
} from "lucide-react";
import { useWhatsAppFlows, useDeleteFlow, useUpdateFlow } from "@/hooks/useWhatsAppFlows";
import { FlowCreatorDialog } from "./FlowCreatorDialog";
import { FlowPreviewDialog } from "./FlowPreviewDialog";
import { FlowEditorDialog } from "./FlowEditorDialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export function FlowsPanel() {
  const [search, setSearch] = useState("");
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [previewFlowId, setPreviewFlowId] = useState<string | null>(null);
  const [editFlowId, setEditFlowId] = useState<string | null>(null);
  const [deleteFlowId, setDeleteFlowId] = useState<string | null>(null);

  const { data: flows, isLoading } = useWhatsAppFlows();
  const deleteFlow = useDeleteFlow();
  const updateFlow = useUpdateFlow();

  const filteredFlows = flows?.filter(flow =>
    flow.name.toLowerCase().includes(search.toLowerCase()) ||
    flow.description?.toLowerCase().includes(search.toLowerCase())
  );

  const handleToggleActive = (flowId: string, currentActive: boolean) => {
    updateFlow.mutate({
      flowId,
      flowData: { is_active: !currentActive },
    });
  };

  const handleDelete = () => {
    if (deleteFlowId) {
      deleteFlow.mutate(deleteFlowId);
      setDeleteFlowId(null);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Workflow className="h-5 w-5 text-primary" />
          <h2 className="font-semibold text-lg">Fluxos de WhatsApp</h2>
        </div>
        <Button onClick={() => setCreatorOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Criar Fluxo
        </Button>
      </div>

      <div className="p-4 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar fluxos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredFlows?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Workflow className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Nenhum fluxo encontrado</p>
              <p className="text-sm">Crie seu primeiro fluxo com IA</p>
            </div>
          ) : (
            filteredFlows?.map((flow) => (
              <Card key={flow.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium truncate">{flow.name}</h3>
                        <Badge variant={flow.is_active ? "default" : "secondary"}>
                          {flow.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>
                      
                      {flow.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {flow.description}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <Badge variant="outline" className="text-xs">
                          {flow.category}
                        </Badge>
                        {flow.trigger_keyword && (
                          <Badge variant="secondary" className="text-xs font-mono">
                            #{flow.trigger_keyword}
                          </Badge>
                        )}
                        <span>
                          {format(new Date(flow.created_at), "dd/MM/yyyy", { locale: ptBR })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewFlowId(flow.id)}
                      >
                        <Play className="h-4 w-4 mr-1" />
                        Ver
                      </Button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setPreviewFlowId(flow.id)}>
                            <Play className="h-4 w-4 mr-2" />
                            Visualizar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setEditFlowId(flow.id)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleActive(flow.id, flow.is_active)}>
                            {flow.is_active ? "Desativar" : "Ativar"}
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => setDeleteFlowId(flow.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>

      <FlowCreatorDialog open={creatorOpen} onOpenChange={setCreatorOpen} />
      
      <FlowPreviewDialog 
        flowId={previewFlowId} 
        open={!!previewFlowId} 
        onOpenChange={(open) => !open && setPreviewFlowId(null)} 
      />

      <FlowEditorDialog
        flowId={editFlowId}
        open={!!editFlowId}
        onOpenChange={(open) => !open && setEditFlowId(null)}
      />

      <AlertDialog open={!!deleteFlowId} onOpenChange={(open) => !open && setDeleteFlowId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir fluxo?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O fluxo será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
