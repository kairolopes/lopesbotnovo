import { useState } from 'react';
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Phone,
  Mail,
  Calendar,
  FileText,
  Activity,
  User,
  Heart,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { PatientFormDialog } from '@/components/patients/PatientFormDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { usePatients, usePatientsStats } from '@/hooks/usePatients';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type PatientStatus = 'lead' | 'avaliacao' | 'pre_op' | 'pos_op' | 'recuperacao' | 'finalizado' | 'arquivado';

const statusLabels: Record<string, string> = {
  'lead': 'Lead',
  'avaliacao': 'Avaliação',
  'pre_op': 'Pré-operatório',
  'pos_op': 'Pós-operatório',
  'recuperacao': 'Recuperação',
  'finalizado': 'Finalizado',
  'arquivado': 'Arquivado',
};

const statusColors: Record<string, string> = {
  'lead': 'bg-info/10 text-info border-info/20',
  'avaliacao': 'bg-accent/10 text-accent border-accent/20',
  'pre_op': 'bg-warning/10 text-warning border-warning/20',
  'pos_op': 'bg-success/10 text-success border-success/20',
  'recuperacao': 'bg-primary/10 text-primary border-primary/20',
  'finalizado': 'bg-muted text-muted-foreground border-muted',
  'arquivado': 'bg-muted text-muted-foreground border-muted',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('')
    .toUpperCase();
}

function calculateAge(birthDate: string | null): number | null {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export default function Pacientes() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<PatientStatus | 'all'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  const statusFilter = activeTab === 'all' ? undefined : activeTab;
  const { data: patients, isLoading } = usePatients(statusFilter);
  const { data: stats } = usePatientsStats();

  const filteredPatients = (patients || []).filter(
    (patient) =>
      patient.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone.includes(searchQuery) ||
      (patient.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Pacientes
          </h1>
          <p className="text-muted-foreground mt-1">
            Gerencie prontuários e jornadas dos pacientes
          </p>
        </div>
        <Button 
          className="gap-2 bg-primary hover:bg-primary-light"
          onClick={() => setIsFormOpen(true)}
        >
          <Plus className="w-4 h-4" />
          Novo Paciente
        </Button>
      </div>

      <PatientFormDialog open={isFormOpen} onOpenChange={setIsFormOpen} />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info-light">
              <User className="w-5 h-5 text-info" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.total || 0}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </div>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-warning-light">
              <Activity className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.preOp || 0}</p>
              <p className="text-xs text-muted-foreground">Pré-op</p>
            </div>
          </div>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success-light">
              <Heart className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.postOp || 0}</p>
              <p className="text-xs text-muted-foreground">Pós-op</p>
            </div>
          </div>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent-muted">
              <AlertCircle className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats?.leads || 0}</p>
              <p className="text-xs text-muted-foreground">Leads</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, telefone ou e-mail..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" className="gap-2">
          <Filter className="w-4 h-4" />
          Filtros
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="w-full">
        <TabsList className="grid grid-cols-5 w-full max-w-lg">
          <TabsTrigger value="all">Todos</TabsTrigger>
          <TabsTrigger value="lead">Leads</TabsTrigger>
          <TabsTrigger value="pre_op">Pré-op</TabsTrigger>
          <TabsTrigger value="pos_op">Pós-op</TabsTrigger>
          <TabsTrigger value="arquivado">Arquivados</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Nenhum paciente encontrado
            </div>
          ) : (
            <div className="card-elevated overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Paciente</TableHead>
                    <TableHead>Contato</TableHead>
                    <TableHead>Procedimento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Responsável</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatients.map((patient) => {
                    const age = calculateAge(patient.birth_date);
                    return (
                      <TableRow
                        key={patient.id}
                        className="cursor-pointer"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-accent flex items-center justify-center">
                              <span className="text-sm font-semibold text-primary">
                                {getInitials(patient.full_name)}
                              </span>
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{patient.full_name}</p>
                              {age && <p className="text-xs text-muted-foreground">{age} anos</p>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Phone className="w-3 h-3" />
                              {patient.phone}
                            </div>
                            {patient.email && (
                              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                <Mail className="w-3 h-3" />
                                {patient.email}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">
                            {(patient as any).procedure_interest?.name || '-'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("font-medium", statusColors[patient.status || 'lead'])}
                          >
                            {statusLabels[patient.status || 'lead']}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">
                            {(patient as any).assigned_user?.full_name || '-'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem className="gap-2">
                                <FileText className="w-4 h-4" />
                                Ver Prontuário
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2">
                                <Calendar className="w-4 h-4" />
                                Agendar Consulta
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-2">
                                <Activity className="w-4 h-4" />
                                Linha do Tempo
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="gap-2 text-destructive">
                                Arquivar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
