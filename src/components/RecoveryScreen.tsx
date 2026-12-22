import React, { useEffect, useRef, useState } from "react";
import { RECOVERY_FILES } from "../lib/osData";
import { isRestoreSystem32Command } from "../lib/terminal";

interface RecoveryScreenProps {
  animateDelete: boolean;
  onRecovered: () => void;
}

export const RecoveryScreen: React.FC<RecoveryScreenProps> = ({
  animateDelete,
  onRecovered,
}) => {
  const [lines, setLines] = useState<string[]>([]);
  const [showInput, setShowInput] = useState(false);
  const [cmd, setCmd] = useState("");
  const [restoring, setRestoring] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: containerRef.current.scrollHeight });
  }, [lines, showInput]);

  useEffect(() => {
    const timers: number[] = [];
    const showNotice = () => {
      setLines((prev) => [
        ...prev,
        "",
        "*** ERRO CRÍTICO: C:\\system32 foi apagada ***",
        "O ArcoOS não consegue iniciar.",
        "",
        "Para recuperar o computador, digite:",
        "",
        "    ren /2/1 system/32",
        "",
      ]);
      setShowInput(true);
      timers.push(window.setTimeout(() => inputRef.current?.focus(), 40));
    };

    if (animateDelete) {
      RECOVERY_FILES.forEach((f, idx) => {
        timers.push(
          window.setTimeout(() => {
            setLines((prev) => [...prev, `Apagando C:\\system32\\${f}`]);
          }, idx * 160)
        );
      });
      timers.push(window.setTimeout(showNotice, RECOVERY_FILES.length * 160 + 120));
    } else {
      showNotice();
    }

    return () => timers.forEach(clearTimeout);
  }, [animateDelete]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || restoring) return;
    const v = cmd.trim();
    setCmd("");
    setLines((prev) => [...prev, `RECUPERAÇÃO>${v}`]);

    if (isRestoreSystem32Command(v.replace(/^ren\s+/i, ""))) {
      setRestoring(true);
      setShowInput(false);
      RECOVERY_FILES.forEach((f, idx) => {
        window.setTimeout(() => {
          setLines((prev) => [...prev, `Restaurando C:\\system32\\${f} ... OK`]);
        }, idx * 170);
      });
      window.setTimeout(() => {
        setLines((prev) => [...prev, "", "Sistema recuperado! Reiniciando..."]);
      }, RECOVERY_FILES.length * 170 + 100);
      window.setTimeout(() => {
        onRecovered();
      }, RECOVERY_FILES.length * 170 + 1050);
    } else if (/^(cls|limpar)$/i.test(v)) {
      setLines([]);
    } else if (/^dir$/i.test(v)) {
      setLines((prev) => [
        ...prev,
        "Pasta C:\\",
        "<DIR> Documentos  (seus arquivos estão seguros)",
        "      system32    NÃO ENCONTRADA",
      ]);
    } else if (v) {
      setLines((prev) => [...prev, "Comando não reconhecido. Digite: ren /2/1 system/32"]);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={() => inputRef.current?.focus()}
      className="fixed inset-0 z-[10001] bg-black text-[#33ff66] overflow-auto p-5 font-mono-os text-[15px] leading-relaxed"
      style={{ textShadow: "0 0 6px rgba(51,255,102,0.52)" }}
    >
      <pre className="whitespace-pre-wrap break-words font-inherit m-0">
        {lines.join("\n")}
        {lines.length > 0 ? "\n" : ""}
      </pre>
      {showInput && (
        <div className="flex gap-1 items-center">
          <span className="shrink-0">RECUPERAÇÃO&gt;</span>
          <input
            ref={inputRef}
            autoFocus
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Comando de recuperação"
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="none"
            className="flex-1 min-w-0 bg-transparent text-[#33ff66] border-0 outline-none p-0 font-inherit"
          />
        </div>
      )}
    </div>
  );
};
