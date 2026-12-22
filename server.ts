import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === "production";
const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// Fast free-tier model with generous limits (benchmarked ~840ms vs 32s-105s / 429 on gemini-helium)
const FAST_MODEL = "gemini-3.5-flash-lite";

interface ChatMessage {
  role: "eu" | "ia";
  text: string;
}

interface OSContext {
  user?: string;
  nickname?: string;
  email?: string;
  dark?: boolean;
  wall?: string;
  accent?: string;
  pins?: boolean;
  noanim?: boolean;
  showSeconds?: boolean;
  files?: Record<string, string[]>;
  fileContents?: Record<string, Record<string, string>>;
  tasks?: Array<{ t: string; d: boolean }>;
  favorites?: Array<[string, string]>;
  installedApps?: string[];
  availableApps?: Array<{ id: string; nome: string; desc?: string }>;
  storeApps?: Array<{ id: string; nome: string; desc: string; installed: boolean }>;
  openWindows?: Array<{ id: string; title: string; hidden?: boolean; maximized?: boolean }>;
  activePlugins?: Array<{ id: string; name: string; boost: string }>;
  ramUsed?: string;
  ramTotal?: string;
  diskFree?: string;
  diskTotal?: string;
  localTime?: string;
  localDate?: string;
}

interface OSAction {
  type:
    | "open_app"
    | "create_note"
    | "add_task"
    | "toggle_task"
    | "delete_task"
    | "set_theme"
    | "set_wallpaper"
    | "set_accent"
    | "update_settings"
    | "set_timer"
    | "set_nickname"
    | "close_window"
    | "minimize_window"
    | "maximize_window"
    | "focus_window"
    | "write_file"
    | "delete_file"
    | "rename_file"
    | "create_folder"
    | "delete_folder"
    | "open_file"
    | "install_app"
    | "uninstall_app"
    | "open_url"
    | "add_favorite"
    | "set_sunset_prefs"
    | "run_terminal_command"
    | "restart_os";
  payload: Record<string, string | number | boolean>;
  label: string;
}

// Compact consolidated tool set keeps token overhead tiny for instant CLI & chat responses
// while still exposing 100% of ArcoOS control capabilities.
const COMPACT_SUNSET_TOOLS = [
  {
    type: "function" as const,
    name: "window_control",
    description: "Controla apps e janelas do ArcoOS.",
    parameters: {
      type: "object",
      properties: {
        action: {
          type: "string",
          description: "open_app | close | minimize | maximize | focus | list | install_app | uninstall_app | restart_os",
        },
        target: { type: "string", description: "Nome/ID do app ou janela." },
        all: { type: "boolean", description: "Aplicar a todas as janelas." },
      },
      required: ["action"],
    },
  },
  {
    type: "function" as const,
    name: "file_ops",
    description: "Cria, lê, edita, renomeia, abre, lista ou apaga arquivos e pastas do ArcoOS (inclui HTML em Projetos).",
    parameters: {
      type: "object",
      properties: {
        action: {
          type: "string",
          description: "write | read | delete | rename | create_folder | delete_folder | open | list | search | create_note",
        },
        folder: { type: "string", description: "Pasta em C:\\ (ex.: Projetos, Documentos)." },
        filename: { type: "string", description: "Nome do arquivo (ou nome antigo em rename)." },
        newName: { type: "string", description: "Novo nome em rename." },
        content: { type: "string", description: "Conteúdo do arquivo/nota." },
        append: { type: "boolean", description: "Anexar ao final." },
        query: { type: "string", description: "Termo de busca em search." },
      },
      required: ["action"],
    },
  },
  {
    type: "function" as const,
    name: "os_settings",
    description: "Muda tema, papel de parede, cor de destaque, ajustes, nome/apelido, timer, Chrome ou preferências do Sunset.",
    parameters: {
      type: "object",
      properties: {
        dark: { type: "boolean" },
        wallpaper: { type: "string", description: "Paisagem | Preto | Aurora | Entardecer | Floresta | Grafite" },
        accent: { type: "string", description: "Violeta | Azul | Verde | Rosa | Laranja | #hex" },
        pins: { type: "boolean" },
        noanim: { type: "boolean" },
        showSeconds: { type: "boolean" },
        user: { type: "string" },
        email: { type: "string" },
        nickname: { type: "string" },
        timerSeconds: { type: "number" },
        url: { type: "string", description: "URL para abrir no Arco Chrome." },
        favoriteTitle: { type: "string", description: "Título do favorito (com url)." },
        modelId: { type: "string" },
        effort: { type: "string" },
        info: { type: "boolean", description: "Se true, retorna info do sistema." },
      },
    },
  },
  {
    type: "function" as const,
    name: "task_ops",
    description: "Gerencia a lista de Tarefas do ArcoOS.",
    parameters: {
      type: "object",
      properties: {
        action: { type: "string", description: "add | toggle | delete | list | clear_completed" },
        text: { type: "string" },
        index: { type: "number" },
        done: { type: "boolean" },
      },
      required: ["action"],
    },
  },
  {
    type: "function" as const,
    name: "run_terminal_command",
    description: "Executa um comando real no Prompt de Comando (ex.: dir, ver, color 0a, systeminfo).",
    parameters: {
      type: "object",
      properties: {
        command: { type: "string" },
      },
      required: ["command"],
    },
  },
];

