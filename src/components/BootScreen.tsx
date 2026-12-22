import React, { useEffect, useState } from "react";
import { ArcoLogo } from "./Icons";

export type BootPhase = "booting" | "setup-name" | "setup-email" | "welcome" | "off" | "ready";

interface BootScreenProps {
  phase: BootPhase;
  initialName: string;
  onCompleteSetup: (name: string, email: string) => void;
  onBootFinished: () => void;
  onPowerOn: () => void;
}

const BOOT_STEPS = [
  "Carregando o núcleo",
  "Lendo configurações",
  "Montando arquivos",
  "Iniciando a área de trabalho",
];

export const BootScreen: React.FC<BootScreenProps> = ({
  phase,
  initialName,
  onCompleteSetup,
  onBootFinished,
  onPowerOn,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [internalPhase, setInternalPhase] = useState<BootPhase>(phase);
  const [nameInput, setNameInput] = useState(initialName);
  const [emailInput, setEmailInput] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setInternalPhase(phase);
    if (phase === "booting") {
      setStepIdx(0);
      setError("");
    }
    if (phase === "setup-name") {
      setNameInput(initialName);
      setError("");
    }
  }, [phase, initialName]);

  useEffect(() => {
    if (internalPhase !== "booting") return;
    if (stepIdx < BOOT_STEPS.length) {
      const t = window.setTimeout(() => setStepIdx((s) => s + 1), 750);
      return () => clearTimeout(t);
    }
    onBootFinished();
  }, [internalPhase, stepIdx, onBootFinished]);

  useEffect(() => {
    if (internalPhase !== "welcome") return;
    const t = window.setTimeout(() => {
      onCompleteSetup(nameInput.trim(), `${emailInput.trim().toLowerCase()}@arcoos.local`);
    }, 2200);
    return () => clearTimeout(t);
  }, [internalPhase, nameInput, emailInput, onCompleteSetup]);

  if (internalPhase === "ready") return null;

  const submitName = () => {
    const v = nameInput.trim();
    if (!v) {
      setError("Digite seu nome para continuar.");
      return;
    }
    setError("");
    setInternalPhase("setup-email");
  };

  const submitEmail = () => {
    const v = emailInput.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(v)) {
      setError("Use de 3 a 30 letras ou números, sem espaços nem acentos.");
      return;
    }
    setError("");
    setInternalPhase("welcome");
  };

  return (
    <div
      className="arco-boot fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-3.5 bg-black text-[#eef1fb] text-center p-5 overflow-hidden"
      role="dialog"
      aria-label="Inicialização do ArcoOS"
    >
      <div className="relative z-10 flex flex-col items-center gap-3.5 max-w-sm w-full">
        {internalPhase === "booting" && (
          <>
            <div className="text-[90px] leading-none">
              <ArcoLogo />
            </div>
            <h1 className="text-4xl font-semibold">ArcoOS</h1>
            <div className="arco-barra">
              <i />
            </div>
            <p className="text-sm text-white/80 min-h-[1.25rem]">
              {BOOT_STEPS[Math.min(stepIdx, BOOT_STEPS.length - 1)]}
            </p>
          </>
        )}

        {internalPhase === "setup-name" && (
          <>
            <h2 className="text-2xl font-semibold">Qual é o seu nome?</h2>
            <input
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitName()}
              placeholder="Seu nome"
              aria-label="Seu nome"
              className="w-[min(280px,100%)] rounded-lg bg-[#2b365a] text-[#eef1fb] placeholder:text-white/50 px-3.5 py-2.5 text-sm border border-white/10"
            />
            <button
              type="button"
              onClick={submitName}
              className="w-[min(280px,100%)] rounded-lg bg-[#4b50d6] hover:brightness-110 active:scale-[0.98] transition text-white font-medium px-4 py-2.5 cursor-pointer"
            >
              Avançar
            </button>
            {error && <small className="text-rose-300">{error}</small>}
          </>
        )}

        {internalPhase === "setup-email" && (
          <>
            <h2 className="text-2xl font-semibold">Crie seu e-mail</h2>
            <input
              autoFocus
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitEmail()}
              placeholder="seunome"
              aria-label="Nome do e-mail"
              autoCapitalize="none"
              className="w-[min(280px,100%)] rounded-lg bg-[#2b365a] text-[#eef1fb] placeholder:text-white/50 px-3.5 py-2.5 text-sm border border-white/10"
            />
            <small className="text-white/65">@arcoos.local (só existe dentro do ArcoOS)</small>
            <button
              type="button"
              onClick={submitEmail}
              className="w-[min(280px,100%)] rounded-lg bg-[#4b50d6] hover:brightness-110 active:scale-[0.98] transition text-white font-medium px-4 py-2.5 cursor-pointer"
            >
              Criar e-mail
            </button>
            {error && <small className="text-rose-300">{error}</small>}
          </>
        )}

        {internalPhase === "welcome" && (
          <>
            <h2 className="text-2xl font-semibold">Olá, {nameInput.trim()}</h2>
            <p className="text-sm text-white/75">Preparando sua área de trabalho</p>
            <div className="arco-barra">
              <i style={{ animationDuration: "2.2s" }} />
            </div>
          </>
        )}

        {internalPhase === "off" && (
          <>
            <p className="text-base text-white/80">ArcoOS desligado.</p>
            <button
              type="button"
              onClick={onPowerOn}
              className="w-[min(200px,100%)] rounded-lg bg-[#2b365a] hover:bg-[#384673] active:scale-[0.97] transition text-white font-medium px-4 py-2.5 cursor-pointer"
            >
              Ligar
            </button>
          </>
        )}
      </div>
    </div>
  );
};
