import type {
  SunsetEffort,
  SunsetModelId,
  SunsetPlanId,
} from "./types";

export interface SunsetPlanDef {
  id: SunsetPlanId;
  name: string;
  priceLabel: string;
  period: string;
  badge?: string;
  tagline: string;
  features: string[];
  accent: string;
}

export interface SunsetModelDef {
  id: SunsetModelId;
  name: string;
  shortName: string;
  plan: SunsetPlanId;
  tagline: string;
  badge?: string;
}

export interface SunsetEffortDef {
  id: SunsetEffort;
  label: string;
  desc: string;
  thinkingLevel: "minimal" | "low" | "medium" | "high";
  bars: number;
}

export const PLAN_RANK: Record<SunsetPlanId, number> = {
  free: 0,
  pro: 1,
  max: 2,
};

export const SUNSET_PLANS: SunsetPlanDef[] = [
  {
    id: "free",
    name: "Free",
    priceLabel: "R$ 0",
    period: "/mês",
    tagline: "O plano normal para começar no ArcoOS",
    features: [
      "Sunset Sonnet 4.9 para perguntas básicas",
      "Ações no ArcoOS (apps, notas, tarefas e tema)",
      "Histórico de conversas salvo",
      "Controle de Effort ajustável",
    ],
    accent: "#9ca3af",
  },
  {
    id: "pro",
    name: "Pro",
    priceLabel: "R$ 39",
    period: "/mês",
    badge: "Popular",
    tagline: "Mais inteligência para estudo, escrita e trabalho",
    features: [
      "Tudo do plano Free",
      "Sunset Opus 5.5 (análise profunda)",
      "Sunset Sonnet 5.4 (rápido e inteligente)",
      "Respostas mais detalhadas e criativas",
    ],
    accent: "#ff7a1a",
  },
  {
    id: "max",
    name: "Max",
    priceLabel: "R$ 99",
    period: "/mês",
    badge: "O melhor",
    tagline: "Acesso total aos modelos Astra e ao Sunset Code",
    features: [
      "Tudo do plano Pro",
      "Sunset Astra 6.0 e Sunset Opus 5.6",
      "Sunset Astra 6.3 — o melhor para tudo",
      "Sunset Code no app com preview HTML ao vivo",
      "Sunset Code CLI no Terminal (sunset code install)",
    ],
    accent: "#fbbf24",
  },
];

export const SUNSET_MODELS: SunsetModelDef[] = [
  {
    id: "sonnet-4.9",
    name: "Sunset Sonnet 4.9",
    shortName: "Sonnet 4.9",
    plan: "free",
    tagline: "Responde perguntas básicas e rápidas",
  },
  {
    id: "opus-5.5",
    name: "Sunset Opus 5.5",
    shortName: "Opus 5.5",
    plan: "pro",
    tagline: "Raciocínio profundo e escrita avançada",
  },
  {
    id: "sonnet-5.4",
    name: "Sunset Sonnet 5.4",
    shortName: "Sonnet 5.4",
    plan: "pro",
    tagline: "Equilíbrio ideal entre rapidez e inteligência",
  },
  {
    id: "astra-6.0",
    name: "Sunset Astra 6.0",
    shortName: "Astra 6.0",
    plan: "max",
    tagline: "Potente para código, lógica e projetos",
  },
  {
    id: "opus-5.6",
    name: "Sunset Opus 5.6",
    shortName: "Opus 5.6",
    plan: "max",
    tagline: "Arquitetura complexa e criatividade máxima",
  },
  {
    id: "astra-6.3",
    name: "Sunset Astra 6.3",
    shortName: "Astra 6.3",
    plan: "max",
    tagline: "O melhor para tudo",
    badge: "Topo",
  },
];

export const SUNSET_EFFORTS: SunsetEffortDef[] = [
  {
    id: "low",
    label: "Baixo",
    desc: "Respostas rápidas e diretas",
    thinkingLevel: "minimal",
    bars: 1,
  },
  {
    id: "medium",
    label: "Médio",
    desc: "Equilíbrio entre velocidade e detalhe",
    thinkingLevel: "low",
    bars: 2,
  },
  {
    id: "high",
    label: "Alto",
    desc: "Raciocínio mais cuidadoso",
    thinkingLevel: "medium",
    bars: 3,
  },
  {
    id: "max",
    label: "Máximo",
    desc: "Análise máxima e completa",
    thinkingLevel: "high",
    bars: 4,
  },
];

export function canUseModel(plan: SunsetPlanId, modelId: SunsetModelId): boolean {
  const model = SUNSET_MODELS.find((m) => m.id === modelId);
  if (!model) return false;
  return PLAN_RANK[plan] >= PLAN_RANK[model.plan];
}

export function getModelDef(modelId?: string): SunsetModelDef {
  return SUNSET_MODELS.find((m) => m.id === modelId) ?? SUNSET_MODELS[0];
}

export function getPlanDef(planId?: string): SunsetPlanDef {
  return SUNSET_PLANS.find((p) => p.id === planId) ?? SUNSET_PLANS[0];
}

export function getEffortDef(effort?: string): SunsetEffortDef {
  return SUNSET_EFFORTS.find((e) => e.id === effort) ?? SUNSET_EFFORTS[1];
}

export function getDefaultModelForPlan(plan: SunsetPlanId): SunsetModelId {
  if (plan === "max") return "astra-6.3";
  if (plan === "pro") return "opus-5.5";
  return "sonnet-4.9";
}

export function makeConversationTitle(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "Nova conversa";
  return cleaned.length > 34 ? `${cleaned.slice(0, 34).trim()}…` : cleaned;
}

/**
 * Extracts the latest complete HTML code block from an AI response (for Sunset Code live preview).
 */
export function extractHtmlFromText(text: string): string | null {
  const htmlFence = /```(?:html|htm)\s*\n([\s\S]*?)```/gi;
  let lastMatch: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = htmlFence.exec(text)) !== null) {
    if (m[1]?.trim()) lastMatch = m[1].trim();
  }
  if (lastMatch) return lastMatch;

  // Fallback: detect raw full HTML document
  const docMatch = text.match(/(<!doctype\s+html[\s\S]*?<\/html>|<html[\s\S]*?<\/html>)/i);
  if (docMatch && docMatch[1]?.trim()) {
    return docMatch[1].trim();
  }
  return null;
}

/**
 * Removes large fenced HTML blocks from the chat bubble text so the side preview shows code cleanly.
 */
export function stripHtmlFenceForBubble(text: string): string {
  const stripped = text
    .replace(/```(?:html|htm)\s*\n[\s\S]*?```/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return stripped || "HTML gerado e aberto no preview ao lado!";
}
