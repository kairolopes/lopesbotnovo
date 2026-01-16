import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { 
  AlertCircle, 
  Clock, 
  UserX, 
  Thermometer,
  MessageCircle,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

export interface CampaignScenario {
  id: string;
  icon: React.ElementType;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  title: string;
  description: string;
}

export const CAMPAIGN_SCENARIOS: CampaignScenario[] = [
  {
    id: 'sem_retorno_clinica',
    icon: AlertCircle,
    colorClass: 'text-destructive',
    bgClass: 'bg-destructive/10',
    borderClass: 'border-destructive/30 hover:border-destructive',
    title: 'Sem retorno da clínica',
    description: 'Paciente mandou mensagem e nunca recebeu resposta',
  },
  {
    id: 'clinica_parou',
    icon: Clock,
    colorClass: 'text-orange-500',
    bgClass: 'bg-orange-500/10',
    borderClass: 'border-orange-500/30 hover:border-orange-500',
    title: 'Clínica parou de responder',
    description: 'Houve interação, mas a última mensagem foi do paciente',
  },
  {
    id: 'paciente_nunca_respondeu',
    icon: UserX,
    colorClass: 'text-blue-500',
    bgClass: 'bg-blue-500/10',
    borderClass: 'border-blue-500/30 hover:border-blue-500',
    title: 'Paciente nunca respondeu',
    description: 'Clínica entrou em contato, mas paciente não respondeu',
  },
  {
    id: 'paciente_esfriou',
    icon: Thermometer,
    colorClass: 'text-muted-foreground',
    bgClass: 'bg-muted/50',
    borderClass: 'border-muted-foreground/30 hover:border-muted-foreground',
    title: 'Paciente esfriou',
    description: 'Houve interação, mas paciente parou de responder',
  },
];

interface ScenarioCounts {
  sem_retorno_clinica: number;
  clinica_parou: number;
  paciente_nunca_respondeu: number;
  paciente_esfriou: number;
}

interface CampaignScenarioSelectorProps {
  onSelectScenario?: (scenario: CampaignScenario) => void;
  mode?: 'select' | 'view'; // 'select' for campaign creation, 'view' for browsing
}

export function CampaignScenarioSelector({ onSelectScenario, mode = 'select' }: CampaignScenarioSelectorProps) {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<ScenarioCounts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCounts() {
      try {
        // Fetch conversations with message counts client-side
        const { data: conversations } = await supabase
          .from('whatsapp_conversations')
          .select(`
            id,
            whatsapp_messages (direction, created_at)
          `);

        const newCounts: ScenarioCounts = {
          sem_retorno_clinica: 0,
          clinica_parou: 0,
          paciente_nunca_respondeu: 0,
          paciente_esfriou: 0,
        };

        conversations?.forEach((conv: any) => {
          const messages = conv.whatsapp_messages || [];
          const inboundCount = messages.filter((m: any) => m.direction === 'inbound').length;
          const outboundCount = messages.filter((m: any) => m.direction === 'outbound').length;
          
          // Sort to get last message direction
          const sorted = [...messages].sort((a: any, b: any) => 
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
          const lastDirection = sorted.length > 0 ? sorted[sorted.length - 1]?.direction : null;

          if (inboundCount > 0 && outboundCount === 0) {
            newCounts.sem_retorno_clinica++;
          } else if (inboundCount > 0 && outboundCount > 0 && lastDirection === 'inbound') {
            newCounts.clinica_parou++;
          } else if (outboundCount > 0 && inboundCount === 0) {
            newCounts.paciente_nunca_respondeu++;
          } else if (inboundCount > 0 && outboundCount > 0 && lastDirection === 'outbound') {
            newCounts.paciente_esfriou++;
          }
        });

        setCounts(newCounts);
      } catch (error) {
        console.error('Error fetching scenario counts:', error);
        setCounts({
          sem_retorno_clinica: 0,
          clinica_parou: 0,
          paciente_nunca_respondeu: 0,
          paciente_esfriou: 0,
        });
      } finally {
        setLoading(false);
      }
    }

    fetchCounts();
  }, []);

  const getCount = (scenarioId: string): number => {
    if (!counts) return 0;
    return counts[scenarioId as keyof ScenarioCounts] || 0;
  };

  const handleCardClick = (scenario: CampaignScenario) => {
    if (mode === 'select' && onSelectScenario) {
      onSelectScenario(scenario);
    }
  };

  const handleViewConversations = (e: React.MouseEvent, scenarioId: string) => {
    e.stopPropagation();
    // Map scenario to WhatsApp filter
    const filterMap: Record<string, string> = {
      'sem_retorno_clinica': 'sem_resposta',
      'clinica_parou': 'sem_resposta',
      'paciente_nunca_respondeu': 'aguardando_cliente',
      'paciente_esfriou': 'aguardando_cliente',
    };
    const filter = filterMap[scenarioId] || 'sem_resposta';
    navigate(`/whatsapp?interactionFilter=${filter}`);
  };

  return (
    <div className="space-y-4">
      {mode === 'select' && (
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold">Selecione o tipo de situação</h3>
          <p className="text-sm text-muted-foreground">
            Escolha qual cenário de leads você deseja abordar nesta campanha
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CAMPAIGN_SCENARIOS.map((scenario) => {
          const Icon = scenario.icon;
          const count = getCount(scenario.id);
          
          return (
            <Card
              key={scenario.id}
              className={cn(
                "transition-all duration-200 border-2",
                scenario.borderClass,
                mode === 'select' && "cursor-pointer hover:shadow-md hover:scale-[1.02]"
              )}
              onClick={() => handleCardClick(scenario)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className={cn("p-2 rounded-lg", scenario.bgClass)}>
                    <Icon className={cn("h-5 w-5", scenario.colorClass)} />
                  </div>
                  {loading ? (
                    <Skeleton className="h-6 w-16" />
                  ) : (
                    <Badge variant="secondary" className="text-xs">
                      <MessageCircle className="h-3 w-3 mr-1" />
                      {count} conversas
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-base mt-2">{scenario.title}</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <CardDescription className="text-sm">
                  {scenario.description}
                </CardDescription>
                <div className="flex items-center justify-between mt-3">
                  {mode === 'view' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1 text-xs"
                      onClick={(e) => handleViewConversations(e, scenario.id)}
                    >
                      <ExternalLink className="h-3 w-3" />
                      Ver conversas
                    </Button>
                  ) : (
                    <div />
                  )}
                  {mode === 'select' && (
                    <div className="flex items-center text-xs text-muted-foreground">
                      <span>Selecionar</span>
                      <ArrowRight className="h-3 w-3 ml-1" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
