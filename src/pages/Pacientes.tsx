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
  TrendingUp,
  Pencil,
} from 'lucide-react';
import { PatientFormDialog } from '@/components/patients/PatientFormDialog';
import { PatientEditDialog } from '@/components/patients/PatientEditDialog';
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

type PatientStatus = 'lead' | 'avaliacao' | 'pre_op' | 'pos_op' | 'recuperacao' | 'finalizado' | 'arquivado';

const statusLabels: Record<string, string> = {
  'lead': 'Lead',
  'avaliacao': 'Avaliação',
  'pre_op': 'Pré-op',
  'pos_op': 'Pós-op',
  'recuperacao': 'Recuperação',
  'finalizado': 'Finalizado',
  'arquivado': 'Arquivado',
};

const statusColors: Record<string, string> = {
  'lead': 'bg-info/15 text-info border-transparent',
  'avaliacao': 'bg-primary/15 text-primary border-transparent',
  'pre_op': 'bg-warning/15 text-warning border-transparent',
  'pos_op': 'bg-success/15 text-success border-transparent',
  'recuperacao': 'bg-accent/15 text-accent border-transparent',
  'finalizado': 'bg-muted text-muted-foreground border-transparent',
  'arquivado': 'bg-muted text-muted-foreground border-transparent',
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
  const [editPatientId, setEditPatientId] = useState<string | null>(null);
  
  const statusFilter = activeTab === 'all' ? undefined : activeTab;
  const { data: patients, isLoading } = usePatients(statusFilter);
  const { data: stats } = usePatientsStats();

  const filteredPatients = (patients || []).filter(
    (patient) =>
      patient.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone.includes(searchQuery) ||
      (patient.email?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const statCards = [
    { 
      label: 'Total', 
      value: stats?.total || 0, 
      icon: User, 
      color: 'from-info/20 to-info/5',
      iconColor: 'text-info',
      trend: '+12%'
    },
    { 
      label: 'Pré-operatório', 
      value: stats?.preOp || 0, 
      icon: Activity, 
      color: 'from-warning/20 to-warning/5',
      iconColor: 'text-warning',
      trend: '+5%'
    },
    { 
      label: 'Pós-operatório', 
      value: stats?.postOp || 0, 
      icon: Heart, 
      color: 'from-success/20 to-success/5',
      iconColor: 'text-success',
      trend: '+8%'
    },
    { 
      label: 'Novos Leads', 
      value: stats?.leads || 0, 
      icon: AlertCircle, 
      color: 'from-accent/20 to-accent/5',
      iconColor: 'text-accent',
      trend: '+23%'
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Pacientes
          </h1>
          <p className="text-muted-foreground mt-1 text-base">
            Gerencie prontuários e jornadas dos pacientes
          </p>
        </div>
        <Button 
          className="gap-2 h-11 px-5 bg-gradient-primary hover:opacity-90 rounded-xl shadow-md glow-primary"
          onClick={() => setIsFormOpen(true)}
        >
          <Plus className="w-4 h-4" />
          Novo Paciente
        </Button>
      </div>

      <PatientFormDialog open={isFormOpen} onOpenChange={setIsFormOpen} />
      <PatientEditDialog 
        open={!!editPatientId} 
        onOpenChange={(open) => !open && setEditPatientId(null)} 
        patientId={editPatientId} 
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {statCards.map((stat) => (
          <div key={stat.label} className="stat-card group">
            <div className="flex items-start justify-between">
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br",
                stat.color
              )}>
                <stat.icon className={cn("w-6 h-6", stat.iconColor)} />
              </div>
              <div className="flex items-center gap-1 text-xs font-medium text-success">
                <TrendingUp className="w-3 h-3" />
                {stat.trend}
              </div>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-bold text-foreground">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, telefone ou e-mail..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-11 h-11 input-modern rounded-xl"
          />
        </div>
        <Button variant="outline" className="gap-2 h-11 px-5 rounded-xl border-border/60">
          <Filter className="w-4 h-4" />
          Filtros
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="w-full">
        <TabsList className="bg-secondary/50 p-1 rounded-xl h-auto flex-wrap">
          <TabsTrigger value="all" className="rounded-lg px-4 py-2.5 data-[state=active]:bg-card data-[state=active]:shadow-sm">
            Todos
          </TabsTrigger>
          <TabsTrigger value="lead" className="rounded-lg px-4 py-2.5 data-[state=active]:bg-card data-[state=active]:shadow-sm">
            Leads
          </TabsTrigger>
          <TabsTrigger value="pre_op" className="rounded-lg px-4 py-2.5 data-[state=active]:bg-card data-[state=active]:shadow-sm">
            Pré-op
          </TabsTrigger>
          <TabsTrigger value="pos_op" className="rounded-lg px-4 py-2.5 data-[state=active]:bg-card data-[state=active]:shadow-sm">
            Pós-op
          </TabsTrigger>
          <TabsTrigger value="arquivado" className="rounded-lg px-4 py-2.5 data-[state=active]:bg-card data-[state=active]:shadow-sm">
            Arquivados
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="text-center py-16 card-elevated">
              <User className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">Nenhum paciente encontrado</p>
            </div>
          ) : (
            <div className="card-elevated overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/50">
                    <TableHead className="font-semibold">Paciente</TableHead>
                    <TableHead className="font-semibold">Contato</TableHead>
                    <TableHead className="font-semibold hidden md:table-cell">Procedimento</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="font-semibold hidden lg:table-cell">Responsável</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPatients.map((patient) => {
                    const age = calculateAge(patient.birth_date);
                    return (
                      <TableRow
                        key={patient.id}
                        className="cursor-pointer hover:bg-secondary/50 border-border/30"
                        onClick={() => setEditPatientId(patient.id)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {(patient as any).profile_photo_url ? (
                              <img 
                                src={(patient as any).profile_photo_url} 
                                alt={patient.full_name}
                                className="w-11 h-11 rounded-xl object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center ${(patient as any).profile_photo_url ? 'hidden' : ''}`}>
                              <span className="text-sm font-bold text-primary">
                                {getInitials(patient.full_name)}
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">{patient.full_name}</p>
                              {age && <p className="text-xs text-muted-foreground">{age} anos</p>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Phone className="w-3.5 h-3.5" />
                              {patient.phone}
                            </div>
                            {patient.email && (
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Mail className="w-3.5 h-3.5" />
                                <span className="truncate max-w-[150px]">{patient.email}</span>
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <span className="font-medium text-foreground">
                            {(patient as any).procedure_interest?.name || '—'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("font-semibold text-xs rounded-lg px-2.5 py-1", statusColors[patient.status || 'lead'])}
                          >
                            {statusLabels[patient.status || 'lead']}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <span className="text-sm text-muted-foreground">
                            {(patient as any).assigned_user?.full_name || '—'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-9 w-9 rounded-lg"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-xl p-1">
                              <DropdownMenuItem 
                                className="gap-3 rounded-lg cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditPatientId(patient.id);
                                }}
                              >
                                <Pencil className="w-4 h-4" />
                                Editar Dados
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-3 rounded-lg cursor-pointer">
                                <FileText className="w-4 h-4" />
                                Ver Prontuário
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-3 rounded-lg cursor-pointer">
                                <Calendar className="w-4 h-4" />
                                Agendar Consulta
                              </DropdownMenuItem>
                              <DropdownMenuItem className="gap-3 rounded-lg cursor-pointer">
                                <Activity className="w-4 h-4" />
                                Linha do Tempo
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="gap-3 rounded-lg text-destructive cursor-pointer">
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
