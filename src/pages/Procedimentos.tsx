import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Clock,
  AlertCircle,
  Heart,
  CheckCircle,
  ChevronRight,
  Stethoscope,
  FileText,
  Image,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const procedures = [
  {
    id: 1,
    name: 'Lipoescultura',
    category: 'Corporal',
    description: 'Remoção de gordura localizada com escultura corporal para contornos mais harmoniosos.',
    duration: '2-4 horas',
    recovery: '15-30 dias',
    price: 'A partir de R$ 12.000',
    popular: true,
    indications: ['Gordura localizada resistente a dietas', 'Busca por contornos mais definidos', 'Pacientes com peso estável'],
    contraindications: ['IMC acima de 30', 'Diabetes descompensada', 'Doenças cardíacas graves'],
    preparation: ['Exames pré-operatórios', 'Jejum de 8 horas', 'Suspender anticoagulantes'],
    faqs: [
      { q: 'A gordura volta?', a: 'As células de gordura removidas não voltam, mas é importante manter o peso.' },
      { q: 'Quantas áreas posso tratar?', a: 'Depende da avaliação, geralmente até 5 áreas.' },
    ],
  },
  {
    id: 2,
    name: 'Abdominoplastia',
    category: 'Corporal',
    description: 'Remoção de excesso de pele e gordura abdominal com plicatura dos músculos reto-abdominais.',
    duration: '3-5 horas',
    recovery: '30-45 dias',
    price: 'A partir de R$ 18.000',
    popular: true,
    indications: ['Flacidez abdominal pós-gestação', 'Diástase dos músculos retos', 'Excesso de pele após emagrecimento'],
    contraindications: ['Planos de engravidar', 'Obesidade', 'Tabagismo ativo'],
    preparation: ['Exames pré-operatórios', 'Parar de fumar 30 dias antes', 'Manter peso estável'],
    faqs: [
      { q: 'Fica cicatriz?', a: 'Sim, mas é posicionada na linha do biquíni e melhora com o tempo.' },
      { q: 'Posso engravidar depois?', a: 'Sim, mas recomendamos após a conclusão da família.' },
    ],
  },
  {
    id: 3,
    name: 'Mamoplastia de Aumento',
    category: 'Mama',
    description: 'Aumento das mamas com implantes de silicone para proporcionar volume e forma desejados.',
    duration: '1-2 horas',
    recovery: '15-30 dias',
    price: 'A partir de R$ 16.000',
    popular: true,
    indications: ['Mamas pequenas ou assimétricas', 'Desejo de mais volume', 'Reconstrução mamária'],
    contraindications: ['Infecções ativas', 'Expectativas irrealistas', 'Amamentação recente'],
    preparation: ['Mamografia recente', 'Exames laboratoriais', 'Definir tamanho e perfil'],
    faqs: [
      { q: 'O silicone precisa trocar?', a: 'Não há prazo de validade, mas recomenda-se acompanhamento anual.' },
      { q: 'Posso amamentar?', a: 'Sim, o implante não interfere na amamentação na maioria dos casos.' },
    ],
  },
  {
    id: 4,
    name: 'Mamoplastia Redutora',
    category: 'Mama',
    description: 'Redução do volume mamário aliviando dores e melhorando a estética e qualidade de vida.',
    duration: '3-4 horas',
    recovery: '30-45 dias',
    price: 'A partir de R$ 18.000',
    popular: false,
    indications: ['Mamas muito grandes', 'Dores nas costas e ombros', 'Dificuldade para praticar exercícios'],
    contraindications: ['Planos de amamentar', 'Obesidade mórbida', 'Tabagismo'],
    preparation: ['Mamografia', 'Exames laboratoriais', 'Avaliação nutricional'],
    faqs: [
      { q: 'Vou poder amamentar?', a: 'Pode haver redução da capacidade, depende da técnica utilizada.' },
      { q: 'O plano de saúde cobre?', a: 'Em alguns casos funcionais, sim. Consulte seu plano.' },
    ],
  },
  {
    id: 5,
    name: 'Mastopexia',
    category: 'Mama',
    description: 'Levantamento das mamas para corrigir ptose (queda), reposicionando o mamilo e removendo excesso de pele.',
    duration: '2-3 horas',
    recovery: '20-30 dias',
    price: 'A partir de R$ 15.000',
    popular: false,
    indications: ['Mamas caídas', 'Pós-amamentação', 'Perda de peso significativa'],
    contraindications: ['Planos de engravidar em breve', 'Tabagismo', 'Doenças autoimunes'],
    preparation: ['Exames pré-operatórios', 'Mamografia', 'Parar de fumar'],
    faqs: [
      { q: 'Pode combinar com prótese?', a: 'Sim, é muito comum a mastopexia com prótese.' },
      { q: 'A mama volta a cair?', a: 'Com o tempo natural pode haver alguma queda, mas muito menor.' },
    ],
  },
];

