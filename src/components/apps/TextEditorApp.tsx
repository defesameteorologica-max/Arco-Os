import React from "react";
import { hasOwn } from "../../lib/fs";
import { isImageData } from "../../lib/math";
import type { OSState } from "../../lib/types";

interface TextEditorAppProps {
  dir: string;
  name: string;
  state: OSState;
  onUpdateFiles: (updater: (files: OSState["files"]) => OSState["files"]) => void;
}

export const TextEditorApp: React.FC<TextEditorAppProps> = ({
  dir,
  name,
  state,
  onUpdateFiles,
}) => {
  const exists = hasOwn(state.files, dir) && hasOwn(state.files[dir], name);
  const content = exists ? state.files[dir][name] : "";

  if (isImageData(content)) {
    return (
      <div className="flex-1 overflow-auto p-3 flex items-center justify-center bg-[var(--soft)]">
        <img
          src={content}
          alt={name}
          className="max-w-full max-h-full rounded-lg shadow"
        />
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2 p-2.5 bg-[var(--win)] text-[var(--ink)]">
      <textarea
        value={content}
        aria-label="Texto"
        onChange={(e) => {
          const val = e.target.value;
          if (!exists) return;
          onUpdateFiles((files) => ({
            ...files,
            [dir]: { ...(files[dir] ?? {}), [name]: val },
          }));
        }}
        className="flex-1 min-h-[80px] resize-none rounded-xl bg-[var(--soft)] p-3 outline-none font-mono-os text-[13px] leading-relaxed"
      />
      <small className="text-[11px] text-[var(--ink-muted)]">
        {exists
          ? "Salva automaticamente"
          : "Arquivo excluído: nada será salvo"}
      </small>
    </div>
  );
};
