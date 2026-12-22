import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, HardDrive, ShieldCheck } from "lucide-react";
import { HW, SUN_MB } from "../../lib/osData";
import { diskUsedGb, gb } from "../../lib/math";
import type { OSState } from "../../lib/types";
import { SunsetMascot } from "../Icons";

interface SunsetInstallerAppProps {
  state: OSState;
  onCompleteInstall: () => void;
  onOpenSunset: () => void;
  onClose: () => void;
}

const PHASES = [
  { at: 0, label: "Verificando pacote Sunset-Setup-2.0.exe..." },
  { at: 20, label: "Extraindo arquivos do assistente..." },
  { at: 55, label: "Instalando Sunset no ArcoOS..." },
  { at: 85, label: "Criando atalhos na área de trabalho..." },
  { at: 100, label: "Instalação concluída!" },
];

export const SunsetInstallerApp: React.FC<SunsetInstallerAppProps> = ({
  state,
  onCompleteInstall,
  onOpenSunset,
  onClose,
}) => {
  const alreadyInstalled = state.inst.includes("sunset");
  const [step, setStep] = useState<"welcome" | "installing" | "done">(
    alreadyInstalled ? "done" : "welcome"
  );
  const [progress, setProgress] = useState(alreadyInstalled ? 100 : 0);

  const freeGb = Math.max(0, HW.disco - diskUsedGb(state));
  const neededGb = SUN_MB / 1024;
  const hasSpace = freeGb >= neededGb || alreadyInstalled;

  const completedRef = useRef(alreadyInstalled);
  const onCompleteInstallRef = useRef(onCompleteInstall);
  onCompleteInstallRef.current = onCompleteInstall;

  useEffect(() => {
    if (step !== "installing") return;
    const iv = window.setInterval(() => {
      setProgress((prev) => Math.min(100, prev + 3.5));
    }, 85);
    return () => clearInterval(iv);
  }, [step]);

  useEffect(() => {
    if (step === "installing" && progress >= 100) {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteInstallRef.current();
      }
      const t = window.setTimeout(() => setStep("done"), 250);
      return () => clearTimeout(t);
    }
  }, [step, progress]);

  const currentPhase =
    [...PHASES].reverse().find((p) => progress >= p.at)?.label ?? PHASES[0].label;

  return (
    <div className="flex-1 flex flex-col bg-[var(--win)] text-[var(--ink)] overflow-hidden">
      {/* Top Banner */}
      <div className="flex items-center gap-3.5 px-5 py-4 bg-gradient-to-r from-[#2d2d31] to-[#4a3529] text-white shrink-0">
        <SunsetMascot size="sm" />
        <div className="min-w-0">
          <h2 className="text-base font-bold leading-tight">
            Instalador do Sunset
          </h2>
          <p className="text-xs text-[#ffb066] m-0">
            Sunset-Setup-2.0.exe · Assistente IA para ArcoOS
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 flex flex-col justify-between gap-4 overflow-y-auto">
        {step === "welcome" && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[var(--ink)]">
              Este assistente vai instalar o <strong>Sunset 2.0</strong> no seu
              computador ArcoOS sem precisar usar o Prompt de Comando.
            </p>
            <div className="rounded-xl bg-[var(--soft)] p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                  <HardDrive className="w-3.5 h-3.5" />
                  Espaço necessário
                </span>
                <span className="font-semibold tabular-nums">{gb(neededGb)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">
                  Espaço disponível (C:)
                </span>
                <span
                  className={`font-semibold tabular-nums ${
                    hasSpace ? "" : "text-rose-500"
                  }`}
                >
                  {gb(freeGb)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                <span className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Origem verificada
                </span>
                <span className="font-medium">sunset.com</span>
              </div>
            </div>
            {!hasSpace && (
              <p className="text-xs text-rose-500 font-medium">
                Sem espaço suficiente no disco para concluir a instalação.
              </p>
            )}
          </div>
        )}

        {step === "installing" && (
          <div className="my-auto space-y-3">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>{currentPhase}</span>
              <span className="tabular-nums font-mono-os">
                {Math.round(progress)}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[var(--soft)] overflow-hidden">
              <div
                className="h-full bg-[#ff7a1a] transition-all duration-100 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              Aguarde enquanto os componentes do Sunset são configurados no ArcoOS.
            </p>
          </div>
        )}

        {step === "done" && (
          <div className="my-auto flex flex-col items-center text-center gap-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500" />
            <div>
              <h3 className="text-lg font-bold">
                Sunset instalado com sucesso!
              </h3>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                O ícone do Sunset já está disponível na Área de Trabalho e no Menu
                Iniciar.
              </p>
            </div>
          </div>
        )}

        {/* Footer buttons */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border)] shrink-0">
          {step === "welcome" && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!hasSpace}
                onClick={() => setStep("installing")}
                className="px-5 py-2 rounded-lg bg-[#ff7a1a] hover:brightness-110 disabled:opacity-50 text-[#1f1f22] text-xs font-bold cursor-pointer"
              >
                Instalar agora
              </button>
            </>
          )}
          {step === "installing" && (
            <button
              type="button"
              disabled
              className="px-4 py-2 rounded-lg bg-[var(--soft)] text-xs font-medium opacity-60 cursor-not-allowed"
            >
              Instalando...
            </button>
          )}
          {step === "done" && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
              >
                Concluir
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenSunset();
                  onClose();
                }}
                className="px-5 py-2 rounded-lg bg-[#ff7a1a] hover:brightness-110 text-[#1f1f22] text-xs font-bold cursor-pointer"
              >
                Abrir o Sunset
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
