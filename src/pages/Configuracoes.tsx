import { useState } from 'react';
import { useUserProfile, useUpdateProfile } from '@/hooks/useUserProfile';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { User, Phone, Mail, Save, Loader2 } from 'lucide-react';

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
  });
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize form when profile loads
  if (profile && !isInitialized) {
    setFormData({
      professional_title: profile.professional_title || '',
      full_name: profile.full_name || '',
      phone: profile.phone || '',
    });
    setIsInitialized(true);
  }

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        professional_title: formData.professional_title || null,
        full_name: formData.full_name,
        phone: formData.phone || null,
      });
      toast.success('Perfil atualizado com sucesso!');
    } catch (error) {
      toast.error('Erro ao atualizar perfil');
    }
  };

  const displayName = formData.professional_title 
    ? `${formData.professional_title} ${formData.full_name}`
    : formData.full_name;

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
