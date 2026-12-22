import React, { useRef, useState } from "react";
import { ArrowLeft, LayoutGrid, List, Search, Upload } from "lucide-react";
import { getExtension, hasOwn, isValidFileName, uniqueFileName } from "../../lib/fs";
import { diskUsedGb, fileSizeBytes, fmtBytes, gb, isImageData } from "../../lib/math";
import { HW } from "../../lib/osData";
import type { OSState } from "../../lib/types";
import { AppIcon } from "../Icons";

interface ExplorerAppProps {
  state: OSState;
  onUpdateFiles: (updater: (files: OSState["files"]) => OSState["files"]) => void;
  onOpenFile: (dir: string, name: string) => void;
  onCloseFileEditor: (dir: string | null, name: string) => void;
}

type SortKey = "nome" | "pasta" | "tipo" | "tamanho";

export const ExplorerApp: React.FC<ExplorerAppProps> = ({
  state,
  onUpdateFiles,
  onOpenFile,
  onCloseFileEditor,
}) => {
  const [dir, setDir] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [sel, setSel] = useState<[string | null, string] | null>(null);
  const [view, setView] = useState<"lista" | "grade">("lista");
  const [sort, setSort] = useState<SortKey>("nome");
  const [asc, setAsc] = useState(true);
  const [query, setQuery] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [msg, setMsg] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [clip, setClip] = useState<[string, string] | null>(null);
  const pickRef = useRef<HTMLInputElement>(null);

  const safeDir = dir && hasOwn(state.files, dir) ? dir : null;
  const s = query.toLowerCase();
  const flat = Boolean(s || showAll);

  const go = (nextDir: string | null, all = false) => {
    setDir(nextDir);
    setShowAll(all);
    setSel(null);
    setQuery("");
    setNameInput("");
    setMsg("");
    setConfirmDel(false);
  };

  const rawItems: Array<[string | null, string]> = flat
    ? Object.entries(state.files).flatMap(([d, folder]) =>
        Object.keys(folder)
          .filter(
            (n) =>
              !s ||
              n.toLowerCase().includes(s) ||
              (!isImageData(folder[n]) && folder[n].toLowerCase().includes(s))
          )
          .map((n): [string | null, string] => [d, n])
      )
    : safeDir
      ? Object.keys(state.files[safeDir]).map((n): [string | null, string] => [safeDir, n])
      : Object.keys(state.files).map((d): [string | null, string] => [null, d]);

  const rows = rawItems
    .map(([d, n]) => {
      if (!d) {
        const vals = Object.values(state.files[n] ?? {});
        return {
          x: [d, n] as [string | null, string],
          n,
          pasta: "—",
          tipo: "Pasta",
          b: vals.reduce((acc, v) => acc + fileSizeBytes(v), 0),
          itens: vals.length,
          t: "",
        };
      }
      const content = state.files[d]?.[n] ?? "";
      return {
        x: [d, n] as [string | null, string],
        n,
        pasta: d,
        tipo: getExtension(n),
        b: fileSizeBytes(content),
        itens: 0,
        t: content,
      };
    })
    .sort((a, b) => {
      const ka = sort === "nome" ? a.n.toLowerCase() : sort === "pasta" ? a.pasta : sort === "tipo" ? a.tipo : a.b;
      const kb = sort === "nome" ? b.n.toLowerCase() : sort === "pasta" ? b.pasta : sort === "tipo" ? b.tipo : b.b;
      const cmp = ka < kb ? -1 : ka > kb ? 1 : a.n.localeCompare(b.n);
      return cmp * (asc ? 1 : -1);
    });

  const same = (a: [string | null, string] | null, b: [string | null, string]) =>
    Boolean(a && a[0] === b[0] && a[1] === b[1]);

  const allFiles = Object.entries(state.files)
    .flatMap(([d, folder]) =>
      Object.keys(folder).map((n) => ({ d, n, b: fileSizeBytes(folder[n]) }))
    )
    .sort((a, b) => b.b - a.b);

  const totalBytes = allFiles.reduce((acc, x) => acc + x.b, 0);
  const viewBytes = rows.reduce((acc, x) => acc + x.b, 0);

  const selectedMeta = sel
    ? rows.find((r) => same(sel, r.x)) ?? null
    : null;

  const abrir = (it: [string | null, string]) => {
    if (it[0]) onOpenFile(it[0], it[1]);
    else go(it[1]);
  };

  const handleSort = (key: SortKey) => {
    if (sort === key) setAsc((a) => !a);
    else {
      setSort(key);
      setAsc(true);
    }
  };

  const requireSel = (fn: (d: string | null, n: string) => void) => {
    if (!selectedMeta) {
      setMsg("Selecione um item primeiro.");
      return;
    }
    fn(selectedMeta.x[0], selectedMeta.x[1]);
  };

  const handleRename = () =>
    requireSel((d, n) => {
      const v = nameInput.trim();
      const box = d ? state.files[d] : state.files;
      if (!isValidFileName(v) || hasOwn(box, v)) {
        setMsg("Digite um nome diferente, sem barras.");
        return;
      }
      onCloseFileEditor(d, n);
      onUpdateFiles((files) => {
        if (!d) {
          const next = { ...files };
          next[v] = next[n];
          delete next[n];
          return next;
        }
        const folder = { ...files[d] };
        folder[v] = folder[n];
        delete folder[n];
        return { ...files, [d]: folder };
      });
      setSel(null);
      setNameInput("");
      setMsg("");
    });

  const handleCopy = () =>
    requireSel((d, n) => {
      if (!d) {
        setMsg("Copie arquivos, não pastas.");
        return;
      }
      setClip([n, state.files[d][n]]);
      setMsg(`${n} copiado.`);
    });

  const handlePaste = () => {
    if (!clip || !safeDir) {
      setMsg("Copie um arquivo e abra uma pasta.");
      return;
    }
    const targetName = uniqueFileName(state.files[safeDir], clip[0]);
    onUpdateFiles((files) => ({
      ...files,
      [safeDir]: { ...files[safeDir], [targetName]: clip[1] },
    }));
    setMsg("");
  };

  const handleDelete = () =>
    requireSel((d, n) => {
      if (!confirmDel) {
        setConfirmDel(true);
        return;
      }
      onCloseFileEditor(d, n);
      onUpdateFiles((files) => {
        if (!d) {
          const next = { ...files };
          delete next[n];
          return next;
        }
        const folder = { ...files[d] };
        delete folder[n];
        return { ...files, [d]: folder };
      });
      setSel(null);
      setNameInput("");
      setConfirmDel(false);
      setMsg("");
    });

  const handleCreate = () => {
    const v = nameInput.trim();
    const box = safeDir ? state.files[safeDir] : state.files;
    if (!isValidFileName(v) || hasOwn(box, v)) {
      setMsg("Digite um nome novo, sem barras.");
      return;
    }
    onUpdateFiles((files) =>
      safeDir
        ? { ...files, [safeDir]: { ...files[safeDir], [v]: "" } }
        : { ...files, [v]: {} }
    );
    setNameInput("");
    setMsg("");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetDir = safeDir || "Importados";
    let skipped = 0;
    const toAdd: Array<[string, string]> = [];
    for (const f of Array.from(e.target.files ?? [])) {
      const isImg = /^image\/(png|jpeg|gif|webp)$/.test(f.type);
      if (
        f.size > 300000 ||
        !(isImg || /\.(txt|md|csv|json|html|css|js|log)$/i.test(f.name))
      ) {
        skipped++;
        continue;
      }
      const content = isImg
        ? await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(f);
          })
        : await f.text();
      toAdd.push([f.name, content]);
    }
    e.target.value = "";
    if (toAdd.length > 0) {
      onUpdateFiles((files) => {
        const folder = { ...(files[targetDir] ?? {}) };
        for (const [name, content] of toAdd) {
          const finalName = uniqueFileName(folder, name);
          folder[finalName] = content;
        }
        return { ...files, [targetDir]: folder };
      });
    }
    if (skipped > 0) {
      setMsg(`${skipped} não importado(s): só textos e imagens de até 300 KB.`);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 p-2.5 bg-[var(--win)] text-[var(--ink)] overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
        <button
          type="button"
          onClick={() => go(null)}
          aria-label="Voltar ao início"
          className="p-2 rounded-lg bg-[var(--soft)] hover:brightness-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 min-w-0 flex items-center flex-wrap gap-1 px-3 py-1.5 rounded-lg bg-[var(--soft)] text-[13px]">
          <button
            type="button"
            onClick={() => go(null)}
            className="hover:underline font-medium cursor-pointer"
          >
            Este Computador
          </button>
          <span className="opacity-50">›</span>
          <span>C:</span>
          {safeDir && !flat && (
            <>
              <span className="opacity-50">›</span>
              <button
                type="button"
                onClick={() => go(safeDir)}
                className="hover:underline font-medium cursor-pointer"
              >
                {safeDir}
              </button>
            </>
          )}
          {s && (
            <>
              <span className="opacity-50">›</span>
              <span>Pesquisa</span>
            </>
          )}
          {!s && showAll && (
            <>
              <span className="opacity-50">›</span>
              <span>Todos os arquivos</span>
            </>
          )}
        </div>
        <label className="relative flex items-center shrink-0 w-full sm:w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 text-[var(--ink-muted)] pointer-events-none" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSel(null);
            }}
            placeholder="Pesquisar em tudo"
            aria-label="Pesquisar"
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[var(--soft)] text-[13px]"
          />
        </label>
      </div>

      {/* Main Split */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-2.5 overflow-hidden">
        {/* Sidebar */}
        <nav className="flex md:flex-col gap-1 md:w-[155px] shrink-0 overflow-auto">
          {[
            { label: "Início", on: !safeDir && !flat, icon: "pasta" as const, click: () => go(null) },
            { label: `Todos (${allFiles.length})`, on: showAll && !s, icon: "nota" as const, click: () => go(null, true) },
            ...Object.keys(state.files).map((d) => ({
              label: `${d} (${Object.keys(state.files[d]).length})`,
              on: safeDir === d && !flat,
              icon: "pasta" as const,
              click: () => go(d),
            })),
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.click}
              className={[
                "flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] text-left whitespace-nowrap md:whitespace-normal shrink-0 cursor-pointer",
                item.on
                  ? "bg-[var(--soft)] font-semibold shadow-[inset_3px_0_var(--acc)]"
                  : "hover:bg-[var(--soft)]/60",
              ].join(" ")}
            >
              <AppIcon icon={item.icon} className="w-5 h-5" />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Center List */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {[
              { label: "Abrir", onClick: () => requireSel((d, n) => abrir([d, n])) },
              { label: "Renomear", onClick: handleRename },
              { label: "Copiar", onClick: handleCopy },
              { label: "Colar", onClick: handlePaste },
              { label: confirmDel ? "Confirmar?" : "Excluir", onClick: handleDelete, danger: confirmDel },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.onClick}
                className={[
                  "px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition",
                  btn.danger
                    ? "bg-rose-600 text-white"
                    : "bg-[var(--soft)] hover:brightness-95",
                ].join(" ")}
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setView((v) => (v === "lista" ? "grade" : "lista"))}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
            >
              {view === "lista" ? (
                <>
                  <LayoutGrid className="w-3.5 h-3.5" /> Grade
                </>
              ) : (
                <>
                  <List className="w-3.5 h-3.5" /> Lista
                </>
              )}
            </button>
          </div>

          <div className="flex-1 min-h-[120px] overflow-auto rounded-xl bg-[var(--soft)]">
            {view === "lista" ? (
              <div className="flex flex-col">
                <div className="sticky top-0 z-10 grid grid-cols-[minmax(120px,3fr)_1.2fr_0.8fr_0.9fr] gap-2 px-3 py-1.5 bg-[var(--win)] border-b border-[var(--border)] text-xs font-semibold">
                  {(
                    [
                      ["nome", "Nome"],
                      ["pasta", "Pasta"],
                      ["tipo", "Tipo"],
                      ["tamanho", "Tamanho"],
                    ] as Array<[SortKey, string]>
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleSort(k)}
                      className="text-left cursor-pointer hover:text-[var(--acc)]"
                    >
                      {label}
                      {sort === k ? (asc ? " ▲" : " ▼") : ""}
                    </button>
                  ))}
                </div>
                {rows.map((r) => {
                  const isSelected = same(sel, r.x);
                  return (
                    <button
                      key={`${r.x[0] ?? "root"}/${r.x[1]}`}
                      type="button"
                      onClick={() => {
                        if (isSelected) return abrir(r.x);
                        setSel(r.x);
                        setNameInput(r.n);
                        setConfirmDel(false);
                      }}
                      className={[
                        "grid grid-cols-[minmax(120px,3fr)_1.2fr_0.8fr_0.9fr] gap-2 items-center px-3 py-2 text-left text-[13px] cursor-pointer transition",
                        isSelected
                          ? "bg-[var(--acc)] text-white"
                          : "hover:bg-black/5 dark:hover:bg-white/5",
                      ].join(" ")}
                    >
                      <span className="flex items-center gap-2 min-w-0 truncate">
                        <AppIcon icon={r.x[0] ? "nota" : "pasta"} className="w-[22px] h-[22px]" />
                        <span className="truncate">{r.n}</span>
                      </span>
                      <span className="truncate opacity-80">{r.pasta}</span>
                      <span className="truncate opacity-80">{r.tipo}</span>
                      <span className="truncate tabular-nums opacity-80">
                        {r.x[0] ? fmtBytes(r.b) : `${r.itens} itens`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 p-2.5 content-start">
                {rows.map((r) => {
                  const isSelected = same(sel, r.x);
                  return (
                    <button
                      key={`${r.x[0] ?? "root"}/${r.x[1]}`}
                      type="button"
                      onClick={() => {
                        if (isSelected) return abrir(r.x);
                        setSel(r.x);
                        setNameInput(r.n);
                        setConfirmDel(false);
                      }}
                      className={[
                        "w-[92px] flex flex-col items-center gap-1 p-2 rounded-xl text-xs cursor-pointer transition",
                        isSelected
                          ? "bg-[var(--acc)] text-white"
                          : "hover:bg-black/5 dark:hover:bg-white/5",
                      ].join(" ")}
                    >
                      <AppIcon icon={r.x[0] ? "nota" : "pasta"} className="w-10 h-10" />
                      <span className="break-words text-center leading-tight line-clamp-2">
                        {r.n}
                      </span>
                      <small className="opacity-75 text-[10px]">
                        {r.x[0] ? fmtBytes(r.b) : `${r.itens} itens`}
                      </small>
                    </button>
                  );
                })}
              </div>
            )}
            {rows.length === 0 && (
              <p className="text-center text-sm text-[var(--ink-muted)] py-8">
                {s ? "Nada encontrado." : "Pasta vazia."}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Nome (novo ou renomear)"
              aria-label="Nome"
              className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg bg-[var(--soft)] text-[13px]"
            />
            <button
              type="button"
              onClick={handleCreate}
              className="px-3 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
            >
              {safeDir ? "Novo arquivo" : "Nova pasta"}
            </button>
            <button
              type="button"
              onClick={() => pickRef.current?.click()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Importar do PC
            </button>
            <input
              ref={pickRef}
              type="file"
              multiple
              hidden
              onChange={handleImport}
            />
          </div>
          {msg && <small className="text-xs text-[var(--acc)]">{msg}</small>}
          <small className="text-[11px] text-[var(--ink-muted)] tabular-nums">
            {rows.length} itens{sel ? " · 1 selecionado" : ""} · {fmtBytes(viewBytes)}
          </small>
        </div>

        {/* Details Panel */}
        <aside className="hidden md:flex flex-col gap-2 w-[210px] shrink-0 overflow-auto p-3 rounded-xl bg-[var(--soft)] text-xs">
          {selectedMeta ? (
            <>
              <AppIcon
                icon={selectedMeta.x[0] ? "nota" : "pasta"}
                className="w-12 h-12"
              />
              <b className="text-sm break-words">{selectedMeta.n}</b>
              <div>
                <small className="block text-[var(--ink-muted)]">Tipo</small>
                <span>
                  {selectedMeta.x[0]
                    ? `${isImageData(selectedMeta.t) ? "Imagem " : "Texto "}${selectedMeta.tipo}`
                    : "Pasta"}
                </span>
              </div>
              <div>
                <small className="block text-[var(--ink-muted)]">Local</small>
                <span>C:{selectedMeta.x[0] ? ` › ${selectedMeta.x[0]}` : ""}</span>
              </div>
              <div>
                <small className="block text-[var(--ink-muted)]">Tamanho</small>
                <span className="tabular-nums">
                  {fmtBytes(selectedMeta.b)} ({selectedMeta.b} bytes)
                </span>
              </div>
              {selectedMeta.x[0] && isImageData(selectedMeta.t) && (
                <img
                  src={selectedMeta.t}
                  alt={selectedMeta.n}
                  className="max-w-full rounded-lg"
                />
              )}
              {selectedMeta.x[0] && !isImageData(selectedMeta.t) && (
                <>
                  <div>
                    <small className="block text-[var(--ink-muted)]">Prévia</small>
                    <pre className="mt-1 whitespace-pre-wrap break-words bg-[var(--win)] p-2 rounded-lg max-h-[140px] overflow-auto text-[11px]">
                      {selectedMeta.t
                        ? selectedMeta.t.slice(0, 700)
                        : "(vazio)"}
                    </pre>
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={() => abrir(selectedMeta.x)}
                className="mt-auto px-3 py-1.5 rounded-lg bg-[var(--win)] hover:brightness-95 font-medium cursor-pointer"
              >
                {selectedMeta.x[0] ? "Abrir arquivo" : "Abrir pasta"}
              </button>
            </>
          ) : (
            <>
              <b className="text-sm">
                {flat
                  ? s
                    ? "Resultado da pesquisa"
                    : "Todos os arquivos"
                  : safeDir || "Este Computador"}
              </b>
              <div>
                <small className="block text-[var(--ink-muted)]">Itens aqui</small>
                <span className="tabular-nums">{rows.length}</span>
              </div>
              <div>
                <small className="block text-[var(--ink-muted)]">
                  Total em arquivos
                </small>
                <span className="tabular-nums">{fmtBytes(totalBytes)}</span>
              </div>
              <div>
                <small className="block text-[var(--ink-muted)]">Disco C:</small>
                <span className="tabular-nums">
                  {gb(HW.disco - diskUsedGb(state))} livres de {HW.disco} GB
                </span>
              </div>
              <small className="text-[var(--ink-muted)] mt-1">
                Maiores arquivos
              </small>
              <div className="flex flex-col gap-1">
                {allFiles.slice(0, 5).map((f) => (
                  <button
                    key={`${f.d}/${f.n}`}
                    type="button"
                    onClick={() => {
                      setDir(f.d);
                      setShowAll(false);
                      setQuery("");
                      setSel([f.d, f.n]);
                      setNameInput(f.n);
                    }}
                    className="text-left px-2 py-1.5 rounded-lg bg-[var(--win)] hover:brightness-95 text-[11px] break-words cursor-pointer"
                  >
                    {f.d} / {f.n} — {fmtBytes(f.b)}
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
