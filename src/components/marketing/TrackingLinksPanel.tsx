import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Link,
  MousePointerClick,
  Users,
  TrendingUp,
  Copy,
  MoreVertical,
  Edit,
  Trash2,
  ExternalLink,
  QrCode,
} from "lucide-react";
import { useTrackingLinks, useTrackingLinkStats, useDeleteTrackingLink, useUpdateTrackingLink, TrackingLink } from "@/hooks/useTrackingLinks";
import { TrackingLinkFormDialog } from "./TrackingLinkFormDialog";
import { toast } from "sonner";

const SOURCE_COLORS: Record<string, string> = {
  instagram: "bg-pink-500/10 text-pink-500 border-pink-500/20",
  facebook: "bg-blue-600/10 text-blue-600 border-blue-600/20",
  google: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  tiktok: "bg-black/10 text-black dark:text-white border-black/20",
  youtube: "bg-red-500/10 text-red-500 border-red-500/20",
  indicacao: "bg-green-500/10 text-green-500 border-green-500/20",
  site: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  outro: "bg-gray-500/10 text-gray-500 border-gray-500/20",
};

const SOURCE_LABELS: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  google: "Google Ads",
  tiktok: "TikTok",
  youtube: "YouTube",
  indicacao: "Indicação",
  site: "Site",
  outro: "Outro",
};

export const TrackingLinksPanel = () => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<TrackingLink | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [linkToDelete, setLinkToDelete] = useState<TrackingLink | null>(null);

  const { data: links, isLoading } = useTrackingLinks();
  const { data: stats } = useTrackingLinkStats();
  const deleteMutation = useDeleteTrackingLink();
  const updateMutation = useUpdateTrackingLink();

  const getTrackingUrl = (code: string) => {
    return `${window.location.origin}/t/${code}`;
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(getTrackingUrl(code));
    toast.success("Link copiado para a área de transferência!");
  };

  const handleEdit = (link: TrackingLink) => {
    setEditingLink(link);
    setFormOpen(true);
  };

  const handleDelete = (link: TrackingLink) => {
    setLinkToDelete(link);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (linkToDelete) {
      await deleteMutation.mutateAsync(linkToDelete.id);
      setDeleteDialogOpen(false);
      setLinkToDelete(null);
    }
  };

  const toggleActive = async (link: TrackingLink) => {
    await updateMutation.mutateAsync({
      id: link.id,
      data: { is_active: !link.is_active },
    });
  };

  const handleFormClose = (open: boolean) => {
    setFormOpen(open);
    if (!open) {
      setEditingLink(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Link className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Links Ativos</p>
                <p className="text-2xl font-bold">{stats?.activeLinks || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <MousePointerClick className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Cliques</p>
                <p className="text-2xl font-bold">{stats?.totalClicks || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <Users className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Leads Gerados</p>
                <p className="text-2xl font-bold">{stats?.totalLeads || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <TrendingUp className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Taxa Conversão</p>
                <p className="text-2xl font-bold">
                  {stats?.conversionRate.toFixed(1) || 0}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Links Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Tracking Links</CardTitle>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Link
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Carregando...
            </div>
          ) : !links?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum tracking link criado ainda.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Campanha</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead className="text-center">Cliques</TableHead>
                  <TableHead className="text-center">Leads</TableHead>
                  <TableHead className="text-center">Taxa</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {links.map((link) => {
                  const conversionRate = link.clicks > 0
                    ? ((link.leads_generated / link.clicks) * 100).toFixed(1)
                    : "0.0";

                  return (
                    <TableRow key={link.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{link.name}</p>
                          {link.procedure && (
                            <p className="text-xs text-muted-foreground">
                              {link.procedure.name}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={SOURCE_COLORS[link.source] || SOURCE_COLORS.outro}
                        >
                          {SOURCE_LABELS[link.source] || link.source}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-1 rounded">
                          {link.code}
                        </code>
                      </TableCell>
                      <TableCell className="text-center">{link.clicks}</TableCell>
                      <TableCell className="text-center">{link.leads_generated}</TableCell>
                      <TableCell className="text-center">{conversionRate}%</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={link.is_active ? "default" : "secondary"}
                          className="cursor-pointer"
                          onClick={() => toggleActive(link)}
                        >
                          {link.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyToClipboard(link.code)}
                            title="Copiar link"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => copyToClipboard(link.code)}>
                                <Copy className="h-4 w-4 mr-2" />
                                Copiar Link
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => window.open(getTrackingUrl(link.code), "_blank")}
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Testar Link
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEdit(link)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDelete(link)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Excluir
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <TrackingLinkFormDialog
        open={formOpen}
        onOpenChange={handleFormClose}
        editingLink={editingLink}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Tracking Link?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o link "{linkToDelete?.name}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
