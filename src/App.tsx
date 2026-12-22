import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BootScreen, type BootPhase } from "./components/BootScreen";
import { AppIcon } from "./components/Icons";
import { LiveWallpaperLayer } from "./components/LiveWallpaperLayer";
import { RecoveryScreen } from "./components/RecoveryScreen";
import { StartMenu, type AppLauncherItem } from "./components/StartMenu";
import { Taskbar } from "./components/Taskbar";
import { WindowFrame } from "./components/WindowFrame";
import { ChromeApp } from "./components/apps/ChromeApp";
import {
  CobraApp,
  DadosApp,
  MemoriaApp,
  PaintApp,
  VelhaApp,
} from "./components/apps/CreativeGameApps";
import { ExplorerApp } from "./components/apps/ExplorerApp";
import { LiveWallpaperApp } from "./components/apps/LiveWallpaperApp";
import { NotesApp } from "./components/apps/NotesApp";
import { SettingsApp } from "./components/apps/SettingsApp";
import { StoreApp } from "./components/apps/StoreApp";
import { SungitApp } from "./components/apps/SungitApp";
import { SunsetApp } from "./components/apps/SunsetApp";
import { SunsetInstallerApp } from "./components/apps/SunsetInstallerApp";
import { TerminalApp } from "./components/apps/TerminalApp";
import { TextEditorApp } from "./components/apps/TextEditorApp";
import {
  CalcApp,
  CalApp,
  ConvApp,
  CronApp,
  MonitorApp,
  MundoApp,
  SenhasApp,
  TarefasApp,
} from "./components/apps/UtilityApps";
import { playBeep } from "./lib/audio";
import { findCaseInsensitive, uniqueFileName } from "./lib/fs";
import { diskUsedGb } from "./lib/math";
import {
  APP_CATALOG,
  BASE_APPS,
  createDefaultState,
  HW,
  loadState,
  saveState,
  WALLPAPERS,
} from "./lib/osData";
import type {
  ChromeDownload,
  IconKey,
  OSAction,
  OSState,
  OpenWindow,
  SunsetEffort,
  SunsetModelId,
  WallpaperName,
} from "./lib/types";

interface ContextMenuState {
  x: number;
  y: number;
}

const DEFAULT_SIZES: Record<string, [number, number]> = {
  files: [880, 560],
  notas: [720, 480],
  term: [720, 460],
  calc: [340, 470],
  store: [840, 540],
  cfg: [640, 460],
  "a:chrome": [920, 590],
  "a:sunset": [560, 640],
  "installer:sunset": [460, 400],
  "a:paint": [490, 420],
  "a:livewall": [680, 490],
  "a:cobra": [390, 460],
  "a:velha": [330, 400],
  "a:memoria": [360, 420],
  "a:dados": [390, 320],
  "a:cal": [380, 380],
  "a:cron": [400, 370],
  "a:tarefas": [420, 460],
  "a:senhas": [420, 320],
  "a:conv": [390, 330],
  "a:mundo": [420, 480],
  "a:monitor": [460, 460],
  "a:sungit": [820, 560],
};

