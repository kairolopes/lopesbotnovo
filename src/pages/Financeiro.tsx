import { motion } from 'framer-motion';
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Filter,
  Download,
  Wallet,
  Receipt,
  PiggyBank,
  Calendar,
  Loader2,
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
import { useTransactions, usePendingPayments, useFinancialStats, useProcedureRevenue } from '@/hooks/useFinancial';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function formatCurrency(value: number): string {
  if (value >= 1000000) {
    return `R$ ${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `R$ ${(value / 1000).toFixed(0)}k`;
  }
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

export default function Financeiro() {
  const { data: transactions, isLoading: txLoading } = useTransactions();
  const { data: pendingPayments, isLoading: pendingLoading } = usePendingPayments();
  const { data: stats, isLoading: statsLoading } = useFinancialStats();
  const { data: procedureRevenue, isLoading: revenueLoading } = useProcedureRevenue();

  const isLoading = txLoading || statsLoading;

  const financialKPIs = [
    {
      title: 'Faturamento Mensal',
      value: formatCurrency(stats?.receivedIncome || 0),
      change: '+22%',
      trend: 'up',
      icon: TrendingUp,
      color: 'text-success',
      bgColor: 'bg-success-light',
    },
    {
      title: 'A Receber',
      value: formatCurrency(stats?.pendingIncome || 0),
      change: `${stats?.pendingIncomeCount || 0} parcelas`,
      trend: 'neutral',
      icon: Wallet,
      color: 'text-info',
      bgColor: 'bg-info-light',
    },
    {
      title: 'A Pagar',
      value: formatCurrency(stats?.pendingExpenses || 0),
      change: `${stats?.pendingExpensesCount || 0} contas`,
      trend: 'neutral',
      icon: Receipt,
      color: 'text-warning',
      bgColor: 'bg-warning-light',
    },
    {
      title: 'Lucro Líquido',
      value: formatCurrency(stats?.netProfit || 0),
      change: '+18%',
      trend: 'up',
      icon: PiggyBank,
      color: 'text-success',
      bgColor: 'bg-success-light',
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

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
                {(transactions || []).length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    Nenhuma transação encontrada
                  </div>
                ) : (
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
                      {(transactions || []).map((tx) => (
                        <TableRow key={tx.id} className="cursor-pointer">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center",
                                tx.type === 'receita' ? 'bg-success-light' : 'bg-destructive/10'
                              )}>
                                {tx.type === 'receita' ? (
                                  <ArrowUpRight className="w-4 h-4 text-success" />
                                ) : (
                                  <ArrowDownRight className="w-4 h-4 text-destructive" />
                                )}
                              </div>
                              <div>
                                <span className="font-medium">{tx.description}</span>
                                {tx.patient?.full_name && (
                                  <p className="text-xs text-muted-foreground">{tx.patient.full_name}</p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {tx.created_at ? format(new Date(tx.created_at), 'dd/MM/yyyy', { locale: ptBR }) : '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {tx.payment_method || 'N/A'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                tx.status === 'pago'
                                  ? 'bg-success/10 text-success border-success/20'
                                  : tx.status === 'pendente'
                                  ? 'bg-warning/10 text-warning border-warning/20'
                                  : 'bg-destructive/10 text-destructive border-destructive/20'
                              )}
                            >
                              {tx.status === 'pago' ? 'Pago' : tx.status === 'pendente' ? 'Pendente' : tx.status}
                            </Badge>
                          </TableCell>
                          <TableCell className={cn(
                            "text-right font-semibold",
                            tx.type === 'receita' ? 'text-success' : 'text-destructive'
                          )}>
                            {tx.type === 'receita' ? '+' : '-'} R$ {tx.amount.toLocaleString('pt-BR')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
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
              {(pendingPayments || []).length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">
                  Nenhum pagamento pendente
                </p>
              ) : (
                (pendingPayments || []).map((payment) => (
                  <div
                    key={payment.id}
                    className="p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">
                        {payment.patient?.full_name || 'Paciente'}
                      </span>
                      {payment.installment_number && payment.total_installments && (
                        <Badge variant="secondary" className="text-xs">
                          {payment.installment_number}/{payment.total_installments}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">{payment.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        Vence: {payment.due_date ? format(new Date(payment.due_date), 'dd/MM') : '-'}
                      </div>
                      <span className="font-semibold text-success text-sm">
                        R$ {payment.amount.toLocaleString('pt-BR')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Revenue by Procedure */}
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Receita por Procedimento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(procedureRevenue || []).length === 0 ? (
                <p className="text-center text-muted-foreground py-4 text-sm">
                  Nenhum dado disponível
                </p>
              ) : (
                (procedureRevenue || []).map((proc) => (
                  <div key={proc.name} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground">{proc.name}</span>
                      <span className="font-medium">{formatCurrency(proc.revenue)}</span>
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
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
