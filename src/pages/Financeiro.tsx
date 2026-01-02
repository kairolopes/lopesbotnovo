import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Filter,
  Download,
  CreditCard,
  Wallet,
  Receipt,
  PiggyBank,
  Calendar,
  ChevronRight,
  Building,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

const financialKPIs = [
  {
    title: 'Faturamento Mensal',
    value: 'R$ 185.000',
    change: '+22%',
    trend: 'up',
    icon: TrendingUp,
    color: 'text-success',
    bgColor: 'bg-success-light',
  },
  {
    title: 'A Receber',
    value: 'R$ 67.500',
    change: '12 parcelas',
    trend: 'neutral',
    icon: Wallet,
    color: 'text-info',
    bgColor: 'bg-info-light',
  },
  {
    title: 'A Pagar',
    value: 'R$ 42.800',
    change: '8 contas',
    trend: 'neutral',
    icon: Receipt,
    color: 'text-warning',
    bgColor: 'bg-warning-light',
  },
  {
    title: 'Lucro Líquido',
    value: 'R$ 98.200',
    change: '+18%',
    trend: 'up',
    icon: PiggyBank,
    color: 'text-success',
    bgColor: 'bg-success-light',
  },
];

const recentTransactions = [
  { id: 1, type: 'income', description: 'Lipoescultura - Maria Silva', value: 15000, date: '02/01/2026', status: 'paid', method: 'PIX' },
  { id: 2, type: 'income', description: 'Parcela 2/6 - Ana Costa', value: 3000, date: '02/01/2026', status: 'pending', method: 'Cartão' },
  { id: 3, type: 'expense', description: 'Próteses Silicone - Mentor', value: 8500, date: '01/01/2026', status: 'paid', method: 'Boleto' },
  { id: 4, type: 'income', description: 'Sinal - Abdominoplastia', value: 5000, date: '01/01/2026', status: 'paid', method: 'PIX' },
  { id: 5, type: 'expense', description: 'Aluguel Sala - Janeiro', value: 6000, date: '01/01/2026', status: 'paid', method: 'Transferência' },
  { id: 6, type: 'expense', description: 'Material Hospitalar', value: 3200, date: '30/12/2025', status: 'paid', method: 'Cartão' },
];

const pendingPayments = [
  { id: 1, patient: 'Julia Ferreira', procedure: 'Mamoplastia', total: 19000, paid: 5000, remaining: 14000, parcels: '4/6', dueDate: '15/01' },
  { id: 2, patient: 'Carla Souza', procedure: 'Lipo + Abdominoplastia', total: 35000, paid: 15000, remaining: 20000, parcels: '3/5', dueDate: '20/01' },
  { id: 3, patient: 'Patricia Gomes', procedure: 'Lipoescultura', total: 16000, paid: 8000, remaining: 8000, parcels: '2/4', dueDate: '25/01' },
];

const procedureRevenue = [
  { name: 'Lipoescultura', count: 12, revenue: 156000, percentage: 42 },
  { name: 'Mamoplastia', count: 8, revenue: 128000, percentage: 35 },
  { name: 'Abdominoplastia', count: 5, revenue: 85000, percentage: 23 },
];

export default function Financeiro() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Financeiro
          </h1>
          <p className="text-muted-foreground mt-1">
            Gestão financeira completa da clínica
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Exportar
          </Button>
          <Button className="gap-2 bg-primary hover:bg-primary-light">
            <Plus className="w-4 h-4" />
            Novo Lançamento
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {financialKPIs.map((kpi) => (
          <motion.div
            key={kpi.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-elevated p-5"
          >
            <div className="flex items-start justify-between">
              <div className={cn("p-2.5 rounded-xl", kpi.bgColor)}>
                <kpi.icon className={cn("w-5 h-5", kpi.color)} />
              </div>
              {kpi.trend !== 'neutral' && (
                <div className={cn(
                  "flex items-center gap-1 text-sm font-medium",
                  kpi.trend === 'up' ? 'text-success' : 'text-destructive'
                )}>
                  {kpi.trend === 'up' ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  {kpi.change}
                </div>
              )}
              {kpi.trend === 'neutral' && (
                <span className="text-xs text-muted-foreground">{kpi.change}</span>
              )}
            </div>
            <div className="mt-4">
              <p className="text-2xl font-display font-bold text-foreground">
                {kpi.value}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{kpi.title}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transactions */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="all" className="w-full">
            <div className="flex items-center justify-between mb-4">
              <TabsList>
                <TabsTrigger value="all">Todos</TabsTrigger>
                <TabsTrigger value="income">Receitas</TabsTrigger>
                <TabsTrigger value="expense">Despesas</TabsTrigger>
              </TabsList>
              <Button variant="outline" size="sm" className="gap-2">
                <Filter className="w-4 h-4" />
                Filtrar
              </Button>
            </div>

            <TabsContent value="all" className="mt-0">
              <div className="card-elevated overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Descrição</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Método</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentTransactions.map((tx) => (
                      <TableRow key={tx.id} className="cursor-pointer">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center",
                              tx.type === 'income' ? 'bg-success-light' : 'bg-destructive/10'
                            )}>
                              {tx.type === 'income' ? (
                                <ArrowUpRight className="w-4 h-4 text-success" />
                              ) : (
                                <ArrowDownRight className="w-4 h-4 text-destructive" />
                              )}
                            </div>
                            <span className="font-medium">{tx.description}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{tx.date}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {tx.method}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs",
                              tx.status === 'paid'
                                ? 'bg-success/10 text-success border-success/20'
                                : 'bg-warning/10 text-warning border-warning/20'
                            )}
                          >
                            {tx.status === 'paid' ? 'Pago' : 'Pendente'}
                          </Badge>
                        </TableCell>
                        <TableCell className={cn(
                          "text-right font-semibold",
                          tx.type === 'income' ? 'text-success' : 'text-destructive'
                        )}>
                          {tx.type === 'income' ? '+' : '-'} R$ {tx.value.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="income" className="mt-0">
              <div className="text-center py-12 text-muted-foreground">
                Filtrando receitas...
              </div>
            </TabsContent>
            <TabsContent value="expense" className="mt-0">
              <div className="text-center py-12 text-muted-foreground">
                Filtrando despesas...
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Pending Payments */}
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">A Receber</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs">
                  Ver todos
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-sm">{payment.patient}</span>
                    <Badge variant="secondary" className="text-xs">
                      {payment.parcels}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">{payment.procedure}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      Vence: {payment.dueDate}
                    </div>
                    <span className="font-semibold text-success text-sm">
                      R$ {payment.remaining.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Revenue by Procedure */}
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Receita por Procedimento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {procedureRevenue.map((proc) => (
                <div key={proc.name} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-foreground">{proc.name}</span>
                    <span className="font-medium">R$ {(proc.revenue / 1000).toFixed(0)}k</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${proc.percentage}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full bg-primary rounded-full"
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-10">
                      {proc.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
