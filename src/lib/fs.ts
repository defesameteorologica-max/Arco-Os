import { fileSizeBytes, isImageData } from "./math";

export const FORBIDDEN_NAMES = new Set(["__proto__", "constructor", "prototype"]);

export function hasOwn(obj: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

export function isValidName(name: string): boolean {
  return Boolean(name && !/[/\s]/.test(name) && !FORBIDDEN_NAMES.has(name));
}

export function isValidFileName(name: string): boolean {
  return Boolean(name && !name.includes("/") && !FORBIDDEN_NAMES.has(name));
}

export function findCaseInsensitive(
  obj: Record<string, unknown>,
  name: string
): string | undefined {
  const lower = String(name).toLowerCase();
  return Object.keys(obj).find((k) => k.toLowerCase() === lower);
}

export function getExtension(filename: string): string {
  const m = /\.([^.]+)$/.exec(filename);
  return m ? m[1].toUpperCase() : "Arquivo";
}

export function uniqueFileName(
  folder: Record<string, string>,
  baseName: string,
  ext = ""
): string {
  let candidate = baseName + ext;
  let i = 2;
  while (hasOwn(folder, candidate)) {
    candidate = ext ? `${baseName} ${i++}${ext}` : `${i++}-${baseName}`;
  }
  return candidate;
}

export interface FileEntryMeta {
  dir: string | null;
  name: string;
  pasta: string;
  tipo: string;
  bytes: number;
  itens?: number;
  content?: string;
}

export function searchFiles(
  files: Record<string, Record<string, string>>,
  query: string
): Array<{ dir: string; name: string; bytes: number }> {
  const q = query.trim().toLowerCase();
  const results: Array<{ dir: string; name: string; bytes: number }> = [];
  for (const [dir, folder] of Object.entries(files)) {
    for (const [name, content] of Object.entries(folder)) {
      if (
        !q ||
        name.toLowerCase().includes(q) ||
        (!isImageData(content) && content.toLowerCase().includes(q))
      ) {
        results.push({ dir, name, bytes: fileSizeBytes(content) });
      }
    }
  }
  return results;
}
