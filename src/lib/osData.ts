import { isLiveWallpaperId } from "./liveWallpapers";
import type { AppCatalogEntry, IconKey, OSState, WallpaperName } from "./types";

export const STORAGE_KEY = "arcoos";

export const HW = {
  ram: 16,
  tipo: "DDR6",
  disco: 256,
  so: 41.3,
} as const;

export const SUN_MB = 1800;

export const CENA_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice"><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1f4e8c"/><stop offset=".7" stop-color="#f4a97a"/></linearGradient><path fill="url(#c)" d="M0 0h800v500H0z"/><circle cx="560" cy="230" r="45" fill="#ffe3a1"/><path fill="#6a5f91" d="M0 320L150 170l110 110 130-150 170 190 100-90 140 130v140H0z"/><path fill="#3d4470" d="M0 340l120-80 140 90 170-70 190 90 180-60v190H0z"/><path fill="#3f79a6" d="M0 370h800v130H0z"/><path stroke="#ffe3a1" stroke-width="4" opacity=".6" d="M520 390h80M535 410h50M548 430h24"/><path fill="#163d36" d="M0 400q160-30 330 100H0zM800 390q-190 0-300 110h300z"/></svg>';

export const WALLPAPERS: Record<WallpaperName, string> = {
  Paisagem: `url("data:image/svg+xml,${encodeURIComponent(CENA_SVG)}") center/cover no-repeat`,
  Preto: "#000000",
  Aurora: "linear-gradient(160deg,#123c52,#3b2d72)",
  Entardecer: "linear-gradient(160deg,#4b2a63,#a8475a)",
  Floresta: "linear-gradient(160deg,#0f3b34,#4d6b2c)",
  Grafite: "#2b3040",
};

export const WALLPAPER_NAMES = Object.keys(WALLPAPERS) as WallpaperName[];

export const ACCENT_COLORS = [
  { hex: "#4b50d6", name: "Violeta" },
  { hex: "#0078a8", name: "Azul" },
  { hex: "#178a6b", name: "Verde" },
  { hex: "#c4476a", name: "Rosa" },
  { hex: "#a8620a", name: "Laranja" },
] as const;

export const SYS_FILES: Record<string, Record<string, string>> = {
  Sistema: {
    "nucleo.sys":
      "O núcleo liga o sistema: mostra a inicialização, carrega os ajustes e abre a área de trabalho.",
    "janelas.dll": "Cria, move, minimiza, maximiza e fecha as janelas.",
    "arquivos.dll": "Guarda suas pastas e textos no armazenamento do navegador.",
    "ajustes.ini": "Nome, tema e papel de parede do usuário.",
  },
  Programas: {
    "explorador.exe": "Navega pelas pastas do computador.",
    "notas.exe": "Editor de texto com salvamento automático.",
    "terminal.exe": "Prompt de Comando. Digite help para ver os comandos.",
    "calculadora.exe": "Soma, subtrai, multiplica e divide.",
  },
};

