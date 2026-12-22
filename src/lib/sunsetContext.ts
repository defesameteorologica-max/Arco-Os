import { diskUsedGb, gb, ramUsedGb } from "./math";
import { APP_CATALOG, BASE_APPS, HW } from "./osData";
import type { OSState } from "./types";

export interface OpenWindowSummary {
  id: string;
  title: string;
  hidden?: boolean;
  maximized?: boolean;
}

export function buildFullOSContext(
  state: OSState,
  openWindows: OpenWindowSummary[]
) {
  const availableApps = [
    ...BASE_APPS.map((a) => ({
      id: a.id,
      nome: a.nome,
      desc: `Aplicativo base ${a.nome}`,
    })),
    ...APP_CATALOG.filter((a) => state.inst.includes(a.id)).map((a) => ({
      id: a.id,
      nome: a.nome,
      desc: a.desc,
    })),
  ];

  const storeApps = APP_CATALOG.filter((a) => !a.oculto).map((a) => ({
    id: a.id,
    nome: a.nome,
    desc: a.desc,
    installed: state.inst.includes(a.id),
  }));

  const filesSummary: Record<string, string[]> = {};
  const fileContents: Record<string, Record<string, string>> = {};
  let totalChars = 0;
  const MAX_TOTAL_CHARS = 12000;

  for (const [dir, folder] of Object.entries(state.files)) {
    const names = Object.keys(folder);
    filesSummary[dir] = names;
    const contentsDir: Record<string, string> = {};
    for (const name of names) {
      const raw = folder[name] ?? "";
      if (raw.startsWith("data:image/")) {
        contentsDir[name] = "(arquivo de imagem)";
        continue;
      }
      if (totalChars >= MAX_TOTAL_CHARS) continue;
      const snippet = raw.slice(0, 2000);
      contentsDir[name] = raw.length > 2000 ? `${snippet}\n...(truncado)` : snippet;
      totalChars += snippet.length;
    }
    if (Object.keys(contentsDir).length > 0) {
      fileContents[dir] = contentsDir;
    }
  }

  const now = new Date();
  return {
    user: state.user,
    nickname: state.apelido,
    email: state.email,
    dark: state.dark,
    wall: state.wall,
    accent: state.acc ?? "#4b50d6",
    pins: state.pins,
    noanim: Boolean(state.noanim),
    showSeconds: Boolean(state.sec),
    files: filesSummary,
    fileContents,
    tasks: state.todo ?? [],
    favorites: state.fav ?? [],
    installedApps: state.inst,
    availableApps,
    storeApps,
    openWindows: openWindows.map((w) => ({
      id: w.id,
      title: w.title,
      hidden: Boolean(w.hidden),
      maximized: Boolean(w.maximized),
    })),
    ramUsed: gb(ramUsedGb(openWindows.map((w) => w.id))),
    ramTotal: `${HW.ram} GB ${HW.tipo}`,
    diskFree: gb(HW.disco - diskUsedGb(state)),
    diskTotal: `${HW.disco} GB`,
    localTime: now.toLocaleTimeString("pt-BR", { timeStyle: "short" }),
    localDate: now.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  };
}