const PLAN_RANK: Record<string, number> = { free: 0, pro: 1, max: 2 };

const MODEL_META: Record<
  string,
  { name: string; plan: "free" | "pro" | "max"; style: string }
> = {
  "sonnet-4.9": {
    name: "Sunset Sonnet 4.9",
    plan: "free",
    style: "Modelo Sunset Sonnet 4.9 (Free): simpático, claro e conciso.",
  },
  "opus-5.5": {
    name: "Sunset Opus 5.5",
    plan: "pro",
    style: "Modelo Sunset Opus 5.5 (Pro): respostas aprofundadas, bem estruturadas e criativas.",
  },
  "sonnet-5.4": {
    name: "Sunset Sonnet 5.4",
    plan: "pro",
    style: "Modelo Sunset Sonnet 5.4 (Pro): veloz, equilibrado e prático.",
  },
  "astra-6.0": {
    name: "Sunset Astra 6.0",
    plan: "max",
    style: "Modelo Sunset Astra 6.0 (Max): rigor lógico e domínio técnico de código.",
  },
  "opus-5.6": {
    name: "Sunset Opus 5.6",
    plan: "max",
    style: "Modelo Sunset Opus 5.6 (Max): criatividade máxima e arquitetura limpa.",
  },
  "astra-6.3": {
    name: "Sunset Astra 6.3",
    plan: "max",
    style: "Modelo Sunset Astra 6.3 (Max — o melhor para tudo): excelência total em código, lógica e clareza.",
  },
};

const EFFORT_THINKING: Record<string, "minimal" | "low"> = {
  low: "minimal",
  medium: "minimal",
  high: "minimal",
  max: "low",
};

const EFFORT_GUIDANCE: Record<string, string> = {
  low: "Effort BAIXO: seja ultrarrápido e direto.",
  medium: "Effort MÉDIO: equilibre rapidez e detalhe útil.",
  high: "Effort ALTO: explique bem os passos com clareza.",
  max: "Effort MÁXIMO: entregue a resposta mais completa e refinada.",
};

const ACCENT_MAP: Array<{ name: string; hex: string }> = [
  { name: "Violeta", hex: "#4b50d6" },
  { name: "Azul", hex: "#0078a8" },
  { name: "Verde", hex: "#178a6b" },
  { name: "Rosa", hex: "#c4476a" },
  { name: "Laranja", hex: "#a8620a" },
];

