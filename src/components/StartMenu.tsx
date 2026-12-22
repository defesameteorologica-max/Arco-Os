import React, { useMemo, useState } from "react";
import { Power, RotateCcw, Search } from "lucide-react";
import type { IconKey } from "../lib/types";
import { AppIcon } from "./Icons";

export interface AppLauncherItem {
  id: string;
  nome: string;
  ico: IconKey;
}

interface StartMenuProps {
  open: boolean;
  user: string;
  email: string;
  apps: AppLauncherItem[];
  onLaunch: (appId: string) => void;
  onRestart: () => void;
  onShutdown: () => void;
  onClose: () => void;
}

export const StartMenu: React.FC<StartMenuProps> = ({
  open,
  user,
  email,
  apps,
  onLaunch,
  onRestart,
  onShutdown,
  onClose,
}) => {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter((a) => a.nome.toLowerCase().includes(q));
  }, [apps, query]);

  if (!open) return null;

  const initial = (user || "U").charAt(0).toUpperCase();

  return (
    <div
      id="start-menu"
      onClick={(e) => e.stopPropagation()}
      className="arco-menu fixed left-1/2 -translate-x-1/2 bottom-[62px] z-[9500] w-[min(420px,95vw)] max-h-[calc(100vh-88px)] flex flex-col gap-3 p-4 rounded-2xl border border-[var(--border)] shadow-2xl backdrop-blur-xl text-[var(--ink)]"
      style={{ background: "var(--win-translucent)" }}
      role="dialog"
      aria-label="Menu iniciar"
    >
      <label className="relative flex items-center">
        <Search className="w-4 h-4 absolute left-3 text-[var(--ink-muted)] pointer-events-none" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pesquisar aplicativos"
          aria-label="Pesquisar aplicativos"
          className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--soft)] text-sm border border-[var(--border)] placeholder:text-[var(--ink-muted)]"
        />
      </label>

      <div className="grid grid-cols-3 gap-1.5 overflow-y-auto pr-0.5 max-h-[300px]">
        {filtered.map((app) => (
          <button
            key={app.id}
            type="button"
            onClick={() => {
              onLaunch(app.id);
              onClose();
            }}
            className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl hover:bg-[var(--soft)] active:scale-95 transition cursor-pointer"
          >
            <AppIcon icon={app.ico} className="w-[36px] h-[36px]" />
            <span className="text-[12px] font-medium leading-tight text-center line-clamp-2">
              {app.nome}
            </span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="col-span-3 text-center text-xs text-[var(--ink-muted)] py-6">
            Nenhum aplicativo encontrado.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[var(--acc)] text-white flex items-center justify-center text-sm font-semibold shrink-0">
            {initial}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">{user}</div>
            <div className="text-[11px] text-[var(--ink-muted)] truncate">{email}</div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onRestart();
            }}
            title="Reiniciar"
            aria-label="Reiniciar"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-[var(--soft)] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onShutdown();
            }}
            title="Desligar"
            aria-label="Desligar"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 transition cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
            <span>Desligar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
