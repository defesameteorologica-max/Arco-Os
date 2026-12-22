import type { LiveWallpaperId, LiveWallpaperSpeed } from "./types";

export interface LiveWallpaperDef {
  id: LiveWallpaperId;
  name: string;
  desc: string;
  badge: string;
  previewBg: string;
}

export const LIVE_WALLPAPERS: LiveWallpaperDef[] = [
  {
    id: "aurora-viva",
    name: "Aurora Boreal",
    desc: "Cortinas de luz verde e violeta deslizando pelo céu polar.",
    badge: "Popular",
    previewBg: "linear-gradient(160deg, #071326, #11384a)",
  },
  {
    id: "ondas-sunset",
    name: "Ondas Sunset",
    desc: "Degradê quente em movimento com brasas douradas subindo.",
    badge: "ArcoOS",
    previewBg: "linear-gradient(160deg, #2b1635, #7c2d12)",
  },
  {
    id: "cosmos",
    name: "Cosmos Profundo",
    desc: "Nebulosa galáctica viva com estrelas cintilantes.",
    badge: "Espacial",
    previewBg: "linear-gradient(160deg, #050816, #1b1440)",
  },
  {
    id: "synthwave",
    name: "Horizonte Synthwave",
    desc: "Sol neon retrô sobre uma grade em movimento contínuo.",
    badge: "Neon",
    previewBg: "linear-gradient(180deg, #1b0938, #4d1259 55%, #0a0418)",
  },
  {
    id: "oceano",
    name: "Mar Noturno",
    desc: "Ondas suaves sob o luar com reflexos cintilantes.",
    badge: "Relax",
    previewBg: "linear-gradient(180deg, #0a1930, #134063)",
  },
  {
    id: "floresta-viva",
    name: "Vagalumes na Mata",
    desc: "Noite serena na floresta com pontos de luz flutuando.",
    badge: "Natureza",
    previewBg: "linear-gradient(180deg, #071a16, #123b2c)",
  },
];

export const LIVE_WALLPAPER_IDS = LIVE_WALLPAPERS.map((w) => w.id);

export function isLiveWallpaperId(val: unknown): val is LiveWallpaperId {
  return (
    typeof val === "string" &&
    (LIVE_WALLPAPER_IDS as string[]).includes(val)
  );
}

export function getLiveWallpaperDef(
  id: LiveWallpaperId
): LiveWallpaperDef | undefined {
  return LIVE_WALLPAPERS.find((w) => w.id === id);
}

export function getSpeedMultiplier(speed?: LiveWallpaperSpeed): number {
  if (speed === "lento") return 1.7;
  if (speed === "rapido") return 0.52;
  return 1;
}
