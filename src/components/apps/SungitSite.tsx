import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AppWindow,
  Check,
  Copy,
  Download,
  GitBranch,
  Lock,
  Package,
  Search,
  Star,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import {
  SUNGIT_CATEGORIES,
  SUNGIT_PLUGINS,
  type SungitCategory,
  type SungitPluginDef,
} from "../../lib/sungitPlugins";

interface SungitSiteProps {
  installedPlugins: string[];
  activePlugins: string[];
  sunsetInstalled: boolean;
  sungitAppInstalled?: boolean;
  onInstallPlugin: (pluginId: string) => void;
  onUninstallPlugin: (pluginId: string) => void;
  onTogglePluginActive: (pluginId: string) => void;
  onInstallPluginViaTerminal: (pluginId: string) => void;
  onOpenSunset: () => void;
  onOpenSungitApp?: () => void;
}

export const SungitSite: React.FC<SungitSiteProps> = ({
  installedPlugins,
  activePlugins,
  sunsetInstalled,
  sungitAppInstalled = false,
  onInstallPlugin,
  onUninstallPlugin,
  onTogglePluginActive,
  onInstallPluginViaTerminal,
  onOpenSunset,
  onOpenSungitApp,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Todos" | SungitCategory>("Todos");
  const [selected, setSelected] = useState<SungitPluginDef | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUNGIT_PLUGINS.filter((p) => {
      if (category !== "Todos" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.repo.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.slashCommand.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const copyCli = (plugin: SungitPluginDef) => {
    const cmd = `sungit install ${plugin.id}`;
    try {
      navigator.clipboard?.writeText(cmd).then(() => {
        setCopiedId(plugin.id);
        window.setTimeout(() => setCopiedId(null), 1600);
      });
    } catch {
      // ignore clipboard restriction
    }
  };

  return (
    <div className="@container min-h-full bg-[#0d1117] text-[#e6edf3] flex flex-col">
      {/* GitHub-inspired Top Bar */}
      <header className="shrink-0 sticky top-0 z-10 bg-[#161b22] border-b border-[#30363d] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff7a1a] to-[#f59e0b] text-[#111] flex items-center justify-center shadow shrink-0">
            <GitBranch className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[15px] tracking-tight text-white">
                Sungit
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#ff7a1a]/15 text-[#ffa45c] border border-[#ff7a1a]/30">
                Hub
              </span>
            </div>
            <p className="text-[11px] text-[#8b949e] truncate">
              Plugins oficiais e da comunidade para o Sunset
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 justify-end min-w-[220px]">
          <div className="relative flex-1 max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-[#8b949e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar plugins..."
              aria-label="Buscar plugins no Sungit"
              className="w-full rounded-lg bg-[#0d1117] border border-[#30363d] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#6e7681] focus:outline-none focus:border-[#ff7a1a]"
            />
          </div>
          {sungitAppInstalled && onOpenSungitApp && (
            <button
              type="button"
              onClick={onOpenSungitApp}
              data-testid="sungit-open-app-btn"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-[#e6edf3] border border-[#30363d] text-xs font-semibold cursor-pointer transition"
            >
              <AppWindow className="w-3.5 h-3.5 text-[#ffa45c]" />
              <span>Abrir App Sungit</span>
            </button>
          )}
          {sunsetInstalled && (
            <button
              type="button"
              onClick={onOpenSunset}
              data-testid="sungit-open-sunset-btn"
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff7a1a] hover:brightness-110 active:scale-95 text-[#141417] text-xs font-bold cursor-pointer transition"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Sunset ({installedPlugins.length})</span>
            </button>
          )}
        </div>
      </header>

      {!sunsetInstalled && (
        <div
          data-testid="sungit-sunset-required-banner"
          className="shrink-0 px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/30 text-amber-200 text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            O <strong>Sunset</strong> ainda não está instalado neste computador. Instale o Sunset (em <code className="font-mono-os text-amber-300">sunset.com</code> ou pelo Terminal) antes de instalar ou usar plugins.
          </span>
        </div>
      )}

      {/* Hero Strip */}
      <div className="shrink-0 px-4 py-4 border-b border-[#21262d] bg-gradient-to-r from-[#161b22] via-[#12161d] to-[#1e1612]">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">
              Plugins funcionais para turbinar o Sunset e o CLI
            </h1>
            <p className="text-xs text-[#9ca3af] mt-0.5">
              Instale com 1 clique ou pelo Terminal com{" "}
              <code className="px-1.5 py-0.5 rounded bg-black/40 text-[#ffa45c] font-mono-os">
                sungit install &lt;plugin&gt;
              </code>
              . Todos funcionam no app e no CLI.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#9ca3af] tabular-nums">
            <span className="px-2.5 py-1 rounded-md bg-[#21262d] border border-[#30363d]">
              {SUNGIT_PLUGINS.length} plugins
            </span>
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
              {installedPlugins.length} instalado(s)
            </span>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="shrink-0 px-4 py-2.5 border-b border-[#21262d] bg-[#0d1117] overflow-x-auto">
        <div className="max-w-5xl mx-auto flex items-center gap-1.5">
          {SUNGIT_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={[
                  "px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition",
                  active
                    ? "bg-[#ff7a1a] text-[#111] font-semibold"
                    : "bg-[#161b22] text-[#c9d1d9] border border-[#30363d] hover:border-[#8b949e]",
                ].join(" ")}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Plugin Cards Grid */}
      <div className="p-4 max-w-5xl w-full mx-auto flex-1">
        {filtered.length === 0 ? (
          <div className="text-center py-14 text-sm text-[#8b949e]">
            Nenhum plugin encontrado para &quot;{query}&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-1 @[660px]:grid-cols-2 gap-3">
            {filtered.map((plugin) => {
              const isInstalled = installedPlugins.includes(plugin.id);
              const isActive = activePlugins.includes(plugin.id);
              return (
                <article
                  key={plugin.id}
                  data-testid={`sungit-card-${plugin.id}`}
                  className="flex flex-col gap-2.5 rounded-xl bg-[#161b22] border border-[#30363d] hover:border-[#ff7a1a]/50 p-3.5 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelected(plugin)}
                        className="text-left group cursor-pointer"
                      >
                        <div className="text-[11px] font-mono-os text-[#8b949e] group-hover:text-[#ffa45c] truncate">
                          {plugin.repo}
                        </div>
                        <h2 className="text-[15px] font-bold text-white flex items-center gap-2 mt-0.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: plugin.accent }}
                          />
                          <span className="truncate">{plugin.name}</span>
                        </h2>
                      </button>
                    </div>
                    <span className="shrink-0 text-[10px] font-mono-os px-1.5 py-0.5 rounded bg-[#21262d] text-[#c9d1d9] border border-[#30363d]">
                      {plugin.version}
                    </span>
                  </div>

                  <p className="text-xs text-[#9ca3af] leading-relaxed flex-1">
                    {plugin.summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#8b949e] tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-[#21262d] text-[#c9d1d9]">
                      {plugin.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      {plugin.stars.toLocaleString("pt-BR")}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Download className="w-3 h-3" />
                      {plugin.downloads}
                    </span>
                    <code className="text-[#ffa45c] font-mono-os ml-auto">
                      {plugin.slashCommand}
                    </code>
                  </div>

                  {/* CLI snippet */}
                  <div className="flex items-center gap-1.5 bg-[#0d1117] border border-[#30363d] rounded-lg px-2 py-1">
                    <code className="text-[11px] font-mono-os text-[#ffa45c] truncate flex-1">
                      sungit install {plugin.id}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyCli(plugin)}
                      title="Copiar comando"
                      className="p-1 rounded hover:bg-white/10 text-[#8b949e] hover:text-white cursor-pointer"
                    >
                      {copiedId === plugin.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={!sunsetInstalled}
                      onClick={() => onInstallPluginViaTerminal(plugin.id)}
                      title={
                        sunsetInstalled
                          ? "Instalar via Terminal"
                          : "Instale o Sunset primeiro para usar o CLI"
                      }
                      className="p-1 rounded hover:bg-[#ff7a1a]/20 text-[#ffa45c] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Terminal className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-0.5">
                    {!sunsetInstalled ? (
                      <button
                        type="button"
                        disabled
                        data-testid={`sungit-locked-${plugin.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#21262d] text-[#8b949e] border border-[#30363d] text-xs font-medium cursor-not-allowed opacity-75"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Requer Sunset</span>
                      </button>
                    ) : isInstalled ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onTogglePluginActive(plugin.id)}
                          data-testid={`sungit-toggle-${plugin.id}`}
                          className={[
                            "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition",
                            isActive
                              ? "bg-emerald-500/18 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25"
                              : "bg-[#21262d] text-[#c9d1d9] border border-[#30363d] hover:bg-[#30363d]",
                          ].join(" ")}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isActive ? "Ativo no Sunset" : "Ativar"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUninstallPlugin(plugin.id)}
                          aria-label={`Remover ${plugin.name}`}
                          className="p-1.5 rounded-lg bg-[#21262d] hover:bg-rose-500/20 text-[#8b949e] hover:text-rose-400 border border-[#30363d] cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onInstallPlugin(plugin.id)}
                        data-testid={`sungit-install-${plugin.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#238636] hover:bg-[#2ea043] active:scale-[0.98] text-white text-xs font-semibold cursor-pointer transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Instalar no Sunset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelected(plugin)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-[#c9d1d9] border border-[#30363d] text-xs font-medium cursor-pointer transition"
                    >
                      README
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Plugin README Modal */}
      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#161b22] border border-[#30363d] shadow-2xl overflow-hidden text-[#e6edf3]"
          >
            <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-[#30363d] bg-[#0d1117]">
              <div>
                <div className="text-[11px] font-mono-os text-[#8b949e]">
                  {selected.repo} · {selected.version}
                </div>
                <h3 className="text-base font-bold text-white flex items-center gap-2 mt-0.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: selected.accent }}
                  />
                  {selected.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fechar README"
                className="p-1 rounded-lg hover:bg-white/10 text-[#8b949e] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs leading-relaxed">
              <p className="text-[#c9d1d9]">{selected.description}</p>
              <div>
                <div className="font-semibold text-white mb-1.5">O que faz:</div>
                <ul className="space-y-1 text-[#9ca3af] list-disc pl-4">
                  {selected.capabilities.map((cap) => (
                    <li key={cap}>{cap}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-[#0d1117] border border-[#30363d] p-2.5 space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-[#8b949e]">
                  Como usar no Sunset / CLI
                </div>
                <code className="block font-mono-os text-[#ffa45c]">
                  {selected.examplePrompt}
                </code>
              </div>
              <div className="flex items-center gap-2 pt-1">
                {!sunsetInstalled ? (
                  <button
                    type="button"
                    disabled
                    className="flex-1 py-2 rounded-lg bg-[#21262d] text-[#8b949e] border border-[#30363d] font-medium cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Requer Sunset instalado
                  </button>
                ) : installedPlugins.includes(selected.id) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(null);
                      onOpenSunset();
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#ff7a1a] text-[#111] font-bold hover:brightness-110 cursor-pointer"
                  >
                    Abrir no Sunset
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInstallPlugin(selected.id)}
                    className="flex-1 py-2 rounded-lg bg-[#238636] text-white font-semibold hover:bg-[#2ea043] cursor-pointer"
                  >
                    Instalar agora
                  </button>
                )}
                <button
                  type="button"
                  disabled={!sunsetInstalled}
                  onClick={() => onInstallPluginViaTerminal(selected.id)}
                  className="px-3 py-2 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-[#ffa45c] font-medium cursor-pointer inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  CLI
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
