import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

const TrackingRedirect = () => {
  const { code } = useParams<{ code: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const processRedirect = async () => {
      if (!code) {
        setError("Código de rastreamento não encontrado.");
        return;
      }

      try {
        // Fetch the tracking link
        const { data: trackingLink, error: fetchError } = await supabase
          .from("tracking_links")
          .select("*")
          .eq("code", code)
          .eq("is_active", true)
          .single();

        if (fetchError || !trackingLink) {
          setError("Link de rastreamento não encontrado ou inativo.");
          return;
        }

        // Increment clicks
        await supabase
          .from("tracking_links")
          .update({ clicks: (trackingLink.clicks || 0) + 1 })
          .eq("id", trackingLink.id);

        // Build WhatsApp URL
        const phone = trackingLink.whatsapp_number.replace(/\D/g, "");
        let message = trackingLink.default_message || "";
        
        // Append tracking reference
        if (message) {
          message = `${message} [REF:${code}]`;
        } else {
          message = `[REF:${code}]`;
        }

        const encodedMessage = encodeURIComponent(message);
        const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;

        // Redirect to WhatsApp
        window.location.href = whatsappUrl;
      } catch (err) {
        console.error("Error processing redirect:", err);
        setError("Erro ao processar o redirecionamento.");
      }
    };

    processRedirect();
  }, [code]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold text-destructive">Erro</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
      <div className="text-center space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
        <h1 className="text-xl font-medium">Redirecionando...</h1>
        <p className="text-muted-foreground">
          Você será redirecionado para o WhatsApp em instantes.
        </p>
      </div>
    </div>
  );
};

export default TrackingRedirect;
