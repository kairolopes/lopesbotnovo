import { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  FileText,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  RefreshCw,
  Camera,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useProcedures } from '@/hooks/useProcedures';
import type { Database } from '@/integrations/supabase/types';

type PatientStatus = Database['public']['Enums']['patient_status'];

interface PatientDataPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  patientId: string | null;
  phone: string;
  profileName: string | null;
}

interface PatientData {
  id?: string;
  full_name: string;
  phone: string;
  email: string | null;
  birth_date: string | null;
  cpf: string | null;
  gender: string | null;
  procedure_interest_id: string | null;
  notes: string | null;
  profile_photo_url: string | null;
  address: {
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    zip_code?: string;
  };
  status: PatientStatus;
}

const statusLabels: Record<string, string> = {
  'lead': 'Lead',
  'avaliacao': 'Avaliação',
  'pre_op': 'Pré-operatório',
  'pos_op': 'Pós-operatório',
  'recuperacao': 'Recuperação',
  'finalizado': 'Finalizado',
  'arquivado': 'Arquivado',
};

const genderOptions = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'feminino', label: 'Feminino' },
  { value: 'outro', label: 'Outro' },
];

export function PatientDataPanel({
  open,
  onOpenChange,
  conversationId,
  patientId,
  phone,
  profileName,
}: PatientDataPanelProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchingCep, setSearchingCep] = useState(false);
  const [fetchingPhoto, setFetchingPhoto] = useState(false);
  const [patientData, setPatientData] = useState<PatientData>({
    full_name: profileName || '',
    phone: phone,
    email: null,
    birth_date: null,
    cpf: null,
    gender: null,
    procedure_interest_id: null,
    notes: null,
    profile_photo_url: null,
    address: {},
    status: 'lead',
  });

  const { data: procedures } = useProcedures();

  // Load patient data
  useEffect(() => {
    if (open && patientId) {
      loadPatientData();
    } else if (open && !patientId) {
      // Reset to default for new patient
      setPatientData({
        full_name: profileName || '',
        phone: phone,
        email: null,
        birth_date: null,
        cpf: null,
        gender: null,
        procedure_interest_id: null,
        notes: null,
        profile_photo_url: null,
        address: {},
        status: 'lead',
      });
    }
  }, [open, patientId, phone, profileName]);

  const loadPatientData = async () => {
    if (!patientId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('patients')
        .select('*')
        .eq('id', patientId)
        .single();

      if (error) throw error;

      if (data) {
        setPatientData({
          id: data.id,
          full_name: data.full_name,
          phone: data.phone,
          email: data.email,
          birth_date: data.birth_date,
          cpf: data.cpf,
          gender: data.gender,
          procedure_interest_id: data.procedure_interest_id,
          notes: data.notes,
          profile_photo_url: data.profile_photo_url,
          address: (data.address as PatientData['address']) || {},
          status: data.status || 'lead',
        });
      }
    } catch (error) {
      console.error('Error loading patient:', error);
      toast.error('Erro ao carregar dados do paciente');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!patientData.full_name.trim()) {
      toast.error('Nome é obrigatório');
      return;
    }

    setSaving(true);
    try {
      if (patientData.id) {
        // Update existing patient
        const { error } = await supabase
          .from('patients')
          .update({
            full_name: patientData.full_name,
            email: patientData.email,
            birth_date: patientData.birth_date,
            cpf: patientData.cpf,
            gender: patientData.gender,
            procedure_interest_id: patientData.procedure_interest_id,
            notes: patientData.notes,
            address: patientData.address,
            status: patientData.status,
            updated_at: new Date().toISOString(),
          })
          .eq('id', patientData.id);

        if (error) throw error;
        toast.success('Dados atualizados com sucesso!');
      } else {
        // Create new patient
        const { data: newPatient, error } = await supabase
          .from('patients')
          .insert([{
            full_name: patientData.full_name,
            phone: patientData.phone,
            email: patientData.email,
            birth_date: patientData.birth_date,
            cpf: patientData.cpf,
            gender: patientData.gender,
            procedure_interest_id: patientData.procedure_interest_id,
            notes: patientData.notes,
            address: patientData.address,
            status: patientData.status,
          }])
          .select()
          .single();

        if (error) throw error;

        // Link patient to conversation
        if (newPatient) {
          await supabase
            .from('whatsapp_conversations')
            .update({ patient_id: newPatient.id })
            .eq('id', conversationId);

          setPatientData({ ...patientData, id: newPatient.id });
        }

        toast.success('Paciente cadastrado com sucesso!');
      }
    } catch (error) {
      console.error('Error saving patient:', error);
      toast.error('Erro ao salvar dados do paciente');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: keyof PatientData, value: string | null) => {
    setPatientData(prev => ({ ...prev, [field]: value }));
  };

  const updateAddress = (field: string, value: string) => {
    setPatientData(prev => ({
      ...prev,
      address: { ...prev.address, [field]: value },
    }));
  };

  const searchCep = async (cep: string) => {
    // Remove non-digits
    const cleanCep = cep.replace(/\D/g, '');
    
    if (cleanCep.length !== 8) return;
    
    setSearchingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();
      
      if (data.erro) {
        toast.error('CEP não encontrado');
        return;
      }
      
      setPatientData(prev => ({
        ...prev,
        address: {
          ...prev.address,
          zip_code: cep,
          street: data.logradouro || prev.address?.street,
          neighborhood: data.bairro || prev.address?.neighborhood,
          city: data.localidade || prev.address?.city,
          state: data.uf || prev.address?.state,
        },
      }));
      
      toast.success('Endereço preenchido automaticamente!');
    } catch (error) {
      console.error('Error fetching CEP:', error);
      toast.error('Erro ao buscar CEP');
    } finally {
      setSearchingCep(false);
    }
  };

  const handleCepChange = (value: string) => {
    // Format CEP as user types (00000-000)
    let formatted = value.replace(/\D/g, '');
    if (formatted.length > 5) {
      formatted = formatted.slice(0, 5) + '-' + formatted.slice(5, 8);
    }
    updateAddress('zip_code', formatted);
    
    // Auto-search when CEP is complete
    if (formatted.replace(/\D/g, '').length === 8) {
      searchCep(formatted);
    }
  };

  const getCompletionStatus = () => {
    const fields = [
      patientData.full_name,
      patientData.email,
      patientData.birth_date,
      patientData.cpf,
      patientData.gender,
      patientData.address?.city,
    ];
    const filled = fields.filter(f => f && String(f).trim()).length;
    return Math.round((filled / fields.length) * 100);
  };

  const fetchProfilePhoto = async () => {
    setFetchingPhoto(true);
    try {
      const { data, error } = await supabase.functions.invoke('zapi-fetch-profile-picture', {
        body: { phone, conversationId },
      });

      if (error) throw error;

      if (data.success && data.profilePhotoUrl) {
        setPatientData(prev => ({ ...prev, profile_photo_url: data.profilePhotoUrl }));
        toast.success('Foto atualizada com sucesso!');
      } else {
        toast.info(data.message || 'Foto não disponível');
      }
    } catch (error) {
      console.error('Error fetching profile photo:', error);
      toast.error('Erro ao buscar foto do WhatsApp');
    } finally {
      setFetchingPhoto(false);
    }
  };

  const completionPercent = getCompletionStatus();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Dados do Paciente
          </SheetTitle>
        </SheetHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <ScrollArea className="h-[calc(100vh-10rem)] pr-4">
            {/* Completion Status */}
            <div className="mb-6 p-4 rounded-lg bg-secondary/50 border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Perfil completo</span>
                <span className="text-sm font-semibold text-primary">{completionPercent}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-success transition-all duration-500"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              {completionPercent < 100 && (
                <p className="text-xs text-muted-foreground mt-2">
                  Complete os dados para melhor atendimento
                </p>
              )}
            </div>

            {/* Profile Photo Section */}
            <div className="flex items-center gap-4 mb-6">
              <Avatar className="w-16 h-16 border-2 border-border">
                <AvatarImage src={patientData.profile_photo_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-lg">
                  {patientData.full_name?.charAt(0)?.toUpperCase() || 'P'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={patientData.id ? 'default' : 'secondary'} className="gap-1">
                    {patientData.id ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        Paciente cadastrado
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3 h-3" />
                        Novo paciente
                      </>
                    )}
                  </Badge>
                  <Badge variant="outline">
                    {statusLabels[patientData.status] || 'Lead'}
                  </Badge>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchProfilePhoto}
                  disabled={fetchingPhoto}
                  className="gap-1.5"
                >
                  {fetchingPhoto ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  {patientData.profile_photo_url ? 'Atualizar foto' : 'Buscar foto do WhatsApp'}
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Informações Básicas
                </h4>

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="full_name">Nome completo *</Label>
                    <Input
                      id="full_name"
                      value={patientData.full_name}
                      onChange={(e) => updateField('full_name', e.target.value)}
                      placeholder="Nome do paciente"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Telefone</Label>
                    <Input
                      id="phone"
                      value={patientData.phone}
                      disabled
                      className="mt-1 bg-muted"
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">E-mail</Label>
                    <div className="relative mt-1">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        value={patientData.email || ''}
                        onChange={(e) => updateField('email', e.target.value || null)}
                        placeholder="email@exemplo.com"
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="birth_date">Data de nascimento</Label>
                      <div className="relative mt-1">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="birth_date"
                          type="date"
                          value={patientData.birth_date || ''}
                          onChange={(e) => updateField('birth_date', e.target.value || null)}
                          className="pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="gender">Gênero</Label>
                      <Select
                        value={patientData.gender || ''}
                        onValueChange={(value) => updateField('gender', value || null)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {genderOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="cpf">CPF</Label>
                    <Input
                      id="cpf"
                      value={patientData.cpf || ''}
                      onChange={(e) => updateField('cpf', e.target.value || null)}
                      placeholder="000.000.000-00"
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Procedure Interest */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Stethoscope className="w-4 h-4" />
                  Interesse em Procedimento
                </h4>

                <div>
                  <Label htmlFor="procedure">Procedimento de interesse</Label>
                  <Select
                    value={patientData.procedure_interest_id || ''}
                    onValueChange={(value) => updateField('procedure_interest_id', value || null)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione o procedimento" />
                    </SelectTrigger>
                    <SelectContent>
                      {procedures?.map((proc) => (
                        <SelectItem key={proc.id} value={proc.id}>
                          {proc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status">Status do paciente</Label>
                  <Select
                    value={patientData.status}
                    onValueChange={(value) => updateField('status', value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              {/* Address */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Endereço
                </h4>

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="zip_code">CEP</Label>
                    <div className="relative mt-1">
                      <Input
                        id="zip_code"
                        value={patientData.address?.zip_code || ''}
                        onChange={(e) => handleCepChange(e.target.value)}
                        placeholder="00000-000"
                        maxLength={9}
                        className={searchingCep ? 'pr-10' : ''}
                      />
                      {searchingCep && (
                        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-primary" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Digite o CEP para preencher automaticamente
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <Label htmlFor="street">Rua</Label>
                      <Input
                        id="street"
                        value={patientData.address?.street || ''}
                        onChange={(e) => updateAddress('street', e.target.value)}
                        placeholder="Nome da rua"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="number">Número</Label>
                      <Input
                        id="number"
                        value={patientData.address?.number || ''}
                        onChange={(e) => updateAddress('number', e.target.value)}
                        placeholder="Nº"
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="complement">Complemento</Label>
                    <Input
                      id="complement"
                      value={patientData.address?.complement || ''}
                      onChange={(e) => updateAddress('complement', e.target.value)}
                      placeholder="Apto, bloco, etc."
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="neighborhood">Bairro</Label>
                    <Input
                      id="neighborhood"
                      value={patientData.address?.neighborhood || ''}
                      onChange={(e) => updateAddress('neighborhood', e.target.value)}
                      placeholder="Bairro"
                      className="mt-1"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="city">Cidade</Label>
                      <Input
                        id="city"
                        value={patientData.address?.city || ''}
                        onChange={(e) => updateAddress('city', e.target.value)}
                        placeholder="Cidade"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="state">Estado</Label>
                      <Input
                        id="state"
                        value={patientData.address?.state || ''}
                        onChange={(e) => updateAddress('state', e.target.value)}
                        placeholder="UF"
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Notes */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Observações
                </h4>

                <Textarea
                  value={patientData.notes || ''}
                  onChange={(e) => updateField('notes', e.target.value || null)}
                  placeholder="Anotações sobre o paciente..."
                  rows={4}
                />
              </div>

              {/* Save Button */}
              <div className="pt-4 pb-8">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full gap-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {patientData.id ? 'Atualizar Dados' : 'Cadastrar Paciente'}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </ScrollArea>
        )}
      </SheetContent>
    </Sheet>
  );
}
