import React, { useState } from "react";
import { diskUsedGb, gb, ramUsedGb } from "../../lib/math";
import { ACCENT_COLORS, HW, WALLPAPER_NAMES, WALLPAPERS } from "../../lib/osData";
import type { OSState } from "../../lib/types";

interface SettingsAppProps {
  state: OSState;
  openWindowIds: string[];
  onUpdateState: (patch: Partial<OSState>) => void;
  onRestart: () => void;
  onResetOS: () => void;
}

const PAGES = [
  "Sistema",
  "Personalização",
  "Barra de tarefas",
  "Conta",
  "Sobre",
] as const;

type PageName = (typeof PAGES)[number];

export const SettingsApp: React.FC<SettingsAppProps> = ({
  state,
  openWindowIds,
  onUpdateState,
  onRestart,
  onResetOS,
}) => {
  const [page, setPage] = useState<PageName>("Sistema");
  const [confirmReset, setConfirmReset] = useState(false);

  const used = diskUsedGb(state);

  const card = (title: string, control: React.ReactNode, desc = "") => (
    <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--soft)]">
      <div className="min-w-0">
        <div className="text-sm font-medium">{title}</div>
        {desc && (
          <small className="block text-xs text-[var(--ink-muted)] mt-0.5">
            {desc}
          </small>
        )}
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );

  const toggle = (
    key: "noanim" | "sec" | "dark" | "pins",
    title: string,
    desc = ""
  ) =>
    card(
      title,
      <input
        type="checkbox"
        className="arco-sw"
        aria-label={title}
        checked={Boolean(state[key])}
        onChange={(e) => onUpdateState({ [key]: e.target.checked })}
      />,
      desc
    );

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row gap-3 p-3 bg-[var(--win)] text-[var(--ink)] overflow-hidden">
      <nav className="flex sm:flex-col gap-1 sm:w-[155px] shrink-0 overflow-x-auto pb-1 sm:pb-0">
        {PAGES.map((p) => {
          const active = p === page;
          return (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPage(p);
                setConfirmReset(false);
              }}
              className={[
                "text-left px-3 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition cursor-pointer",
                active
                  ? "bg-[var(--soft)] text-[var(--ink)] shadow-[inset_3px_0_var(--acc)]"
                  : "hover:bg-[var(--soft)]/60 text-[var(--ink-muted)]",
              ].join(" ")}
            >
              {p}
            </button>
          );
        })}
      </nav>

      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-1">
        <h3 className="text-lg font-bold mb-1">{page}</h3>

        {page === "Sistema" && (
          <>
            {card(
              "Armazenamento",
              <span className="text-sm font-semibold tabular-nums">
                {HW.disco} GB
              </span>,
              `${gb(used)} usados · ${gb(HW.disco - used)} livres`
            )}
            {card(
              "Memória RAM",
              <span className="text-sm font-semibold tabular-nums">
                {HW.ram} GB {HW.tipo}
              </span>,
              `${gb(ramUsedGb(openWindowIds))} em uso`
            )}
            {toggle("noanim", "Desligar animações", "Deixa o sistema mais leve")}
            {toggle("sec", "Segundos no relógio")}
            {card(
              "Reiniciar",
              <button
                type="button"
                onClick={onRestart}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--win)] hover:brightness-95 text-xs font-medium cursor-pointer border border-[var(--border)]"
              >
                Reiniciar
              </button>
            )}
            {card(
              "Restaurar o ArcoOS",
              <button
                type="button"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    return;
                  }
                  setConfirmReset(false);
                  onResetOS();
                }}
                className={[
                  "px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer border",
                  confirmReset
                    ? "bg-rose-600 text-white border-rose-600"
                    : "bg-[var(--win)] hover:brightness-95 border-[var(--border)]",
                ].join(" ")}
              >
                {confirmReset ? "Confirmar?" : "Restaurar"}
              </button>,
              "Apaga arquivos e ajustes"
            )}
          </>
        )}

        {page === "Personalização" && (
          <>
            <b className="text-sm mt-1">Papel de parede</b>
            <div className="flex flex-wrap gap-2">
              {WALLPAPER_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={name}
                  onClick={() => onUpdateState({ wall: name, liveWallpaper: null })}
                  style={{ background: WALLPAPERS[name] }}
                  className={[
                    "w-[88px] h-[56px] rounded-lg cursor-pointer transition hover:scale-105",
                    state.wall === name && !state.liveWallpaper
                      ? "outline-[3px] outline-[var(--acc)] outline-offset-2"
                      : "border border-[var(--border)]",
                  ].join(" ")}
                />
              ))}
            </div>

            <b className="text-sm mt-2">Cor de destaque</b>
            <div className="flex flex-wrap gap-2.5">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={c.name}
                  title={c.name}
                  onClick={() => onUpdateState({ acc: c.hex })}
                  style={{ background: c.hex }}
                  className={[
                    "w-8 h-8 rounded-full cursor-pointer transition hover:scale-110",
                    (state.acc || "#4b50d6") === c.hex
                      ? "outline-[3px] outline-[var(--acc)] outline-offset-2"
                      : "",
                  ].join(" ")}
                />
              ))}
            </div>

            <div className="mt-2">{toggle("dark", "Tema escuro")}</div>
          </>
        )}

        {page === "Barra de tarefas" && (
          <>
            {toggle(
              "pins",
              "Aplicativos fixados",
              "Desligue para voltar ao normal"
            )}
          </>
        )}

        {page === "Conta" && (
          <>
            {card(
              "Nome",
              <input
                value={state.user}
                aria-label="Nome"
                onChange={(e) =>
                  onUpdateState({ user: e.target.value })
                }
                onBlur={(e) => {
                  if (!e.target.value.trim()) {
                    onUpdateState({ user: "Usuário" });
                  }
                }}
                className="w-[160px] px-3 py-1.5 rounded-lg bg-[var(--win)] border border-[var(--border)] text-sm"
              />
            )}
            {card(
              "E-mail",
              <small className="text-xs font-mono-os">{state.email}</small>,
              "Só existe no ArcoOS"
            )}
          </>
        )}

        {page === "Sobre" && (
          <>
            {card("ArcoOS", <span className="text-sm font-medium">Versão 2.0</span>)}
            {card(
              "Memória RAM",
              <span className="text-sm font-medium tabular-nums">
                {HW.ram} GB {HW.tipo}
              </span>
            )}
            {card(
              "Armazenamento",
              <span className="text-sm font-medium tabular-nums">
                {HW.disco} GB
              </span>
            )}
            {card(
              "Tela",
              <span className="text-sm font-medium tabular-nums">
                {window.innerWidth} × {window.innerHeight}
              </span>
            )}
            {card(
              "Idioma",
              <span className="text-sm font-medium">Português (Brasil)</span>
            )}
            {card(
              "HTML completo",
              typeof window !== "undefined" &&
                window.location.protocol === "file:" ? (
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  Arquivo único ativo
                </span>
              ) : (
                <a
                  href="/api/download-html"
                  download="arco-os.html"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--acc)] text-white hover:brightness-110 text-xs font-semibold cursor-pointer no-underline transition"
                >
                  Baixar arco-os.html
                </a>
              ),
              "Arquivo único independente (.html)"
            )}
          </>
        )}
      </div>
    </div>
  );
};
