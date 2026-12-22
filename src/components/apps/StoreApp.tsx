import React, { useState } from "react";
import { APP_CATALOG, HW } from "../../lib/osData";
import { diskUsedGb, gb } from "../../lib/math";
import type { OSState } from "../../lib/types";
import { AppIcon } from "../Icons";

interface StoreAppProps {
  state: OSState;
  downloadingMap: Record<string, number>;
  onDownloadApp: (id: string) => string | undefined;
  onUninstallApp: (id: string) => void;
  onOpenApp: (id: string) => void;
}

const CATS = [
  "Todos",
  "Jogos",
  "Utilitários",
  "Criatividade",
  "Produtividade",
  "Instalados",
] as const;

export const StoreApp: React.FC<StoreAppProps> = ({
  state,
  downloadingMap,
  onDownloadApp,
  onUninstallApp,
  onOpenApp,
}) => {
  const [cat, setCat] = useState<(typeof CATS)[number]>("Todos");
  const [query, setQuery] = useState("");
  const [confirmMap, setConfirmMap] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState("");

  const used = diskUsedGb(state);
  const q = query.toLowerCase();

  const visibleCatalog = APP_CATALOG.filter(
    (a) => !a.oculto || state.inst.includes(a.id)
  );
  const filtered = visibleCatalog.filter(
    (a) =>
      (cat === "Todos" ||
        (cat === "Instalados" ? state.inst.includes(a.id) : a.cat === cat)) &&
      `${a.nome} ${a.desc}`.toLowerCase().includes(q)
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 p-3 bg-[var(--win)] text-[var(--ink)] overflow-hidden">
      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <b className="text-base">ArcoOS Store</b>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pesquisar aplicativos"
          aria-label="Pesquisar na loja"
          className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-[var(--soft)] text-[13px]"
        />
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-[100px] h-2 rounded-full bg-[var(--soft)] overflow-hidden">
            <div
              className="h-full bg-[var(--acc)]"
              style={{ width: `${Math.min(100, (used / HW.disco) * 100)}%` }}
            />
          </div>
          <small className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {gb(HW.disco - used)} livres de {HW.disco} GB
          </small>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3 overflow-hidden">
        <nav className="flex md:flex-col gap-1 md:w-[155px] shrink-0 overflow-auto">
          {CATS.map((k) => {
            const count = visibleCatalog.filter((a) =>
              k === "Todos"
                ? true
                : k === "Instalados"
                  ? state.inst.includes(a.id)
                  : a.cat === k
            ).length;
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setCat(k);
                  setConfirmMap({});
                }}
                className={[
                  "text-left px-3 py-1.5 rounded-lg text-[13px] whitespace-nowrap shrink-0 cursor-pointer",
                  cat === k
                    ? "bg-[var(--soft)] font-semibold shadow-[inset_3px_0_var(--acc)]"
                    : "hover:bg-[var(--soft)]/60 text-[var(--ink-muted)]",
                ].join(" ")}
              >
                {k} ({count})
              </button>
            );
          })}
        </nav>

        <div className="flex-1 min-w-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start pr-1">
          {filtered.map((a) => {
            const installed = state.inst.includes(a.id);
            const prog = downloadingMap[a.id];
            return (
              <div
                key={a.id}
                className="flex flex-col justify-between gap-3 p-3.5 rounded-xl bg-[var(--soft)]"
              >
                <div className="flex items-start gap-3">
                  <AppIcon icon={a.ico} className="w-[42px] h-[42px]" />
                  <div className="min-w-0">
                    <b className="block text-sm truncate">{a.nome}</b>
                    <small className="block text-xs text-[var(--ink-muted)] leading-snug mt-0.5">
                      {a.desc}
                    </small>
                    <small className="block text-[11px] text-[var(--ink-muted)] mt-1 tabular-nums">
                      {a.cat} · {a.mb} MB{installed ? " · Instalado" : ""}
                    </small>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {prog !== undefined ? (
                    <div className="flex items-center gap-2 w-full">
                      <div className="flex-1 h-2 rounded-full bg-[var(--win)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--acc)] transition-all"
                          style={{ width: `${Math.min(100, prog)}%` }}
                        />
                      </div>
                      <small className="text-[11px] tabular-nums">
                        {Math.round(prog)}%
                      </small>
                    </div>
                  ) : installed ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenApp(`a:${a.id}`)}
                        className="px-3.5 py-1.5 rounded-lg bg-[var(--acc)] text-white text-xs font-medium hover:brightness-110 cursor-pointer"
                      >
                        Abrir
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!confirmMap[a.id]) {
                            setConfirmMap((m) => ({ ...m, [a.id]: true }));
                            return;
                          }
                          setConfirmMap((m) => {
                            const next = { ...m };
                            delete next[a.id];
                            return next;
                          });
                          onUninstallApp(a.id);
                        }}
                        className={[
                          "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer",
                          confirmMap[a.id]
                            ? "bg-rose-600 text-white"
                            : "bg-[var(--win)] hover:brightness-95",
                        ].join(" ")}
                      >
                        {confirmMap[a.id] ? "Confirmar?" : "Desinstalar"}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setMsg(onDownloadApp(a.id) || "")}
                      className="px-4 py-1.5 rounded-lg bg-[var(--win)] hover:brightness-95 text-xs font-semibold cursor-pointer"
                    >
                      Baixar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="col-span-full text-center text-sm text-[var(--ink-muted)] py-8">
              Nenhum aplicativo encontrado.
            </p>
          )}
        </div>
      </div>

      {msg && <small className="text-xs text-rose-500">{msg}</small>}
    </div>
  );
};
