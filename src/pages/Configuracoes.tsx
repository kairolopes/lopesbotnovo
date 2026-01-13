import { useState } from 'react';
import { useUserProfile, useUpdateProfile } from '@/hooks/useUserProfile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { User, Phone, Mail, Save, Loader2, MessageSquare } from 'lucide-react';

const roleLabels: Record<string, string> = {
  master: 'Master',
  admin: 'Administrador',
  secretaria: 'Secretária',
  enfermagem: 'Enfermagem',
  financeiro: 'Financeiro',
  medico: 'Médico',
  marketing: 'Marketing',
  leitura: 'Leitura',
};

export default function Configuracoes() {
  const { profile, isLoading } = useUserProfile();
  const updateProfile = useUpdateProfile();
  
  const [formData, setFormData] = useState({
    professional_title: '',
    full_name: '',
    phone: '',
    whatsapp_signature: null as string | null,
    signature_enabled: true,
  });
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize form when profile loads
  if (profile && !isInitialized) {
    const signatureEnabled = profile.whatsapp_signature !== '';
    setFormData({
      professional_title: profile.professional_title || '',
      full_name: profile.full_name || '',
      phone: profile.phone || '',
      whatsapp_signature: profile.whatsapp_signature,
      signature_enabled: signatureEnabled,
    });
    setIsInitialized(true);
  }

  const handleSave = async () => {
    try {
      // If signature is disabled, save empty string. If using default, save null. Otherwise save custom.
      let signatureValue: string | null = null;
      if (!formData.signature_enabled) {
        signatureValue = ''; // Empty string means disabled
      } else if (formData.whatsapp_signature && formData.whatsapp_signature.trim()) {
        signatureValue = formData.whatsapp_signature.trim(); // Custom signature
      }
      // null means use default

      await updateProfile.mutateAsync({
        professional_title: formData.professional_title || null,
        full_name: formData.full_name,
        phone: formData.phone || null,
        whatsapp_signature: signatureValue,
      });
      toast.success('Perfil atualizado com sucesso!');
    } catch (error) {
      toast.error('Erro ao atualizar perfil');
    }
  };

  const displayName = formData.professional_title 
    ? `${formData.professional_title} ${formData.full_name}`
    : formData.full_name;

  // Preview of signature
  const signaturePreview = !formData.signature_enabled 
    ? '(Desativada)'
    : formData.whatsapp_signature?.trim() 
      ? formData.whatsapp_signature.trim()
      : displayName;

  if (isLoading) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Configurações</h1>
        <p className="text-muted-foreground">Gerencie suas informações pessoais</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Meu Perfil
          </CardTitle>
          <CardDescription>
            Edite suas informações pessoais e profissionais
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Preview */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <Label className="text-xs text-muted-foreground">Prévia do nome exibido</Label>
            <p className="text-lg font-semibold text-foreground mt-1">
              {displayName || 'Seu nome aparecerá aqui'}
            </p>
            <p className="text-sm text-muted-foreground">
              {roleLabels[profile?.role || 'leitura']}
            </p>
          </div>

          <Separator />

          {/* Professional Title */}
          <div className="space-y-2">
            <Label htmlFor="professional_title">Título Profissional</Label>
            <Input
              id="professional_title"
              placeholder="Ex: Dr., Dra., Prof., Enf."
              value={formData.professional_title}
              onChange={(e) => setFormData(prev => ({ ...prev, professional_title: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              Será exibido antes do seu nome (opcional)
            </p>
          </div>

          {/* Full Name */}
          <div className="space-y-2">
            <Label htmlFor="full_name">Nome Completo</Label>
            <Input
              id="full_name"
              placeholder="Seu nome completo"
              value={formData.full_name}
              onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
            />
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-2">
              <Phone className="w-4 h-4" />
              Telefone
            </Label>
            <Input
              id="phone"
              placeholder="(00) 00000-0000"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
            />
          </div>

          {/* Email (read-only) */}
          <div className="space-y-2">
            <Label htmlFor="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              E-mail
            </Label>
            <Input
              id="email"
              value={profile?.email || ''}
              disabled
              className="bg-muted"
            />
            <p className="text-xs text-muted-foreground">
              O e-mail não pode ser alterado
            </p>
          </div>

          <Separator />

          {/* WhatsApp Signature Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              <Label className="text-base font-semibold">Assinatura do WhatsApp</Label>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
              <div>
                <p className="text-sm font-medium">Ativar assinatura</p>
                <p className="text-xs text-muted-foreground">
                  Adiciona sua identificação no <strong>início</strong> das mensagens
                </p>
              </div>
              <Switch
                checked={formData.signature_enabled}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, signature_enabled: checked }))}
              />
            </div>

            {formData.signature_enabled && (
              <div className="space-y-3">
                <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                  <p className="text-xs text-muted-foreground mb-1">Nome que o cliente verá:</p>
                  <p className="text-base font-bold text-foreground">
                    {formData.whatsapp_signature?.trim() || displayName || 'Seu nome'}
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="whatsapp_signature">Assinatura personalizada (opcional)</Label>
                  <Textarea
                    id="whatsapp_signature"
                    placeholder={`Deixe vazio para usar: ${displayName}`}
                    value={formData.whatsapp_signature || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, whatsapp_signature: e.target.value || null }))}
                    rows={2}
                  />
                  <p className="text-xs text-muted-foreground">
                    {formData.whatsapp_signature?.trim() 
                      ? `Usando assinatura personalizada: "${formData.whatsapp_signature.trim()}"`
                      : `Usando nome automático: "${displayName}"`
                    }
                  </p>
                </div>
              </div>
            )}

            {/* Signature Preview - Simulates WhatsApp message */}
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Prévia: como o cliente verá sua mensagem</Label>
              <div className="bg-[#e7ffdb] dark:bg-[#025c4c] rounded-lg p-3 max-w-xs ml-auto shadow-sm">
                <div className="text-sm text-gray-800 dark:text-gray-100">
                  {formData.signature_enabled && (
                    <p className="font-bold mb-1">*{signaturePreview}*:</p>
                  )}
                  <p>Olá! Tudo bem? 😊</p>
                </div>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 text-right mt-1">14:32 ✓✓</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Save Button */}
          <Button 
            onClick={handleSave} 
            disabled={updateProfile.isPending}
            className="w-full"
          >
            {updateProfile.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Salvar Alterações
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}