import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useProcedures } from "@/hooks/useProcedures";
import { useCreateTrackingLink, useUpdateTrackingLink, TrackingLink } from "@/hooks/useTrackingLinks";
import { Loader2 } from "lucide-react";

const SOURCE_OPTIONS = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "google", label: "Google Ads" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
  { value: "indicacao", label: "Indicação" },
  { value: "site", label: "Site" },
  { value: "outro", label: "Outro" },
];

const formSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  source: z.string().min(1, "Origem é obrigatória"),
  whatsapp_number: z.string().min(10, "Número de WhatsApp inválido"),
  procedure_id: z.string().optional(),
  default_message: z.string().optional(),
  utm_source: z.string().optional(),
  utm_medium: z.string().optional(),
  utm_campaign: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface TrackingLinkFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingLink?: TrackingLink | null;
}

export const TrackingLinkFormDialog = ({
  open,
  onOpenChange,
  editingLink,
}: TrackingLinkFormDialogProps) => {
  const { data: procedures } = useProcedures();
  const createMutation = useCreateTrackingLink();
  const updateMutation = useUpdateTrackingLink();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      source: "",
      whatsapp_number: "",
      procedure_id: "",
      default_message: "",
      utm_source: "",
      utm_medium: "",
      utm_campaign: "",
    },
  });

  useEffect(() => {
    if (editingLink) {
      form.reset({
        name: editingLink.name,
        source: editingLink.source,
        whatsapp_number: editingLink.whatsapp_number,
        procedure_id: editingLink.procedure_id || "",
        default_message: editingLink.default_message || "",
        utm_source: editingLink.utm_source || "",
        utm_medium: editingLink.utm_medium || "",
        utm_campaign: editingLink.utm_campaign || "",
      });
    } else {
      form.reset({
        name: "",
        source: "",
        whatsapp_number: "",
        procedure_id: "",
        default_message: "",
        utm_source: "",
        utm_medium: "",
        utm_campaign: "",
      });
    }
  }, [editingLink, form]);

  const onSubmit = async (data: FormData) => {
    if (editingLink) {
      const updatePayload = {
        ...data,
        procedure_id: data.procedure_id || undefined,
      };
      await updateMutation.mutateAsync({ id: editingLink.id, data: updatePayload });
    } else {
      const createPayload = {
        name: data.name,
        source: data.source,
        whatsapp_number: data.whatsapp_number,
        procedure_id: data.procedure_id || undefined,
        default_message: data.default_message,
        utm_source: data.utm_source,
        utm_medium: data.utm_medium,
        utm_campaign: data.utm_campaign,
      };
      await createMutation.mutateAsync(createPayload);
    }
    onOpenChange(false);
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingLink ? "Editar Tracking Link" : "Novo Tracking Link"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome da Campanha</FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: Rinoplastia Janeiro 2024" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="source"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Origem</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SOURCE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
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
                name="whatsapp_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número WhatsApp</FormLabel>
                    <FormControl>
                      <Input placeholder="5562999999999" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="procedure_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Procedimento (opcional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um procedimento..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="">Nenhum</SelectItem>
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

            <FormField
              control={form.control}
              name="default_message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mensagem Padrão</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Olá! Vi o anúncio no Instagram sobre rinoplastia e gostaria de mais informações!"
                      className="min-h-[80px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="border-t pt-4">
              <p className="text-sm font-medium mb-3">Parâmetros UTM (opcional)</p>
              <div className="grid grid-cols-3 gap-3">
                <FormField
                  control={form.control}
                  name="utm_source"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">UTM Source</FormLabel>
                      <FormControl>
                        <Input placeholder="instagram" className="text-sm" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="utm_medium"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">UTM Medium</FormLabel>
                      <FormControl>
                        <Input placeholder="social" className="text-sm" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="utm_campaign"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">UTM Campaign</FormLabel>
                      <FormControl>
                        <Input placeholder="rinoplastia_jan" className="text-sm" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingLink ? "Salvar" : "Criar Link"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