export default function App() {
  const [state, setState] = useState<OSState>(() => loadState());
  const [bootPhase, setBootPhase] = useState<BootPhase>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1") return "ready";
    return "booting";
  });
  const [recovering, setRecovering] = useState<{ active: boolean; animate: boolean }>({
    active: false,
    animate: false,
  });
  const [windows, setWindows] = useState<OpenWindow[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [storeDownloading, setStoreDownloading] = useState<Record<string, number>>({});
  const [chromeDownloads, setChromeDownloads] = useState<ChromeDownload[]>([]);
  const [terminalAutoCmd, setTerminalAutoCmd] = useState<string | null>(null);
  const [chromeLaunchUrl, setChromeLaunchUrl] = useState<string | null>(null);
  const [sunsetLaunchMode, setSunsetLaunchMode] = useState<"chat" | "code" | undefined>(
    undefined
  );

  const zRef = useRef(1);
  const storeIntervalsRef = useRef<Record<string, number>>({});
  const stateRef = useRef(state);
  stateRef.current = state;

  // Ensure autostart has a usable account name/email
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autostart") === "1" && (!state.user || !state.email)) {
      updateState({
        user: state.user || "Davi",
        email: state.email || "davi@arcoos.local",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme, noanim, and accent CSS variable
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", state.dark);
    root.classList.toggle("noanim", Boolean(state.noanim));
    if (state.acc) root.style.setProperty("--acc", state.acc);
    else root.style.removeProperty("--acc");
  }, [state.dark, state.noanim, state.acc]);

  // Persist state safely
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Cleanup store intervals on unmount
  useEffect(() => {
    const ivs = storeIntervalsRef.current;
    return () => {
      Object.values(ivs).forEach(clearInterval);
    };
  }, []);

  // Global Chrome downloads progress ticker
  useEffect(() => {
    const hasActive = chromeDownloads.some((d) => d.status === "downloading");
    if (!hasActive) return;
    const iv = window.setInterval(() => {
      setChromeDownloads((prev) =>
        prev.map((d) => {
          if (d.status !== "downloading") return d;
          const step = Math.min(260, Math.max(120, d.totalMb / 10));
          const speed = step * 4.5 + (Math.random() - 0.5) * 40;
          const next = Math.min(d.totalMb, d.downloadedMb + speed * 0.12);
          if (next >= d.totalMb) {
            return {
              ...d,
              downloadedMb: d.totalMb,
              speedMbPerSec: 0,
              status: "completed",
              completedAt: Date.now(),
            };
          }
          return {
            ...d,
            downloadedMb: next,
            speedMbPerSec: Math.max(40, speed),
          };
        })
      );
    }, 120);
    return () => clearInterval(iv);
  }, [chromeDownloads]);

  const updateState = useCallback((patch: Partial<OSState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateFiles = useCallback(
    (updater: (files: OSState["files"]) => OSState["files"]) => {
      setState((prev) => ({ ...prev, files: updater(prev.files) }));
    },
    []
  );

  const installedLauncherApps = useMemo<AppLauncherItem[]>(() => {
    const fromStore = APP_CATALOG.filter((a) => state.inst.includes(a.id)).map((a) => ({
      id: `a:${a.id}`,
      nome: a.nome,
      ico: a.ico,
    }));
    return [
      ...BASE_APPS.map((b) => ({ id: b.id, nome: b.nome, ico: b.ico })),
      ...fromStore,
    ];
  }, [state.inst]);

  const openWindow = useCallback(
    (
      id: string,
      title: string,
      icon: IconKey,
      appId: string,
      payload?: Record<string, unknown>
    ) => {
      setMenuOpen(false);
      setContextMenu(null);
      setWindows((prev) => {
        const existing = prev.find((w) => w.id === id);
        const nextZ = ++zRef.current;
        if (existing) {
          return prev.map((w) =>
            w.id === id
              ? { ...w, hidden: false, closing: false, zIndex: nextZ }
              : w
          );
        }
        const [width, height] = DEFAULT_SIZES[id] ?? [480, 380];
        const count = prev.length;
        const x = window.innerWidth > 640 ? Math.min(110 + count * 28, window.innerWidth - 280) : 4;
        const y = Math.min(12 + count * 26, window.innerHeight - 160);
        return [
          ...prev,
          {
            id,
            title,
            icon,
            appId,
            x,
            y,
            width,
            height,
            zIndex: nextZ,
            hidden: false,
            maximized: window.innerWidth <= 640 && id === "a:chrome",
            payload,
          },
        ];
      });
    },
    []
  );

  const launchAppById = useCallback(
    (id: string) => {
      const base = BASE_APPS.find((b) => b.id === id);
      if (base) {
        openWindow(base.id, base.nome === "Terminal" ? "Prompt de Comando" : base.nome === "Arquivos" ? "Explorador de arquivos" : base.nome, base.ico, base.id);
        return;
      }
      if (id.startsWith("a:")) {
        const catId = id.slice(2);
        const entry = APP_CATALOG.find((a) => a.id === catId);
        if (entry) {
          openWindow(`a:${entry.id}`, entry.nome, entry.ico, entry.id);
        }
      }
    },
    [openWindow]
  );

  const toggleAppFromTaskbar = useCallback(
    (appId: string) => {
      setWindows((prev) => {
        const existing = prev.find((w) => w.id === appId);
        if (!existing) {
          window.setTimeout(() => launchAppById(appId), 0);
          return prev;
        }
        if (existing.hidden || existing.zIndex !== zRef.current) {
          const nextZ = ++zRef.current;
          return prev.map((w) =>
            w.id === appId ? { ...w, hidden: false, zIndex: nextZ } : w
          );
        }
        return prev.map((w) =>
          w.id === appId ? { ...w, hidden: true } : w
        );
      });
    },
    [launchAppById]
  );

  const toggleWindowFromTaskbar = useCallback((win: OpenWindow) => {
    setWindows((prev) => {
      const target = prev.find((w) => w.id === win.id);
      if (!target) return prev;
      if (target.hidden || target.zIndex !== zRef.current) {
        const nextZ = ++zRef.current;
        return prev.map((w) =>
          w.id === win.id ? { ...w, hidden: false, zIndex: nextZ } : w
        );
      }
      return prev.map((w) =>
        w.id === win.id ? { ...w, hidden: true } : w
      );
    });
  }, []);

  const focusWindow = useCallback((id: string) => {
    setMenuOpen(false);
    setContextMenu(null);
    setWindows((prev) => {
      const target = prev.find((w) => w.id === id);
      if (!target || target.zIndex === zRef.current) return prev;
      const nextZ = ++zRef.current;
      return prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ } : w));
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, hidden: true } : w))
    );
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w))
    );
  }, []);

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, closing: true } : w))
    );
    window.setTimeout(() => {
      setWindows((prev) => prev.filter((w) => w.id !== id));
    }, 180);
  }, []);

  const moveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, x, y } : w))
    );
  }, []);

  const closeFileEditor = useCallback(
    (dir: string | null, name: string) => {
      setWindows((prev) =>
        prev.filter((w) =>
          dir ? w.id !== `ed:${dir}/${name}` : !w.id.startsWith(`ed:${name}/`)
        )
      );
    },
    []
  );

  const openFile = useCallback(
    (dir: string, name: string) => {
      openWindow(`ed:${dir}/${name}`, name, "nota", "editor", { dir, name });
    },
    [openWindow]
  );

  const openSunset = useCallback(
    (mode?: "chat" | "code") => {
      if (mode) setSunsetLaunchMode(mode);
      openWindow("a:sunset", "Sunset", "sunset", "sunset");
    },
    [openWindow]
  );

  const installSunset = useCallback(() => {
    setState((prev) =>
      prev.inst.includes("sunset")
        ? prev
        : { ...prev, inst: [...prev.inst, "sunset"] }
    );
  }, []);

  const installSunsetCode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      inst: prev.inst.includes("sunset") ? prev.inst : [...prev.inst, "sunset"],
      sunsetCodeInstalled: true,
    }));
  }, []);

  const handleInstallSunsetCodeViaTerminal = useCallback(() => {
    launchAppById("term");
    setTerminalAutoCmd("sunset code install");
  }, [launchAppById]);

  const handleRequestSunsetCodeLayout = useCallback((codeMode: boolean) => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== "a:sunset") return w;
        if (codeMode) {
          const targetW = Math.min(1040, Math.max(820, window.innerWidth - 40));
          const targetH = Math.min(650, Math.max(540, window.innerHeight - 90));
          const nextX =
            window.innerWidth > 640
              ? Math.max(12, Math.min(w.x, window.innerWidth - targetW - 12))
              : 0;
          return {
            ...w,
            width: Math.max(w.width, targetW),
            height: Math.max(w.height, targetH),
            x: nextX,
          };
        }
        return w;
      })
    );
  }, []);

  const handleSaveProjectFile = useCallback((filename: string, content: string) => {
    setState((prev) => {
      const projetos = { ...(prev.files.Projetos ?? {}) };
      projetos[filename] = content;
      return { ...prev, files: { ...prev.files, Projetos: projetos } };
    });
  }, []);

  const openSunsetInstaller = useCallback(() => {
    openWindow(
      "installer:sunset",
      "Instalador do Sunset",
      "sunset",
      "installer:sunset"
    );
  }, [openWindow]);

  const handleStartChromeDownload = useCallback(
    (item: {
      filename: string;
      source: string;
      appId?: string;
      totalMb: number;
    }) => {
      setChromeDownloads((prev) => {
        const existingActive = prev.find(
          (d) =>
            d.filename === item.filename &&
            (d.status === "downloading" || d.status === "paused")
        );
        if (existingActive) return prev;
        const dl: ChromeDownload = {
          id: `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          filename: item.filename,
          source: item.source,
          appId: item.appId,
          totalMb: item.totalMb,
          downloadedMb: 0,
          speedMbPerSec: 340,
          status: "downloading",
          startedAt: Date.now(),
        };
        return [dl, ...prev];
      });
    },
    []
  );

  const handleTogglePauseDownload = useCallback((id: string) => {
    setChromeDownloads((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              status: d.status === "paused" ? "downloading" : "paused",
            }
          : d
      )
    );
  }, []);

  const handleCancelDownload = useCallback((id: string) => {
    setChromeDownloads((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: "cancelled" } : d))
    );
  }, []);

  const handleClearDownloads = useCallback(() => {
    setChromeDownloads((prev) =>
      prev.filter((d) => d.status === "downloading" || d.status === "paused")
    );
  }, []);

  const handleOpenDownload = useCallback(
    (dl: ChromeDownload) => {
      if (dl.appId === "sunset") {
        openSunsetInstaller();
      }
    },
    [openSunsetInstaller]
  );

  const handleInstallSunsetViaTerminal = useCallback(() => {
    launchAppById("term");
    setTerminalAutoCmd("sunset install");
  }, [launchAppById]);

  const handleInstallPlugin = useCallback((pluginId: string) => {
    setState((prev) => {
      if (!prev.inst.includes("sunset") && !prev.sunsetCodeInstalled) {
        return prev;
      }
      const installed = prev.sunsetPlugins ?? [];
      const active = prev.sunsetActivePlugins ?? [];
      return {
        ...prev,
        sunsetPlugins: installed.includes(pluginId)
          ? installed
          : [...installed, pluginId],
        sunsetActivePlugins: active.includes(pluginId)
          ? active
          : [...active, pluginId],
      };
    });
  }, []);

  const handleUninstallPlugin = useCallback((pluginId: string) => {
    setState((prev) => ({
      ...prev,
      sunsetPlugins: (prev.sunsetPlugins ?? []).filter((id) => id !== pluginId),
      sunsetActivePlugins: (prev.sunsetActivePlugins ?? []).filter(
        (id) => id !== pluginId
      ),
    }));
  }, []);

  const handleTogglePluginActive = useCallback((pluginId: string) => {
    setState((prev) => {
      if (!prev.inst.includes("sunset") && !prev.sunsetCodeInstalled) {
        return prev;
      }
      const installed = prev.sunsetPlugins ?? [];
      const active = prev.sunsetActivePlugins ?? [];
      if (!installed.includes(pluginId)) {
        return {
          ...prev,
          sunsetPlugins: [...installed, pluginId],
          sunsetActivePlugins: [...active, pluginId],
        };
      }
      return {
        ...prev,
        sunsetActivePlugins: active.includes(pluginId)
          ? active.filter((id) => id !== pluginId)
          : [...active, pluginId],
      };
    });
  }, []);

  const handleInstallPluginViaTerminal = useCallback(
    (pluginId: string) => {
      launchAppById("term");
      setTerminalAutoCmd(`sungit install ${pluginId}`);
    },
    [launchAppById]
  );

  const handleOpenSungit = useCallback(() => {
    setChromeLaunchUrl("https://sungit.com");
    window.setTimeout(() => launchAppById("a:chrome"), 80);
  }, [launchAppById]);

  const handleStoreDownload = useCallback((id: string): string | undefined => {
    const app = APP_CATALOG.find((a) => a.id === id);
    if (!app) return undefined;
    if (storeIntervalsRef.current[id]) return undefined;
    const st = stateRef.current;
    if (st.inst.includes(id)) return undefined;
    if (HW.disco - diskUsedGb(st) < app.mb / 1024) {
      return "Sem espaço suficiente no disco.";
    }
    const steps = Math.min(40, Math.max(12, Math.round(app.mb / 3)));
    setStoreDownloading((prev) => ({ ...prev, [id]: 0 }));
    let prog = 0;
    storeIntervalsRef.current[id] = window.setInterval(() => {
      prog += 100 / steps;
      if (prog >= 100) {
        clearInterval(storeIntervalsRef.current[id]);
        delete storeIntervalsRef.current[id];
        setStoreDownloading((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setState((prev) =>
          prev.inst.includes(id)
            ? prev
            : { ...prev, inst: [...prev.inst, id] }
        );
      } else {
        setStoreDownloading((prev) => ({ ...prev, [id]: prog }));
      }
    }, 100);
    return undefined;
  }, []);

  const handleStoreUninstall = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== `a:${id}`));
    setState((prev) => ({
      ...prev,
      inst: prev.inst.filter((x) => x !== id),
      ...(id === "livewall" ? { liveWallpaper: null } : {}),
    }));
  }, []);

  const handleRestart = useCallback(() => {
    setWindows([]);
    setMenuOpen(false);
    setContextMenu(null);
    setRecovering({ active: false, animate: false });
    setBootPhase("booting");
  }, []);

  const handleExecuteSunsetActions = useCallback(
    (
      actions: OSAction[],
      onTimerDone: (msg: string) => void,
      options?: { fromTerminal?: boolean; onRunTerminalCommand?: (cmd: string) => void }
    ) => {
      for (const action of actions) {
        switch (action.type) {
          case "open_app": {
            const id = String(action.payload.id ?? "");
            if (BASE_APPS.some((b) => b.id === id)) {
              window.setTimeout(() => launchAppById(id), 180);
            } else if (APP_CATALOG.some((a) => a.id === id)) {
              window.setTimeout(() => launchAppById(`a:${id}`), 180);
            }
            break;
          }
          case "close_window": {
            if (action.payload.all) {
              setWindows([]);
            } else {
              const id = String(action.payload.id ?? "");
              if (id) closeWindow(id);
            }
            break;
          }
          case "minimize_window": {
            if (action.payload.all) {
              setWindows((prev) => prev.map((w) => ({ ...w, hidden: true })));
            } else {
              const id = String(action.payload.id ?? "");
              if (id) minimizeWindow(id);
            }
            break;
          }
          case "maximize_window": {
            const id = String(action.payload.id ?? "");
            if (id) toggleMaximizeWindow(id);
            break;
          }
          case "focus_window": {
            const id = String(action.payload.id ?? "");
            if (id) {
              setWindows((prev) => {
                const nextZ = ++zRef.current;
                return prev.map((w) =>
                  w.id === id ? { ...w, hidden: false, zIndex: nextZ } : w
                );
              });
            }
            break;
          }
          case "create_note": {
            const content = String(action.payload.content ?? "");
            const rawTitle = String(action.payload.title ?? "").trim();
            setState((prev) => {
              const docs = { ...(prev.files.Documentos ?? {}) };
              const base = rawTitle
                ? rawTitle.replace(/\.(txt|md)$/i, "")
                : "Nota do Sunset";
              const name = uniqueFileName(docs, base, ".txt");
              docs[name] = content;
              return { ...prev, files: { ...prev.files, Documentos: docs } };
            });
            break;
          }
          case "write_file": {
            const rawFolder = String(action.payload.folder ?? "Projetos").trim();
            const filename = String(action.payload.filename ?? "").trim();
            const content = String(action.payload.content ?? "");
            const append = Boolean(action.payload.append);
            if (!rawFolder || !filename) break;
            setState((prev) => {
              const dir = findCaseInsensitive(prev.files, rawFolder) || rawFolder;
              const folder = { ...(prev.files[dir] ?? {}) };
              const existingKey = findCaseInsensitive(folder, filename) || filename;
              folder[existingKey] = append && folder[existingKey]
                ? `${folder[existingKey]}\n${content}`
                : content;
              return { ...prev, files: { ...prev.files, [dir]: folder } };
            });
            break;
          }
          case "delete_file": {
            const rawFolder = String(action.payload.folder ?? "").trim();
            const rawFile = String(action.payload.filename ?? "").trim();
            if (!rawFolder || !rawFile) break;
            setState((prev) => {
              const dir = findCaseInsensitive(prev.files, rawFolder);
              if (!dir) return prev;
              const fileKey = findCaseInsensitive(prev.files[dir], rawFile);
              if (!fileKey) return prev;
              const folder = { ...prev.files[dir] };
              delete folder[fileKey];
              closeFileEditor(dir, fileKey);
              return { ...prev, files: { ...prev.files, [dir]: folder } };
            });
            break;
          }
          case "rename_file": {
            const rawFolder = String(action.payload.folder ?? "").trim();
            const oldName = String(action.payload.oldName ?? "").trim();
            const newName = String(action.payload.newName ?? "").trim();
            if (!rawFolder || !oldName || !newName) break;
            setState((prev) => {
              const dir = findCaseInsensitive(prev.files, rawFolder);
              if (!dir) return prev;
              const oldKey = findCaseInsensitive(prev.files[dir], oldName);
              if (!oldKey) return prev;
              const folder = { ...prev.files[dir] };
              folder[newName] = folder[oldKey];
              delete folder[oldKey];
              closeFileEditor(dir, oldKey);
              return { ...prev, files: { ...prev.files, [dir]: folder } };
            });
            break;
          }
          case "create_folder": {
            const name = String(action.payload.name ?? "").trim();
            if (!name) break;
            setState((prev) => {
              if (findCaseInsensitive(prev.files, name)) return prev;
              return { ...prev, files: { ...prev.files, [name]: {} } };
            });
            break;
          }
          case "delete_folder": {
            const rawName = String(action.payload.name ?? "").trim();
            if (!rawName) break;
            setState((prev) => {
              const dir = findCaseInsensitive(prev.files, rawName);
              if (!dir) return prev;
              const next = { ...prev.files };
              delete next[dir];
              return { ...prev, files: next };
            });
            break;
          }
          case "open_file": {
            const rawFolder = String(action.payload.folder ?? "").trim();
            const rawFile = String(action.payload.filename ?? "").trim();
            const st = stateRef.current;
            const dir = findCaseInsensitive(st.files, rawFolder);
            if (!dir) break;
            const fileKey = findCaseInsensitive(st.files[dir], rawFile);
            if (!fileKey) break;
            window.setTimeout(() => openFile(dir, fileKey), 150);
            break;
          }
          case "add_task": {
            const text = String(action.payload.text ?? "");
            if (text) {
              setState((prev) => ({
                ...prev,
                todo: [...(prev.todo ?? []), { t: text, d: false }],
              }));
            }
            break;
          }
          case "toggle_task": {
            const done = Boolean(action.payload.done);
            const idx = Number(action.payload.index ?? 0);
            const text = String(action.payload.text ?? "").toLowerCase();
            setState((prev) => {
              const list = [...(prev.todo ?? [])];
              if (idx >= 1 && idx <= list.length) {
                list[idx - 1] = { ...list[idx - 1], d: done };
              } else if (text) {
                const found = list.findIndex((item) => item.t.toLowerCase().includes(text));
                if (found >= 0) list[found] = { ...list[found], d: done };
              }
              return { ...prev, todo: list };
            });
            break;
          }
          case "delete_task": {
            const clearCompleted = Boolean(action.payload.clearCompleted);
            const idx = Number(action.payload.index ?? 0);
            const text = String(action.payload.text ?? "").toLowerCase();
            setState((prev) => {
              let list = [...(prev.todo ?? [])];
              if (clearCompleted) {
                list = list.filter((item) => !item.d);
              } else if (idx >= 1 && idx <= list.length) {
                list.splice(idx - 1, 1);
              } else if (text) {
                const found = list.findIndex((item) => item.t.toLowerCase().includes(text));
                if (found >= 0) list.splice(found, 1);
              }
              return { ...prev, todo: list };
            });
            break;
          }
          case "set_theme": {
            updateState({ dark: Boolean(action.payload.dark) });
            break;
          }
          case "set_wallpaper": {
            const wall = String(action.payload.wallpaper ?? "") as WallpaperName;
            if (wall in WALLPAPERS) {
              updateState({ wall, liveWallpaper: null });
            }
            break;
          }
          case "set_accent": {
            const color = String(action.payload.color ?? "").trim();
            if (/^#[0-9a-f]{6}$/i.test(color)) {
              updateState({ acc: color });
            }
            break;
          }
          case "update_settings": {
            const patch: Partial<OSState> = {};
            if (typeof action.payload.pins === "boolean") patch.pins = action.payload.pins;
            if (typeof action.payload.noanim === "boolean") patch.noanim = action.payload.noanim;
            if (typeof action.payload.sec === "boolean") patch.sec = action.payload.sec;
            if (typeof action.payload.user === "string" && action.payload.user.trim()) {
              patch.user = action.payload.user.trim();
            }
            if (typeof action.payload.email === "string" && action.payload.email.trim()) {
              patch.email = action.payload.email.trim();
            }
            if (Object.keys(patch).length > 0) updateState(patch);
            break;
          }
          case "install_app": {
            const appId = String(action.payload.appId ?? "");
            if (appId && APP_CATALOG.some((a) => a.id === appId)) {
              setState((prev) =>
                prev.inst.includes(appId) ? prev : { ...prev, inst: [...prev.inst, appId] }
              );
            }
            break;
          }
          case "uninstall_app": {
            const appId = String(action.payload.appId ?? "");
            if (appId && appId !== "chrome") {
              setWindows((prev) => prev.filter((w) => w.id !== `a:${appId}`));
              setState((prev) => ({
                ...prev,
                inst: prev.inst.filter((x) => x !== appId),
              }));
            }
            break;
          }
          case "open_url": {
            const url = String(action.payload.url ?? "").trim();
            if (url) {
              setChromeLaunchUrl(url);
              window.setTimeout(() => launchAppById("a:chrome"), 150);
            }
            break;
          }
          case "add_favorite": {
            const title = String(action.payload.title ?? "").trim();
            const url = String(action.payload.url ?? "").trim();
            if (title && url) {
              setState((prev) => {
                const fav: Array<[string, string]> = Array.isArray(prev.fav)
                  ? prev.fav.filter(([, u]) => u !== url)
                  : [];
                const entry: [string, string] = [title, url];
                const nextFav: Array<[string, string]> = [entry, ...fav].slice(
                  0,
                  12
                );
                return { ...prev, fav: nextFav };
              });
            }
            break;
          }
          case "set_sunset_prefs": {
            const patch: Partial<OSState> = {};
            if (typeof action.payload.modelId === "string") {
              patch.sunsetModel = action.payload.modelId as SunsetModelId;
            }
            if (typeof action.payload.effort === "string") {
              patch.sunsetEffort = action.payload.effort as SunsetEffort;
            }
            if (Object.keys(patch).length > 0) updateState(patch);
            break;
          }
          case "run_terminal_command": {
            const cmd = String(action.payload.command ?? "").trim();
            if (!cmd) break;
            if (options?.fromTerminal && options.onRunTerminalCommand) {
              options.onRunTerminalCommand(cmd);
            } else {
              launchAppById("term");
              setTerminalAutoCmd(cmd);
            }
            break;
          }
          case "set_nickname": {
            const nickname = String(action.payload.nickname ?? "").trim();
            if (nickname) updateState({ apelido: nickname });
            break;
          }
          case "set_timer": {
            const secs = Number(action.payload.seconds ?? 0);
            if (secs > 0 && secs <= 86400) {
              window.setTimeout(() => {
                onTimerDone("O tempo acabou!");
                playBeep();
              }, secs * 1000);
            }
            break;
          }
          case "restart_os": {
            window.setTimeout(() => handleRestart(), 600);
            break;
          }
        }
      }
    },
    [
      closeFileEditor,
      closeWindow,
      handleRestart,
      launchAppById,
      minimizeWindow,
      openFile,
      toggleMaximizeWindow,
      updateState,
    ]
  );

  const handleBootFinished = useCallback(() => {
    const st = stateRef.current;
    if (st.quebrado) {
      setBootPhase("ready");
      setRecovering({ active: true, animate: false });
    } else if (st.user && st.email) {
      setBootPhase("ready");
    } else {
      setBootPhase("setup-name");
    }
  }, []);

  const handleResetOS = useCallback(() => {
    const fresh = createDefaultState();
    setState(fresh);
    saveState(fresh);
    setWindows([]);
    setChromeDownloads([]);
    setBootPhase("booting");
  }, []);

  const topZ = useMemo(() => {
    const visible = windows.filter((w) => !w.hidden);
    if (!visible.length) return 0;
    return Math.max(...visible.map((w) => w.zIndex));
  }, [windows]);

  const terminalApps = useMemo(
    () =>
      installedLauncherApps.map((a) => ({
        id: a.id,
        nome: a.nome,
        open: () => launchAppById(a.id),
      })),
    [installedLauncherApps, launchAppById]
  );

  const renderWindowContent = (win: OpenWindow) => {
    switch (win.appId) {
      case "files":
        return (
          <ExplorerApp
            state={state}
            onUpdateFiles={updateFiles}
            onOpenFile={openFile}
            onCloseFileEditor={closeFileEditor}
          />
        );
      case "notas":
        return (
          <NotesApp
            state={state}
            onUpdateFiles={updateFiles}
            onUpdatePins={(fix) => updateState({ fix })}
            onCloseFileEditor={(d, n) => closeFileEditor(d, n)}
          />
        );
      case "editor":
        return (
          <TextEditorApp
            dir={String(win.payload?.dir ?? "")}
            name={String(win.payload?.name ?? "")}
            state={state}
            onUpdateFiles={updateFiles}
          />
        );
      case "term":
        return (
          <TerminalApp
            state={state}
            openWindows={windows.map((w) => ({
              id: w.id,
              title: w.title,
              hidden: w.hidden,
              maximized: w.maximized,
            }))}
            availableApps={terminalApps}
            autoCommand={terminalAutoCmd}
            onAutoCommandConsumed={() => setTerminalAutoCmd(null)}
            onUpdateState={updateState}
            onUpdateFiles={updateFiles}
            onCloseFileEditor={(d, n) => closeFileEditor(d, n)}
            onInstallSunset={installSunset}
            onInstallSunsetCode={installSunsetCode}
            onOpenSunset={openSunset}
            onOpenSungit={handleOpenSungit}
            onInstallPlugin={handleInstallPlugin}
            onUninstallPlugin={handleUninstallPlugin}
            onTogglePluginActive={handleTogglePluginActive}
            onExecuteActions={handleExecuteSunsetActions}
            onTriggerRecovery={() => {
              updateState({ quebrado: true });
              setWindows([]);
              setRecovering({ active: true, animate: true });
            }}
            onCloseSelf={() => closeWindow(win.id)}
          />
        );
      case "calc":
        return <CalcApp />;
      case "store":
        return (
          <StoreApp
            state={state}
            downloadingMap={storeDownloading}
            onDownloadApp={handleStoreDownload}
            onUninstallApp={handleStoreUninstall}
            onOpenApp={launchAppById}
          />
        );
      case "cfg":
        return (
          <SettingsApp
            state={state}
            openWindowIds={windows.map((w) => w.id)}
            onUpdateState={updateState}
            onRestart={handleRestart}
            onResetOS={handleResetOS}
          />
        );
      case "chrome":
        return (
          <ChromeApp
            state={state}
            downloads={chromeDownloads}
            onStartDownload={handleStartChromeDownload}
            onTogglePauseDownload={handleTogglePauseDownload}
            onCancelDownload={handleCancelDownload}
            onClearDownloads={handleClearDownloads}
            onOpenDownload={handleOpenDownload}
            onOpenSunset={openSunset}
            onInstallViaTerminal={handleInstallSunsetViaTerminal}
            onUpdateFavorites={(fav) => updateState({ fav })}
            onPushHistory={(url) =>
              setState((prev) => ({
                ...prev,
                nav: [url, ...(prev.nav ?? []).filter((x) => x !== url)].slice(0, 30),
              }))
            }
            onClearHistory={() => updateState({ nav: [] })}
            launchUrl={chromeLaunchUrl}
            onLaunchUrlConsumed={() => setChromeLaunchUrl(null)}
            onInstallPlugin={handleInstallPlugin}
            onUninstallPlugin={handleUninstallPlugin}
            onTogglePluginActive={handleTogglePluginActive}
            onInstallPluginViaTerminal={handleInstallPluginViaTerminal}
            onOpenSungitApp={() => launchAppById("a:sungit")}
          />
        );
      case "sunset":
        return (
          <SunsetApp
            state={state}
            openWindowIds={windows.map((w) => w.id)}
            initialMode={sunsetLaunchMode}
            onInitialModeConsumed={() => setSunsetLaunchMode(undefined)}
            onUpdateState={updateState}
            onSaveProjectFile={handleSaveProjectFile}
            onInstallCodeViaTerminal={handleInstallSunsetCodeViaTerminal}
            onOpenSungit={handleOpenSungit}
            onTogglePluginActive={handleTogglePluginActive}
            onRequestCodeLayout={handleRequestSunsetCodeLayout}
            onExecuteActions={handleExecuteSunsetActions}
          />
        );
      case "installer:sunset":
        return (
          <SunsetInstallerApp
            state={state}
            onCompleteInstall={installSunset}
            onOpenSunset={openSunset}
            onClose={() => closeWindow(win.id)}
          />
        );
      case "paint":
        return <PaintApp state={state} onUpdateFiles={updateFiles} />;
      case "livewall":
        return <LiveWallpaperApp state={state} onUpdateState={updateState} />;
      case "cobra":
        return (
          <CobraApp
            state={state}
            isActive={!win.hidden && win.zIndex === topZ}
            onSaveRecord={(recCobra) => updateState({ recCobra })}
          />
        );
      case "velha":
        return (
          <VelhaApp
            state={state}
            onSaveScore={(velhaX, velhaO) => updateState({ velhaX, velhaO })}
          />
        );
      case "memoria":
        return <MemoriaApp />;
      case "dados":
        return <DadosApp />;
      case "cal":
        return <CalApp />;
      case "cron":
        return <CronApp />;
      case "tarefas":
        return (
          <TarefasApp
            state={state}
            onUpdateTodo={(todo) => updateState({ todo })}
          />
        );
      case "senhas":
        return <SenhasApp />;
      case "conv":
        return <ConvApp />;
      case "mundo":
        return <MundoApp />;
      case "sungit":
        return (
          <SungitApp
            state={state}
            onInstallPlugin={handleInstallPlugin}
            onUninstallPlugin={handleUninstallPlugin}
            onTogglePluginActive={handleTogglePluginActive}
            onInstallPluginViaTerminal={handleInstallPluginViaTerminal}
            onRunTerminalCommand={(cmd) => {
              launchAppById("term");
              setTerminalAutoCmd(cmd);
            }}
            onOpenSunset={() => openSunset()}
            onExecuteActions={handleExecuteSunsetActions}
          />
        );
      case "monitor":
        return (
          <MonitorApp
            state={state}
            openWindows={windows.map((w) => ({ id: w.id, title: w.title }))}
            onCloseWindow={closeWindow}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="relative h-full w-full flex flex-col overflow-hidden"
      onClick={() => {
        if (menuOpen) setMenuOpen(false);
        if (contextMenu) setContextMenu(null);
      }}
    >
      {/* Desktop */}
      <main
        id="desk"
        style={{ background: WALLPAPERS[state.wall] ?? WALLPAPERS.Paisagem }}
        onContextMenu={(e) => {
          if ((e.target as HTMLElement).closest(".arco-win")) return;
          e.preventDefault();
          setMenuOpen(false);
          setContextMenu({
            x: Math.min(e.clientX, window.innerWidth - 200),
            y: Math.min(e.clientY, window.innerHeight - 220),
          });
        }}
        className="relative flex-1 min-h-0 overflow-hidden"
      >
        {/* Live Animated Wallpaper Layer (from ArcoOS Store app) */}
        {state.liveWallpaper && state.inst.includes("livewall") && (
          <LiveWallpaperLayer
            id={state.liveWallpaper}
            speed={state.liveWallSpeed}
          />
        )}

        {/* Desktop Icons */}
        <div
          id="icons"
          className="relative z-[1] flex flex-col flex-wrap content-start gap-1.5 p-3 h-full overflow-auto"
        >
          {installedLauncherApps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                launchAppById(app.id);
              }}
              className="arco-icon-btn w-[96px] flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-white/15 active:scale-95 text-white text-[12px] font-medium leading-tight cursor-pointer"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.85)" }}
            >
              <AppIcon icon={app.ico} className="w-[42px] h-[42px] drop-shadow-md" />
              <span className="text-center break-words line-clamp-2">{app.nome}</span>
            </button>
          ))}
        </div>

        {/* Open Windows */}
        {windows.map((w) => (
          <WindowFrame
            key={w.id}
            win={w}
            isActive={!w.hidden && w.zIndex === topZ}
            onFocus={focusWindow}
            onMinimize={minimizeWindow}
            onToggleMaximize={toggleMaximizeWindow}
            onClose={closeWindow}
            onMove={moveWindow}
          >
            {renderWindowContent(w)}
          </WindowFrame>
        ))}

        {/* Desktop Context Menu */}
        {contextMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              left: contextMenu.x,
              top: contextMenu.y,
              background: "var(--win-translucent)",
            }}
            className="arco-popover fixed z-[9600] w-[195px] p-1.5 rounded-xl border border-[var(--border)] shadow-2xl backdrop-blur-xl text-[var(--ink)] text-xs flex flex-col gap-0.5"
          >
            {[
              { label: "Abrir Explorador", action: () => launchAppById("files") },
              { label: "Abrir Arco Chrome", action: () => launchAppById("a:chrome") },
              { label: "Abrir Terminal", action: () => launchAppById("term") },
              {
                label: state.dark ? "Tema claro" : "Tema escuro",
                action: () => updateState({ dark: !state.dark }),
              },
              { label: "Personalizar", action: () => launchAppById("cfg") },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setContextMenu(null);
                  item.action();
                }}
                className="text-left px-3 py-2 rounded-lg hover:bg-[var(--soft)] cursor-pointer font-medium"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </main>

      {/* Start Menu */}
      <StartMenu
        open={menuOpen}
        user={state.user}
        email={state.email}
        apps={installedLauncherApps}
        onLaunch={launchAppById}
        onRestart={handleRestart}
        onShutdown={() => {
          setWindows([]);
          setBootPhase("off");
        }}
        onClose={() => setMenuOpen(false)}
      />

      {/* Taskbar */}
      <Taskbar
        pinsEnabled={state.pins}
        showSeconds={Boolean(state.sec)}
        menuOpen={menuOpen}
        windows={windows}
        topZ={topZ}
        onToggleMenu={() => {
          setContextMenu(null);
          setMenuOpen((o) => !o);
        }}
        onToggleApp={toggleAppFromTaskbar}
        onToggleWindow={toggleWindowFromTaskbar}
      />

      {/* Boot / Setup / Shutdown overlay */}
      <BootScreen
        phase={bootPhase}
        initialName={state.user}
        onBootFinished={handleBootFinished}
        onCompleteSetup={(user, email) => {
          updateState({ user, email });
          setBootPhase("ready");
        }}
        onPowerOn={handleRestart}
      />

      {/* C:\system32 recovery screen */}
      {recovering.active && (
        <RecoveryScreen
          animateDelete={recovering.animate}
          onRecovered={() => {
            updateState({ quebrado: false });
            setRecovering({ active: false, animate: false });
            setBootPhase("booting");
          }}
        />
      )}
    </div>
  );
}
