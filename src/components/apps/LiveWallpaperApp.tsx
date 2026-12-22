import React from "react";
import { Check, Sparkles, Square, Zap } from "lucide-react";
import {
  getLiveWallpaperDef,
  LIVE_WALLPAPERS,
} from "../../lib/liveWallpapers";
import type { LiveWallpaperId, LiveWallpaperSpeed, OSState } from "../../lib/types";
import { LiveWallpaperLayer } from "../LiveWallpaperLayer";

interface LiveWallpaperAppProps {
  state: OSState;
  onUpdateState: (patch: Partial<OSState>) => void;
}

const SPEEDS: Array<{ id: LiveWallpaperSpeed; label: string }> = [
  { id: "lento", label: "Suave" },
  { id: "normal", label: "Normal" },
  { id: "rapido", label: "Intenso" },
];

export const LiveWallpaperApp: React.FC<LiveWallpaperAppProps> = ({
  state,
  onUpdateState,
}) => {
  const activeId = state.liveWallpaper ?? null;
  const activeDef = activeId ? getLiveWallpaperDef(activeId) : undefined;
  const speed: LiveWallpaperSpeed = state.liveWallSpeed ?? "normal";

  const applyWallpaper = (id: LiveWallpaperId) => {
    onUpdateState({ liveWallpaper: id });
  };

  return (
    <div className="@container flex-1 min-h-0 flex flex-col bg-[var(--win)] text-[var(--ink)] overflow-hidden">
      {/* Header Bar */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 border-b border-[var(--border)] bg-[var(--soft)]/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold leading-tight truncate">
              Wallpaper Animado
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] truncate">
              {activeDef
                ? `Ativo na área de trabalho: ${activeDef.name}`
                : `Usando papel estático (${state.wall})`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-0.5 rounded-lg bg-[var(--soft)] border border-[var(--border)]">
            <Zap className="w-3.5 h-3.5 text-[var(--ink-muted)] mx-1.5" />
            {SPEEDS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => onUpdateState({ liveWallSpeed: sp.id })}
                className={[
                  "px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition",
                  speed === sp.id
                    ? "bg-[var(--acc)] text-white shadow-sm"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                ].join(" ")}
              >
                {sp.label}
              </button>
            ))}
          </div>

          {activeId && (
            <button
              type="button"
              onClick={() => onUpdateState({ liveWallpaper: null })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 border border-[var(--border)] text-[11.5px] font-semibold cursor-pointer"
            >
              <Square className="w-3 h-3" />
              <span>Voltar ao estático</span>
            </button>
          )}
        </div>
      </header>

      {state.noanim && (
        <div className="shrink-0 mx-4 mt-3 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-between gap-2 text-xs">
          <span>
            As animações do sistema estão desligadas em Configurações.
          </span>
          <button
            type="button"
            onClick={() => onUpdateState({ noanim: false })}
            className="px-2.5 py-1 rounded-md bg-amber-500 text-black font-bold text-[11px] cursor-pointer shrink-0"
          >
            Reativar animações
          </button>
        </div>
      )}

      {/* Animated Wallpapers Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        <div className="grid grid-cols-1 @[480px]:grid-cols-2 @[740px]:grid-cols-3 gap-3">
          {LIVE_WALLPAPERS.map((wp) => {
            const isActive = activeId === wp.id;
            return (
              <div
                key={wp.id}
                data-testid={`livewall-card-${wp.id}`}
                className={[
                  "rounded-xl overflow-hidden border flex flex-col bg-[var(--soft)] transition",
                  isActive
                    ? "border-[var(--acc)] ring-2 ring-[var(--acc)]/30"
                    : "border-[var(--border)] hover:border-[var(--acc)]/60",
                ].join(" ")}
              >
                <div
                  className="relative h-[126px] w-full overflow-hidden"
                  style={{ background: wp.previewBg }}
                >
                  <LiveWallpaperLayer id={wp.id} speed={speed} preview />
                  <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-black/55 text-white text-[10px] font-semibold">
                    {wp.badge}
                  </span>
                  {isActive && (
                    <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[10px] font-bold shadow">
                      <Check className="w-3 h-3" />
                      Ativo
                    </span>
                  )}
                </div>

                <div className="p-3 flex flex-col gap-2 flex-1 justify-between">
                  <div>
                    <div className="text-[13.5px] font-bold leading-snug">
                      {wp.name}
                    </div>
                    <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                      {wp.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    data-testid={`livewall-apply-${wp.id}`}
                    onClick={() => applyWallpaper(wp.id)}
                    className={[
                      "w-full py-1.5 px-3 rounded-lg text-xs font-bold cursor-pointer transition",
                      isActive
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/35"
                        : "bg-[var(--acc)] text-white hover:brightness-110 active:scale-[0.98]",
                    ].join(" ")}
                  >
                    {isActive ? "Aplicado na área de trabalho" : "Aplicar wallpaper"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
