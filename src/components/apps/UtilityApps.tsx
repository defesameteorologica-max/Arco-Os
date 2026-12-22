import React, { useEffect, useRef, useState } from "react";
import { playBeep } from "../../lib/audio";
import { calcular, diskUsedGb, gb, memWinMb, ramUsedGb, rnd32 } from "../../lib/math";
import { HW } from "../../lib/osData";
import type { OSState, TodoItem } from "../../lib/types";

function formatCalcResult(value: number): string {
  if (!Number.isFinite(value)) return "Erro";
  const rounded = Number(value.toPrecision(12));
  if (Math.abs(rounded) >= 1e12 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-9)) {
    return rounded.toExponential(6).replace(".", ",");
  }
  return String(rounded).replace(".", ",");
}

export const CalcApp: React.FC = () => {
  const [expr, setExpr] = useState("");
  const [display, setDisplay] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [history, setHistory] = useState<Array<{ expr: string; res: string }>>([]);
  const [showHistory, setShowHistory] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const normalizeForEval = (raw: string) =>
    raw.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, ".");

  const clearAll = () => {
    setExpr("");
    setDisplay("0");
    setError(null);
    setJustEvaluated(false);
  };

  const clearEntry = () => {
    setDisplay("0");
    setError(null);
    if (justEvaluated) {
      setExpr("");
      setJustEvaluated(false);
    }
  };

  const backspace = () => {
    if (error) {
      clearAll();
      return;
    }
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpr("");
      return;
    }
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay("0");
    }
  };

  const appendDigit = (digit: string) => {
    if (error || justEvaluated) {
      setError(null);
      setExpr("");
      setDisplay(digit);
      setJustEvaluated(false);
      return;
    }
    setDisplay((prev) => (prev === "0" ? digit : prev.length < 16 ? prev + digit : prev));
  };

  const appendDecimal = () => {
    if (error || justEvaluated) {
      setError(null);
      setExpr("");
      setDisplay("0,");
      setJustEvaluated(false);
      return;
    }
    if (!display.includes(",")) {
      setDisplay((prev) => `${prev},`);
    }
  };

  const toggleSign = () => {
    if (error || display === "0") return;
    setDisplay((prev) => (prev.startsWith("-") ? prev.slice(1) : `-${prev}`));
    if (justEvaluated) {
      setExpr("");
      setJustEvaluated(false);
    }
  };

  const applyPercent = () => {
    if (error) return;
    const current = Number(display.replace(",", "."));
    if (!Number.isFinite(current)) return;
    setDisplay(formatCalcResult(current / 100));
  };

  const appendOperator = (op: "+" | "−" | "×" | "÷") => {
    if (error) {
      setError(null);
      setExpr(`0 ${op} `);
      setDisplay("0");
      setJustEvaluated(false);
      return;
    }
    if (justEvaluated) {
      setExpr(`${display} ${op} `);
      setDisplay("0");
      setJustEvaluated(false);
      return;
    }
    if (expr.endsWith(") ")) {
      setExpr((prev) => `${prev}${op} `);
      setDisplay("0");
      return;
    }
    const cleanNum = display.endsWith(",") ? display.slice(0, -1) : display;
    setExpr((prev) => `${prev}${cleanNum} ${op} `);
    setDisplay("0");
  };

  const appendParen = (paren: "(" | ")") => {
    if (error || justEvaluated) {
      setError(null);
      setJustEvaluated(false);
      if (paren === "(") {
        setExpr("(");
        setDisplay("0");
      }
      return;
    }
    if (paren === "(") {
      setExpr((prev) => (prev === "" || /[+\-−×÷(]\s*$/.test(prev) ? `${prev}(` : `${prev}${display} × (`));
      setDisplay("0");
    } else {
      const openCount = (expr.match(/\(/g) ?? []).length;
      const closeCount = (expr.match(/\)/g) ?? []).length;
      if (openCount <= closeCount) return;
      const cleanNum = display.endsWith(",") ? display.slice(0, -1) : display;
      setExpr((prev) => `${prev}${prev.endsWith(") ") ? "" : cleanNum}) `);
      setDisplay("0");
    }
  };

  const evaluate = () => {
    if (error) {
      clearAll();
      return;
    }
    const cleanNum = display.endsWith(",") ? display.slice(0, -1) : display;
    let full = expr.endsWith(") ") ? expr.trim() : `${expr}${cleanNum}`.trim();
    const openCount = (full.match(/\(/g) ?? []).length;
    const closeCount = (full.match(/\)/g) ?? []).length;
    if (openCount > closeCount) {
      full += ")".repeat(openCount - closeCount);
    }
    if (!full) return;

    try {
      const res = calcular(normalizeForEval(full));
      if (!Number.isFinite(res)) {
        setError("Não divide por zero");
        setExpr(`${full} =`);
        setDisplay("Erro");
        setJustEvaluated(true);
        return;
      }
      const formatted = formatCalcResult(res);
      setExpr(`${full} =`);
      setDisplay(formatted);
      setHistory((prev) => [{ expr: full, res: formatted }, ...prev].slice(0, 12));
      setJustEvaluated(true);
    } catch {
      setError("Expressão inválida");
      setDisplay("Erro");
      setJustEvaluated(true);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key >= "0" && e.key <= "9") {
      e.preventDefault();
      appendDigit(e.key);
    } else if (e.key === "." || e.key === ",") {
      e.preventDefault();
      appendDecimal();
    } else if (e.key === "+") {
      e.preventDefault();
      appendOperator("+");
    } else if (e.key === "-") {
      e.preventDefault();
      appendOperator("−");
    } else if (e.key === "*") {
      e.preventDefault();
      appendOperator("×");
    } else if (e.key === "/") {
      e.preventDefault();
      appendOperator("÷");
    } else if (e.key === "%") {
      e.preventDefault();
      applyPercent();
    } else if (e.key === "(" || e.key === ")") {
      e.preventDefault();
      appendParen(e.key);
    } else if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      evaluate();
    } else if (e.key === "Backspace") {
      e.preventDefault();
      backspace();
    } else if (e.key === "Escape") {
      e.preventDefault();
      clearAll();
    }
  };

  const btnBase =
    "h-11 rounded-xl text-[15px] font-semibold transition active:scale-95 cursor-pointer select-none flex items-center justify-center";

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onClick={() => rootRef.current?.focus()}
      className="flex-1 min-h-0 flex flex-col gap-2.5 p-3 bg-[var(--win)] text-[var(--ink)] outline-none"
    >
      {/* Display */}
      <div className="rounded-2xl bg-[var(--soft)] px-4 py-3 text-right relative border border-[var(--border)]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowHistory((v) => !v);
            }}
            className="text-[11px] px-2 py-0.5 rounded-md hover:bg-black/10 dark:hover:bg-white/10 text-[var(--ink-muted)] font-medium cursor-pointer"
          >
            {showHistory ? "Teclado" : `Histórico${history.length ? ` (${history.length})` : ""}`}
          </button>
          <span className="text-[12px] text-[var(--ink-muted)] tabular-nums truncate min-h-[16px]">
            {expr || "\u00A0"}
          </span>
        </div>
        <div
          data-testid="calc-display"
          className={`font-bold tabular-nums tracking-tight truncate ${
            error ? "text-rose-500 text-xl" : display.length > 12 ? "text-2xl" : "text-4xl"
          }`}
        >
          {error ? error : display}
        </div>
      </div>

      {showHistory ? (
        <div className="flex-1 min-h-0 overflow-auto flex flex-col gap-1.5 rounded-2xl bg-[var(--soft)]/60 p-2.5 border border-[var(--border)]">
          {history.length === 0 ? (
            <p className="text-center text-xs text-[var(--ink-muted)] py-10">
              Nenhuma conta feita ainda.
            </p>
          ) : (
            history.map((item, idx) => (
              <button
                key={`${idx}-${item.expr}`}
                type="button"
                onClick={() => {
                  setExpr("");
                  setDisplay(item.res);
                  setError(null);
                  setJustEvaluated(true);
                  setShowHistory(false);
                }}
                className="text-right px-3 py-2 rounded-xl hover:bg-[var(--soft)] transition cursor-pointer"
              >
                <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                  {item.expr} =
                </div>
                <div className="text-base font-bold tabular-nums">{item.res}</div>
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-4 gap-2">
          <button type="button" onClick={clearAll} className={`${btnBase} bg-[var(--soft)] hover:brightness-95 text-rose-500`}>
            C
          </button>
          <button type="button" onClick={clearEntry} className={`${btnBase} bg-[var(--soft)] hover:brightness-95`}>
            CE
          </button>
          <button type="button" onClick={applyPercent} className={`${btnBase} bg-[var(--soft)] hover:brightness-95`}>
            %
          </button>
          <button type="button" onClick={backspace} aria-label="Apagar" className={`${btnBase} bg-[var(--soft)] hover:brightness-95`}>
            ⌫
          </button>

          <button type="button" onClick={() => appendParen("(")} className={`${btnBase} bg-[var(--soft)]/75 hover:brightness-95 text-sm`}>
            (
          </button>
          <button type="button" onClick={() => appendParen(")")} className={`${btnBase} bg-[var(--soft)]/75 hover:brightness-95 text-sm`}>
            )
          </button>
          <button type="button" onClick={toggleSign} className={`${btnBase} bg-[var(--soft)]/75 hover:brightness-95 text-sm`}>
            ±
          </button>
          <button type="button" onClick={() => appendOperator("÷")} className={`${btnBase} bg-[var(--acc)]/15 text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-xl`}>
            ÷
          </button>

          {["7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => appendDigit(d)} className={`${btnBase} bg-[var(--soft)] hover:brightness-95`}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => appendOperator("×")} className={`${btnBase} bg-[var(--acc)]/15 text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-xl`}>
            ×
          </button>

          {["4", "5", "6"].map((d) => (
            <button key={d} type="button" onClick={() => appendDigit(d)} className={`${btnBase} bg-[var(--soft)] hover:brightness-95`}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => appendOperator("−")} className={`${btnBase} bg-[var(--acc)]/15 text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-xl`}>
            −
          </button>

          {["1", "2", "3"].map((d) => (
            <button key={d} type="button" onClick={() => appendDigit(d)} className={`${btnBase} bg-[var(--soft)] hover:brightness-95`}>
              {d}
            </button>
          ))}
          <button type="button" onClick={() => appendOperator("+")} className={`${btnBase} bg-[var(--acc)]/15 text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-xl`}>
            +
          </button>

          <button type="button" onClick={() => appendDigit("0")} className={`${btnBase} col-span-2 bg-[var(--soft)] hover:brightness-95`}>
            0
          </button>
          <button type="button" onClick={appendDecimal} className={`${btnBase} bg-[var(--soft)] hover:brightness-95 text-lg`}>
            ,
          </button>
          <button type="button" onClick={evaluate} className={`${btnBase} bg-[var(--acc)] text-white hover:brightness-110 text-xl shadow-sm`}>
            =
          </button>
        </div>
      )}
    </div>
  );
};

export const TarefasApp: React.FC<{
  state: OSState;
  onUpdateTodo: (todo: TodoItem[]) => void;
}> = ({ state, onUpdateTodo }) => {
  const [input, setInput] = useState("");
  const items = state.todo ?? [];
  const pending = items.filter((t) => !t.d).length;

  const add = () => {
    const v = input.trim();
    if (!v) return;
    onUpdateTodo([...items, { t: v, d: false }]);
    setInput("");
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2.5 p-3 bg-[var(--win)] text-[var(--ink)]">
      <div className="flex gap-2 shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Nova tarefa"
          aria-label="Nova tarefa"
          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[var(--soft)] text-sm"
        />
        <button
          type="button"
          onClick={add}
          className="px-4 py-2 rounded-lg bg-[var(--acc)] text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
        >
          Adicionar
        </button>
      </div>
      <small className="text-xs text-[var(--ink-muted)] tabular-nums">
        {pending} pendente(s) de {items.length}
      </small>
      <div className="flex-1 overflow-auto flex flex-col gap-1.5">
        {items.map((item, idx) => (
          <div
            key={`${idx}-${item.t}`}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--soft)]"
          >
            <input
              type="checkbox"
              checked={item.d}
              aria-label={`Concluir ${item.t}`}
              onChange={(e) => {
                const next = [...items];
                next[idx] = { ...item, d: e.target.checked };
                onUpdateTodo(next);
              }}
              className="w-4 h-4 accent-[var(--acc)] cursor-pointer shrink-0"
            />
            <span
              className={`flex-1 text-sm break-words ${
                item.d ? "line-through opacity-60" : ""
              }`}
            >
              {item.t}
            </span>
            <button
              type="button"
              aria-label="Excluir tarefa"
              onClick={() => onUpdateTodo(items.filter((_, k) => k !== idx))}
              className="px-2 py-0.5 rounded hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
            >
              ×
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-center text-xs text-[var(--ink-muted)] py-8">
            Nenhuma tarefa ainda.
          </p>
        )}
      </div>
    </div>
  );
};

export const SenhasApp: React.FC = () => {
  const [len, setLen] = useState(16);
  const [upper, setUpper] = useState(true);
  const [nums, setNums] = useState(true);
  const [syms, setSyms] = useState(true);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");

  const generate = (l = len, u = upper, n = nums, s = syms) => {
    const sets = ["abcdefghijkmnopqrstuvwxyz"];
    if (u) sets.push("ABCDEFGHJKLMNPQRSTUVWXYZ");
    if (n) sets.push("23456789");
    if (s) sets.push("!@#$%&*?-_+=");
    const all = sets.join("");
    const arr = Array.from({ length: l }, () => all[rnd32(all.length)]);
    sets.forEach((set, idx) => {
      arr[idx] = set[rnd32(set.length)];
    });
    for (let i = arr.length - 1; i > 0; i--) {
      const j = rnd32(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    setPw(arr.join(""));
    setMsg("");
  };

  useEffect(() => {
    generate(len, upper, nums, syms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [len, upper, nums, syms]);

  return (
    <div className="flex-1 flex flex-col gap-3 p-4 bg-[var(--win)] text-[var(--ink)]">
      <input
        readOnly
        value={pw}
        aria-label="Senha gerada"
        className="px-3.5 py-2.5 rounded-xl bg-[var(--soft)] font-mono-os text-sm tracking-wide"
      />
      <div className="flex items-center gap-3 text-xs">
        <span>Tamanho</span>
        <input
          type="range"
          min={8}
          max={32}
          value={len}
          aria-label="Tamanho"
          onChange={(e) => setLen(Number(e.target.value))}
          className="flex-1 accent-[var(--acc)]"
        />
        <span className="tabular-nums font-medium">{len} caracteres</span>
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        {[
          { label: "Maiúsculas", checked: upper, set: setUpper },
          { label: "Números", checked: nums, set: setNums },
          { label: "Símbolos", checked: syms, set: setSyms },
        ].map((op) => (
          <label key={op.label} className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={op.checked}
              onChange={(e) => op.set(e.target.checked)}
              className="accent-[var(--acc)]"
            />
            {op.label}
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => generate()}
          className="px-4 py-2 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
        >
          Gerar outra
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              navigator.clipboard.writeText(pw).then(
                () => setMsg("Copiado!"),
                () => setMsg("Não foi possível copiar.")
              );
            } catch {
              setMsg("Não foi possível copiar.");
            }
          }}
          className="px-4 py-2 rounded-lg bg-[var(--acc)] text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
        >
          Copiar
        </button>
      </div>
      {msg && <small className="text-xs text-[var(--acc)]">{msg}</small>}
    </div>
  );
};

const UNITS: Record<string, Record<string, number>> = {
  Comprimento: {
    m: 1,
    km: 1000,
    cm: 0.01,
    mm: 0.001,
    mi: 1609.344,
    pé: 0.3048,
    pol: 0.0254,
  },
  Peso: {
    kg: 1,
    g: 0.001,
    mg: 1e-6,
    t: 1000,
    lb: 0.45359237,
    oz: 0.028349523,
  },
  Temperatura: { "°C": 1, "°F": 1, K: 1 },
};

export const ConvApp: React.FC = () => {
  const [cat, setCat] = useState("Comprimento");
  const keys = Object.keys(UNITS[cat]);
  const [from, setFrom] = useState(keys[0]);
  const [to, setTo] = useState(keys[1]);
  const [val, setVal] = useState("1");

  const handleCat = (next: string) => {
    setCat(next);
    const k = Object.keys(UNITS[next]);
    setFrom(k[0]);
    setTo(k[1]);
  };

  const x = Number(val) || 0;
  let y = 0;
  if (cat === "Temperatura") {
    const c =
      from === "°C" ? x : from === "°F" ? ((x - 32) * 5) / 9 : x - 273.15;
    y = to === "°C" ? c : to === "°F" ? (c * 9) / 5 + 32 : c + 273.15;
  } else {
    y = (x * (UNITS[cat][from] ?? 1)) / (UNITS[cat][to] ?? 1);
  }

  return (
    <div className="flex-1 flex flex-col gap-3 p-4 bg-[var(--win)] text-[var(--ink)]">
      <select
        value={cat}
        onChange={(e) => handleCat(e.target.value)}
        className="px-3 py-2 rounded-xl bg-[var(--soft)] text-sm"
      >
        {Object.keys(UNITS).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <input
        type="number"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        aria-label="Valor"
        className="px-3 py-2.5 rounded-xl bg-[var(--soft)] text-base tabular-nums"
      />
      <div className="flex items-center gap-2">
        <select
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="flex-1 px-3 py-2 rounded-xl bg-[var(--soft)] text-sm"
        >
          {keys.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <span>→</span>
        <select
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="flex-1 px-3 py-2 rounded-xl bg-[var(--soft)] text-sm"
        >
          {keys.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <div className="p-4 rounded-xl bg-[var(--soft)] text-center">
        <h2 className="text-2xl font-bold tabular-nums">
          {Number(y.toPrecision(10))} {to}
        </h2>
      </div>
    </div>
  );
};

const ZONES: Array<[string, string]> = [
  ["São Paulo", "America/Sao_Paulo"],
  ["Nova York", "America/New_York"],
  ["Lisboa", "Europe/Lisbon"],
  ["Londres", "Europe/London"],
  ["Paris", "Europe/Paris"],
  ["Dubai", "Asia/Dubai"],
  ["Tóquio", "Asia/Tokyo"],
  ["Sydney", "Australia/Sydney"],
];

export const MundoApp: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex-1 overflow-auto p-3 flex flex-col gap-2 bg-[var(--win)] text-[var(--ink)]">
      {ZONES.map(([city, tz]) => (
        <div
          key={tz}
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--soft)]"
        >
          <div>
            <div className="text-sm font-medium">{city}</div>
            <small className="text-[11px] text-[var(--ink-muted)] capitalize">
              {now.toLocaleDateString("pt-BR", {
                timeZone: tz,
                weekday: "long",
                day: "2-digit",
                month: "2-digit",
              })}
            </small>
          </div>
          <b className="text-sm tabular-nums font-mono-os">
            {now.toLocaleTimeString("pt-BR", {
              timeZone: tz,
              timeStyle: "medium",
            })}
          </b>
        </div>
      ))}
    </div>
  );
};

export const MonitorApp: React.FC<{
  state: OSState;
  openWindows: Array<{ id: string; title: string }>;
  onCloseWindow: (id: string) => void;
}> = ({ state, openWindows, onCloseWindow }) => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const ram =
    ramUsedGb(openWindows.map((w) => w.id)) +
    Math.sin((Date.now() + tick) / 2500) * 0.04;
  const used = diskUsedGb(state);

  return (
    <div className="flex-1 overflow-auto p-3.5 flex flex-col gap-3 bg-[var(--win)] text-[var(--ink)]">
      <div className="space-y-1">
        <b className="text-sm">Memória RAM</b>
        <div className="w-full h-2.5 rounded-full bg-[var(--soft)] overflow-hidden">
          <div
            className="h-full bg-[var(--acc)] transition-all"
            style={{ width: `${Math.min(100, (ram / HW.ram) * 100)}%` }}
          />
        </div>
        <small className="block text-xs text-[var(--ink-muted)] tabular-nums">
          {gb(ram)} em uso de {HW.ram} GB {HW.tipo} ({Math.round((ram / HW.ram) * 100)}%)
        </small>
      </div>

      <div className="space-y-1">
        <b className="text-sm">Armazenamento (C:)</b>
        <div className="w-full h-2.5 rounded-full bg-[var(--soft)] overflow-hidden">
          <div
            className="h-full bg-teal-500 transition-all"
            style={{ width: `${Math.min(100, (used / HW.disco) * 100)}%` }}
          />
        </div>
        <small className="block text-xs text-[var(--ink-muted)] tabular-nums">
          {gb(used)} usados de {HW.disco} GB · {gb(HW.disco - used)} livres
        </small>
      </div>

      <b className="text-sm mt-1">Janelas abertas ({openWindows.length})</b>
      <div className="flex flex-col gap-1.5">
        {openWindows.map((w) => (
          <div
            key={w.id}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--soft)] text-xs"
          >
            <span className="flex-1 font-medium truncate">{w.title}</span>
            <small className="text-[var(--ink-muted)] tabular-nums">
              {memWinMb(w.id)} MB
            </small>
            <button
              type="button"
              onClick={() => onCloseWindow(w.id)}
              className="px-2.5 py-1 rounded-md bg-[var(--win)] hover:bg-rose-600 hover:text-white transition cursor-pointer"
            >
              Encerrar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CalApp: React.FC = () => {
  const hoje = new Date();
  const [view, setView] = useState(
    () => new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  );
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const offset = view.getDay();

  return (
    <div className="flex-1 flex flex-col gap-3 p-3.5 bg-[var(--win)] text-[var(--ink)]">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            setView((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
          }
          className="px-3 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 cursor-pointer"
        >
          ‹
        </button>
        <h3 className="flex-1 text-center font-semibold capitalize text-sm">
          {view.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
        </h3>
        <button
          type="button"
          onClick={() =>
            setView((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
          }
          className="px-3 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 cursor-pointer"
        >
          ›
        </button>
        <button
          type="button"
          onClick={() =>
            setView(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
          }
          className="px-3 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
        >
          Hoje
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
          <b key={i} className="py-1 text-[var(--ink-muted)]">
            {d}
          </b>
        ))}
        {Array.from({ length: offset }).map((_, i) => (
          <span key={`e-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1;
          const isToday =
            view.getFullYear() === hoje.getFullYear() &&
            view.getMonth() === hoje.getMonth() &&
            day === hoje.getDate();
          return (
            <span
              key={day}
              className={[
                "py-2 rounded-lg tabular-nums",
                isToday ? "bg-[var(--acc)] text-white font-bold" : "",
              ].join(" ")}
            >
              {day}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const CronApp: React.FC = () => {
  const [acc, setAcc] = useState(0);
  const [startAt, setStartAt] = useState(0);
  const [running, setRunning] = useState(false);
  const [endAt, setEndAt] = useState(0);
  const [mins, setMins] = useState("1");
  const [now, setNow] = useState(Date.now());
  const [timerMsg, setTimerMsg] = useState("00:00:00");

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (endAt > 0 && t >= endAt) {
        setEndAt(0);
        setTimerMsg("Tempo esgotado!");
        playBeep();
      }
    }, 50);
    return () => clearInterval(id);
  }, [endAt]);

  const fmt = (ms: number) => {
    const s = Math.floor(Math.max(0, ms) / 1000);
    return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(
      Math.floor((s / 60) % 60)
    ).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const elapsed = acc + (running ? now - startAt : 0);
  const timerDisplay = endAt > 0 ? fmt(endAt - now + 999) : timerMsg;

  return (
    <div className="flex-1 flex flex-col gap-3 p-4 bg-[var(--win)] text-[var(--ink)]">
      <div>
        <b className="text-xs text-[var(--ink-muted)]">Cronômetro</b>
        <h2 className="text-3xl font-bold font-mono-os tabular-nums mt-0.5">
          {fmt(elapsed)},{String(Math.floor((elapsed % 1000) / 10)).padStart(2, "0")}
        </h2>
        <div className="flex gap-2 mt-2">
          <button
            type="button"
            onClick={() => {
              if (running) {
                setAcc((a) => a + (Date.now() - startAt));
                setRunning(false);
              } else {
                setStartAt(Date.now());
                setRunning(true);
              }
            }}
            className="px-4 py-1.5 rounded-lg bg-[var(--acc)] text-white text-xs font-semibold cursor-pointer"
          >
            {running ? "Pausar" : "Iniciar"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAcc(0);
              setRunning(false);
            }}
            className="px-4 py-1.5 rounded-lg bg-[var(--soft)] text-xs font-medium cursor-pointer"
          >
            Zerar
          </button>
        </div>
      </div>

      <div className="pt-3 border-t border-[var(--border)]">
        <b className="text-xs text-[var(--ink-muted)]">Timer</b>
        <h2 className="text-3xl font-bold font-mono-os tabular-nums mt-0.5">
          {timerDisplay}
        </h2>
        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
          <input
            type="number"
            min={1}
            max={999}
            value={mins}
            onChange={(e) => setMins(e.target.value)}
            aria-label="Minutos do timer"
            className="w-20 px-2.5 py-1.5 rounded-lg bg-[var(--soft)] tabular-nums"
          />
          <span>minutos</span>
          <button
            type="button"
            onClick={() => {
              const m = Math.max(1, Number(mins) || 1);
              setEndAt(Date.now() + m * 60000);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-[var(--acc)] text-white font-semibold cursor-pointer"
          >
            Iniciar timer
          </button>
          <button
            type="button"
            onClick={() => {
              setEndAt(0);
              setTimerMsg("00:00:00");
            }}
            className="px-3 py-1.5 rounded-lg bg-[var(--soft)] font-medium cursor-pointer"
          >
            Parar
          </button>
        </div>
      </div>
    </div>
  );
};
