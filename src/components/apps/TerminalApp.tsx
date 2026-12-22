import React, { useEffect, useRef, useState } from "react";
import { findCaseInsensitive, isValidName } from "../../lib/fs";
import {
  diskUsedGb,
  fileSizeBytes,
  gb,
  memWinMb,
  ramUsedGb,
} from "../../lib/math";
import { HW, SUN_MB } from "../../lib/osData";
import { buildFullOSContext } from "../../lib/sunsetContext";
import {
  canUseModel,
  getDefaultModelForPlan,
  getEffortDef,
  getModelDef,
  getPlanDef,
  SUNSET_EFFORTS,
  SUNSET_MODELS,
} from "../../lib/sunsetPlans";
import {
  ARCO_AUTOMATOR_MACROS,
  getSungitPlugin,
  resolveArcoMacro,
  SUNGIT_PLUGINS,
} from "../../lib/sungitPlugins";
import {
  isDeleteSystem32Command,
  isRestoreSystem32Command,
  isSunsetAppOpenCommand,
  isSunsetCliExitCommand,
  isSunsetCliOpenCommand,
  isSunsetCodeInstallCommand,
  isSunsetCodeOpenCommand,
  isSunsetInstallCommand,
  isUnsafeAutoTerminalCommand,
  parseColorCode,
  parseSungitCommand,
  resolveTerminalPath,
  TERMINAL_ALIASES,
  TERMINAL_ERRORS,
  TERMINAL_HELP_TEXT,
} from "../../lib/terminal";
import type {
  OSAction,
  OSState,
  SunsetEffort,
  SunsetModelId,
} from "../../lib/types";

interface TerminalWindowInfo {
  id: string;
  title: string;
  hidden?: boolean;
  maximized?: boolean;
}

interface TerminalAppProps {
  state: OSState;
  openWindows: TerminalWindowInfo[];
  availableApps: Array<{ id: string; nome: string; open: () => void }>;
  autoCommand?: string | null;
  onAutoCommandConsumed?: () => void;
  onUpdateState: (patch: Partial<OSState>) => void;
  onUpdateFiles: (updater: (files: OSState["files"]) => OSState["files"]) => void;
  onCloseFileEditor: (dir: string, file: string) => void;
  onInstallSunset: () => void;
  onInstallSunsetCode: () => void;
  onOpenSunset: (mode?: "chat" | "code") => void;
  onOpenSungit: () => void;
  onInstallPlugin: (pluginId: string) => void;
  onUninstallPlugin: (pluginId: string) => void;
  onTogglePluginActive: (pluginId: string) => void;
  onExecuteActions: (
    actions: OSAction[],
    onTimerDone: (msg: string) => void,
    options?: {
      fromTerminal?: boolean;
      onRunTerminalCommand?: (cmd: string) => void;
    }
  ) => void;
  onTriggerRecovery: () => void;
  onCloseSelf: () => void;
}

