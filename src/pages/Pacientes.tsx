import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
  Activity,
  ChevronRight,
  User,
  Heart,
  AlertCircle,
} from 'lucide-react';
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

const patients = [
  {
    id: 1,
    name: 'Maria Silva Santos',
    phone: '+55 62 99999-1234',
    email: 'maria.silva@email.com',
    age: 34,
    procedure: 'Lipoescultura',
    status: 'Pré-operatório',
    nextAppointment: '15/01/2026',
    doctor: 'Dr. Carlos',
    avatar: 'MS',
  },
  {
    id: 2,
    name: 'Ana Paula Costa',
    phone: '+55 62 99999-5678',
    email: 'ana.costa@email.com',
    age: 28,
    procedure: 'Mamoplastia',
    status: 'Avaliação',
    nextAppointment: '10/01/2026',
    doctor: 'Dra. Amanda',
    avatar: 'AC',
  },
  {
    id: 3,
    name: 'Carla Souza Lima',
    phone: '+55 69 99999-9012',
    email: 'carla.souza@email.com',
    age: 42,
    procedure: 'Abdominoplastia',
    status: 'Pós-operatório',
    nextAppointment: '08/01/2026',
    doctor: 'Dr. Carlos',
    avatar: 'CS',
  },
  {
    id: 4,
    name: 'Julia Ferreira Oliveira',
    phone: '+55 62 99999-3456',
    email: 'julia.ferreira@email.com',
    age: 31,
    procedure: 'Lipoescultura',
    status: 'Recuperação',
    nextAppointment: '20/01/2026',
    doctor: 'Dr. Carlos',
    avatar: 'JF',
  },
  {
    id: 5,
    name: 'Patricia Gomes Ribeiro',
    phone: '+55 62 99999-7890',
    email: 'patricia.gomes@email.com',
    age: 37,
    procedure: 'Mamoplastia',
    status: 'Lead',
    nextAppointment: '-',
    doctor: '-',
    avatar: 'PG',
  },
];

const statusColors: Record<string, string> = {
  'Lead': 'bg-info/10 text-info border-info/20',
  'Avaliação': 'bg-accent/10 text-accent border-accent/20',
  'Pré-operatório': 'bg-warning/10 text-warning border-warning/20',
  'Pós-operatório': 'bg-success/10 text-success border-success/20',
  'Recuperação': 'bg-primary/10 text-primary border-primary/20',
};

export default function Pacientes() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<typeof patients[0] | null>(null);

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient.phone.includes(searchQuery) ||
      patient.email.toLowerCase().includes(searchQuery.toLowerCase())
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
        <Button className="gap-2 bg-primary hover:bg-primary-light">
          <Plus className="w-4 h-4" />
          Novo Paciente
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-info-light">
              <User className="w-5 h-5 text-info" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">892</p>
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
              <p className="text-2xl font-bold text-foreground">24</p>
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
              <p className="text-2xl font-bold text-foreground">18</p>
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
              <p className="text-2xl font-bold text-foreground">5</p>
              <p className="text-xs text-muted-foreground">Pendências</p>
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
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid grid-cols-5 w-full max-w-lg">
          <TabsTrigger value="all">Todos</TabsTrigger>
          <TabsTrigger value="leads">Leads</TabsTrigger>
          <TabsTrigger value="preop">Pré-op</TabsTrigger>
          <TabsTrigger value="postop">Pós-op</TabsTrigger>
          <TabsTrigger value="archived">Arquivados</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          {/* Table */}
          <div className="card-elevated overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Paciente</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead>Procedimento</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Próxima Consulta</TableHead>
                  <TableHead>Médico</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPatients.map((patient) => (
                  <TableRow
                    key={patient.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedPatient(patient)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-accent flex items-center justify-center">
                          <span className="text-sm font-semibold text-primary">
                            {patient.avatar}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{patient.name}</p>
                          <p className="text-xs text-muted-foreground">{patient.age} anos</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Phone className="w-3 h-3" />
                          {patient.phone}
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Mail className="w-3 h-3" />
                          {patient.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{patient.procedure}</span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("font-medium", statusColors[patient.status])}
                      >
                        {patient.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        {patient.nextAppointment}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{patient.doctor}</span>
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
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        <TabsContent value="leads">
          <div className="text-center py-12 text-muted-foreground">
            Filtrando leads...
          </div>
        </TabsContent>
        <TabsContent value="preop">
          <div className="text-center py-12 text-muted-foreground">
            Filtrando pré-operatórios...
          </div>
        </TabsContent>
        <TabsContent value="postop">
          <div className="text-center py-12 text-muted-foreground">
            Filtrando pós-operatórios...
          </div>
        </TabsContent>
        <TabsContent value="archived">
          <div className="text-center py-12 text-muted-foreground">
            Nenhum paciente arquivado
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
