import React, { useMemo, useState } from "react";
import { hasOwn, isValidFileName, uniqueFileName } from "../../lib/fs";
import { isImageData } from "../../lib/math";
import type { OSState } from "../../lib/types";

interface NotesAppProps {
  state: OSState;
  onUpdateFiles: (updater: (files: OSState["files"]) => OSState["files"]) => void;
  onUpdatePins: (pins: string[]) => void;
  onCloseFileEditor: (dir: string, name: string) => void;
}

export const NotesApp: React.FC<NotesAppProps> = ({
  state,
  onUpdateFiles,
  onUpdatePins,
  onCloseFileEditor,
}) => {
  const docs = state.files.Documentos ?? {};
  const pinned = state.fix ?? [];
  const textKeys = useMemo(
    () => Object.keys(docs).filter((k) => !isImageData(docs[k] ?? "")),
    [docs]
  );

  const [cur, setCur] = useState<string | null>(
    textKeys.includes("notas.txt") ? "notas.txt" : textKeys[0] ?? null
  );
  const [query, setQuery] = useState("");
  const [titleDraft, setTitleDraft] = useState(
    (cur ?? "").replace(/\.txt$/i, "")
  );
  const [status, setStatus] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [fontSize, setFontSize] = useState(15);

  const activeKey = cur && hasOwn(docs, cur) ? cur : textKeys[0] ?? null;
  const activeText = activeKey ? docs[activeKey] ?? "" : "";

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return textKeys
      .filter((k) => `${k} ${docs[k] ?? ""}`.toLowerCase().includes(q))
      .sort((a, b) => {
        const pa = pinned.includes(a) ? 0 : 1;
        const pb = pinned.includes(b) ? 0 : 1;
        return pa - pb || a.localeCompare(b);
      });
  }, [textKeys, docs, query, pinned]);

  const selectNote = (k: string) => {
    setCur(k);
    setTitleDraft(k.replace(/\.txt$/i, ""));
    setConfirmDel(false);
    setStatus("");
  };

  const createNote = () => {
    const name = uniqueFileName(docs, "Nova nota", ".txt");
    onUpdateFiles((files) => ({
      ...files,
      Documentos: { ...(files.Documentos ?? {}), [name]: "" },
    }));
    setQuery("");
    selectNote(name);
  };

  const handleTextChange = (val: string) => {
    if (!activeKey) return;
    onUpdateFiles((files) => ({
      ...files,
      Documentos: { ...(files.Documentos ?? {}), [activeKey]: val },
    }));
    setStatus(` · Salvo às ${new Date().toLocaleTimeString("pt-BR")}`);
  };

  const handleRename = () => {
    if (!activeKey) return;
    const v = titleDraft.trim();
    const ext = (/\.[a-z0-9]+$/i.exec(activeKey) || [".txt"])[0];
    const nextName = /\.(txt|md)$/i.test(v) ? v : v + ext;
    if (nextName === activeKey) return;
    if (!isValidFileName(v) || hasOwn(docs, nextName)) {
      setTitleDraft(activeKey.replace(/\.txt$/i, ""));
      setStatus(" · Use um título novo, sem barras.");
      return;
    }
    onCloseFileEditor("Documentos", activeKey);
    onUpdateFiles((files) => {
      const d = { ...(files.Documentos ?? {}) };
      d[nextName] = d[activeKey];
      delete d[activeKey];
      return { ...files, Documentos: d };
    });
    if (pinned.includes(activeKey)) {
      onUpdatePins(pinned.map((x) => (x === activeKey ? nextName : x)));
    }
    selectNote(nextName);
  };

  const handlePin = () => {
    if (!activeKey) return;
    onUpdatePins(
      pinned.includes(activeKey)
        ? pinned.filter((x) => x !== activeKey)
        : [...pinned, activeKey]
    );
  };

  const handleDownload = () => {
    if (!activeKey) return;
    const url = URL.createObjectURL(new Blob([activeText], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = activeKey;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDelete = () => {
    if (!activeKey) return;
    if (!confirmDel) {
      setConfirmDel(true);
      return;
    }
    onCloseFileEditor("Documentos", activeKey);
    onUpdateFiles((files) => {
      const d = { ...(files.Documentos ?? {}) };
      delete d[activeKey];
      return { ...files, Documentos: d };
    });
    onUpdatePins(pinned.filter((x) => x !== activeKey));
    setConfirmDel(false);
    setCur(null);
  };

  const words = activeText.trim() ? activeText.trim().split(/\s+/).length : 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row gap-2.5 p-2.5 bg-[var(--win)] text-[var(--ink)] overflow-hidden">
      <div className="sm:w-[210px] shrink-0 flex flex-col gap-2 min-h-0">
        <button
          type="button"
          onClick={createNote}
          className="px-3 py-2 rounded-lg bg-[var(--acc)] text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
        >
          + Nova nota
        </button>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pesquisar notas"
          aria-label="Pesquisar notas"
          className="px-3 py-1.5 rounded-lg bg-[var(--soft)] text-[13px]"
        />
        <div className="flex-1 overflow-auto flex flex-col gap-1 max-h-[140px] sm:max-h-none">
          {filtered.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => selectNote(n)}
              className={[
                "text-left px-2.5 py-2 rounded-lg transition cursor-pointer shrink-0",
                n === activeKey
                  ? "bg-[var(--soft)] shadow-[inset_3px_0_var(--acc)]"
                  : "hover:bg-[var(--soft)]/60",
              ].join(" ")}
            >
              <b className="block text-[13px] truncate">
                {pinned.includes(n) ? "★ " : ""}
                {n.replace(/\.txt$/i, "")}
              </b>
              <small className="block text-[11px] text-[var(--ink-muted)] truncate">
                {(docs[n] ?? "").split("\n")[0].slice(0, 40) || "Nota vazia"}
              </small>
            </button>
          ))}
          {filtered.length === 0 && (
            <small className="text-xs text-[var(--ink-muted)] p-2">
              {query ? "Nada encontrado." : "Nenhuma nota."}
            </small>
          )}
        </div>
      </div>

      {activeKey ? (
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          <input
            value={activeKey === cur ? titleDraft : activeKey.replace(/\.txt$/i, "")}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => e.key === "Enter" && handleRename()}
            aria-label="Título da nota"
            placeholder="Título"
            className="px-3 py-2 rounded-lg bg-[var(--soft)] font-semibold text-sm"
          />
          <div className="flex flex-wrap gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePin}
              className="px-2.5 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
            >
              {pinned.includes(activeKey) ? "★ Fixada" : "★ Fixar"}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-2.5 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
            >
              Baixar .txt
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className={[
                "px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer",
                confirmDel
                  ? "bg-rose-600 text-white"
                  : "bg-[var(--soft)] hover:brightness-95",
              ].join(" ")}
            >
              {confirmDel ? "Confirmar?" : "Excluir"}
            </button>
            <div className="ml-auto flex gap-1">
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.max(12, f - 2))}
                className="px-2 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs cursor-pointer"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.min(26, f + 2))}
                className="px-2 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs cursor-pointer"
              >
                A+
              </button>
            </div>
          </div>
          <textarea
            value={activeText}
            onChange={(e) => handleTextChange(e.target.value)}
            aria-label="Texto da nota"
            placeholder="Comece a escrever..."
            style={{ fontSize: `${fontSize}px` }}
            className="flex-1 min-h-[140px] resize-none rounded-xl bg-[var(--soft)] p-3 outline-none leading-relaxed"
          />
          <small className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {words} palavra(s) · {activeText.length} caractere(s)
            {status}
          </small>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-sm text-[var(--ink-muted)]">
          Crie uma nota para começar.
        </div>
      )}
    </div>
  );
};
