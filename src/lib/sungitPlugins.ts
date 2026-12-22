import type { OSAction } from "./types";

export type SungitCategory =
  | "Código"
  | "Produtividade"
  | "ArcoOS"
  | "Educação"
  | "Escrita"
  | "Idiomas"
  | "Criatividade";

export interface SungitPluginDef {
  id: string;
  name: string;
  repo: string;
  author: string;
  version: string;
  category: SungitCategory;
  stars: number;
  downloads: string;
  summary: string;
  description: string;
  slashCommand: string;
  examplePrompt: string;
  accent: string;
  capabilities: string[];
  systemBoost: string;
  codeBoost?: string;
}

export const SUNGIT_CATEGORIES: Array<"Todos" | SungitCategory> = [
  "Todos",
  "Código",
  "Produtividade",
  "ArcoOS",
  "Educação",
  "Escrita",
  "Idiomas",
  "Criatividade",
];

export const SUNGIT_PLUGINS: SungitPluginDef[] = [
  {
    id: "ui-kit-pro",
    name: "UI Kit Pro",
    repo: "sunset-labs/ui-kit-pro",
    author: "sunset-labs",
    version: "v2.4.0",
    category: "Código",
    stars: 4820,
    downloads: "184k",
    summary: "Templates modernos, glassmorphism, Bento grids e animações no Sunset Code.",
    description:
      "Turbina o Sunset Code e o CLI com padrões de design de alto nível: dark mode refinado, contraste acessível, micro-animações suaves, tipografia responsiva e layouts estilo app profissional prontos em menos tempo.",
    slashCommand: "/uikit",
    examplePrompt: "/uikit cria uma landing page de app de música em HTML",
    accent: "#fbbf24",
    capabilities: [
      "Layouts Bento Grid e glassmorphism automáticos",
      "Animações CSS suaves e hover refinados",
      "Paletas equilibradas e mobile-first",
    ],
    systemBoost:
      "[Plugin UI Kit Pro ativo]: Ao criar interfaces ou sugerir CSS/HTML, priorize design visual de nível profissional com contraste limpo, tipografia bem hierarquizada, espaçamento generoso e micro-interações.",
    codeBoost:
      "[Plugin UI Kit Pro ativo]: Use estética moderna de alto acabamento (Bento grid ou cards com bordas sutis, tipografia limpa, variáveis CSS, micro-interações e responsividade impecável) mantendo o código enxuto e rápido.",
  },
  {
    id: "resumo-pro",
    name: "Resumo Rápido",
    repo: "arco-tools/resumo-pro",
    author: "arco-tools",
    version: "v1.9.2",
    category: "Produtividade",
    stars: 3410,
    downloads: "129k",
    summary: "Resume textos longos, notas e PDFs em tópicos objetivos e salva em Documentos.",
    description:
      "Transforma qualquer texto grande em um resumo executivo claro com pontos-chave, conclusões e próximos passos. Combina perfeitamente com o app Notas para salvar seus resumos no ArcoOS.",
    slashCommand: "/resumir",
    examplePrompt: "/resumir cola seu texto aqui",
    accent: "#38bdf8",
    capabilities: [
      "Resumo em 3 formatos: curto, tópicos e plano de ação",
      "Salva automaticamente em C:\\Documentos quando pedido",
      "Destaca datas, números e decisões importantes",
    ],
    systemBoost:
      "[Plugin Resumo Rápido ativo]: Sempre que o usuário pedir resumo ou usar /resumir, responda em estrutura limpa com **Ideia principal**, **Pontos-chave** (lista curta) e **Conclusão / Próximo passo**. Se pedir para salvar, use create_note.",
  },
  {
    id: "tradutor-ia",
    name: "Tradutor Poliglota",
    repo: "sunset-labs/tradutor-ia",
    author: "sunset-labs",
    version: "v1.6.0",
    category: "Idiomas",
    stars: 2890,
    downloads: "96k",
    summary: "Tradução natural entre PT, EN, ES, FR, IT e JP com notas de contexto.",
    description:
      "Vai além da tradução literal: preserva gírias, tom formal ou casual e explica expressões idiomáticas quando útil. Ideal para estudar idiomas, jogos, e-mails e documentação técnica.",
    slashCommand: "/traduzir",
    examplePrompt: "/traduzir para inglês: Olá, podemos revisar o projeto hoje?",
    accent: "#34d399",
    capabilities: [
      "PT, EN, ES, FR, IT, DE e JP com tom natural",
      "Notas rápidas de pronúncia e expressões idiomáticas",
      "Adaptação formal, casual ou técnica",
    ],
    systemBoost:
      "[Plugin Tradutor Poliglota ativo]: Quando o usuário usar /traduzir ou pedir tradução, entregue a **Tradução natural**, uma opção **Alternativa** (se fizer sentido) e uma dica breve de contexto/uso.",
  },
  {
    id: "revisor-pt",
    name: "Revisor & Corretor",
    repo: "escreva-bem/revisor-pt",
    author: "escreva-bem",
    version: "v2.0.1",
    category: "Escrita",
    stars: 3150,
    downloads: "112k",
    summary: "Corrige português, melhora clareza e reescreve no tom ideal.",
    description:
      "Perfeito para redações, mensagens importantes, trabalhos escolares e legendas. Mostra a versão corrigida pronta para copiar e explica rapidamente o que melhorou.",
    slashCommand: "/revisar",
    examplePrompt: "/revisar nois vai faze o trabalho amanha de manha",
    accent: "#f472b6",
    capabilities: [
      "Correção ortográfica e gramatical em PT-BR",
      "Ajuste de tom: formal, amigável, direto ou persuasivo",
      "Lista curta das principais correções feitas",
    ],
    systemBoost:
      "[Plugin Revisor & Corretor ativo]: Ao usar /revisar ou pedir correção, entregue primeiro o **Texto revisado** pronto para uso, depois até 4 bullets curtos explicando as melhorias aplicadas.",
  },
  {
    id: "dev-debugger",
    name: "DevTools & Debug",
    repo: "bytecraft/dev-debugger",
    author: "bytecraft",
    version: "v3.1.0",
    category: "Código",
    stars: 5210,
    downloads: "215k",
    summary: "Encontra bugs em HTML, CSS, JS e TS e explica a correção de forma simples.",
    description:
      "Analisa trechos de código, erros do console e problemas de layout. Aponta a causa raiz em português claro e entrega o código corrigido pronto para colar ou salvar em C:\\Projetos.",
    slashCommand: "/debug",
    examplePrompt: "/debug por que meu botão não chama a função ao clicar?",
    accent: "#a78bfa",
    capabilities: [
      "Diagnóstico direto de causa raiz",
      "Correção pronta em HTML, CSS, JS e TS",
      "Dicas para evitar o mesmo bug de novo",
    ],
    systemBoost:
      "[Plugin DevTools & Debug ativo]: Ao usar /debug ou analisar erros de código, responda sempre com **Causa provável**, **Correção** (bloco curto e exato) e **Dica rápida**.",
  },
  {
    id: "tutor-socratico",
    name: "Tutor de Estudos",
    repo: "arco-edu/tutor-socratico",
    author: "arco-edu",
    version: "v1.4.3",
    category: "Educação",
    stars: 2640,
    downloads: "81k",
    summary: "Explica matérias passo a passo e gera quizzes e flashcards na hora.",
    description:
      "Transforma o Sunset em um professor paciente para matemática, história, física, inglês e programação. Cria perguntas rápidas para testar o que você aprendeu.",
    slashCommand: "/quiz",
    examplePrompt: "/quiz 3 perguntas sobre frações",
    accent: "#60a5fa",
    capabilities: [
      "Explicações simples com analogias do dia a dia",
      "Quizzes de múltipla escolha com gabarito",
      "Flashcards prontos para revisar antes da prova",
    ],
    systemBoost:
      "[Plugin Tutor de Estudos ativo]: Ao usar /quiz ou explicar conteúdo de estudo, seja didático, use analogias claras e, se pedir quiz, crie perguntas numeradas com opções A/B/C/D.",
  },
  {
    id: "arco-automator",
    name: "Arco Automator",
    repo: "arco-tools/arco-automator",
    author: "arco-tools",
    version: "v2.2.0",
    category: "ArcoOS",
    stars: 4190,
    downloads: "162k",
    summary: "Macros de 1 comando para o ArcoOS: Modo Foco, Modo Dev, Tema & Limpeza.",
    description:
      "Executa sequências inteiras no ArcoOS em um clique ou comando no CLI: ativa modo escuro + papel de parede + abre seus apps favoritos, ou fecha tudo para limpar a tela.",
    slashCommand: "/macro",
    examplePrompt: "/macro modo dev",
    accent: "#fb923c",
    capabilities: [
      "Modo Foco (escuro + Notas + fecha distrações)",
      "Modo Dev (escuro + Grafite + Terminal + Projetos)",
      "Limpar Área (minimiza ou fecha janelas abertas)",
    ],
    systemBoost:
      "[Plugin Arco Automator ativo]: Quando o usuário disser 'modo foco', 'modo dev', 'modo estudo' ou 'limpar tudo', execute imediatamente múltiplas ferramentas do ArcoOS em conjunto (tema, papel de parede, apps/janelas).",
  },
  {
    id: "brainstorm-360",
    name: "Ideias 360",
    repo: "criativa-lab/brainstorm-360",
    author: "criativa-lab",
    version: "v1.3.1",
    category: "Criatividade",
    stars: 2180,
    downloads: "64k",
    summary: "Gera nomes, roteiros, planos de projeto e checklists direto nas Tarefas.",
    description:
      "Destrava sua criatividade com ideias originais para apps, sites, vídeos, jogos e estudos. Também transforma qualquer ideia em tarefas práticas no app Tarefas do ArcoOS.",
    slashCommand: "/ideias",
    examplePrompt: "/ideias 5 nomes criativos para um jogo espacial",
    accent: "#facc15",
    capabilities: [
      "Listas criativas categorizadas e originais",
      "Roteiros rápidos e planos passo a passo",
      "Envia passos diretos para o app Tarefas",
    ],
    systemBoost:
      "[Plugin Ideias 360 ativo]: Ao usar /ideias ou pedir brainstorm, entregue ideias variadas, criativas e acionáveis organizadas em tópicos curtos e marcantes.",
  },
];