export const APP_CATALOG: AppCatalogEntry[] = [
  {
    id: "chrome",
    nome: "Arco Chrome",
    ico: "web",
    cat: "Utilitários",
    desc: "Navegador com guias, favoritos, histórico, pesquisa e downloads.",
    mb: 120,
  },
  {
    id: "sunset",
    oculto: true,
    nome: "Sunset",
    ico: "sunset",
    cat: "Utilitários",
    desc: "Assistente inteligente integrada ao seu ArcoOS.",
    mb: SUN_MB,
  },
  {
    id: "paint",
    nome: "Arco Paint",
    ico: "tinta",
    cat: "Criatividade",
    desc: "Desenhe livremente e salve na pasta Imagens.",
    mb: 85,
  },
  {
    id: "livewall",
    nome: "Wallpaper Animado",
    ico: "livewall",
    cat: "Criatividade",
    desc: "Papéis de parede animados ao vivo para sua área de trabalho.",
    mb: 48,
  },
  {
    id: "cobra",
    nome: "Cobrinha",
    ico: "cobra",
    cat: "Jogos",
    desc: "O clássico: coma, cresça e não bata.",
    mb: 32,
  },
  {
    id: "velha",
    nome: "Jogo da Velha",
    ico: "velha",
    cat: "Jogos",
    desc: "Desafie o computador no 3 em linha.",
    mb: 8,
  },
  {
    id: "memoria",
    nome: "Jogo da Memória",
    ico: "memo",
    cat: "Jogos",
    desc: "Encontre todos os pares de bichinhos.",
    mb: 14,
  },
  {
    id: "dados",
    nome: "Dados",
    ico: "dado",
    cat: "Jogos",
    desc: "Role de D4 a D20, até 10 dados.",
    mb: 3,
  },
  {
    id: "cal",
    nome: "Calendário",
    ico: "cal",
    cat: "Produtividade",
    desc: "Veja os meses e o dia de hoje.",
    mb: 12,
  },
  {
    id: "cron",
    nome: "Cronômetro e Timer",
    ico: "cron",
    cat: "Produtividade",
    desc: "Cronometre ou conte o tempo regressivo.",
    mb: 6,
  },
  {
    id: "tarefas",
    nome: "Tarefas",
    ico: "tarefa",
    cat: "Produtividade",
    desc: "Lista de afazeres salva automaticamente.",
    mb: 9,
  },
  {
    id: "senhas",
    nome: "Gerador de Senhas",
    ico: "senha",
    cat: "Utilitários",
    desc: "Crie senhas fortes e aleatórias.",
    mb: 4,
  },
  {
    id: "conv",
    nome: "Conversor",
    ico: "conv",
    cat: "Utilitários",
    desc: "Comprimento, peso e temperatura.",
    mb: 7,
  },
  {
    id: "mundo",
    nome: "Relógio Mundial",
    ico: "mundo",
    cat: "Utilitários",
    desc: "Horário em 8 cidades do mundo.",
    mb: 11,
  },
  {
    id: "monitor",
    nome: "Monitor do Sistema",
    ico: "mon",
    cat: "Utilitários",
    desc: "Uso de RAM e disco, e encerra janelas.",
    mb: 18,
  },
  {
    id: "sungit",
    nome: "Sungit",
    ico: "sungit",
    cat: "Utilitários",
    desc: "App gerenciador de plugins, macros e comandos para o Sunset.",
    mb: 28,
  },
];

export interface BaseAppDef {
  id: string;
  nome: string;
  ico: IconKey;
}

export const BASE_APPS: BaseAppDef[] = [
  { id: "files", nome: "Arquivos", ico: "pasta" },
  { id: "notas", nome: "Notas", ico: "nota" },
  { id: "term", nome: "Terminal", ico: "term" },
  { id: "calc", nome: "Calculadora", ico: "calc" },
  { id: "store", nome: "ArcoOS Store", ico: "loja" },
  { id: "cfg", nome: "Configurações", ico: "ajuste" },
];

export function createDefaultState(): OSState {
  const files: Record<string, Record<string, string>> = {
    Documentos: { "bem-vindo.txt": "Olá! Este é o seu ArcoOS." },
    Projetos: {},
  };
  for (const dir of Object.keys(SYS_FILES)) {
    files[dir] = { ...SYS_FILES[dir], ...(files[dir] ?? {}) };
  }
  return {
    user: "",
    email: "",
    dark: false,
    wall: "Paisagem",
    liveWallpaper: null,
    liveWallSpeed: "normal",
    v: 3,
    sysm: 1,
    pins: true,
    inst: ["chrome", "sungit"],
    files,
    fav: [
      ["Sunset", "https://sunset.com"],
      ["Sungit", "https://sungit.com"],
      ["Wikipédia", "https://pt.wikipedia.org"],
      ["Exemplo", "https://example.com"],
    ],
    sunfav: 1,
    sungitfav: 1,
    sungitapp: 1,
    nav: [],
    todo: [],
    fix: [],
    sunset: [],
    sunsetPlan: "free",
    sunsetModel: "sonnet-4.9",
    sunsetEffort: "medium",
    sunsetConversations: [],
    sunsetCodeInstalled: false,
    sunsetPlugins: [],
    sunsetActivePlugins: [],
  };
}

