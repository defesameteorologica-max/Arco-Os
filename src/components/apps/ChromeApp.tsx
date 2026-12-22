import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FolderOpen,
  GitBranch,
  Globe,
  Home,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCw,
  Search,
  Star,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import type { ChromeDownload, OSState } from "../../lib/types";
import { SUN_MB } from "../../lib/osData";
import { SunsetMascot } from "../Icons";
import { SungitSite } from "./SungitSite";

interface ChromeAppProps {
  state: OSState;
  downloads: ChromeDownload[];
  onStartDownload: (item: {
    filename: string;
    source: string;
    appId?: string;
    totalMb: number;
  }) => void;
  onTogglePauseDownload: (id: string) => void;
  onCancelDownload: (id: string) => void;
  onClearDownloads: () => void;
  onOpenDownload: (dl: ChromeDownload) => void;
  onOpenSunset: () => void;
  onInstallViaTerminal: () => void;
  onUpdateFavorites: (fav: Array<[string, string]>) => void;
  onPushHistory: (url: string) => void;
  onClearHistory: () => void;
  launchUrl?: string | null;
  onLaunchUrlConsumed?: () => void;
  onInstallPlugin: (pluginId: string) => void;
  onUninstallPlugin: (pluginId: string) => void;
  onTogglePluginActive: (pluginId: string) => void;
  onInstallPluginViaTerminal: (pluginId: string) => void;
  onOpenSungitApp?: () => void;
}

interface TabItem {
  id: string;
  history: string[];
  index: number;
}

interface WikiResult {
  title: string;
  snippet: string;
}

function resolveUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return "arco://inicio";
  if (/^arco:\/\//i.test(v)) return v;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(v)) return `https://${v}`;
  return `arco://busca?q=${encodeURIComponent(v)}`;
}

function getPageTitle(u: string): string {
  if (u === "arco://inicio") return "Nova guia";
  if (u === "arco://historico") return "Histórico";
  if (u === "arco://downloads") return "Downloads";
  if (u.startsWith("arco://busca?q=")) return decodeURIComponent(u.slice(15));
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
}

function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc.body.textContent ?? "";
}

