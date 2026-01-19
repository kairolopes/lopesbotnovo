import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface FlowStep {
  id?: string;
  flow_id?: string;
  position: number;
  message_type: 'text' | 'image' | 'video' | 'audio' | 'delay' | 'location';
  content: string | null;
  media_url: string | null;
  delay_seconds: number;
  typing_simulation: boolean;
  // Campos para tipo location
  latitude?: number;
  longitude?: number;
  location_name?: string;
  location_address?: string;
}

// Coordenadas das clínicas
export const CLINIC_LOCATIONS = {
  goiania: {
    latitude: -16.6997,
    longitude: -49.2637,
    name: "Clínica Dr. Alexandre Engell",
    address: "Av. T-4, 1015 - Setor Bueno, Goiânia - GO, CEP 74230-035",
    mapsUrl: "https://maps.app.goo.gl/goiania-clinica-engell"
  },
  portoVelho: {
    latitude: -8.7619,
    longitude: -63.9039,
    name: "Clínica Dr. Alexandre Engell",
    address: "Av. Campos Sales, 2828 - Centro, Porto Velho - RO, CEP 76801-114",
    mapsUrl: "https://maps.app.goo.gl/portovelho-clinica-engell"
  }
};

export interface WhatsAppFlow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  is_active: boolean;
  trigger_keyword: string | null;
  shortcut: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  steps?: FlowStep[];
}

export function useWhatsAppFlows() {
  return useQuery({
    queryKey: ["whatsapp-flows"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("whatsapp_flows")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as WhatsAppFlow[];
    },
  });
}

export function useWhatsAppFlowWithSteps(flowId: string | null) {
  return useQuery({
    queryKey: ["whatsapp-flow", flowId],
    queryFn: async () => {
      if (!flowId) return null;
      
      const { data: flow, error: flowError } = await supabase
        .from("whatsapp_flows")
        .select("*")
        .eq("id", flowId)
        .single();

      if (flowError) throw flowError;

      const { data: steps, error: stepsError } = await supabase
        .from("whatsapp_flow_steps")
        .select("*")
        .eq("flow_id", flowId)
        .order("position", { ascending: true });

      if (stepsError) throw stepsError;

      return { ...flow, steps } as WhatsAppFlow;
    },
    enabled: !!flowId,
  });
}

export function useCreateFlow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (flowData: { 
      name: string; 
      description?: string; 
      category?: string;
      steps: Omit<FlowStep, 'id' | 'flow_id'>[];
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Criar o fluxo
      const { data: flow, error: flowError } = await supabase
        .from("whatsapp_flows")
        .insert({
          name: flowData.name,
          description: flowData.description,
          category: flowData.category || 'geral',
          created_by: user?.id,
        })
        .select()
        .single();

      if (flowError) throw flowError;

      // Criar os passos
      if (flowData.steps.length > 0) {
        const stepsToInsert = flowData.steps.map((step, index) => ({
          flow_id: flow.id,
          position: index,
          message_type: step.message_type,
          content: step.content,
          media_url: step.media_url,
          delay_seconds: step.delay_seconds,
          typing_simulation: step.typing_simulation,
        }));

        const { error: stepsError } = await supabase
          .from("whatsapp_flow_steps")
          .insert(stepsToInsert);

        if (stepsError) throw stepsError;
      }

      return flow;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp-flows"] });
      toast.success("Fluxo criado com sucesso!");
    },
    onError: (error) => {
      console.error("Erro ao criar fluxo:", error);
      toast.error("Erro ao criar fluxo");
    },
  });
}

export function useUpdateFlow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      flowId, 
      flowData, 
      steps 
    }: { 
      flowId: string;
      flowData: Partial<WhatsAppFlow>;
      steps?: Omit<FlowStep, 'id' | 'flow_id'>[];
    }) => {
      // Atualizar fluxo
      const { error: flowError } = await supabase
        .from("whatsapp_flows")
        .update({
          name: flowData.name,
          description: flowData.description,
          category: flowData.category,
          is_active: flowData.is_active,
          trigger_keyword: flowData.trigger_keyword,
        })
        .eq("id", flowId);

      if (flowError) throw flowError;

      // Atualizar passos se fornecidos
      if (steps) {
        // Deletar passos existentes
        await supabase
          .from("whatsapp_flow_steps")
          .delete()
          .eq("flow_id", flowId);

        // Inserir novos passos
        if (steps.length > 0) {
          const stepsToInsert = steps.map((step, index) => ({
            flow_id: flowId,
            position: index,
            message_type: step.message_type,
            content: step.content,
            media_url: step.media_url,
            delay_seconds: step.delay_seconds,
            typing_simulation: step.typing_simulation,
          }));

          const { error: stepsError } = await supabase
            .from("whatsapp_flow_steps")
            .insert(stepsToInsert);

          if (stepsError) throw stepsError;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp-flows"] });
      toast.success("Fluxo atualizado!");
    },
    onError: (error) => {
      console.error("Erro ao atualizar fluxo:", error);
      toast.error("Erro ao atualizar fluxo");
    },
  });
}

export function useDeleteFlow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (flowId: string) => {
      const { error } = await supabase
        .from("whatsapp_flows")
        .delete()
        .eq("id", flowId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp-flows"] });
      toast.success("Fluxo excluído!");
    },
    onError: (error) => {
      console.error("Erro ao excluir fluxo:", error);
      toast.error("Erro ao excluir fluxo");
    },
  });
}

export function useGenerateFlowWithAI() {
  return useMutation({
    mutationFn: async ({ 
      prompt, 
      mediaDescriptions 
    }: { 
      prompt: string; 
      mediaDescriptions?: { type: string; description: string }[] 
    }) => {
      const { data, error } = await supabase.functions.invoke('generate-flow', {
        body: { prompt, mediaDescriptions },
      });

      if (error) throw error;
      return data;
    },
    onError: (error) => {
      console.error("Erro ao gerar fluxo:", error);
      toast.error("Erro ao gerar fluxo com IA");
    },
  });
}

export function useUploadFlowMedia() {
  return useMutation({
    mutationFn: async ({ file, flowId }: { file: File; flowId?: string }) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${flowId || 'temp'}/${crypto.randomUUID()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('flow-media')
        .upload(fileName, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('flow-media')
        .getPublicUrl(data.path);

      return publicUrl;
    },
    onError: (error) => {
      console.error("Erro ao fazer upload:", error);
      toast.error("Erro ao fazer upload do arquivo");
    },
  });
}
