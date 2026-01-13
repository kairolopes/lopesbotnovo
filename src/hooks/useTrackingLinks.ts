import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface TrackingLink {
  id: string;
  code: string;
  name: string;
  source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  procedure_id: string | null;
  default_message: string | null;
  whatsapp_number: string;
  clicks: number;
  leads_generated: number;
  conversions: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  procedure?: {
    id: string;
    name: string;
  } | null;
}

export interface CreateTrackingLinkData {
  name: string;
  source: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  procedure_id?: string;
  default_message?: string;
  whatsapp_number: string;
}

export interface UpdateTrackingLinkData extends Partial<CreateTrackingLinkData> {
  is_active?: boolean;
}

// Generate a unique code for tracking links
const generateCode = (source: string): string => {
  const prefix = source.substring(0, 4).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${random}`;
};

export const useTrackingLinks = () => {
  return useQuery({
    queryKey: ["tracking-links"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tracking_links")
        .select(`
          *,
          procedure:procedures(id, name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as TrackingLink[];
    },
  });
};

export const useTrackingLink = (code: string) => {
  return useQuery({
    queryKey: ["tracking-link", code],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tracking_links")
        .select(`
          *,
          procedure:procedures(id, name)
        `)
        .eq("code", code)
        .single();

      if (error) throw error;
      return data as TrackingLink;
    },
    enabled: !!code,
  });
};

export const useCreateTrackingLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTrackingLinkData) => {
      const { data: user } = await supabase.auth.getUser();
      
      const code = generateCode(data.source);
      
      const { data: result, error } = await supabase
        .from("tracking_links")
        .insert({
          ...data,
          code,
          created_by: user.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tracking-links"] });
      toast.success("Tracking link criado com sucesso!");
    },
    onError: (error) => {
      toast.error(`Erro ao criar tracking link: ${error.message}`);
    },
  });
};

export const useUpdateTrackingLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateTrackingLinkData }) => {
      const { data: result, error } = await supabase
        .from("tracking_links")
        .update(data)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tracking-links"] });
      toast.success("Tracking link atualizado com sucesso!");
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar tracking link: ${error.message}`);
    },
  });
};

export const useDeleteTrackingLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("tracking_links")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tracking-links"] });
      toast.success("Tracking link excluído com sucesso!");
    },
    onError: (error) => {
      toast.error(`Erro ao excluir tracking link: ${error.message}`);
    },
  });
};

export const useIncrementClick = () => {
  return useMutation({
    mutationFn: async (code: string) => {
      // First get current clicks
      const { data: current, error: fetchError } = await supabase
        .from("tracking_links")
        .select("clicks")
        .eq("code", code)
        .single();

      if (fetchError) throw fetchError;

      // Then increment
      const { error } = await supabase
        .from("tracking_links")
        .update({ clicks: (current?.clicks || 0) + 1 })
        .eq("code", code);

      if (error) throw error;
    },
  });
};

export const useTrackingLinkStats = () => {
  return useQuery({
    queryKey: ["tracking-links-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tracking_links")
        .select("*");

      if (error) throw error;

      const totalClicks = data.reduce((sum, link) => sum + (link.clicks || 0), 0);
      const totalLeads = data.reduce((sum, link) => sum + (link.leads_generated || 0), 0);
      const totalConversions = data.reduce((sum, link) => sum + (link.conversions || 0), 0);
      const activeLinks = data.filter((link) => link.is_active).length;

      const bySource = data.reduce((acc, link) => {
        if (!acc[link.source]) {
          acc[link.source] = { clicks: 0, leads: 0, conversions: 0 };
        }
        acc[link.source].clicks += link.clicks || 0;
        acc[link.source].leads += link.leads_generated || 0;
        acc[link.source].conversions += link.conversions || 0;
        return acc;
      }, {} as Record<string, { clicks: number; leads: number; conversions: number }>);

      return {
        totalClicks,
        totalLeads,
        totalConversions,
        activeLinks,
        totalLinks: data.length,
        conversionRate: totalClicks > 0 ? (totalLeads / totalClicks) * 100 : 0,
        bySource,
      };
    },
  });
};
