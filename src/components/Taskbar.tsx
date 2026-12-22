import React, { useEffect, useState } from "react";
import { BASE_APPS } from "../lib/osData";
import type { OpenWindow } from "../lib/types";
import { AppIcon, ArcoLogo } from "./Icons";

interface TaskbarProps {
  pinsEnabled: boolean;
  showSeconds: boolean;
  menuOpen: boolean;
  windows: OpenWindow[];
  topZ: number;
  onToggleMenu: () => void;
  onToggleApp: (appId: string) => void;
  onToggleWindow: (win: OpenWindow) => void;
}

export const Taskbar: React.FC<TaskbarProps> = ({
  pinsEnabled,
  showSeconds,
  menuOpen,
  windows,
  topZ,
  onToggleMenu,
  onToggleApp,
  onToggleWindow,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const baseIds = new Set(BASE_APPS.map((b) => b.id));
  const openMap = new Map(windows.map((w) => [w.id, w]));

  const visibleTasks = windows.filter(
    (w) => !(pinsEnabled && baseIds.has(w.id))
  );

  return (
    <footer
      className="relative z-[9000] min-h-[54px] flex items-center justify-center gap-1.5 px-2.5 pr-[96px] border-t border-[var(--border)] backdrop-blur-md"
      style={{ background: "var(--win-translucent)" }}
    >
      <button
        type="button"
        id="start-btn"
        aria-label="Menu iniciar"
        aria-expanded={menuOpen}
        onClick={(e) => {
          e.stopPropagation();
          onToggleMenu();
        }}
        className={[
          "w-11 h-11 rounded-lg flex items-center justify-center text-[22px] transition-all cursor-pointer shrink-0",
          menuOpen
            ? "bg-[var(--soft)] scale-95"
            : "hover:bg-[var(--soft)] active:scale-95",
        ].join(" ")}
      >
        <ArcoLogo className="w-[26px] h-[30px]" />
      </button>

      {pinsEnabled && (
        <div className="flex items-center gap-1 shrink-0" aria-label="Aplicativos fixados">
          {BASE_APPS.map((app) => {
            const openWin = openMap.get(app.id);
            const isActive = openWin && !openWin.hidden && openWin.zIndex === topZ;
            return (
              <button
                key={app.id}
                type="button"
                title={app.nome}
                aria-label={app.nome}
                onClick={() => onToggleApp(app.id)}
                className={[
                  "relative w-10 h-10 rounded-lg flex items-center justify-center transition-all hover:bg-[var(--soft)] active:scale-95 cursor-pointer",
                  isActive ? "bg-[var(--soft)]" : "",
                ].join(" ")}
              >
                <AppIcon icon={app.ico} className="w-[28px] h-[28px]" />
                {openWin && (
                  <span
                    aria-hidden="true"
                    className={[
                      "absolute bottom-0.5 h-[3px] rounded-full transition-all",
                      isActive ? "w-4 bg-[var(--acc)]" : "w-1.5 bg-[var(--ink-muted)]",
                    ].join(" ")}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-1 overflow-x-auto max-w-[45vw]">
        {visibleTasks.map((w) => {
          const isActive = !w.hidden && w.zIndex === topZ;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => onToggleWindow(w)}
              className={[
                "arco-task-item relative flex items-center gap-1.5 px-2.5 h-9 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer",
                isActive
                  ? "bg-[var(--soft)] text-[var(--ink)]"
                  : "hover:bg-[var(--soft)]/70 text-[var(--ink-muted)]",
              ].join(" ")}
            >
              <AppIcon icon={w.icon} className="w-[18px] h-[18px]" />
              <span className="max-w-[110px] truncate">{w.title}</span>
              <span
                aria-hidden="true"
                className={[
                  "absolute bottom-0.5 left-1/2 -translate-x-1/2 h-[2px] rounded-full",
                  isActive ? "w-5 bg-[var(--acc)]" : "w-1.5 bg-[var(--ink-muted)]",
                ].join(" ")}
              />
            </button>
          );
        })}
      </div>

      <time className="absolute right-3 text-[11px] leading-tight text-right tabular-nums text-[var(--ink)] select-none pointer-events-none">
        <div className="font-medium">
          {now.toLocaleTimeString("pt-BR", {
            timeStyle: showSeconds ? "medium" : "short",
          })}
        </div>
        <div className="text-[var(--ink-muted)]">
          {now.toLocaleDateString("pt-BR")}
        </div>
      </time>
    </footer>
  );
};