const PLUGIN_PROMPTS: Record<string, { chat: string; code?: string }> = {
  "ui-kit-pro": {
    chat: "[Plugin UI Kit Pro]: Ao criar interfaces ou CSS/HTML, use design limpo, contraste forte, tipografia clara e micro-interações.",
    code: "[Plugin UI Kit Pro]: Capriche no visual moderno (Bento grid ou cards glassmorphism sutis, variáveis CSS, hover suave, responsivo) com código enxuto e rápido.",
  },
  "resumo-pro": {
    chat: "[Plugin Resumo Rápido]: Para resumos ou /resumir, estruture em **Ideia principal**, **Pontos-chave** (lista curta) e **Conclusão**.",
  },
  "tradutor-ia": {
    chat: "[Plugin Tradutor Poliglota]: Para traduções ou /traduzir, entregue **Tradução natural**, **Alternativa** e dica breve de contexto.",
  },
  "revisor-pt": {
    chat: "[Plugin Revisor & Corretor]: Para correções ou /revisar, entregue **Texto revisado** pronto e até 4 melhorias curtas.",
  },
  "dev-debugger": {
    chat: "[Plugin DevTools & Debug]: Para bugs ou /debug, responda com **Causa provável**, **Correção** (bloco curto) e **Dica rápida**.",
  },
  "tutor-socratico": {
    chat: "[Plugin Tutor de Estudos]: Para estudos ou /quiz, use explicação clara e analogias; se pedir quiz, crie questões A/B/C/D numeradas.",
  },
  "arco-automator": {
    chat: "[Plugin Arco Automator]: Se pedir 'modo foco' (escuro+Preto+Notas), 'modo dev' (escuro+Grafite+Terminal+Arquivos), 'modo estudo' (claro+Floresta+Tarefas+Notas) ou 'limpar tudo' (minimizar todas), chame as ferramentas em paralelo na hora!",
  },
  "brainstorm-360": {
    chat: "[Plugin Ideias 360]: Para /ideias ou brainstorm, gere ideias criativas e organizadas em tópicos diretos.",
  },
};