export function getSungitPlugin(idOrRepo: string): SungitPluginDef | undefined {
  const q = idOrRepo.trim().toLowerCase();
  return SUNGIT_PLUGINS.find(
    (p) =>
      p.id.toLowerCase() === q ||
      p.repo.toLowerCase() === q ||
      p.name.toLowerCase() === q ||
      p.slashCommand.toLowerCase() === q
  );
}

export function buildPluginPromptBlock(
  activePluginIds: string[] | undefined,
  mode: "chat" | "code" | "cli"
): string {
  if (!activePluginIds || activePluginIds.length === 0) return "";
  const lines: string[] = [];
  for (const id of activePluginIds) {
    const plugin = SUNGIT_PLUGINS.find((p) => p.id === id);
    if (!plugin) continue;
    if (mode === "code" && plugin.codeBoost) {
      lines.push(plugin.codeBoost);
    } else if (mode !== "code") {
      lines.push(plugin.systemBoost);
    }
  }
  return lines.length > 0 ? `\nPlugins ativos do Sungit:\n${lines.join("\n")}\n` : "";
}

export interface ArcoMacroDef {
  id: string;
  name: string;
  desc: string;
  trigger: string[];
}

export const ARCO_AUTOMATOR_MACROS: ArcoMacroDef[] = [
  {
    id: "foco",
    name: "Modo Foco",
    desc: "Tema escuro, papel Preto e abre Notas",
    trigger: ["modo foco", "foco"],
  },
  {
    id: "dev",
    name: "Modo Dev",
    desc: "Tema escuro, papel Grafite e abre Terminal + Arquivos",
    trigger: ["modo dev", "dev"],
  },
  {
    id: "estudo",
    name: "Modo Estudo",
    desc: "Tema claro, papel Floresta e abre Tarefas + Notas",
    trigger: ["modo estudo", "estudo"],
  },
  {
    id: "limpar",
    name: "Limpar Área",
    desc: "Minimiza todas as janelas abertas",
    trigger: ["limpar", "limpar tudo", "limpar area"],
  },
];