const categories = ['Todos', 'Corporal', 'Mama', 'Face', 'Reconstrutivo'];

export default function Procedimentos() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [selectedProcedure, setSelectedProcedure] = useState<typeof procedures[0] | null>(null);

  const filteredProcedures = procedures.filter((proc) => {
    const matchesSearch = proc.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Todos' || proc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">
            Procedimentos
          </h1>
          <p className="text-muted-foreground mt-1">
            Catálogo de procedimentos e protocolos
          </p>
        </div>
        <Button className="gap-2 bg-primary hover:bg-primary-light">
          <Plus className="w-4 h-4" />
          Novo Procedimento
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar procedimento..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className="whitespace-nowrap"
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Procedures Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProcedures.map((proc) => (
          <motion.div
            key={proc.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4 }}
            className="card-interactive cursor-pointer"
            onClick={() => setSelectedProcedure(proc)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Stethoscope className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{proc.name}</h3>
                    <Badge variant="secondary" className="text-xs mt-1">
                      {proc.category}
                    </Badge>
                  </div>
                </div>
                {proc.popular && (
                  <Badge className="bg-accent/20 text-accent">
                    Popular
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground line-clamp-2">
                {proc.description}
              </p>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>{proc.duration}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Heart className="w-4 h-4" />
                  <span>{proc.recovery}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="font-semibold text-success">{proc.price}</span>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </div>
            </CardContent>
          </motion.div>
        ))}
      </div>

      {/* Procedure Detail Modal/Sheet could go here */}
      {selectedProcedure && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedProcedure(null)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Stethoscope className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-display font-bold text-foreground">
                      {selectedProcedure.name}
                    </h2>
                    <p className="text-muted-foreground">{selectedProcedure.category}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedProcedure(null)}
                >
                  ×
                </Button>
              </div>

              <p className="text-muted-foreground">{selectedProcedure.description}</p>

              {/* Quick Info */}
              <div className="grid grid-cols-3 gap-4">
                <div className="card-elevated p-4 text-center">
                  <Clock className="w-5 h-5 text-primary mx-auto mb-2" />
                  <p className="text-sm font-medium">{selectedProcedure.duration}</p>
                  <p className="text-xs text-muted-foreground">Duração</p>
                </div>
                <div className="card-elevated p-4 text-center">
                  <Heart className="w-5 h-5 text-success mx-auto mb-2" />
                  <p className="text-sm font-medium">{selectedProcedure.recovery}</p>
                  <p className="text-xs text-muted-foreground">Recuperação</p>
                </div>
                <div className="card-elevated p-4 text-center">
                  <span className="text-lg font-bold text-success">{selectedProcedure.price.split(' ').pop()}</span>
                  <p className="text-xs text-muted-foreground">A partir de</p>
                </div>
              </div>

              {/* Tabs */}
              <Tabs defaultValue="indications" className="w-full">
                <TabsList className="grid grid-cols-4 w-full">
                  <TabsTrigger value="indications">Indicações</TabsTrigger>
                  <TabsTrigger value="contraindications">Contraindicações</TabsTrigger>
                  <TabsTrigger value="preparation">Preparo</TabsTrigger>
                  <TabsTrigger value="faqs">FAQs</TabsTrigger>
                </TabsList>

                <TabsContent value="indications" className="mt-4 space-y-2">
                  {selectedProcedure.indications.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-success" />
                      {item}
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="contraindications" className="mt-4 space-y-2">
                  {selectedProcedure.contraindications.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <AlertCircle className="w-4 h-4 text-destructive" />
                      {item}
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="preparation" className="mt-4 space-y-2">
                  {selectedProcedure.preparation.map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <FileText className="w-4 h-4 text-info" />
                      {item}
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="faqs" className="mt-4 space-y-4">
                  {selectedProcedure.faqs.map((faq, i) => (
                    <div key={i} className="space-y-1">
                      <p className="font-medium text-foreground">{faq.q}</p>
                      <p className="text-sm text-muted-foreground">{faq.a}</p>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-border">
                <Button variant="outline" className="gap-2">
                  <Edit className="w-4 h-4" />
                  Editar
                </Button>
                <Button variant="outline" className="gap-2">
                  <Image className="w-4 h-4" />
                  Galeria
                </Button>
                <Button className="gap-2 ml-auto bg-primary">
                  Enviar Fluxo WhatsApp
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