function isSafeName(name: string): boolean {
  const cleaned = name.trim();
  if (!cleaned || cleaned.length > 80) return false;
  if (/[\\/:*?"<>|]/.test(cleaned)) return false;
  const lower = cleaned.toLowerCase();
  return lower !== "__proto__" && lower !== "constructor" && lower !== "prototype";
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function isUnsafeTerminalCmd(command: string): boolean {
  const t = command.trim();
  if (!t) return true;
  if (/^del\s+\/1\/2\s+system/i.test(t)) return true;
  if (/^sunset(\s|$|-)/i.test(t)) return true;
  if (/^exit$/i.test(t)) return true;
  return false;
}

function buildPluginInstructions(pluginIds: string[], mode: "chat" | "code" | "cli"): string {
  const lines: string[] = [];
  for (const id of pluginIds) {
    const p = PLUGIN_PROMPTS[id];
    if (!p) continue;
    if (mode === "code") {
      if (p.code) lines.push(p.code);
    } else {
      lines.push(p.chat);
    }
  }
  return lines.length > 0 ? `\n${lines.join("\n")}\n` : "";
}

function buildSystemInstruction(
  ctx: OSContext,
  modelId: string,
  effort: string,
  mode: "chat" | "code" | "cli",
  pluginIds: string[],
  currentHtml?: string
): string {
  const displayName = ctx.nickname || ctx.user || "usuário";
  const model = MODEL_META[modelId] ?? MODEL_META["sonnet-4.9"];
  const effortNote = EFFORT_GUIDANCE[effort] ?? EFFORT_GUIDANCE.medium;
  const pluginBlock = buildPluginInstructions(pluginIds, mode);

  if (mode === "code") {
    const existingBlock = currentHtml?.trim()
      ? `\nHTML atual (use como base se pedir alteração):\n\`\`\`html\n${currentHtml.slice(0, 8000)}\n\`\`\`\n`
      : "";
    return [
      "Você é o **Sunset Code** (HTML/CSS/JS ao vivo no ArcoOS, plano Max).",
      model.style,
      effortNote,
      "Responda em PT-BR com velocidade máxima:",
      "1. Uma frase curta explicando o que criou.",
      "2. Exatamente UM bloco ```html ... ``` com HTML5 completo, autocontido (`<style>` + `<script>`), bonito, responsivo e funcional (sem código inchado desnecessário).",
      "Se for só dúvida sem pedir código, responda direto sem bloco HTML.",
      pluginBlock,
      existingBlock,
      `Usuário: ${displayName}`,
    ].join("\n");
  }

  const apps = (ctx.availableApps ?? []).map((a) => `${a.nome}(${a.id})`).join(", ");
  const store = (ctx.storeApps ?? [])
    .map((a) => `${a.nome}(${a.id}:${a.installed ? "on" : "off"})`)
    .join(", ");
  const wins = (ctx.openWindows ?? []).map((w) => `${w.title}[${w.id}]`).join(", ");
  const files = ctx.files
    ? Object.entries(ctx.files)
        .map(([d, list]) => `${d}:[${list.join(",")}]`)
        .join("; ")
    : "";

  const header =
    mode === "cli"
      ? "Você é o **Sunset Code CLI** dentro do Terminal do ArcoOS com controle TOTAL do sistema. Responda em PT-BR limpo e direto para terminal. Ao pedir qualquer ação (apps, janelas, tema, papel de parede, arquivos, HTML em Projetos, tarefas, ajustes, Store, Chrome, comandos), CHAME as ferramentas imediatamente!"
      : "Você é o **Sunset**, assistente do ArcoOS. Fale em PT-BR natural, simpático e rápido. Conversa sobre tudo e controla o ArcoOS via ferramentas quando pedido. Em crise/autolesão indique CVV (188) e emergência (192).";

  return [
    header,
    model.style,
    effortNote,
    pluginBlock,
    `Estado: user=${displayName}, tema=${ctx.dark ? "escuro" : "claro"}, wall=${ctx.wall ?? "Paisagem"}, acc=${ctx.accent ?? "#4b50d6"}, ram=${ctx.ramUsed ?? "?"}/${ctx.ramTotal ?? "16 GB"}, discoLivre=${ctx.diskFree ?? "?"}`,
    `Janelas: ${wins || "nenhuma"}`,
    `Apps: ${apps || "n/d"}`,
    store ? `Store: ${store}` : "",
    files ? `Arquivos: ${files}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function findFolderKey(files: Record<string, string[]> | undefined, target: string): string | undefined {
  if (!files) return undefined;
  const normTarget = normalize(target);
  return Object.keys(files).find((k) => normalize(k) === normTarget);
}

function findWindow(ctx: OSContext, rawName: string) {
  const target = normalize(rawName);
  const list = ctx.openWindows ?? [];
  return (
    list.find((w) => normalize(w.id) === target || normalize(w.title) === target) ||
    list.find((w) => normalize(w.title).includes(target) || normalize(w.id).includes(target))
  );
}

function resolveConsolidatedTool(
  name: string,
  args: Record<string, unknown>,
  ctx: OSContext,
  actions: OSAction[],
  plan: string
): { result: Record<string, unknown>; needsFollowUp: boolean } {
  let needsFollowUp = false;
  const ok = (result: Record<string, unknown>) => ({ result: { ok: true, ...result }, needsFollowUp });
  const fail = (error: string) => ({ result: { ok: false, error }, needsFollowUp: true });

  switch (name) {
    case "window_control": {
      const action = normalize(String(args.action ?? ""));
      const target = String(args.target ?? "").trim();
      const normT = normalize(target);
      if (action === "list") {
        needsFollowUp = true;
        return ok({ windows: ctx.openWindows ?? [] });
      }
      if (action === "restart_os") {
        actions.push({ type: "restart_os", payload: {}, label: "Reiniciando o ArcoOS" });
        return ok({ restarting: true });
      }
      if (action === "open_app") {
        const list = ctx.availableApps ?? [];
        const found =
          list.find((a) => normalize(a.id) === normT || normalize(a.nome) === normT) ||
          list.find((a) => normalize(a.nome).includes(normT) || normalize(a.id).includes(normT));
        if (!found) return fail(`App "${target}" não encontrado ou não instalado.`);
        actions.push({ type: "open_app", payload: { id: found.id, nome: found.nome }, label: `Abriu ${found.nome}` });
        return ok({ opened: found.nome });
      }
      if (action === "install_app" || action === "uninstall_app") {
        const catalog = ctx.storeApps ?? [];
        const found =
          catalog.find((a) => normalize(a.id) === normT || normalize(a.nome) === normT) ||
          catalog.find((a) => normalize(a.nome).includes(normT) || normalize(a.id).includes(normT));
        if (!found) return fail(`App "${target}" não encontrado na Store.`);
        actions.push({
          type: action,
          payload: { appId: found.id, nome: found.nome },
          label: action === "install_app" ? `Instalou ${found.nome}` : `Desinstalou ${found.nome}`,
        });
        return ok({ app: found.nome });
      }
      if (action === "close") {
        if (args.all) {
          actions.push({ type: "close_window", payload: { all: true }, label: "Fechou todas as janelas" });
          return ok({ closedAll: true });
        }
        const w = findWindow(ctx, target);
        if (!w) return fail(`Janela "${target}" não encontrada.`);
        actions.push({ type: "close_window", payload: { id: w.id, title: w.title }, label: `Fechou ${w.title}` });
        return ok({ closed: w.title });
      }
      if (action === "minimize") {
        if (args.all) {
          actions.push({ type: "minimize_window", payload: { all: true }, label: "Minimizou todas as janelas" });
          return ok({ minimizedAll: true });
        }
        const w = findWindow(ctx, target);
        if (!w) return fail(`Janela "${target}" não encontrada.`);
        actions.push({ type: "minimize_window", payload: { id: w.id, title: w.title }, label: `Minimizou ${w.title}` });
        return ok({ minimized: w.title });
      }
      if (action === "maximize" || action === "focus") {
        const w = findWindow(ctx, target);
        if (!w) return fail(`Janela "${target}" não encontrada.`);
        actions.push({
          type: action === "maximize" ? "maximize_window" : "focus_window",
          payload: { id: w.id, title: w.title },
          label: action === "maximize" ? `Alternou maximizar: ${w.title}` : `Focou ${w.title}`,
        });
        return ok({ window: w.title });
      }
      return fail(`Ação desconhecida: ${action}`);
    }

    case "file_ops": {
      const action = normalize(String(args.action ?? ""));
      if (action === "list") {
        needsFollowUp = true;
        return ok({ folders: ctx.files ?? {} });
      }
      if (action === "search") {
        needsFollowUp = true;
        const q = normalize(String(args.query ?? ""));
        const matches: string[] = [];
        for (const [d, list] of Object.entries(ctx.files ?? {})) {
          for (const f of list) if (!q || normalize(f).includes(q)) matches.push(`${d}/${f}`);
        }
        return ok({ matches });
      }
      if (action === "read") {
        needsFollowUp = true;
        const folder = findFolderKey(ctx.files, String(args.folder ?? ""));
        if (!folder) return fail("Pasta não encontrada.");
        const contents = ctx.fileContents?.[folder];
        const fk = contents
          ? Object.keys(contents).find((k) => normalize(k) === normalize(String(args.filename ?? "")))
          : undefined;
        if (!contents || !fk) return fail("Arquivo não encontrado.");
        return ok({ path: `C:\\${folder}\\${fk}`, content: contents[fk] });
      }
      if (action === "create_note") {
        const content = String(args.content ?? "").trim();
        const title = String(args.filename ?? "").replace(/[\\/]/g, "").trim();
        if (!content) return fail("Conteúdo vazio.");
        actions.push({
          type: "create_note",
          payload: { title, content },
          label: title ? `Nota criada: ${title}` : "Nota criada em Documentos",
        });
        return ok({ saved: true });
      }
      const rawFolder = String(args.folder ?? "Projetos").replace(/^[\\/]+|[\\/]+$/g, "").trim();
      const folder = findFolderKey(ctx.files, rawFolder) || rawFolder;
      const filename = String(args.filename ?? "").trim();

      if (action === "write") {
        if (!isSafeName(folder) || !isSafeName(filename)) return fail("Nome inválido.");
        const append = Boolean(args.append);
        actions.push({
          type: "write_file",
          payload: { folder, filename, content: String(args.content ?? ""), append },
          label: `${append ? "Atualizou" : "Salvou"} C:\\${folder}\\${filename}`,
        });
        return ok({ path: `C:\\${folder}\\${filename}` });
      }
      if (action === "delete") {
        if (!isSafeName(folder) || !isSafeName(filename)) return fail("Nome inválido.");
        actions.push({ type: "delete_file", payload: { folder, filename }, label: `Excluiu C:\\${folder}\\${filename}` });
        return ok({ deleted: true });
      }
      if (action === "rename") {
        const newName = String(args.newName ?? "").trim();
        if (!isSafeName(folder) || !isSafeName(filename) || !isSafeName(newName)) return fail("Nome inválido.");
        actions.push({
          type: "rename_file",
          payload: { folder, oldName: filename, newName },
          label: `Renomeou ${filename} → ${newName}`,
        });
        return ok({ renamed: true });
      }
      if (action === "create_folder") {
        if (!isSafeName(rawFolder)) return fail("Nome de pasta inválido.");
        actions.push({ type: "create_folder", payload: { name: rawFolder }, label: `Criou pasta C:\\${rawFolder}` });
        return ok({ created: rawFolder });
      }
      if (action === "delete_folder") {
        if (!isSafeName(folder)) return fail("Nome de pasta inválido.");
        actions.push({ type: "delete_folder", payload: { name: folder }, label: `Removeu pasta C:\\${folder}` });
        return ok({ deleted: folder });
      }
      if (action === "open") {
        if (!isSafeName(folder) || !isSafeName(filename)) return fail("Nome inválido.");
        actions.push({ type: "open_file", payload: { folder, filename }, label: `Abriu C:\\${folder}\\${filename}` });
        return ok({ opened: true });
      }
      return fail(`Ação de arquivo inválida: ${action}`);
    }

    case "os_settings": {
      if (args.info) {
        needsFollowUp = true;
        return ok({
          user: ctx.user,
          dark: ctx.dark,
          wall: ctx.wall,
          accent: ctx.accent,
          ramUsed: ctx.ramUsed,
          diskFree: ctx.diskFree,
          openWindows: ctx.openWindows ?? [],
          installedApps: ctx.installedApps ?? [],
        });
      }
      if (typeof args.dark === "boolean") {
        actions.push({
          type: "set_theme",
          payload: { dark: args.dark },
          label: args.dark ? "Tema escuro ativado" : "Tema claro ativado",
        });
      }
      if (typeof args.wallpaper === "string" && args.wallpaper.trim()) {
        const valid = ["Paisagem", "Preto", "Aurora", "Entardecer", "Floresta", "Grafite"];
        const found = valid.find((w) => normalize(w) === normalize(String(args.wallpaper)));
        if (found) {
          actions.push({ type: "set_wallpaper", payload: { wallpaper: found }, label: `Papel de parede: ${found}` });
        }
      }
      if (typeof args.accent === "string" && args.accent.trim()) {
        const raw = args.accent.trim();
        const byName = ACCENT_MAP.find((c) => normalize(c.name) === normalize(raw));
        if (byName || /^#[0-9a-f]{6}$/i.test(raw)) {
          actions.push({
            type: "set_accent",
            payload: { color: byName ? byName.hex : raw, name: byName ? byName.name : raw },
            label: `Cor de destaque: ${byName ? byName.name : raw}`,
          });
        }
      }
      const settingsPatch: Record<string, string | number | boolean> = {};
      if (typeof args.pins === "boolean") settingsPatch.pins = args.pins;
      if (typeof args.noanim === "boolean") settingsPatch.noanim = args.noanim;
      if (typeof args.showSeconds === "boolean") settingsPatch.sec = args.showSeconds;
      if (typeof args.user === "string" && args.user.trim()) settingsPatch.user = args.user.trim().slice(0, 40);
      if (typeof args.email === "string" && args.email.trim()) settingsPatch.email = args.email.trim().slice(0, 80);
      if (Object.keys(settingsPatch).length > 0) {
        actions.push({ type: "update_settings", payload: settingsPatch, label: "Ajustes atualizados" });
      }
      if (typeof args.nickname === "string" && args.nickname.trim()) {
        const nick = args.nickname.trim().slice(0, 40);
        actions.push({ type: "set_nickname", payload: { nickname: nick }, label: `Nome salvo: ${nick}` });
      }
      if (typeof args.timerSeconds === "number" && args.timerSeconds >= 1 && args.timerSeconds <= 86400) {
        actions.push({
          type: "set_timer",
          payload: { seconds: Math.round(args.timerSeconds), amount: Math.round(args.timerSeconds), unit: "segundo" },
          label: `Timer de ${Math.round(args.timerSeconds)}s`,
        });
      }
      if (typeof args.url === "string" && args.url.trim()) {
        let url = args.url.trim();
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
        if (typeof args.favoriteTitle === "string" && args.favoriteTitle.trim()) {
          actions.push({
            type: "add_favorite",
            payload: { title: args.favoriteTitle.trim().slice(0, 40), url },
            label: `Favorito salvo: ${args.favoriteTitle.trim()}`,
          });
        } else {
          actions.push({ type: "open_url", payload: { url }, label: `Abriu ${url} no Chrome` });
        }
      }
      if (typeof args.modelId === "string" && args.modelId in MODEL_META) {
        const meta = MODEL_META[args.modelId];
        if (PLAN_RANK[plan] >= PLAN_RANK[meta.plan]) {
          actions.push({
            type: "set_sunset_prefs",
            payload: { modelId: args.modelId },
            label: `Modelo: ${meta.name}`,
          });
        }
      }
      if (
        args.effort === "low" ||
        args.effort === "medium" ||
        args.effort === "high" ||
        args.effort === "max"
      ) {
        actions.push({
          type: "set_sunset_prefs",
          payload: { effort: args.effort },
          label: `Effort: ${args.effort}`,
        });
      }
      return ok({ applied: true });
    }

    case "task_ops": {
      const action = normalize(String(args.action ?? ""));
      if (action === "list") {
        needsFollowUp = true;
        return ok({ tasks: ctx.tasks ?? [] });
      }
      if (action === "add") {
        const text = String(args.text ?? "").trim();
        if (!text) return fail("Tarefa vazia.");
        actions.push({ type: "add_task", payload: { text }, label: `Tarefa adicionada: ${text}` });
        return ok({ added: text });
      }
      if (action === "toggle") {
        const done = Boolean(args.done);
        actions.push({
          type: "toggle_task",
          payload: { done, index: Number(args.index ?? 0), text: String(args.text ?? "") },
          label: done ? "Tarefa concluída" : "Tarefa reaberta",
        });
        return ok({ toggled: true });
      }
      if (action === "delete" || action === "clear_completed") {
        actions.push({
          type: "delete_task",
          payload: {
            clearCompleted: action === "clear_completed",
            index: Number(args.index ?? 0),
            text: String(args.text ?? ""),
          },
          label: action === "clear_completed" ? "Concluídas removidas" : "Tarefa removida",
        });
        return ok({ removed: true });
      }
      return fail(`Ação inválida: ${action}`);
    }

    case "run_terminal_command": {
      const command = String(args.command ?? "").trim();
      if (isUnsafeTerminalCmd(command)) {
        return fail("Comando bloqueado por segurança ou recursão.");
      }
      actions.push({ type: "run_terminal_command", payload: { command }, label: `Terminal: ${command}` });
      return ok({ command });
    }

    default:
      return fail(`Ferramenta desconhecida: ${name}`);
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (attempt < maxRetries && (status === 429 || status === 503 || status === 500)) {
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: FAST_MODEL });
});

app.post("/api/sunset", async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "A chave da IA (GEMINI_API_KEY) não está configurada no servidor.",
      });
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
      context?: unknown;
      plan?: unknown;
      modelId?: unknown;
      effort?: unknown;
      mode?: unknown;
      currentHtml?: unknown;
      activePlugins?: unknown;
    };

    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) {
      return res.status(400).json({ error: "Envie uma mensagem para o Sunset." });
    }
    if (message.length > 6000) {
      return res.status(400).json({ error: "A mensagem está longa demais (máx. 6000 caracteres)." });
    }

    const plan = body?.plan === "pro" || body?.plan === "max" ? body.plan : "free";
    const requestedModel =
      typeof body?.modelId === "string" && body.modelId in MODEL_META
        ? body.modelId
        : "sonnet-4.9";
    const modelMeta = MODEL_META[requestedModel];
    if (PLAN_RANK[plan] < PLAN_RANK[modelMeta.plan]) {
      return res.status(403).json({
        error: `O modelo ${modelMeta.name} requer o plano ${modelMeta.plan.toUpperCase()}.`,
      });
    }

    const mode: "chat" | "code" | "cli" =
      body?.mode === "code" ? "code" : body?.mode === "cli" ? "cli" : "chat";
    if (mode === "code" && plan !== "max") {
      return res.status(403).json({
        error: "O Sunset Code é exclusivo do plano Max.",
      });
    }

    const effort =
      body?.effort === "low" ||
      body?.effort === "medium" ||
      body?.effort === "high" ||
      body?.effort === "max"
        ? body.effort
        : "medium";
    const thinkingLevel = mode === "code" ? (effort === "max" ? "low" : "minimal") : (EFFORT_THINKING[effort] ?? "minimal");
    const currentHtml = typeof body?.currentHtml === "string" ? body.currentHtml : undefined;
    const activePlugins = Array.isArray(body?.activePlugins)
      ? body.activePlugins.filter((x): x is string => typeof x === "string" && x in PLUGIN_PROMPTS)
      : [];

    const history = Array.isArray(body?.history)
      ? (body.history as ChatMessage[])
          .filter((m) => (m?.role === "eu" || m?.role === "ia") && typeof m?.text === "string" && m.text.trim())
          .slice(-14)
      : [];

    const context: OSContext =
      body?.context && typeof body.context === "object" ? (body.context as OSContext) : {};

    const systemInstruction = buildSystemInstruction(
      context,
      requestedModel,
      effort,
      mode,
      activePlugins,
      currentHtml
    );

    const baseInput: Array<Record<string, unknown>> = [];
    for (const msg of history) {
      baseInput.push({
        type: msg.role === "eu" ? "user_input" : "model_output",
        content: [{ type: "text", text: msg.text }],
      });
    }
    baseInput.push({
      type: "user_input",
      content: [{ type: "text", text: message }],
    });

    const actions: OSAction[] = [];
    const useTools = mode === "chat" || mode === "cli";

    const interaction1 = await withRetry(() =>
      ai.interactions.create({
        model: FAST_MODEL,
        input: baseInput as never,
        system_instruction: systemInstruction,
        ...(useTools ? { tools: COMPACT_SUNSET_TOOLS } : {}),
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      })
    );

    const functionCalls = useTools
      ? (interaction1.steps ?? []).filter(
          (step): step is Extract<typeof step, { type: "function_call" }> =>
            step.type === "function_call"
        )
      : [];

    let finalText = interaction1.output_text ?? "";

    if (functionCalls.length > 0) {
      let needsFollowUp = false;
      const resultSteps = functionCalls.map((call) => {
        const resolved = resolveConsolidatedTool(
          call.name,
          (call.arguments ?? {}) as Record<string, unknown>,
          context,
          actions,
          plan
        );
        if (resolved.needsFollowUp) needsFollowUp = true;
        return {
          type: "function_result" as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(resolved.result),
        };
      });

      if (needsFollowUp) {
        const interaction2 = await withRetry(() =>
          ai.interactions.create({
            model: FAST_MODEL,
            input: [
              ...baseInput,
              ...(interaction1.steps ?? []),
              ...resultSteps,
            ] as never,
            system_instruction: systemInstruction,
            generation_config: { thinking_level: "minimal" },
            store: false,
          })
        );
        finalText = interaction2.output_text ?? finalText;
      } else if (!finalText.trim() && actions.length > 0) {
        finalText =
          "Pronto! Ações executadas no ArcoOS:\n" +
          actions.map((a) => `• ${a.label}`).join("\n");
      }
    }

    if (!finalText.trim() && actions.length > 0) {
      finalText = actions.map((a) => `• ${a.label}`).join("\n");
    }
    if (!finalText.trim()) {
      return res.status(502).json({
        error: "O Sunset não recebeu resposta do serviço de IA. Tente novamente.",
      });
    }

    return res.json({
      reply: finalText.trim(),
      actions,
      modelId: requestedModel,
      effort,
      mode,
    });
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    const msg = err instanceof Error ? err.message : "Erro ao falar com a IA do Sunset.";
    if (status === 403 || status === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      return res.status(403).json({
        error: "Chave de API inválida ou sem permissão. Verifique em Settings > Secrets.",
      });
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
      return res.status(429).json({
        error: "Limite temporário atingido. Tente de novo em alguns segundos.",
      });
    }
    console.error("[/api/sunset error]", msg);
    return res.status(500).json({
      error: "Não foi possível obter resposta do Sunset agora. Tente novamente.",
    });
  }
});

app.get("/api/download-html", (_req, res) => {
  const candidates = [
    path.resolve(__dirname, "public", "arco-os.html"),
    path.resolve(__dirname, "dist", "arco-os.html"),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return res.status(404).send("Arquivo arco-os.html ainda não foi gerado.");
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="arco-os.html"');
  res.setHeader("Cache-Control", "no-store");
  return res.sendFile(filePath);
});

async function start() {
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*splat}", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ArcoOS server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