export function resolveArcoMacro(raw: string): {
  macro: ArcoMacroDef;
  reply: string;
  actions: OSAction[];
} | null {
  const norm = raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (!norm) return null;
  const macro = ARCO_AUTOMATOR_MACROS.find(
    (m) => m.id === norm || m.trigger.includes(norm)
  );
  if (!macro) return null;

  switch (macro.id) {
    case "foco":
      return {
        macro,
        reply: "**Modo Foco ativado!** Tema escuro, papel de parede Preto e Notas abertas.",
        actions: [
          { type: "set_theme", label: "Tema escuro", payload: { dark: true } },
          { type: "set_wallpaper", label: "Papel Preto", payload: { wallpaper: "Preto" } },
          { type: "open_app", label: "Abriu Notas", payload: { id: "notas" } },
        ],
      };
    case "dev":
      return {
        macro,
        reply: "**Modo Dev ativado!** Tema escuro, papel Grafite, Terminal e Arquivos abertos.",
        actions: [
          { type: "set_theme", label: "Tema escuro", payload: { dark: true } },
          { type: "set_wallpaper", label: "Papel Grafite", payload: { wallpaper: "Grafite" } },
          { type: "open_app", label: "Abriu Terminal", payload: { id: "term" } },
          { type: "open_app", label: "Abriu Arquivos", payload: { id: "files" } },
        ],
      };
    case "estudo":
      return {
        macro,
        reply: "**Modo Estudo ativado!** Tema claro, papel Floresta, Tarefas e Notas abertas.",
        actions: [
          { type: "set_theme", label: "Tema claro", payload: { dark: false } },
          { type: "set_wallpaper", label: "Papel Floresta", payload: { wallpaper: "Floresta" } },
          { type: "open_app", label: "Abriu Tarefas", payload: { id: "a:tarefas" } },
          { type: "open_app", label: "Abriu Notas", payload: { id: "notas" } },
        ],
      };
    case "limpar":
      return {
        macro,
        reply: "**Área limpa!** Todas as janelas foram minimizadas.",
        actions: [
          { type: "minimize_window", label: "Minimizou janelas", payload: { all: true } },
        ],
      };
    default:
      return null;
  }
}

export function isSunsetInstalledForPlugins(
  inst: string[] | undefined,
  sunsetCodeInstalled?: boolean
): boolean {
  return Boolean(inst?.includes("sunset") || sunsetCodeInstalled);
}