export function loadState(): OSState {
  let state = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OSState>;
      if (parsed && parsed.files && typeof parsed.files === "object") {
        state = { ...createDefaultState(), ...parsed };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  if (state.v !== 3) {
    state.wall = "Paisagem";
    state.v = 3;
  }
  if (!state.wall || !(state.wall in WALLPAPERS)) {
    state.wall = "Paisagem";
  }
  state.pins = state.pins ?? true;
  state.inst = Array.isArray(state.inst) ? state.inst : [];
  state.todo = Array.isArray(state.todo) ? state.todo : [];
  state.fix = Array.isArray(state.fix) ? state.fix : [];
  state.nav = Array.isArray(state.nav) ? state.nav : [];
  state.sunset = Array.isArray(state.sunset) ? state.sunset : [];
  state.sunsetPlan =
    state.sunsetPlan === "pro" || state.sunsetPlan === "max"
      ? state.sunsetPlan
      : "free";
  state.sunsetModel = state.sunsetModel ?? "sonnet-4.9";
  state.sunsetEffort =
    state.sunsetEffort === "low" ||
    state.sunsetEffort === "medium" ||
    state.sunsetEffort === "high" ||
    state.sunsetEffort === "max"
      ? state.sunsetEffort
      : "medium";
  state.sunsetConversations = Array.isArray(state.sunsetConversations)
    ? state.sunsetConversations
    : [];
  state.sunsetCodeInstalled = Boolean(state.sunsetCodeInstalled);
  state.sunsetPlugins = Array.isArray(state.sunsetPlugins)
    ? state.sunsetPlugins.filter((x): x is string => typeof x === "string")
    : [];
  state.sunsetActivePlugins = Array.isArray(state.sunsetActivePlugins)
    ? state.sunsetActivePlugins.filter((x): x is string => typeof x === "string")
    : [];
  state.liveWallpaper = isLiveWallpaperId(state.liveWallpaper)
    ? state.liveWallpaper
    : null;
  state.liveWallSpeed =
    state.liveWallSpeed === "lento" || state.liveWallSpeed === "rapido"
      ? state.liveWallSpeed
      : "normal";
  if (!state.sunfav) {
    const existing: Array<[string, string]> = Array.isArray(state.fav)
      ? state.fav
      : [
          ["Wikipédia", "https://pt.wikipedia.org"],
          ["Exemplo", "https://example.com"],
        ];
    state.fav = [["Sunset", "https://sunset.com"], ...existing];
    state.sunfav = 1;
  }
  if (!state.sungitfav) {
    const existing: Array<[string, string]> = Array.isArray(state.fav) ? state.fav : [];
    const hasSungit = existing.some(([, u]) => /sungit\.com/i.test(u));
    if (!hasSungit) {
      const sunIdx = existing.findIndex(([, u]) => /sunset\.com/i.test(u));
      if (sunIdx >= 0) {
        existing.splice(sunIdx + 1, 0, ["Sungit", "https://sungit.com"]);
      } else {
        existing.unshift(["Sungit", "https://sungit.com"]);
      }
      state.fav = existing;
    }
    state.sungitfav = 1;
  }
  if (!state.sungitapp) {
    if (!state.inst.includes("sungit")) {
      state.inst = [...state.inst, "sungit"];
    }
    state.sungitapp = 1;
  }
  if (!state.sysm) {
    for (const d of Object.keys(SYS_FILES)) {
      state.files[d] = { ...SYS_FILES[d], ...(state.files[d] ?? {}) };
    }
    state.sysm = 1;
  }
  return state;
}

export function saveState(state: OSState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export const RECOVERY_FILES = [
  "nucleo.sys",
  "janelas.dll",
  "arquivos.dll",
  "tela.dll",
  "teclado.sys",
  "mouse.sys",
  "rede.dll",
  "som.dll",
  "boot.ini",
  "ajustes.ini",
];

export const TERMINAL_BOOT_COLORS =
  "0c0c0c|1f4fa8|13a10e|3a96dd|c50f1f|881798|c19c00|cccccc|767676|3b78ff|16c60c|61d6d6|e74856|b4009e|f9f1a5|f2f2f2".split(
    "|"
  );