interface CliEntry {
  id: number;
  kind: "banner" | "user" | "action" | "cmd" | "reply" | "system" | "error";
  text: string;
}

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function renderCliInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#ffe3a1]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1 rounded bg-white/10 text-[#ffb366]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const TerminalApp: React.FC<TerminalAppProps> = ({
  state,
  openWindows,
  availableApps,
  autoCommand,
  onAutoCommandConsumed,
  onUpdateState,
  onUpdateFiles,
  onCloseFileEditor,
  onInstallSunset,
  onInstallSunsetCode,
  onOpenSunset,
  onOpenSungit,
  onInstallPlugin,
  onUninstallPlugin,
  onTogglePluginActive,
  onExecuteActions,
  onTriggerRecovery,
  onCloseSelf,
}) => {
  const [output, setOutput] = useState(
    "ArcoOS [Versão 2.0.0]\n(c) ArcoOS. Todos os direitos reservados.\n\n"
  );
  const [installLine, setInstallLine] = useState("");
  const [installDoneHint, setInstallDoneHint] = useState("");
  const [cwd, setCwd] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState("");
  const [pendingConfirm, setPendingConfirm] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [colors, setColors] = useState({ bg: "#0c0c0c", fg: "#cccccc" });
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(0);

  // Interactive Sunset CLI state inside the Terminal
  const [cliActive, setCliActive] = useState(false);
  const [cliEntries, setCliEntries] = useState<CliEntry[]>([]);
  const [cliThinking, setCliThinking] = useState(false);
  const [spinnerIdx, setSpinnerIdx] = useState(0);
  const [cliCmdHistory, setCliCmdHistory] = useState<string[]>([]);
  const [cliHistIdx, setCliHistIdx] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef(state);
  const openWindowsRef = useRef(openWindows);
  const cwdRef = useRef(cwd);
  const pendingRef = useRef(pendingConfirm);
  const installingRef = useRef(installing);
  const intervalRef = useRef<number | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const runningAutoCmdRef = useRef<boolean>(false);
  const execCommandRef = useRef<(rawLine: string) => string | null>(() => null);
  const onAutoCommandConsumedRef = useRef(onAutoCommandConsumed);
  const cliIdRef = useRef(1);
  const cliChatRef = useRef<Array<{ role: "eu" | "ia"; text: string }>>([]);
  const mountedRef = useRef(true);

  stateRef.current = state;
  openWindowsRef.current = openWindows;
  cwdRef.current = cwd;
  pendingRef.current = pendingConfirm;
  installingRef.current = installing;
  onAutoCommandConsumedRef.current = onAutoCommandConsumed;

  const activePlan = state.sunsetPlan ?? "free";
  const activeModelId: SunsetModelId = canUseModel(
    activePlan,
    state.sunsetModel ?? "sonnet-4.9"
  )
    ? (state.sunsetModel ?? "sonnet-4.9")
    : getDefaultModelForPlan(activePlan);
  const activeModel = getModelDef(activeModelId);
  const activeEffort = getEffortDef(state.sunsetEffort ?? "medium");
  const activePlanDef = getPlanDef(activePlan);

  useEffect(() => {
    mountedRef.current = true;
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      mountedRef.current = false;
      clearTimeout(t);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: containerRef.current.scrollHeight });
  }, [output, installLine, installDoneHint, cliEntries, cliThinking]);

  useEffect(() => {
    if (!cliThinking) return;
    const iv = window.setInterval(() => {
      setSpinnerIdx((i) => (i + 1) % SPINNER_FRAMES.length);
    }, 85);
    return () => clearInterval(iv);
  }, [cliThinking]);

  const appendCli = (kind: CliEntry["kind"], text: string) => {
    const id = cliIdRef.current++;
    setCliEntries((prev) => [...prev, { id, kind, text }]);
  };

  const getPrompt = (pend = pendingRef.current, dir = cwdRef.current) =>
    pend ? "Você tem certeza? (S/N) " : `C:\\${dir || ""}>`;

  const dh = (d: Date) =>
    `${d.toLocaleDateString("pt-BR")}  ${d.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  const num = (n: number) => n.toLocaleString("pt-BR");

  const enterSunsetCli = () => {
    const st = stateRef.current;
    const plan = st.sunsetPlan ?? "free";
    const modelId: SunsetModelId = canUseModel(
      plan,
      st.sunsetModel ?? "sonnet-4.9"
    )
      ? (st.sunsetModel ?? "sonnet-4.9")
      : getDefaultModelForPlan(plan);
    const model = getModelDef(modelId);
    const effort = getEffortDef(st.sunsetEffort ?? "medium");
    const planDef = getPlanDef(plan);

    setCliActive(true);
    setInstallDoneHint("");
    cliChatRef.current = [];
    const banner = [
      `+-------------------------------------------------------------+`,
      `|  *  SUNSET CODE CLI  ·  Controle Total do ArcoOS            |`,
      `|  Modelo: ${model.name.padEnd(19)}  Effort: ${effort.label.padEnd(7)}  Plano: ${planDef.name.toUpperCase().padEnd(4)}  |`,
      `|  Peça qualquer coisa: apps, arquivos, HTML, tema, comandos  |`,
      `|  Comandos: /ajuda  /modelo  /effort  /status  /app  /sair   |`,
      `+-------------------------------------------------------------+`,
    ].join("\n");
    setCliEntries([{ id: cliIdRef.current++, kind: "banner", text: banner }]);
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const exitSunsetCli = () => {
    setCliActive(false);
    setCliThinking(false);
    setCliEntries([]);
    setOutput((prev) => `${prev}Sessão do Sunset CLI encerrada.\n\n`);
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const startSunsetInstall = (): string => {
    const st = stateRef.current;
    if (st.inst.includes("sunset")) {
      return "O Sunset já está instalado.\nDigite: sunset  (para abrir o CLI)  ou  sunset app  (janela gráfica).";
    }
    if (installingRef.current) {
      return "A instalação já está em andamento.";
    }
    if (HW.disco - diskUsedGb(st) < SUN_MB / 1024) {
      return "Sem espaço suficiente no disco.";
    }
    setInstalling(true);
    installingRef.current = true;
    setInstallDoneHint("");
    let p = 0;
    intervalRef.current = window.setInterval(() => {
      p = Math.min(100, p + 2);
      const f = Math.floor(p / 4);
      const fase =
        p < 15
          ? "Conectando a sunset.com"
          : p < 70
            ? "Baixando o Sunset"
            : p < 92
              ? "Extraindo arquivos"
              : "Criando atalhos";
      const bar = `${fase}...\n[${"█".repeat(f)}${"░".repeat(25 - f)}] ${p}%  ${Math.round(
        (SUN_MB * p) / 100
      )}/${SUN_MB} MB`;
      setInstallLine(bar);
      if (p === 100) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;
        setInstalling(false);
        installingRef.current = false;
        onInstallSunset();
        setOutput((prev) => `${prev}${bar}\nSunset instalado com sucesso!\n\n`);
        setInstallLine("");
        setInstallDoneHint("Para abrir o CLI aqui no Terminal, digite: sunset");
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    }, 80);
    return "Instalando o Sunset. Não feche esta janela.";
  };

  const startSunsetCodeInstall = (): string => {
    const st = stateRef.current;
    if (st.sunsetCodeInstalled) {
      setInstallDoneHint("Para abrir o CLI aqui no Terminal, digite: sunset");
      return "O Sunset Code CLI já está instalado.\nPara abrir o CLI aqui no Terminal, digite: sunset";
    }
    if (installingRef.current) {
      return "A instalação já está em andamento.";
    }
    setInstalling(true);
    installingRef.current = true;
    setInstallDoneHint("");
    const totalMb = 420;
    let p = 0;
    intervalRef.current = window.setInterval(() => {
      p = Math.min(100, p + 4);
      const f = Math.floor(p / 4);
      const fase =
        p < 20
          ? "Conectando a sunset.com/code"
          : p < 70
            ? "Baixando Sunset Code CLI"
            : p < 92
              ? "Configurando controle total do ArcoOS"
              : "Registrando comando sunset";
      const bar = `${fase}...\n[${"█".repeat(f)}${"░".repeat(25 - f)}] ${p}%  ${Math.round(
        (totalMb * p) / 100
      )}/${totalMb} MB`;
      setInstallLine(bar);
      if (p === 100) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;
        setInstalling(false);
        installingRef.current = false;
        onInstallSunset();
        onInstallSunsetCode();
        setOutput(
          (prev) =>
            `${prev}${bar}\nSunset Code CLI instalado com sucesso!\n\n`
        );
        setInstallLine("");
        setInstallDoneHint(
          "Pronto! Agora digite o comando: sunset\npara abrir o Sunset Code CLI aqui no Terminal."
        );
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    }, 60);
    return "Instalando o Sunset Code CLI. Não feche esta janela.";
  };

  const execCommand = (rawLine: string): string | null => {
    const t = rawLine.trim();
    const st = stateRef.current;

    if (!pendingRef.current && isSunsetCodeInstallCommand(t)) {
      return startSunsetCodeInstall();
    }
    if (!pendingRef.current && isSunsetInstallCommand(t)) {
      return startSunsetInstall();
    }
    if (!pendingRef.current && isSunsetAppOpenCommand(t)) {
      if (!st.inst.includes("sunset")) {
        return "O Sunset não está instalado. Digite: sunset install";
      }
      onOpenSunset(st.sunsetPlan === "max" ? "code" : "chat");
      return "Abrindo o aplicativo Sunset...";
    }
    if (!pendingRef.current && isSunsetCodeOpenCommand(t)) {
      if (!st.sunsetCodeInstalled) {
        return "O Sunset Code CLI ainda não está instalado. Digite: sunset code install";
      }
      enterSunsetCli();
      return null;
    }
    if (!pendingRef.current && isSunsetCliOpenCommand(t)) {
      if (!st.sunsetCodeInstalled && !st.inst.includes("sunset")) {
        return "O Sunset CLI não está instalado. Digite: sunset code install";
      }
      enterSunsetCli();
      return null;
    }
    if (!pendingRef.current) {
      const sg = parseSungitCommand(t);
      if (sg) {
        const installed = st.sunsetPlugins ?? [];
        const active = st.sunsetActivePlugins ?? [];
        if (sg.action === "help") {
          return [
            "Sungit CLI — Gerenciador de plugins do Sunset:",
            "  sungit list            Lista todos os plugins disponíveis",
            "  sungit install <id>    Instala e ativa um plugin no Sunset",
            "  sungit uninstall <id>  Remove um plugin instalado",
            "  sungit open            Abre Sungit.com no Arco Chrome",
          ].join("\n");
        }
        if (sg.action === "open") {
          onOpenSungit();
          return "Abrindo Sungit.com no Arco Chrome...";
        }
        if (sg.action === "list") {
          const rows = SUNGIT_PLUGINS.map((p) => {
            const status = !installed.includes(p.id)
              ? "[disponível]"
              : active.includes(p.id)
                ? "[ativo]     "
                : "[pausado]   ";
            return `  ${status} ${p.id.padEnd(16)} ${p.slashCommand.padEnd(9)} ${p.name}`;
          });
          return [
            "Sungit Hub — Plugins para Sunset & CLI:",
            ...rows,
            "",
            "Comandos: sungit install <id>  |  sungit uninstall <id>  |  sungit open",
          ].join("\n");
        }
        if (sg.action === "install") {
          if (!st.inst.includes("sunset") && !st.sunsetCodeInstalled) {
            return "O Sunset ainda não está instalado. Instale o Sunset primeiro (sunset install ou em sunset.com) antes de adicionar plugins.";
          }
          const plugin = getSungitPlugin(sg.target);
          if (!plugin) {
            return `Plugin "${sg.target}" não encontrado no Sungit. Digite: sungit list`;
          }
          onInstallPlugin(plugin.id);
          return `Plugin "${plugin.name}" (${plugin.repo}) instalado e ativado!\nUse ${plugin.slashCommand} no Sunset ou dentro do CLI (digite: sunset).`;
        }
        if (sg.action === "uninstall") {
          const plugin = getSungitPlugin(sg.target);
          if (!plugin || !installed.includes(plugin.id)) {
            return `Plugin "${sg.target}" não está instalado.`;
          }
          onUninstallPlugin(plugin.id);
          return `Plugin "${plugin.name}" removido do Sunset.`;
        }
      }
    }
    if (pendingRef.current) {
      const r = t.toLowerCase();
      if (r === "s" || r === "sim") {
        setPendingConfirm(false);
        pendingRef.current = false;
        setInstalling(true);
        window.setTimeout(onTriggerRecovery, 600);
        return "Apagando C:\\system32 ...";
      }
      if (r === "n" || r === "não" || r === "nao") {
        setPendingConfirm(false);
        pendingRef.current = false;
        return "Operação cancelada.";
      }
      return "Responda S ou N.";
    }

    if (!t || /^c:\\?$/i.test(t)) return "";

    const m = t.match(/^([A-Za-zÀ-ÿ?]+)\s*([\s\S]*)$/);
    let cmd = m ? m[1].toLowerCase() : "";
    const a = m ? m[2].trim() : "";
    cmd = TERMINAL_ALIASES[cmd] || cmd;

    if (cmd === "cls") {
      setOutput("");
      setInstallDoneHint("");
      return null;
    }
    if (cmd === "exit") {
      onCloseSelf();
      return null;
    }

    const arq = (arg: string) => {
      const [d, n] = resolveTerminalPath(st.files, cwdRef.current, arg) || [null, ""];
      const k = d && st.files[d] ? findCaseInsensitive(st.files[d], n) : undefined;
      return { d, n, k };
    };

    switch (cmd) {
      case "help":
        return TERMINAL_HELP_TEXT;
      case "dir": {
        const cleaned = a.replace(/\/\w+/g, "").trim();
        let d = cwdRef.current;
        if (cleaned) {
          const k = findCaseInsensitive(
            st.files,
            cleaned.replace(/^c:/i, "").replace(/^[\\/]+|[\\/]+$/g, "")
          );
          if (!k) return TERMINAL_ERRORS.SEMCAM;
          d = k;
        }
        const now = dh(new Date());
        const L = [
          " O volume na unidade C é ArcoOS",
          " O Número de Série do Volume é 2A5C-0F10",
          "",
          ` Pasta de C:\\${d || ""}`,
          "",
        ];
        let nf = 0;
        let nb = 0;
        let nd = 0;
        if (d && st.files[d]) {
          L.push(`${now}    <DIR>          .`, `${now}    <DIR>          ..`);
          nd = 2;
          for (const n of Object.keys(st.files[d])) {
            const b = fileSizeBytes(st.files[d][n]);
            nf++;
            nb += b;
            L.push(`${now}    ${num(b).padStart(14)} ${n}`);
          }
        } else {
          for (const n of Object.keys(st.files)) {
            nd++;
            L.push(`${now}    <DIR>          ${n}`);
          }
        }
        const avail = Math.round((HW.disco - diskUsedGb(st)) * 1073741824);
        L.push(
          `${String(nf).padStart(16)} arquivo(s) ${num(nb).padStart(14)} bytes`,
          `${String(nd).padStart(16)} pasta(s)  ${num(Math.max(0, avail)).padStart(18)} bytes disponíveis`
        );
        return L.join("\n");
      }
      case "cd": {
        if (!a) return `C:\\${cwdRef.current || ""}`;
        const cleaned = a.replace(/^\/d\s+/i, "").trim().replace(/^"(.*)"$/, "$1");
        if (cleaned === "\\" || /^c:\\?$/i.test(cleaned) || cleaned === "..") {
          setCwd(null);
          cwdRef.current = null;
          return "";
        }
        if (cleaned === ".") return "";
        const k = findCaseInsensitive(
          st.files,
          cleaned.replace(/^c:/i, "").replace(/^[\\/]+|[\\/]+$/g, "")
        );
        if (!k) return TERMINAL_ERRORS.SEMCAM;
        setCwd(k);
        cwdRef.current = k;
        return "";
      }
      case "type": {
        if (!a) return TERMINAL_ERRORS.SINT;
        const { d, k } = arq(a);
        if (!k || !d) return d ? TERMINAL_ERRORS.SEMARQ : TERMINAL_ERRORS.SEMCAM;
        const content = st.files[d][k];
        return content.startsWith("data:image/")
          ? "(arquivo de imagem: abra no Explorador de arquivos)"
          : content;
      }
      case "echo": {
        const em = a.match(/^(.*?)\s*(>>?)\s*(\S.*)$/);
        if (!em) return a || "ECHO está ativado.";
        const resolved = resolveTerminalPath(st.files, cwdRef.current, em[3]);
        if (!resolved || !resolved[0] || !st.files[resolved[0]]) return TERMINAL_ERRORS.SEMCAM;
        const [d, n] = resolved;
        const k = findCaseInsensitive(st.files[d], n) || n;
        if (!isValidName(k)) return "A sintaxe do nome de arquivo está incorreta.";
        const append = em[2] === ">>";
        onUpdateFiles((files) => {
          const folder = { ...(files[d] ?? {}) };
          const old = append ? folder[k] ?? "" : "";
          folder[k] = (old ? `${old}\n` : "") + em[1];
          return { ...files, [d]: folder };
        });
        return "";
      }
      case "mkdir": {
        const name = a.replace(/^"(.*)"$/, "$1");
        if (!name) return TERMINAL_ERRORS.SINT;
        if (cwdRef.current) return "Neste sistema as pastas só podem ser criadas em C:\\.";
        if (!isValidName(name)) return "A sintaxe do nome de pasta está incorreta.";
        if (findCaseInsensitive(st.files, name)) {
          return `Já existe uma subpasta ou um arquivo ${name}.`;
        }
        onUpdateFiles((files) => ({ ...files, [name]: {} }));
        return "";
      }
      case "rmdir": {
        if (!a) return TERMINAL_ERRORS.SINT;
        const k = findCaseInsensitive(st.files, a.replace(/^[\\/]+|[\\/]+$/g, ""));
        if (!k) return TERMINAL_ERRORS.SEMARQ;
        if (Object.keys(st.files[k]).length > 0) return "O diretório não está vazio.";
        if (cwdRef.current === k) {
          setCwd(null);
          cwdRef.current = null;
        }
        onUpdateFiles((files) => {
          const next = { ...files };
          delete next[k];
          return next;
        });
        return "";
      }
      case "del": {
        if (isDeleteSystem32Command(a)) {
          setPendingConfirm(true);
          pendingRef.current = true;
          return "";
        }
        if (!a) return TERMINAL_ERRORS.SINT;
        const { d, k } = arq(a);
        if (!k || !d) return d ? `Não foi possível encontrar ${a}` : TERMINAL_ERRORS.SEMCAM;
        onCloseFileEditor(d, k);
        onUpdateFiles((files) => {
          const folder = { ...files[d] };
          delete folder[k];
          return { ...files, [d]: folder };
        });
        return "";
      }
      case "copy": {
        const [s, target] = a.split(/\s+/);
        if (!s || !target) return TERMINAL_ERRORS.SINT;
        const { d, k } = arq(s);
        if (!k || !d) return TERMINAL_ERRORS.SEMARQ;
        const pasta = findCaseInsensitive(
          st.files,
          target.replace(/^[\\/]+|[\\/]+$/g, "")
        );
        let dd: string | null = null;
        let nn = "";
        if (pasta) {
          dd = pasta;
          nn = k;
        } else {
          const res = resolveTerminalPath(st.files, cwdRef.current, target);
          if (res) [dd, nn] = res;
        }
        if (!dd || !isValidName(nn)) return TERMINAL_ERRORS.SEMCAM;
        onUpdateFiles((files) => ({
          ...files,
          [dd!]: { ...(files[dd!] ?? {}), [nn]: files[d][k] },
        }));
        return "        1 arquivo(s) copiado(s).";
      }
      case "ren": {
        if (isRestoreSystem32Command(a)) {
          return "A system32 já está no lugar. O computador está funcionando.";
        }
        const [s, target] = a.split(/\s+/);
        if (!s || !target) return TERMINAL_ERRORS.SINT;
        const { d, k } = arq(s);
        if (!k || !d) return TERMINAL_ERRORS.SEMARQ;
        if (!isValidName(target) || findCaseInsensitive(st.files[d], target)) {
          return "Um nome de arquivo duplicado ou arquivo não encontrado.";
        }
        onCloseFileEditor(d, k);
        onUpdateFiles((files) => {
          const folder = { ...files[d] };
          folder[target] = folder[k];
          delete folder[k];
          return { ...files, [d]: folder };
        });
        return "";
      }
      case "ver":
        return "ArcoOS [Versão 2.0.0]";
      case "vol":
        return " O volume na unidade C é ArcoOS\n O Número de Série do Volume é 2A5C-0F10";
      case "hostname":
        return "ARCO-PC";
      case "whoami":
        return `arco-pc\\${(st.user || "usuario").toLowerCase().replace(/\s+/g, "")}`;
      case "date":
        return `A data atual é: ${new Date()
          .toLocaleDateString("pt-BR", {
            weekday: "short",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })
          .replace(",", "")}`;
      case "time": {
        const d = new Date();
        return `A hora atual é: ${d.toLocaleTimeString("pt-BR")},${String(
          Math.floor(d.getMilliseconds() / 10)
        ).padStart(2, "0")}`;
      }
      case "systeminfo": {
        const u = diskUsedGb(st);
        const r = ramUsedGb(openWindowsRef.current.map((w) => w.id));
        const rows: Array<[string, string]> = [
          ["Nome do host", "ARCO-PC"],
          ["Sistema operacional", "ArcoOS"],
          ["Versão do sistema", "2.0.0"],
          ["Tipo de sistema", "x64-based PC"],
          ["Usuário", st.user],
          ["Memória física total", `${num(HW.ram * 1024)} MB (${HW.ram} GB ${HW.tipo})`],
          ["Memória física disponível", `${num(Math.round((HW.ram - r) * 1024))} MB`],
          ["Memória em uso", `${num(Math.round(r * 1024))} MB`],
          ["Disco C: (capacidade)", `${HW.disco} GB`],
          ["Disco C: (usado)", gb(u)],
          ["Disco C: (livre)", gb(HW.disco - u)],
          ["Aplicativos instalados", `${st.inst.length} da ArcoOS Store`],
        ];
        return rows.map(([k, v]) => `${(k + ":").padEnd(28)}${v}`).join("\n");
      }
      case "tasklist": {
        const L = [
          "Nome da imagem                   PID  Uso de memória",
          "============================= ====== ================",
        ];
        const row = (n: string, p: number, k: number) =>
          `${n.padEnd(29)} ${String(p).padStart(6)} ${(num(k) + " K").padStart(16)}`;
        L.push(
          row("System", 4, Math.round(2.4 * 1048576)),
          row("arcoos.exe", 312, Math.round(1.8 * 1048576))
        );
        openWindowsRef.current.forEach((w, n) => {
          const exe = `${w.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/-+$/, "")}.exe`;
          L.push(row(exe, 1000 + n * 37, memWinMb(w.id) * 1024));
        });
        return L.join("\n");
      }
      case "start": {
        if (!a) return TERMINAL_ERRORS.SINT;
        const clean = a.toLowerCase().replace(/\.exe$/, "");
        const AL: Record<string, string> = {
          explorer: "arquivos",
          notepad: "notas",
          cmd: "terminal",
          settings: "configurações",
          store: "arcoos store",
          calc: "calculadora",
        };
        const n = AL[clean] || clean;
        const found =
          availableApps.find(
            (p) =>
              p.nome.toLowerCase() === n ||
              p.id.toLowerCase() === `a:${n}` ||
              p.id.toLowerCase() === n
          ) || availableApps.find((p) => p.nome.toLowerCase().includes(n));
        if (!found) return `O sistema não pode encontrar o arquivo ${a}.`;
        found.open();
        return "";
      }
      case "color": {
        const res = parseColorCode(a);
        if (res === "reset") {
          setColors({ bg: "#0c0c0c", fg: "#cccccc" });
          return "";
        }
        if ("error" in res) return res.error;
        setColors(res);
        return "";
      }
      default:
        return `'${
          t.split(/\s+/)[0]
        }' não é reconhecido como um comando interno\nou externo, um programa operável ou um arquivo em lotes.`;
    }
  };

  execCommandRef.current = execCommand;

  // Handle interactive Sunset CLI input
  const handleCliSubmit = async (rawLine: string) => {
    const trimmed = rawLine.trim();
    if (!trimmed || cliThinking) return;

    setInputVal("");
    setCliCmdHistory((prev) => {
      const next = [...prev, trimmed];
      setCliHistIdx(next.length);
      return next;
    });

    if (isSunsetCliExitCommand(trimmed)) {
      exitSunsetCli();
      return;
    }

    appendCli("user", trimmed);

    // Built-in slash commands
    const [slash, ...restParts] = trimmed.split(/\s+/);
    const slashLower = slash.toLowerCase();
    const arg = restParts.join(" ").trim();

    if (slashLower === "/ajuda" || slashLower === "/help") {
      appendCli(
        "system",
        [
          "Comandos do Sunset CLI:",
          "  /ajuda              Mostra esta ajuda",
          "  /modelo [id]        Lista ou troca o modelo (ex.: /modelo astra-6.3)",
          "  /effort [nível]     Lista ou ajusta effort (low | medium | high | max)",
          "  /plugins            Lista plugins do Sungit instalados e ativos",
          "  /plugin <id>        Ativa/pausa (ou instala) um plugin do Sungit",
          "  /macro <nome>       Executa macro (foco | dev | estudo | limpar)",
          "  /status             Mostra estado atual do ArcoOS",
          "  /app                Abre o aplicativo gráfico Sunset",
          "  /limpar             Limpa a conversa do CLI",
          "  /sair               Volta ao Prompt de Comando (C:\\>)",
          "",
          "No Prompt C:\\> use: sungit list | sungit install <id> | sungit open",
          "",
          "Exemplos (controle total do ArcoOS):",
          "  • Muda o tema para escuro e o papel de parede para Aurora",
          "  • Cria um site de portfólio em C:\\Projetos\\site.html",
          "  • Instala a Cobrinha e abre ela",
          "  • Fecha todas as janelas menos o Terminal",
        ].join("\n")
      );
      return;
    }

    if (slashLower === "/plugins") {
      const st = stateRef.current;
      const installed = st.sunsetPlugins ?? [];
      const active = st.sunsetActivePlugins ?? [];
      const rows = SUNGIT_PLUGINS.map((p) => {
        const badge = !installed.includes(p.id)
          ? "· disponível"
          : active.includes(p.id)
            ? "✓ ATIVO     "
            : "○ pausado   ";
        return `  ${badge} ${p.id.padEnd(16)} ${p.slashCommand.padEnd(9)} ${p.name}`;
      });
      appendCli(
        "system",
        [
          "Plugins Sungit:",
          ...rows,
          "",
          "Use /plugin <id> para instalar ou ligar/desligar.",
          "Para explorar no navegador, use C:\\> sungit open",
        ].join("\n")
      );
      return;
    }

    if (slashLower === "/plugin") {
      if (!arg) {
        appendCli("error", "Informe o ID do plugin. Ex.: /plugin ui-kit-pro");
        return;
      }
      const plugin = getSungitPlugin(arg);
      if (!plugin) {
        appendCli("error", `Plugin "${arg}" não encontrado. Digite /plugins para ver a lista.`);
        return;
      }
      const st = stateRef.current;
      const installed = st.sunsetPlugins ?? [];
      const active = st.sunsetActivePlugins ?? [];
      if (!installed.includes(plugin.id)) {
        onInstallPlugin(plugin.id);
        appendCli(
          "action",
          `Plugin ${plugin.name} instalado e ativado! Use ${plugin.slashCommand}`
        );
      } else {
        onTogglePluginActive(plugin.id);
        const nowOn = !active.includes(plugin.id);
        appendCli(
          "action",
          `Plugin ${plugin.name} ${nowOn ? "ativado" : "pausado"}`
        );
      }
      return;
    }

    if (slashLower === "/macro") {
      const st = stateRef.current;
      const active = st.sunsetActivePlugins ?? [];
      if (!active.includes("arco-automator")) {
        appendCli(
          "error",
          "Ative o plugin Arco Automator primeiro: /plugin arco-automator"
        );
        return;
      }
      if (!arg) {
        const list = ARCO_AUTOMATOR_MACROS.map(
          (m) => `  /macro ${m.id.padEnd(8)} — ${m.desc}`
        );
        appendCli("system", `Macros disponíveis:\n${list.join("\n")}`);
        return;
      }
      const resolved = resolveArcoMacro(arg);
      if (!resolved) {
        appendCli("error", "Macro não encontrada. Use: foco, dev, estudo ou limpar.");
        return;
      }
      for (const act of resolved.actions) appendCli("action", act.label);
      onExecuteActions(
        resolved.actions,
        (timerMsg) => {
          if (mountedRef.current) appendCli("system", timerMsg);
        },
        { fromTerminal: true }
      );
      appendCli("reply", resolved.reply);
      return;
    }

    if (slashLower === "/limpar" || slashLower === "/clear") {
      cliChatRef.current = [];
      setCliEntries([]);
      appendCli("system", "Contexto limpo. Continue pedindo qualquer coisa do ArcoOS!");
      return;
    }

    if (slashLower === "/app") {
      onOpenSunset(activePlan === "max" ? "code" : "chat");
      appendCli("action", "Abriu o aplicativo Sunset");
      return;
    }

    if (slashLower === "/status") {
      const st = stateRef.current;
      appendCli(
        "system",
        [
          `ArcoOS Status`,
          `  Usuário:   ${st.user || "Davi"}${st.apelido ? ` (${st.apelido})` : ""}`,
          `  Plano:     ${activePlanDef.name} · Modelo: ${activeModel.name} · Effort: ${activeEffort.label}`,
          `  Tema:      ${st.dark ? "Escuro" : "Claro"} · Papel: ${st.wall}`,
          `  Janelas:   ${openWindowsRef.current.map((w) => w.title).join(", ") || "nenhuma"}`,
          `  RAM:       ${gb(ramUsedGb(openWindowsRef.current.map((w) => w.id)))} / ${HW.ram} GB ${HW.tipo}`,
          `  Disco C:   ${gb(HW.disco - diskUsedGb(st))} livres de ${HW.disco} GB`,
          `  Pastas:    ${Object.keys(st.files).join(", ")}`,
        ].join("\n")
      );
      return;
    }

    if (slashLower === "/modelo" || slashLower === "/model") {
      if (!arg) {
        const list = SUNSET_MODELS.map((m) => {
          const unlocked = canUseModel(activePlan, m.id);
          const current = m.id === activeModelId ? " (ativo)" : "";
          const lock = unlocked ? "✓" : `🔒 ${m.plan.toUpperCase()}`;
          return `  ${lock.padEnd(6)} ${m.id.padEnd(11)} ${m.name}${current}`;
        }).join("\n");
        appendCli(
          "system",
          `Modelos disponíveis:\n${list}\nUse: /modelo <id> (ex.: /modelo astra-6.3)`
        );
        return;
      }
      const match = SUNSET_MODELS.find(
        (m) =>
          m.id.toLowerCase() === arg.toLowerCase() ||
          m.shortName.toLowerCase() === arg.toLowerCase() ||
          m.name.toLowerCase() === arg.toLowerCase()
      );
      if (!match) {
        appendCli("error", `Modelo "${arg}" não encontrado. Digite /modelo para listar.`);
        return;
      }
      if (!canUseModel(activePlan, match.id)) {
        appendCli(
          "error",
          `${match.name} requer o plano ${match.plan.toUpperCase()}. Abra /app > 3 barrinhas > Planos.`
        );
        return;
      }
      onUpdateState({ sunsetModel: match.id });
      appendCli("action", `Modelo alterado para ${match.name}`);
      return;
    }

    if (slashLower === "/effort") {
      if (!arg) {
        const list = SUNSET_EFFORTS.map((e) => {
          const cur = e.id === activeEffort.id ? " (ativo)" : "";
          return `  ${e.id.padEnd(7)} ${e.label.padEnd(7)} — ${e.desc}${cur}`;
        }).join("\n");
        appendCli("system", `Níveis de Effort:\n${list}\nUse: /effort <low|medium|high|max>`);
        return;
      }
      const norm = arg.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const match = SUNSET_EFFORTS.find(
        (e) =>
          e.id === norm ||
          e.label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === norm
      );
      if (!match) {
        appendCli("error", "Use: low, medium, high ou max.");
        return;
      }
      onUpdateState({ sunsetEffort: match.id as SunsetEffort });
      appendCli("action", `Effort alterado para ${match.label}`);
      return;
    }

    if (slashLower === "/plano" || slashLower === "/plan") {
      appendCli(
        "system",
        `Plano atual: ${activePlanDef.name} (${activePlanDef.priceLabel}${activePlanDef.period}). Digite /app para abrir o Sunset e gerenciar planos.`
      );
      return;
    }

    // Call real server-side Gemini AI in full-control CLI mode
    setCliThinking(true);
    const historySnap = cliChatRef.current.slice(-16);
    cliChatRef.current.push({ role: "eu", text: trimmed });

    try {
      const st = stateRef.current;
      const plan = st.sunsetPlan ?? "free";
      const modelId: SunsetModelId = canUseModel(
        plan,
        st.sunsetModel ?? "sonnet-4.9"
      )
        ? (st.sunsetModel ?? "sonnet-4.9")
        : getDefaultModelForPlan(plan);
      const effort = st.sunsetEffort ?? "medium";

      const installedPlugins = st.sunsetPlugins ?? [];
      const activePlugins = (st.sunsetActivePlugins ?? []).filter((id) =>
        installedPlugins.includes(id)
      );

      const res = await fetch("/api/sunset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historySnap,
          context: buildFullOSContext(st, openWindowsRef.current),
          plan,
          modelId,
          effort,
          mode: "cli",
          activePlugins,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        actions?: OSAction[];
        error?: string;
      };

      if (!mountedRef.current) return;

      if (!res.ok || !data.reply) {
        appendCli(
          "error",
          data.error || "Não foi possível obter resposta do Sunset CLI agora."
        );
        return;
      }

      const actions = Array.isArray(data.actions) ? data.actions : [];
      if (actions.length > 0) {
        for (const act of actions) {
          appendCli("action", act.label);
        }
        onExecuteActions(
          actions,
          (timerMsg) => {
            if (mountedRef.current) appendCli("system", timerMsg);
          },
          {
            fromTerminal: true,
            onRunTerminalCommand: (cmd) => {
              if (isUnsafeAutoTerminalCommand(cmd)) {
                appendCli("error", `Comando bloqueado: ${cmd}`);
                return;
              }
              const r = execCommandRef.current(cmd);
              if (r) appendCli("cmd", `$ ${cmd}\n${r}`);
            },
          }
        );
      }

      cliChatRef.current.push({ role: "ia", text: data.reply });
      appendCli("reply", data.reply);
    } catch {
      if (mountedRef.current) {
        appendCli(
          "error",
          window.location.protocol === "file:"
            ? "Modo HTML standalone offline: o endpoint /api/sunset não está ativo neste arquivo local."
            : "Erro de rede ao conectar ao Sunset CLI."
        );
      }
    } finally {
      if (mountedRef.current) {
        setCliThinking(false);
        window.setTimeout(() => inputRef.current?.focus(), 30);
      }
    }
  };

  // Auto-run command triggered from website or app ("Abrir no Terminal" / "CLI")
  useEffect(() => {
    if (!autoCommand || installingRef.current || runningAutoCmdRef.current) return;
    const cmdToRun = autoCommand;
    runningAutoCmdRef.current = true;
    setCliActive(false);
    setPendingConfirm(false);
    pendingRef.current = false;
    let k = 0;
    const typeNext = () => {
      if (k <= cmdToRun.length) {
        setInputVal(cmdToRun.slice(0, k++));
        autoTimerRef.current = window.setTimeout(typeNext, 45);
      } else {
        autoTimerRef.current = null;
        runningAutoCmdRef.current = false;
        setInputVal("");
        const p = getPrompt();
        const r = execCommandRef.current(cmdToRun);
        if (r !== null) {
          setOutput(
            (prev) => `${prev}${p}${cmdToRun}\n${r ? `${r}\n` : ""}\n`
          );
        }
        onAutoCommandConsumedRef.current?.();
      }
    };
    autoTimerRef.current = window.setTimeout(typeNext, 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCommand]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (cliActive) {
      if (e.key === "Enter") {
        void handleCliSubmit(inputVal);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (cliHistIdx > 0) {
          const nextIdx = cliHistIdx - 1;
          setCliHistIdx(nextIdx);
          setInputVal(cliCmdHistory[nextIdx] ?? "");
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (cliHistIdx < cliCmdHistory.length - 1) {
          const nextIdx = cliHistIdx + 1;
          setCliHistIdx(nextIdx);
          setInputVal(cliCmdHistory[nextIdx] ?? "");
        } else {
          setCliHistIdx(cliCmdHistory.length);
          setInputVal("");
        }
      } else if (e.key === "c" && e.ctrlKey && !window.getSelection?.()?.toString()) {
        e.preventDefault();
        exitSunsetCli();
      }
      return;
    }

    if (e.key === "Enter") {
      const v = inputVal;
      const p = getPrompt();
      setInputVal("");
      if (v.trim()) {
        setHistory((prev) => {
          const next = [...prev, v];
          setHistIdx(next.length);
          return next;
        });
      }
      const r = execCommand(v);
      if (r !== null) {
        setOutput(
          (prev) =>
            `${prev}${p}${v}\n${v.trim() ? `${r ? `${r}\n` : ""}\n` : ""}`
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (histIdx > 0) {
        const nextIdx = histIdx - 1;
        setHistIdx(nextIdx);
        setInputVal(history[nextIdx] ?? "");
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx < history.length - 1) {
        const nextIdx = histIdx + 1;
        setHistIdx(nextIdx);
        setInputVal(history[nextIdx] ?? "");
      } else {
        setHistIdx(history.length);
        setInputVal("");
      }
    }
  };

  return (
    <div
      style={{
        backgroundColor: cliActive ? "#0f0e13" : colors.bg,
        color: cliActive ? "#e8e6ef" : colors.fg,
      }}
      className="flex-1 min-h-0 flex flex-col font-mono-os text-[13.5px] leading-[1.42]"
    >
      {/* Subtle Sunset CLI status strip when inside interactive CLI */}
      {cliActive && (
        <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 bg-[#1b1714] border-b border-[#ff7a1a]/25 text-[11.5px]">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="text-[#ff8a2a] font-bold">☀ Sunset CLI</span>
            <span className="text-white/30">·</span>
            <span className="text-[#ffd29d] truncate">{activeModel.shortName}</span>
            <span className="text-white/30">·</span>
            <span className="text-white/60">Effort: {activeEffort.label}</span>
          </div>
          <button
            type="button"
            onClick={exitSunsetCli}
            className="shrink-0 px-2 py-0.5 rounded bg-white/8 hover:bg-white/15 text-white/75 text-[11px] cursor-pointer transition-colors"
          >
            /sair
          </button>
        </div>
      )}

      {/* Scrollable terminal content */}
      <div
        ref={containerRef}
        onClick={() => {
          if (!String(window.getSelection?.())) inputRef.current?.focus();
        }}
        className="flex-1 min-h-0 overflow-auto p-3 cursor-text"
      >
        {!cliActive ? (
          <>
            <pre className="whitespace-pre-wrap break-words font-inherit m-0">
              {output}
            </pre>
            {installLine && (
              <pre
                className="whitespace-pre-wrap font-inherit m-0"
                style={{ color: "#ff9a3c" }}
              >
                {installLine}
              </pre>
            )}
            {installDoneHint && (
              <div className="my-2 px-3 py-2 rounded-lg border border-[#ff7a1a]/45 bg-[#ff7a1a]/12 text-[#ffd8a8] whitespace-pre-wrap">
                {installDoneHint}
              </div>
            )}
            <div className="flex gap-1 items-center mt-0.5">
              <span className="shrink-0">{getPrompt(pendingConfirm, cwd)}</span>
              <input
                ref={inputRef}
                value={inputVal}
                disabled={installing}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleKeyDown}
                aria-label="Comando"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
                className="term-input flex-1 min-w-0 bg-transparent text-inherit border-0 outline-none focus:outline-none p-0 font-inherit"
              />
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            {cliEntries.map((entry) => {
              if (entry.kind === "banner") {
                return (
                  <pre
                    key={entry.id}
                    className="whitespace-pre font-inherit m-0 text-[#ff9a3c] leading-[1.3] overflow-x-auto"
                  >
                    {entry.text}
                  </pre>
                );
              }
              if (entry.kind === "user") {
                return (
                  <div key={entry.id} className="flex gap-2 items-start mt-1">
                    <span className="shrink-0 font-bold text-[#ff8a2a]">
                      sunset&gt;
                    </span>
                    <span className="text-white break-words">{entry.text}</span>
                  </div>
                );
              }
              if (entry.kind === "action") {
                return (
                  <div
                    key={entry.id}
                    className="pl-2 border-l-2 border-emerald-400/60 text-emerald-300 text-[12.5px] whitespace-pre-wrap break-words"
                  >
                    ✓ {entry.text}
                  </div>
                );
              }
              if (entry.kind === "cmd") {
                return (
                  <pre
                    key={entry.id}
                    className="pl-2 border-l-2 border-amber-400/50 text-amber-100/80 text-[12px] whitespace-pre-wrap break-words font-inherit m-0"
                  >
                    {entry.text}
                  </pre>
                );
              }
              if (entry.kind === "error") {
                return (
                  <div
                    key={entry.id}
                    className="pl-2 border-l-2 border-rose-400/70 text-rose-300 whitespace-pre-wrap break-words"
                  >
                    ! {entry.text}
                  </div>
                );
              }
              if (entry.kind === "system") {
                return (
                  <pre
                    key={entry.id}
                    className="text-white/70 whitespace-pre-wrap break-words font-inherit m-0 text-[12.5px]"
                  >
                    {entry.text}
                  </pre>
                );
              }
              return (
                <div
                  key={entry.id}
                  className="text-[#ebe9f2] whitespace-pre-wrap break-words leading-[1.5]"
                >
                  {renderCliInline(entry.text)}
                </div>
              );
            })}

            {cliThinking && (
              <div className="flex items-center gap-2 text-[#ffaa5c] text-[12.5px]">
                <span>{SPINNER_FRAMES[spinnerIdx]}</span>
                <span>Pensando com {activeModel.name}...</span>
              </div>
            )}

            <div className="flex gap-2 items-center mt-1">
              <span className="shrink-0 font-bold text-[#ff8a2a]">sunset&gt;</span>
              <input
                ref={inputRef}
                value={inputVal}
                disabled={cliThinking}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  cliThinking
                    ? "Executando..."
                    : "Peça qualquer coisa no ArcoOS (ou /ajuda)"
                }
                aria-label="Comando do Sunset CLI"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="none"
                className="term-input flex-1 min-w-0 bg-transparent text-white caret-[#ff8a2a] placeholder:text-white/30 border-0 outline-none focus:outline-none p-0 font-inherit"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
