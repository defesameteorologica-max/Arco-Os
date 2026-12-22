import { APP_CATALOG, HW } from "./osData";
import type { OSState } from "./types";

/**
 * Safe arithmetic expression parser without eval or Function constructor.
 * Supports +, -, *, /, unary minus, parentheses, and decimals.
 */
export function calcular(expression: string): number {
  let p = 0;
  const t = expression.replace(/\s+/g, "");
  if (!t) throw new Error("Expressão vazia");

  const expr = (): number => {
    let v = termo();
    while (t[p] === "+" || t[p] === "-") {
      v = t[p++] === "+" ? v + termo() : v - termo();
    }
    return v;
  };

  const termo = (): number => {
    let v = fator();
    while (t[p] === "*" || t[p] === "/") {
      v = t[p++] === "*" ? v * fator() : v / fator();
    }
    return v;
  };

  const fator = (): number => {
    if (t[p] === "-") {
      p++;
      return -fator();
    }
    if (t[p] === "+") {
      p++;
      return fator();
    }
    if (t[p] === "(") {
      p++;
      const v = expr();
      if (t[p++] !== ")") throw new Error("Parêntese não fechado");
      return v;
    }
    const m = /^\d+(\.\d+)?/.exec(t.slice(p));
    if (!m) throw new Error("Token inválido");
    p += m[0].length;
    return Number(m[0]);
  };

  const result = expr();
  if (p !== t.length) throw new Error("Caracteres inesperados");
  return result;
}

export function isImageData(content: string): boolean {
  return content.startsWith("data:image/");
}

export function fileSizeBytes(content: string): number {
  if (isImageData(content)) return Math.round(content.length * 0.75);
  return new TextEncoder().encode(content).byteLength;
}

export function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function gb(n: number): string {
  return `${n.toFixed(1).replace(".", ",")} GB`;
}

export function totalFilesBytes(files: OSState["files"]): number {
  return Object.values(files).reduce(
    (sum, dir) =>
      sum + Object.values(dir).reduce((acc, content) => acc + fileSizeBytes(content), 0),
    0
  );
}

export function appsUsedGb(inst: string[]): number {
  return (
    inst.reduce((sum, id) => sum + (APP_CATALOG.find((a) => a.id === id)?.mb ?? 0), 0) /
    1024
  );
}

export function diskUsedGb(state: Pick<OSState, "files" | "inst">): number {
  return HW.so + appsUsedGb(state.inst) + totalFilesBytes(state.files) / 1073741824;
}

export function memWinMb(id: string): number {
  return 70 + ([...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) * 7) % 180;
}

export function ramUsedGb(openWindowIds: string[]): number {
  return 4.2 + openWindowIds.reduce((sum, id) => sum + memWinMb(id), 0) / 1024;
}

export function rnd32(max: number): number {
  if (max <= 0) return 0;
  const arr = new Uint32Array(1);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    arr[0] = Math.floor(Math.random() * 0xffffffff);
  }
  return arr[0] % max;
}