export const ChromeApp: React.FC<ChromeAppProps> = ({
  state,
  downloads,
  onStartDownload,
  onTogglePauseDownload,
  onCancelDownload,
  onClearDownloads,
  onOpenDownload,
  onOpenSunset,
  onInstallViaTerminal,
  onUpdateFavorites,
  onPushHistory,
  onClearHistory,
  launchUrl,
  onLaunchUrlConsumed,
  onInstallPlugin,
  onUninstallPlugin,
  onTogglePluginActive,
  onInstallPluginViaTerminal,
  onOpenSungitApp,
}) => {
  const [tabs, setTabs] = useState<TabItem[]>([
    { id: "tab-1", history: ["arco://inicio"], index: 0 },
  ]);
  const [activeId, setActiveId] = useState("tab-1");
  const [addrInput, setAddrInput] = useState("");
  const [homeQuery, setHomeQuery] = useState("");
  const [wikiResults, setWikiResults] = useState<Record<string, WikiResult[]>>({});
  const [wikiStatus, setWikiStatus] = useState<Record<string, string>>({});
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const prevDlCountRef = useRef(downloads.length);

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];
  const currentUrl = activeTab.history[activeTab.index];
  const favorites = state.fav ?? [
    ["Sunset", "https://sunset.com"],
    ["Wikipédia", "https://pt.wikipedia.org"],
    ["Exemplo", "https://example.com"],
  ];

  // Auto-open the Chrome Downloads popover bubble when a new download starts
  useEffect(() => {
    if (downloads.length > prevDlCountRef.current) {
      setDownloadsOpen(true);
    }
    prevDlCountRef.current = downloads.length;
  }, [downloads.length]);

  useEffect(() => {
    if (currentUrl === "arco://inicio") setAddrInput("");
    else if (currentUrl.startsWith("arco://busca?q="))
      setAddrInput(getPageTitle(currentUrl));
    else setAddrInput(currentUrl);
  }, [currentUrl]);

  useEffect(() => {
    if (!currentUrl.startsWith("arco://busca?q=")) return;
    if (wikiResults[currentUrl] || wikiStatus[currentUrl]) return;
    const q = decodeURIComponent(currentUrl.slice(15));
    setWikiStatus((prev) => ({ ...prev, [currentUrl]: "Pesquisando..." }));
    fetch(
      `https://pt.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srsearch=${encodeURIComponent(q)}`
    )
      .then((r) => r.json())
      .then((d: { query?: { search?: WikiResult[] } }) => {
        const list = d?.query?.search ?? [];
        setWikiResults((prev) => ({ ...prev, [currentUrl]: list }));
        setWikiStatus((prev) => ({
          ...prev,
          [currentUrl]: list.length
            ? "Da Wikipédia:"
            : "Nada encontrado na Wikipédia.",
        }));
      })
      .catch(() => {
        setWikiStatus((prev) => ({
          ...prev,
          [currentUrl]:
            "Sem conexão com a internet no momento. Tente novamente em instantes.",
        }));
      });
  }, [currentUrl, wikiResults, wikiStatus]);

  const navigate = (rawUrl: string) => {
    const url = resolveUrl(rawUrl);
    setDownloadsOpen(false);
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const sliced = t.history.slice(0, t.index + 1);
        return { ...t, history: [...sliced, url], index: sliced.length };
      })
    );
    if (!url.startsWith("arco://")) {
      onPushHistory(url);
    }
  };

  useEffect(() => {
    if (!launchUrl) return;
    navigate(launchUrl);
    onLaunchUrlConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchUrl]);

  const stepHistory = (delta: number) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextIdx = Math.max(0, Math.min(t.history.length - 1, t.index + delta));
        return { ...t, index: nextIdx };
      })
    );
  };

  const addTab = (url = "arco://inicio") => {
    const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setTabs((prev) => [...prev, { id, history: [url], index: 0 }]);
    setActiveId(id);
  };

  const closeTab = (id: string) => {
    setTabs((prev) => {
      if (prev.length === 1) {
        return [{ id: `tab-${Date.now()}`, history: ["arco://inicio"], index: 0 }];
      }
      const idx = prev.findIndex((t) => t.id === id);
      const next = prev.filter((t) => t.id !== id);
      if (id === activeId) {
        setActiveId(next[Math.max(0, idx - 1)].id);
      }
      return next;
    });
  };

  const isFav = favorites.some((f) => f[1] === currentUrl);
  const toggleFav = () => {
    if (currentUrl.startsWith("arco://")) return;
    if (isFav) {
      onUpdateFavorites(favorites.filter((f) => f[1] !== currentUrl));
    } else {
      onUpdateFavorites([...favorites, [getPageTitle(currentUrl), currentUrl]]);
    }
  };

  const activeDownload = downloads.find((d) => d.status === "downloading");
  const overallProgress = activeDownload
    ? Math.min(100, (activeDownload.downloadedMb / activeDownload.totalMb) * 100)
    : 0;
  const ringCircumference = 2 * Math.PI * 10;
  const ringOffset = ringCircumference * (1 - overallProgress / 100);

  const sunsetDl = downloads.find(
    (d) => d.appId === "sunset" && d.status !== "cancelled"
  );
  const sunsetInstalled = state.inst.includes("sunset");

  const handleSunsetPrimaryAction = () => {
    if (sunsetInstalled) {
      onOpenSunset();
      return;
    }
    if (sunsetDl?.status === "completed") {
      onOpenDownload(sunsetDl);
      return;
    }
    if (sunsetDl?.status === "downloading" || sunsetDl?.status === "paused") {
      setDownloadsOpen(true);
      return;
    }
    onStartDownload({
      filename: "Sunset-Setup-2.0.exe",
      source: "sunset.com",
      appId: "sunset",
      totalMb: SUN_MB,
    });
    setDownloadsOpen(true);
  };

  const copyCommand = () => {
    try {
      navigator.clipboard?.writeText("sunset install").then(() => {
        setCopiedCmd(true);
        window.setTimeout(() => setCopiedCmd(false), 1800);
      });
    } catch {
      // ignore clipboard restriction
    }
  };

  const isSunsetSite = /^https?:\/\/(www\.)?sunset\.com(\/|$)/i.test(currentUrl);
  const isSungitSite = /^https?:\/\/(www\.)?sungit\.com(\/|$)/i.test(currentUrl);
  const isSafeExternal = (() => {
    try {
      const x = new URL(currentUrl);
      return /^https?:$/.test(x.protocol) && x.origin !== window.location.origin;
    } catch {
      return false;
    }
  })();

  const renderDownloadRow = (dl: ChromeDownload, compact = false) => {
    const pct = Math.min(100, Math.round((dl.downloadedMb / dl.totalMb) * 100));
    const remainingSec =
      dl.speedMbPerSec > 0
        ? Math.max(1, Math.ceil((dl.totalMb - dl.downloadedMb) / dl.speedMbPerSec))
        : 0;
    return (
      <div
        key={dl.id}
        className={[
          "flex items-start gap-3 rounded-xl transition",
          compact
            ? "p-2.5 hover:bg-[var(--soft)]"
            : "p-3.5 bg-[var(--soft)] border border-[var(--border)]",
        ].join(" ")}
      >
        <div
          className={[
            "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
            dl.status === "completed"
              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : dl.status === "cancelled"
                ? "bg-rose-500/15 text-rose-500"
                : "bg-[#ff7a1a]/15 text-[#ff7a1a]",
          ].join(" ")}
        >
          {dl.status === "completed" ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <FileDown className="w-5 h-5" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-semibold truncate">{dl.filename}</div>
          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums mt-0.5">
            {dl.status === "downloading" && (
              <>
                {Math.round(dl.downloadedMb)} MB / {dl.totalMb} MB ·{" "}
                {Math.round(dl.speedMbPerSec)} MB/s · ~{remainingSec} s
              </>
            )}
            {dl.status === "paused" && (
              <>
                Pausado · {Math.round(dl.downloadedMb)} MB / {dl.totalMb} MB
              </>
            )}
            {dl.status === "completed" && (
              <>
                {dl.totalMb} MB · Concluído · {dl.source}
              </>
            )}
            {dl.status === "cancelled" && <>Cancelado · {dl.source}</>}
          </div>
          {(dl.status === "downloading" || dl.status === "paused") && (
            <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden mt-2">
              <div
                className={[
                  "h-full rounded-full transition-all duration-150",
                  dl.status === "paused" ? "bg-amber-500" : "bg-[#1a73e8]",
                ].join(" ")}
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
          {dl.status === "completed" && (
            <button
              type="button"
              onClick={() => {
                setDownloadsOpen(false);
                onOpenDownload(dl);
              }}
              className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--acc)] text-white text-[11px] font-semibold hover:brightness-110 cursor-pointer"
            >
              <FolderOpen className="w-3 h-3" />
              Abrir instalador
            </button>
          )}
        </div>
        {(dl.status === "downloading" || dl.status === "paused") && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onTogglePauseDownload(dl.id)}
              aria-label={dl.status === "paused" ? "Retomar download" : "Pausar download"}
              title={dl.status === "paused" ? "Retomar" : "Pausar"}
              className="p-1.5 rounded-md hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              {dl.status === "paused" ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onCancelDownload(dl.id)}
              aria-label="Cancelar download"
              title="Cancelar"
              className="p-1.5 rounded-md hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="flex-1 min-h-0 flex flex-col bg-[var(--win)] text-[var(--ink)] relative"
      onClick={() => {
        if (downloadsOpen) setDownloadsOpen(false);
      }}
    >
      {/* Tab bar */}
      <div className="flex items-end gap-1 px-2 pt-1.5 bg-[var(--soft)] overflow-x-auto shrink-0">
        {tabs.map((t) => {
          const isSel = t.id === activeTab.id;
          return (
            <div
              key={t.id}
              className={[
                "flex items-center rounded-t-lg px-2 py-1 text-xs shrink-0 max-w-[180px] transition",
                isSel
                  ? "bg-[var(--win)] text-[var(--ink)] font-medium shadow-sm"
                  : "text-[var(--ink-muted)] hover:bg-[var(--win)]/50",
              ].join(" ")}
            >
              <button
                type="button"
                onClick={() => setActiveId(t.id)}
                className="truncate pr-1.5 cursor-pointer"
              >
                {getPageTitle(t.history[t.index])}
              </button>
              <button
                type="button"
                aria-label="Fechar guia"
                onClick={() => closeTab(t.id)}
                className="p-0.5 rounded hover:bg-[var(--soft)] cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => addTab()}
          aria-label="Nova guia"
          className="p-1.5 mb-0.5 rounded-md hover:bg-[var(--win)]/60 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Address Bar + Chrome-style Downloads button */}
      <div className="relative flex items-center gap-1.5 px-2 py-1.5 border-b border-[var(--border)] bg-[var(--win)] shrink-0">
        <button
          type="button"
          disabled={activeTab.index === 0}
          onClick={() => stepHistory(-1)}
          aria-label="Voltar"
          className="p-1.5 rounded-full hover:bg-[var(--soft)] disabled:opacity-35 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={activeTab.index >= activeTab.history.length - 1}
          onClick={() => stepHistory(1)}
          aria-label="Avançar"
          className="p-1.5 rounded-full hover:bg-[var(--soft)] disabled:opacity-35 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (currentUrl.startsWith("arco://busca?q=")) {
              setWikiStatus((prev) => {
                const copy = { ...prev };
                delete copy[currentUrl];
                return copy;
              });
              setWikiResults((prev) => {
                const copy = { ...prev };
                delete copy[currentUrl];
                return copy;
              });
            }
          }}
          aria-label="Recarregar"
          className="p-1.5 rounded-full hover:bg-[var(--soft)] cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => navigate("arco://inicio")}
          aria-label="Página inicial"
          className="p-1.5 rounded-full hover:bg-[var(--soft)] cursor-pointer"
        >
          <Home className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-2 rounded-full bg-[var(--soft)] px-3 py-1.5 border border-transparent focus-within:border-[var(--acc)]">
          <Lock className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
          <input
            value={addrInput}
            onChange={(e) => setAddrInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && navigate(addrInput)}
            placeholder="Pesquise ou digite um endereço"
            aria-label="Endereço ou pesquisa"
            autoCapitalize="none"
            className="flex-1 min-w-0 bg-transparent text-[13px] outline-none"
          />
          <button
            type="button"
            onClick={toggleFav}
            aria-label={isFav ? "Remover favorito" : "Favoritar"}
            className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <Star
              className={`w-3.5 h-3.5 ${
                isFav ? "fill-amber-400 text-amber-400" : "text-[var(--ink-muted)]"
              }`}
            />
          </button>
        </div>

        {/* Chrome-style Downloads icon button with circular progress ring */}
        <button
          type="button"
          aria-label="Downloads do Chrome"
          title="Downloads"
          data-testid="chrome-downloads-btn"
          onClick={(e) => {
            e.stopPropagation();
            setDownloadsOpen((o) => !o);
          }}
          className={[
            "relative w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer shrink-0",
            downloadsOpen ? "bg-[var(--soft)]" : "hover:bg-[var(--soft)]",
          ].join(" ")}
        >
          {activeDownload && (
            <svg
              className="absolute inset-0 w-8 h-8 -rotate-90"
              viewBox="0 0 28 28"
              aria-hidden="true"
            >
              <circle
                cx="14"
                cy="14"
                r="10"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.18"
                strokeWidth="2.5"
              />
              <circle
                cx="14"
                cy="14"
                r="10"
                fill="none"
                stroke="#1a73e8"
                strokeWidth="2.5"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
              />
            </svg>
          )}
          <Download
            className={`w-4 h-4 ${
              activeDownload ? "text-[#1a73e8]" : "text-[var(--ink)]"
            }`}
          />
          {!activeDownload && downloads.some((d) => d.status === "completed") && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500"
            />
          )}
        </button>

        {/* Chrome-style Downloads Bubble Popover */}
        {downloadsOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            data-testid="chrome-downloads-popover"
            className="arco-popover absolute right-2 top-[calc(100%+6px)] z-50 w-[min(360px,calc(100vw-24px))] rounded-2xl bg-[var(--win)] text-[var(--ink)] border border-[var(--border)] shadow-2xl p-3 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between px-1 pb-1.5 border-b border-[var(--border)]">
              <span className="text-sm font-semibold">Downloads</span>
              <div className="flex items-center gap-1">
                {downloads.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearDownloads}
                    className="p-1 rounded-md hover:bg-[var(--soft)] text-[var(--ink-muted)] cursor-pointer"
                    title="Limpar concluídos"
                    aria-label="Limpar downloads concluídos"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDownloadsOpen(false)}
                  className="p-1 rounded-md hover:bg-[var(--soft)] cursor-pointer"
                  aria-label="Fechar downloads"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {downloads.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
                Seus downloads aparecem aqui.
              </div>
            ) : (
              <div className="flex flex-col gap-1 max-h-[280px] overflow-y-auto">
                {downloads.slice(0, 6).map((dl) => renderDownloadRow(dl, true))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setDownloadsOpen(false);
                navigate("arco://downloads");
              }}
              className="text-left text-xs font-medium text-[var(--acc)] hover:underline px-2 pt-2 border-t border-[var(--border)] cursor-pointer"
            >
              Histórico completo de downloads
            </button>
          </div>
        )}
      </div>

      {/* Favorites Bar */}
      <div className="flex items-center gap-1 px-2.5 py-1 border-b border-[var(--border)] bg-[var(--win)] overflow-x-auto shrink-0">
        {favorites.map(([label, url]) => (
          <button
            key={url}
            type="button"
            onClick={() => navigate(url)}
            className="text-[12px] px-2.5 py-1 rounded-md hover:bg-[var(--soft)] text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>

      {/* Viewport */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
        {currentUrl === "arco://inicio" && (() => {
          const highlights: Array<[string, string]> = [...favorites];
          if (!highlights.some(([, u]) => /sungit\.com/i.test(u))) {
            const sunIdx = highlights.findIndex(([, u]) => /sunset\.com/i.test(u));
            highlights.splice(sunIdx >= 0 ? sunIdx + 1 : 0, 0, [
              "Sungit",
              "https://sungit.com",
            ]);
          }
          return (
            <div className="m-auto w-[min(520px,92%)] flex flex-col items-center gap-5 py-10">
              <h1 className="text-4xl font-bold tracking-tight">Arco Chrome</h1>
              <div className="w-full relative flex items-center">
                <Search className="w-4 h-4 absolute left-4 text-[var(--ink-muted)] pointer-events-none" />
                <input
                  value={homeQuery}
                  onChange={(e) => setHomeQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && homeQuery.trim()) {
                      navigate(homeQuery);
                      setHomeQuery("");
                    }
                  }}
                  placeholder="Pesquisar na web"
                  aria-label="Pesquisar na web"
                  className="w-full rounded-full bg-[var(--soft)] pl-11 pr-4 py-3 text-sm border border-[var(--border)] focus:outline-[var(--acc)]"
                />
              </div>

              {/* Destaques em baixo de onde escreve */}
              <div className="w-full flex flex-col items-center gap-2.5" data-testid="chrome-highlights">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Destaques
                </span>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {highlights.map(([label, url]) => {
                    const isSungit = /sungit\.com/i.test(url);
                    const isSunset = /sunset\.com/i.test(url);
                    return (
                      <button
                        key={url}
                        type="button"
                        data-testid={isSungit ? "chrome-highlight-sungit" : undefined}
                        onClick={() => navigate(url)}
                        className={[
                          "flex flex-col items-center gap-1.5 w-[88px] px-2.5 py-2.5 rounded-xl transition cursor-pointer border",
                          isSungit
                            ? "bg-[#161b22] text-white border-[#ff7a1a]/50 hover:border-[#ff7a1a] shadow-sm"
                            : "bg-[var(--soft)] hover:brightness-95 border-transparent",
                        ].join(" ")}
                      >
                        {isSungit ? (
                          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff7a1a] to-[#f59e0b] text-[#111] flex items-center justify-center shadow-sm">
                            <GitBranch className="w-4 h-4 stroke-[2.4]" />
                          </span>
                        ) : isSunset ? (
                          <span className="w-8 h-8 rounded-lg bg-[#2f2f34] flex items-center justify-center">
                            <SunsetMascot size="sm" className="!w-[24px] !h-[20px]" />
                          </span>
                        ) : (
                          <span className="w-8 h-8 rounded-lg bg-[var(--win)] text-[var(--ink-muted)] flex items-center justify-center border border-[var(--border)]">
                            <Globe className="w-4 h-4" />
                          </span>
                        )}
                        <span className="text-[11.5px] font-semibold truncate max-w-full">
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => navigate("arco://historico")}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
              >
                Ver histórico
              </button>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">
                ·
              </span>
              <button
                type="button"
                onClick={() => navigate("arco://downloads")}
                className="text-[var(--ink-muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
              >
                Ver downloads
              </button>
            </div>
          </div>
          );
        })()}

        {currentUrl === "arco://downloads" && (
          <div className="p-5 max-w-2xl w-full mx-auto space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Downloads</h2>
              {downloads.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDownloads}
                  className="px-3 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
                >
                  Limpar tudo
                </button>
              )}
            </div>
            {downloads.length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)] py-8 text-center">
                Nenhum download registrado ainda. Visite sunset.com para baixar o
                Sunset.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {downloads.map((dl) => renderDownloadRow(dl, false))}
              </div>
            )}
          </div>
        )}

        {currentUrl === "arco://historico" && (
          <div className="p-5 max-w-2xl w-full mx-auto space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Histórico</h2>
              <button
                type="button"
                onClick={onClearHistory}
                className="px-3 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
              >
                Limpar histórico
              </button>
            </div>
            {(state.nav ?? []).length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)] py-6">
                Nenhuma página visitada ainda.
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                {(state.nav ?? []).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => navigate(u)}
                    className="text-left p-2.5 rounded-lg hover:bg-[var(--soft)] cursor-pointer"
                  >
                    <div className="text-sm font-medium">{getPageTitle(u)}</div>
                    <div className="text-xs text-[var(--ink-muted)] truncate">{u}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {currentUrl.startsWith("arco://busca?q=") && (
          <div className="p-5 max-w-2xl w-full mx-auto space-y-3">
            <h2 className="text-lg font-bold">
              Resultados para &quot;{getPageTitle(currentUrl)}&quot;
            </h2>
            {/sunset/i.test(getPageTitle(currentUrl)) && (
              <button
                type="button"
                onClick={() => navigate("https://sunset.com")}
                className="w-full text-left p-3.5 rounded-xl bg-[var(--soft)] hover:brightness-95 cursor-pointer flex items-center gap-3"
              >
                <SunsetMascot size="sm" />
                <div>
                  <div className="font-semibold text-sm text-[#ff7a1a]">
                    Sunset — a assistente do seu computador
                  </div>
                  <div className="text-xs text-[var(--ink-muted)]">
                    https://sunset.com
                  </div>
                </div>
              </button>
            )}
            {/(sungit|plugin)/i.test(getPageTitle(currentUrl)) && (
              <button
                type="button"
                onClick={() => navigate("https://sungit.com")}
                className="w-full text-left p-3.5 rounded-xl bg-[#161b22] border border-[#30363d] hover:border-[#ff7a1a] text-white cursor-pointer flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-[#ff7a1a] text-[#111] flex items-center justify-center font-bold text-sm shrink-0">
                  SG
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#ffa45c]">
                    Sungit.com — Hub de plugins do Sunset
                  </div>
                  <div className="text-xs text-[#9ca3af]">
                    https://sungit.com · Instale plugins para o Sunset e CLI
                  </div>
                </div>
              </button>
            )}
            <a
              href={`https://www.google.com/search?q=${encodeURIComponent(getPageTitle(currentUrl))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Pesquisar no Google (nova guia)
            </a>
            <p className="text-xs text-[var(--ink-muted)]">
              {wikiStatus[currentUrl] ?? "Pesquisando..."}
            </p>
            <div className="flex flex-col gap-1.5">
              {(wikiResults[currentUrl] ?? []).map((item) => {
                const wikiUrl = `https://pt.wikipedia.org/wiki/${encodeURIComponent(
                  item.title.replace(/ /g, "_")
                )}`;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => navigate(wikiUrl)}
                    className="text-left p-3 rounded-xl hover:bg-[var(--soft)] cursor-pointer"
                  >
                    <div className="text-sm font-semibold text-[var(--acc)]">
                      {item.title}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] mt-0.5 line-clamp-2">
                      {stripHtml(item.snippet)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isSunsetSite && (
          <div className="site-stagger flex-1 min-h-full flex flex-col items-center justify-start gap-2.5 text-center px-4 py-5 bg-gradient-to-b from-[#3a3a3f] via-[#3a3a3f] to-[#5a4034] text-[#f4f4f5]">
            <SunsetMascot size="lg" className="!w-[96px] !h-[80px]" />
            <h1 className="text-4xl font-bold text-[#ff7a1a] tracking-tight leading-none">
              Sunset
            </h1>
            <p className="text-sm text-white/85 max-w-md">
              A assistente inteligente que vive dentro do seu ArcoOS.
            </p>

            {/* Primary normal download & install button (NO terminal!) */}
            <button
              type="button"
              onClick={handleSunsetPrimaryAction}
              data-testid="sunset-download-btn"
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#ff7a1a] hover:brightness-110 active:scale-95 text-[#1f1f22] text-[15px] font-bold shadow-lg transition cursor-pointer mt-0.5"
            >
              {sunsetInstalled ? (
                <span>Abrir o Sunset</span>
              ) : sunsetDl?.status === "completed" ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Instalar o Sunset</span>
                </>
              ) : sunsetDl?.status === "downloading" ? (
                <>
                  <Download className="w-5 h-5" />
                  <span>
                    Baixando...{" "}
                    {Math.round((sunsetDl.downloadedMb / sunsetDl.totalMb) * 100)}%
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  <span>Baixar o Sunset</span>
                </>
              )}
            </button>

            {/* Preserved Terminal install option */}
            <div className="flex flex-col items-center gap-1 mt-0.5">
              <small className="text-[11px] text-white/70">
                ou instale pelo Prompt de Comando:
              </small>
              <div className="flex items-center gap-2 bg-[#1f1f22] border border-[#ff7a1a]/80 rounded-lg py-1 pl-3 pr-1">
                <code className="text-[#ffa45c] font-mono-os text-xs">
                  sunset install
                </code>
                <button
                  type="button"
                  onClick={copyCommand}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#4a4a51] hover:bg-[#5b5b64] text-white text-[11px] cursor-pointer"
                >
                  {copiedCmd ? (
                    <>
                      <Check className="w-3 h-3" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copiar
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onInstallViaTerminal}
                  title="Executar no Terminal"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#ff7a1a]/20 hover:bg-[#ff7a1a]/35 text-[#ffa45c] text-[11px] cursor-pointer"
                >
                  <Terminal className="w-3 h-3" />
                  Terminal
                </button>
              </div>
            </div>

            {/* Feature cards */}
            <div className="flex flex-wrap justify-center gap-2 mt-1 max-w-xl">
              <div className="w-[172px] bg-[#4a4a51]/90 rounded-xl p-2.5 text-left">
                <b className="text-xs block text-white">IA de verdade</b>
                <small className="text-[11px] text-white/75 leading-snug block mt-0.5">
                  Conversa sobre qualquer assunto em português.
                </small>
              </div>
              <div className="w-[172px] bg-[#4a4a51]/90 rounded-xl p-2.5 text-left">
                <b className="text-xs block text-white">Mexe no ArcoOS</b>
                <small className="text-[11px] text-white/75 leading-snug block mt-0.5">
                  Abre apps, cria notas, tarefas e muda o tema.
                </small>
              </div>
              <div className="w-[172px] bg-[#4a4a51]/90 rounded-xl p-2.5 text-left">
                <b className="text-xs block text-white">Leve</b>
                <small className="text-[11px] text-white/75 leading-snug block mt-0.5">
                  Ocupa 1,8 GB do seu disco de 256 GB.
                </small>
              </div>
            </div>
          </div>
        )}

        {isSungitSite && (
          <SungitSite
            installedPlugins={state.sunsetPlugins ?? []}
            activePlugins={state.sunsetActivePlugins ?? []}
            sunsetInstalled={sunsetInstalled || Boolean(state.sunsetCodeInstalled)}
            sungitAppInstalled={state.inst.includes("sungit")}
            onInstallPlugin={onInstallPlugin}
            onUninstallPlugin={onUninstallPlugin}
            onTogglePluginActive={onTogglePluginActive}
            onInstallPluginViaTerminal={onInstallPluginViaTerminal}
            onOpenSunset={onOpenSunset}
            onOpenSungitApp={onOpenSungitApp}
          />
        )}

        {!currentUrl.startsWith("arco://") && !isSunsetSite && !isSungitSite && (
          isSafeExternal ? (
            <div className="flex-1 flex flex-col min-h-[260px]">
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[var(--soft)] text-xs flex-wrap">
                <span className="text-[var(--ink-muted)]">
                  Ficou em branco? Alguns sites bloqueiam exibição dentro de outra
                  página.
                </span>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--win)] font-medium hover:brightness-95"
                >
                  <ExternalLink className="w-3 h-3" />
                  Abrir no navegador
                </a>
              </div>
              <iframe
                src={currentUrl}
                title={getPageTitle(currentUrl)}
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                className="flex-1 w-full border-0 bg-white"
              />
            </div>
          ) : (
            <div className="p-6 text-center text-sm text-[var(--ink-muted)]">
              Endereço inválido.
            </div>
          )
        )}
      </div>
    </div>
  );
};
