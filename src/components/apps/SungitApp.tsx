import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Compass,
  Copy,
  Download,
  GitBranch,
  Layers,
  Lock,
  Play,
  Power,
  Search,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import type { OSAction, OSState } from "../../lib/types";
import {
  ARCO_AUTOMATOR_MACROS,
  isSunsetInstalledForPlugins,
  resolveArcoMacro,
  SUNGIT_CATEGORIES,
  SUNGIT_PLUGINS,
  type SungitCategory,
  type SungitPluginDef,
} from "../../lib/sungitPlugins";

type SungitTab = "explore" | "installed" | "macros" | "cli";

interface SungitAppProps {
  state: OSState;
  onInstallPlugin: (pluginId: string) => void;
  onUninstallPlugin: (pluginId: string) => void;
  onTogglePluginActive: (pluginId: string) => void;
  onInstallPluginViaTerminal: (pluginId: string) => void;
  onRunTerminalCommand: (cmd: string) => void;
  onOpenSunset: () => void;
  onExecuteActions: (
    actions: OSAction[],
    onTimerDone: (msg: string) => void
  ) => void;
}

export const SungitApp: React.FC<SungitAppProps> = ({
  state,
  onInstallPlugin,
  onUninstallPlugin,
  onTogglePluginActive,
  onInstallPluginViaTerminal,
  onRunTerminalCommand,
  onOpenSunset,
  onExecuteActions,
}) => {
  const [tab, setTab] = useState<SungitTab>("explore");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Todos" | SungitCategory>("Todos");
  const [selected, setSelected] = useState<SungitPluginDef | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const sunsetInstalled = isSunsetInstalledForPlugins(
    state.inst,
    state.sunsetCodeInstalled
  );
  const installedPlugins = state.sunsetPlugins ?? [];
  const activePlugins = (state.sunsetActivePlugins ?? []).filter((id) =>
    installedPlugins.includes(id)
  );

  const installedList = useMemo(
    () => SUNGIT_PLUGINS.filter((p) => installedPlugins.includes(p.id)),
    [installedPlugins]
  );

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

  const showNotice = (msg: string) => {
    setBannerMsg(msg);
    window.setTimeout(() => setBannerMsg((cur) => (cur === msg ? null : cur)), 2400);
  };

  const copyText = (key: string, value: string) => {
    try {
      navigator.clipboard?.writeText(value).then(() => {
        setCopiedId(key);
        window.setTimeout(() => setCopiedId((cur) => (cur === key ? null : cur)), 1600);
      });
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleRunMacro = (macroTrigger: string) => {
    if (!sunsetInstalled) return;
    if (!installedPlugins.includes("arco-automator")) {
      onInstallPlugin("arco-automator");
    } else if (!activePlugins.includes("arco-automator")) {
      onTogglePluginActive("arco-automator");
    }
    const resolved = resolveArcoMacro(macroTrigger);
    if (!resolved) return;
    onExecuteActions(resolved.actions, (timerMsg) => showNotice(timerMsg));
    showNotice(`${resolved.macro.name} aplicado no ArcoOS!`);
  };

  const navItems: Array<{
    id: SungitTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: "explore", label: "Explorar", icon: <Compass className="w-4 h-4" /> },
    {
      id: "installed",
      label: "Meus Plugins",
      icon: <Layers className="w-4 h-4" />,
      badge: installedPlugins.length,
    },
    { id: "macros", label: "Macros", icon: <Zap className="w-4 h-4" /> },
    { id: "cli", label: "CLI", icon: <Terminal className="w-4 h-4" /> },
  ];

  return (
    <div
      className="@container flex-1 min-h-0 flex bg-[#0d1117] text-[#e6edf3] overflow-hidden select-none"
      data-testid="sungit-app-root"
    >
      {/* Left App Sidebar */}
      <aside className="w-[188px] shrink-0 bg-[#161b22] border-r border-[#30363d] flex flex-col p-3 gap-2">
        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff8c2a] to-[#d9530f] text-white flex items-center justify-center shadow shrink-0">
            <GitBranch className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="font-bold text-sm text-white truncate">Sungit</div>
            <div className="text-[10px] text-[#8b949e] truncate">
              App de Plugins
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-1 mt-1" aria-label="Navegação do Sungit">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                data-testid={`sungit-tab-${item.id}`}
                className={[
                  "flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition",
                  active
                    ? "bg-[#ff7a1a]/15 text-[#ffa45c] border border-[#ff7a1a]/35"
                    : "text-[#c9d1d9] hover:bg-[#21262d] border border-transparent",
                ].join(" ")}
              >
                <span className="flex items-center gap-2 truncate">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === "number" && (
                  <span className="text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded bg-[#21262d] text-[#c9d1d9]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sunset Connection Card (no download button) */}
        <div className="mt-auto rounded-xl bg-[#0d1117] border border-[#30363d] p-2.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span
              className={[
                "w-2 h-2 rounded-full shrink-0",
                sunsetInstalled ? "bg-emerald-400" : "bg-amber-400",
              ].join(" ")}
            />
            <span className="truncate">
              {sunsetInstalled ? "Sunset conectado" : "Sunset ausente"}
            </span>
          </div>
          {sunsetInstalled ? (
            <>
              <p className="text-[11px] text-[#8b949e] leading-snug">
                {activePlugins.length} plugin(s) ativo(s) no Sunset.
              </p>
              <button
                type="button"
                onClick={onOpenSunset}
                data-testid="sungit-app-open-sunset"
                className="w-full py-1.5 rounded-lg bg-[#ff7a1a] hover:brightness-110 text-[#111] text-xs font-bold cursor-pointer transition"
              >
                Abrir Sunset
              </button>
            </>
          ) : (
            <p className="text-[11px] text-amber-200/85 leading-snug">
              Instale o Sunset primeiro em <code className="font-mono-os">sunset.com</code> ou no Terminal para usar plugins.
            </p>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="shrink-0 px-4 py-3 border-b border-[#30363d] bg-[#161b22]/70 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h1 className="text-sm font-bold text-white">
              {tab === "explore" && "Explorar Plugins"}
              {tab === "installed" && "Meus Plugins Instalados"}
              {tab === "macros" && "Macros do Arco Automator"}
              {tab === "cli" && "Comandos CLI do Sungit"}
            </h1>
            <p className="text-[11px] text-[#8b949e]">
              {tab === "explore" &&
                "Instale, pause ou configure extensões úteis para o Sunset."}
              {tab === "installed" &&
                "Ative apenas os plugins que você quer usar agora no Sunset."}
              {tab === "macros" &&
                "Automatize tema, janelas e papel de parede em um clique."}
              {tab === "cli" &&
                "Use no Prompt de Comando ou dentro do sunset> CLI."}
            </p>
          </div>

          {tab === "explore" && (
            <div className="relative w-full sm:w-[230px]">
              <Search className="w-3.5 h-3.5 text-[#8b949e] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar plugin ou /comando..."
                aria-label="Buscar plugin no app Sungit"
                className="w-full rounded-lg bg-[#0d1117] border border-[#30363d] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#6e7681] focus:outline-none focus:border-[#ff7a1a]"
              />
            </div>
          )}
        </header>

        {!sunsetInstalled && (
          <div
            data-testid="sungit-app-sunset-warning"
            className="shrink-0 px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-200 text-xs flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Sunset não instalado:</strong> você pode navegar pelos plugins, mas a instalação e o uso ficam bloqueados até instalar o Sunset.
            </span>
          </div>
        )}

        {bannerMsg && (
          <div className="shrink-0 px-4 py-2 bg-emerald-500/15 border-b border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
        )}

        {/* Scrollable Area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          {tab === "explore" && (
            <>
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                {SUNGIT_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={[
                        "px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition",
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

              {filtered.length === 0 ? (
                <div className="text-center py-12 text-xs text-[#8b949e]">
                  Nenhum plugin encontrado para &quot;{query}&quot;.
                </div>
              ) : (
                <div className="grid grid-cols-1 @[600px]:grid-cols-2 gap-3">
                  {filtered.map((plugin) => {
                    const isInstalled = installedPlugins.includes(plugin.id);
                    const isActive = activePlugins.includes(plugin.id);
                    return (
                      <article
                        key={plugin.id}
                        className="flex flex-col gap-2.5 rounded-xl bg-[#161b22] border border-[#30363d] hover:border-[#ff7a1a]/50 p-3.5 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelected(plugin)}
                            className="text-left group cursor-pointer min-w-0"
                          >
                            <div className="text-[11px] font-mono-os text-[#8b949e] group-hover:text-[#ffa45c] truncate">
                              {plugin.repo}
                            </div>
                            <h2 className="text-sm font-bold text-white flex items-center gap-2 mt-0.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: plugin.accent }}
                              />
                              <span className="truncate">{plugin.name}</span>
                            </h2>
                          </button>
                          <code className="shrink-0 text-[11px] font-mono-os px-1.5 py-0.5 rounded bg-[#0d1117] text-[#ffa45c] border border-[#30363d]">
                            {plugin.slashCommand}
                          </code>
                        </div>

                        <p className="text-xs text-[#9ca3af] leading-relaxed flex-1">
                          {plugin.summary}
                        </p>

                        <div className="flex items-center gap-3 text-[11px] text-[#8b949e] tabular-nums">
                          <span className="px-1.5 py-0.5 rounded bg-[#21262d] text-[#c9d1d9]">
                            {plugin.category}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                            {plugin.stars.toLocaleString("pt-BR")}
                          </span>
                          <span>{plugin.downloads} downloads</span>
                        </div>

                        <div className="flex items-center gap-2 pt-0.5">
                          {!sunsetInstalled ? (
                            <button
                              type="button"
                              disabled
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
                                className={[
                                  "flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition",
                                  isActive
                                    ? "bg-emerald-500/18 text-emerald-300 border border-emerald-500/40"
                                    : "bg-[#21262d] text-[#c9d1d9] border border-[#30363d]",
                                ].join(" ")}
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>{isActive ? "Ativo" : "Ativar"}</span>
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
                              onClick={() => {
                                onInstallPlugin(plugin.id);
                                showNotice(`${plugin.name} instalado no Sunset!`);
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#238636] hover:bg-[#2ea043] text-white text-xs font-semibold cursor-pointer transition"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Instalar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelected(plugin)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] text-[#c9d1d9] border border-[#30363d] text-xs font-medium cursor-pointer transition"
                          >
                            Detalhes
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "installed" && (
            <>
              {installedList.length === 0 ? (
                <div className="rounded-xl bg-[#161b22] border border-[#30363d] p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">
                    Nenhum plugin instalado ainda
                  </p>
                  <p className="text-xs text-[#8b949e]">
                    {sunsetInstalled
                      ? "Explore a aba Explorar para instalar seu primeiro plugin no Sunset."
                      : "Instale o Sunset primeiro para poder adicionar plugins aqui."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("explore")}
                    className="mt-2 px-3.5 py-1.5 rounded-lg bg-[#ff7a1a] text-[#111] text-xs font-bold cursor-pointer"
                  >
                    Ver plugins disponíveis
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {installedList.map((plugin) => {
                    const isActive = activePlugins.includes(plugin.id);
                    return (
                      <div
                        key={plugin.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#161b22] border border-[#30363d] p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: plugin.accent }}
                            />
                            <span className="font-bold text-sm text-white">
                              {plugin.name}
                            </span>
                            <code className="text-[11px] font-mono-os text-[#ffa45c]">
                              {plugin.slashCommand}
                            </code>
                          </div>
                          <p className="text-xs text-[#9ca3af] mt-0.5 truncate">
                            {plugin.summary}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={!sunsetInstalled}
                            onClick={() => onTogglePluginActive(plugin.id)}
                            className={[
                              "px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition disabled:opacity-45 disabled:cursor-not-allowed",
                              isActive
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                : "bg-[#21262d] text-[#c9d1d9] border border-[#30363d]",
                            ].join(" ")}
                          >
                            {isActive ? "Ativo" : "Pausado"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUninstallPlugin(plugin.id)}
                            aria-label={`Remover ${plugin.name}`}
                            className="p-1.5 rounded-lg bg-[#21262d] hover:bg-rose-500/20 text-[#8b949e] hover:text-rose-400 border border-[#30363d] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === "macros" && (
            <div className="grid grid-cols-1 @[560px]:grid-cols-2 gap-3">
              {ARCO_AUTOMATOR_MACROS.map((macro) => (
                <div
                  key={macro.id}
                  className="rounded-xl bg-[#161b22] border border-[#30363d] p-4 flex flex-col gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-white">{macro.name}</h2>
                      <code className="text-[11px] font-mono-os text-[#ffa45c] bg-[#0d1117] px-2 py-0.5 rounded border border-[#30363d]">
                        /macro {macro.id}
                      </code>
                    </div>
                    <p className="text-xs text-[#9ca3af] mt-1 leading-relaxed">
                      {macro.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!sunsetInstalled}
                    onClick={() => handleRunMacro(macro.trigger[0])}
                    className="mt-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#ff7a1a] hover:brightness-110 disabled:bg-[#21262d] disabled:text-[#8b949e] disabled:cursor-not-allowed text-[#111] text-xs font-bold cursor-pointer transition"
                  >
                    {sunsetInstalled ? (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Executar Macro</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Requer Sunset</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === "cli" && (
            <div className="space-y-2.5">
              {[
                {
                  id: "list",
                  title: "Listar plugins disponíveis",
                  cmd: "sungit list",
                },
                {
                  id: "install",
                  title: "Instalar plugin pelo Terminal",
                  cmd: "sungit install ui-kit-pro",
                },
                {
                  id: "uninstall",
                  title: "Remover plugin",
                  cmd: "sungit uninstall resumo-pro",
                },
                {
                  id: "sunset-cli",
                  title: "Gerenciar plugins dentro do Sunset CLI",
                  cmd: "sunset",
                },
              ].map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-[#161b22] border border-[#30363d] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      {entry.title}
                    </div>
                    <code className="text-xs font-mono-os text-[#ffa45c] block mt-0.5 truncate">
                      {entry.cmd}
                    </code>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(entry.id, entry.cmd)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs cursor-pointer inline-flex items-center gap-1"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copiar</span>
                    </button>
                    <button
                      type="button"
                      disabled={!sunsetInstalled && entry.id !== "list"}
                      onClick={() => onRunTerminalCommand(entry.cmd)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#ff7a1a]/15 hover:bg-[#ff7a1a]/25 border border-[#ff7a1a]/35 text-[#ffa45c] text-xs font-semibold cursor-pointer inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Rodar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Plugin Details Modal */}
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
                aria-label="Fechar detalhes"
                className="p-1 rounded-lg hover:bg-white/10 text-[#8b949e] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs leading-relaxed">
              <p className="text-[#c9d1d9]">{selected.description}</p>
              <div>
                <div className="font-semibold text-white mb-1.5">Recursos:</div>
                <ul className="space-y-1 text-[#9ca3af] list-disc pl-4">
                  {selected.capabilities.map((cap) => (
                    <li key={cap}>{cap}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg bg-[#0d1117] border border-[#30363d] p-2.5 space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-[#8b949e]">
                  Exemplo no Sunset / CLI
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
                    onClick={() => {
                      onInstallPlugin(selected.id);
                      showNotice(`${selected.name} instalado!`);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#238636] text-white font-semibold hover:bg-[#2ea043] cursor-pointer"
                  >
                    Instalar no Sunset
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
