import { findCaseInsensitive } from "./fs";
import { TERMINAL_BOOT_COLORS } from "./osData";

export const TERMINAL_ALIASES: Record<string, string> = {
  ls: "dir",
  cat: "type",
  eco: "echo",
  limpar: "cls",
  ajuda: "help",
  "?": "help",
  data: "date",
  hora: "time",
  usuario: "whoami",
  sair: "exit",
  md: "mkdir",
  rd: "rmdir",
  erase: "del",
  rename: "ren",
  cp: "copy",
};

export const TERMINAL_ERRORS = {
  SINT: "A sintaxe do comando está incorreta.",
  SEMCAM: "O sistema não pode encontrar o caminho especificado.",
  SEMARQ: "O sistema não pode encontrar o arquivo especificado.",
} as const;

export const TERMINAL_HELP_TEXT = [
  "Para obter mais informações sobre um comando, digite o nome dele.",
  "CD         Exibe o nome da pasta atual ou muda de pasta.",
  "CLS        Limpa a tela.",
  "COLOR      Muda as cores do terminal (ex.: color 0a).",
  "COPY       Copia um arquivo (copy arquivo pasta).",
  "DATE       Exibe a data.",
  "DEL        Exclui um arquivo.",
  "DIR        Lista os arquivos e as pastas.",
  "ECHO       Mostra um texto ou grava em arquivo (echo oi > a.txt).",
  "EXIT       Fecha o Prompt de Comando.",
  "HOSTNAME   Mostra o nome do computador.",
  "MKDIR      Cria uma pasta (MD).",
  "REN        Renomeia um arquivo.",
  "RMDIR      Remove uma pasta vazia (RD).",
  "START      Abre um aplicativo (start calc).",
  "SUNSET     Abre o Sunset CLI no Terminal (instale com: sunset code install).",
  "SYSTEMINFO Mostra as informações do computador.",
  "TASKLIST   Lista as janelas abertas.",
  "TIME       Exibe a hora.",
  "TYPE       Mostra o conteúdo de um arquivo.",
  "VER        Mostra a versão do ArcoOS.",
  "VOL        Mostra o volume do disco.",
  "WHOAMI     Mostra o usuário atual.",
].join("\n");

export function resolveTerminalPath(
  files: Record<string, Record<string, string>>,
  cwd: string | null,
  rawArg: string
): [string | null, string] | null {
  let a = rawArg
    .trim()
    .replace(/^"(.*)"$/, "$1")
    .replace(/\//g, "\\");
  const abs = /^(c:)?\\/i.test(a);
  a = a.replace(/^c:/i, "").replace(/^\\/, "");
  const parts = a.split("\\").filter(Boolean);
  if (parts.length > 2 || !parts.length) return null;
  if (parts.length === 2) {
    const dir = findCaseInsensitive(files, parts[0]);
    return dir ? [dir, parts[1]] : null;
  }
  return [abs ? null : cwd, parts[0]];
}

export function parseColorCode(
  rawArg: string
): { fg: string; bg: string } | { error: string } | "reset" {
  const a = rawArg.trim();
  if (!a) return "reset";
  if (!/^[0-9a-f]{1,2}$/i.test(a)) return { error: TERMINAL_ERRORS.SINT };
  const fg = TERMINAL_BOOT_COLORS[parseInt(a.slice(-1), 16)];
  const bg = a.length > 1 ? TERMINAL_BOOT_COLORS[parseInt(a[0], 16)] : "0c0c0c";
  if (fg === bg) return { error: "Cor de fundo e primeiro plano iguais." };
  return { fg: `#${fg}`, bg: `#${bg}` };
}

export function isSunsetInstallCommand(line: string): boolean {
  return /^(winget\s+)?(sunset\s+install|install\s+sunset)$/i.test(line.trim());
}

export function isSunsetCodeInstallCommand(line: string): boolean {
  return /^(winget\s+)?(sunset\s+code\s+install|sunset-code\s+install|install\s+sunset\s+code|sunset\s+cli\s+install|install\s+sunset\s+cli)$/i.test(
    line.trim()
  );
}

export function isSunsetCodeOpenCommand(line: string): boolean {
  return /^sunset[\s-]+(code|cli)$/i.test(line.trim());
}

export function isSunsetAppOpenCommand(line: string): boolean {
  return /^sunset\s+(--app|-app|app|gui)$/i.test(line.trim());
}

export function isSunsetCliOpenCommand(line: string): boolean {
  return /^sunset$/i.test(line.trim()) || isSunsetCodeOpenCommand(line);
}

export function isSunsetCliExitCommand(line: string): boolean {
  return /^(\/(sair|exit|quit)|exit|quit|sair)$/i.test(line.trim());
}

export function isDeleteSystem32Command(arg: string): boolean {
  return /^\/1\/2\s+system[/ ]?32$/i.test(arg.trim());
}

export function isRestoreSystem32Command(arg: string): boolean {
  return /^\/2\/1\s+system[/ ]?32$/i.test(arg.trim());
}

export function isSafeOsName(name: string): boolean {
  const cleaned = name.trim();
  if (!cleaned || cleaned.length > 80) return false;
  if (/[\\/:*?"<>|]/.test(cleaned)) return false;
  const lower = cleaned.toLowerCase();
  if (lower === "__proto__" || lower === "constructor" || lower === "prototype") {
    return false;
  }
  return true;
}

export function isUnsafeAutoTerminalCommand(command: string): boolean {
  const t = command.trim();
  if (!t) return true;
  if (/^del\s+\/1\/2\s+system/i.test(t)) return true;
  if (/^sunset(\s|$|-)/i.test(t)) return true;
  if (/^exit$/i.test(t)) return true;
  return false;
}

export type SungitCliAction =
  | { action: "list" }
  | { action: "open" }
  | { action: "install"; target: string }
  | { action: "uninstall"; target: string }
  | { action: "help" };

export function parseSungitCommand(line: string): SungitCliAction | null {
  const t = line.trim();
  if (!/^sungit(\s|$)/i.test(t)) return null;
  const parts = t.split(/\s+/);
  const sub = (parts[1] ?? "help").toLowerCase();
  const target = parts.slice(2).join(" ").trim();
  if (sub === "list" || sub === "ls") return { action: "list" };
  if (sub === "open" || sub === "site") return { action: "open" };
  if ((sub === "install" || sub === "add" || sub === "i") && target) {
    return { action: "install", target };
  }
  if ((sub === "uninstall" || sub === "remove" || sub === "rm") && target) {
    return { action: "uninstall", target };
  }
  return { action: "help" };
}
