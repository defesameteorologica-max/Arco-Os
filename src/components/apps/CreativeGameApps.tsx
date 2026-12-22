import React, { useEffect, useRef, useState } from "react";
import { uniqueFileName } from "../../lib/fs";
import { rnd32 } from "../../lib/math";
import type { OSState } from "../../lib/types";

const PALETTE = [
  "#17213a",
  "#ff6f7d",
  "#ff9a3c",
  "#b8d83a",
  "#2fc4b2",
  "#4b50d6",
  "#8d6bf2",
  "#ffffff",
];

export const PaintApp: React.FC<{
  state: OSState;
  onUpdateFiles: (updater: (files: OSState["files"]) => OSState["files"]) => void;
}> = ({ state, onUpdateFiles }) => {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState("#17213a");
  const [size, setSize] = useState(4);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const g = cvRef.current?.getContext("2d");
    if (!g) return;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 420, 260);
    g.lineCap = "round";
    g.lineJoin = "round";
  }, []);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cv = cvRef.current!;
    const r = cv.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * cv.width) / r.width,
      ((e.clientY - r.top) * cv.height) / r.height,
    ];
  };

  const clear = () => {
    const g = cvRef.current?.getContext("2d");
    if (!g) return;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 420, 260);
  };

  const save = () => {
    const cv = cvRef.current;
    if (!cv) return;
    const url = cv.toDataURL("image/png");
    if (url.length > 400000) {
      setMsg("Desenho grande demais para salvar.");
      return;
    }
    const imgs = state.files.Imagens ?? {};
    const name = uniqueFileName(imgs, "desenho", ".png");
    onUpdateFiles((files) => ({
      ...files,
      Imagens: { ...(files.Imagens ?? {}), [name]: url },
    }));
    setMsg(`Salvo em Imagens/${name}`);
  };

  return (
    <div className="flex-1 overflow-auto flex flex-col gap-2.5 p-3 bg-[var(--win)] text-[var(--ink)]">
      <div className="flex flex-wrap gap-1.5">
        {PALETTE.map((k) => (
          <button
            key={k}
            type="button"
            title={k === "#ffffff" ? "Borracha" : k}
            aria-label={k === "#ffffff" ? "Borracha" : `Cor ${k}`}
            onClick={() => setColor(k)}
            style={{ background: k }}
            className={[
              "w-7 h-7 rounded-full border border-[#8a92a8] cursor-pointer",
              color === k ? "outline-2 outline-[var(--acc)] outline-offset-2" : "",
            ].join(" ")}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span>Espessura</span>
        <input
          type="range"
          min={1}
          max={30}
          value={size}
          aria-label="Espessura"
          onChange={(e) => setSize(Number(e.target.value))}
          className="accent-[var(--acc)]"
        />
        <button
          type="button"
          onClick={clear}
          className="px-3 py-1 rounded-lg bg-[var(--soft)] hover:brightness-95 cursor-pointer"
        >
          Limpar
        </button>
        <button
          type="button"
          onClick={save}
          className="px-3 py-1 rounded-lg bg-[var(--acc)] text-white font-medium hover:brightness-110 cursor-pointer"
        >
          Salvar em Imagens
        </button>
      </div>
      <canvas
        ref={cvRef}
        width={420}
        height={260}
        aria-label="Área de desenho"
        onPointerDown={(e) => {
          drawingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          const g = cvRef.current?.getContext("2d");
          if (!g) return;
          const [x, y] = getPos(e);
          g.strokeStyle = color;
          g.lineWidth = size;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 0.1, y);
          g.stroke();
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current) return;
          const g = cvRef.current?.getContext("2d");
          if (!g) return;
          const [x, y] = getPos(e);
          g.lineTo(x, y);
          g.stroke();
        }}
        onPointerUp={() => (drawingRef.current = false)}
        onPointerCancel={() => (drawingRef.current = false)}
        className="bg-white rounded-lg max-w-full touch-none cursor-crosshair border border-[var(--border)] self-start"
      />
      {msg && <small className="text-xs text-[var(--acc)]">{msg}</small>}
    </div>
  );
};

export const CobraApp: React.FC<{
  state: OSState;
  isActive: boolean;
  onSaveRecord: (rec: number) => void;
}> = ({ state, isActive, onSaveRecord }) => {
  const N = 16;
  const P = 20;
  const cvRef = useRef<HTMLCanvasElement>(null);
  const [info, setInfo] = useState("Pressione Jogar");
  const snakeRef = useRef<Array<[number, number]>>([
    [8, 8],
    [7, 8],
    [6, 8],
  ]);
  const dirRef = useRef<[number, number]>([1, 0]);
  const nextDirRef = useRef<[number, number]>([1, 0]);
  const foodRef = useRef<[number, number]>([12, 8]);
  const scoreRef = useRef(0);
  const runRef = useRef(false);
  const recRef = useRef(state.recCobra ?? 0);
  const activeRef = useRef(isActive);
  activeRef.current = isActive;

  const draw = () => {
    const cv = cvRef.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    g.clearRect(0, 0, cv.width, cv.height);
    const f = foodRef.current;
    g.fillStyle = "#ff6f7d";
    g.fillRect(f[0] * P + 2, f[1] * P + 2, P - 4, P - 4);
    snakeRef.current.forEach((p, i) => {
      g.fillStyle = i ? "#2fc4b2" : "#b8d83a";
      g.fillRect(p[0] * P + 1, p[1] * P + 1, P - 2, P - 2);
    });
  };

  const spawnFood = () => {
    let f: [number, number];
    do {
      f = [rnd32(N), rnd32(N)];
    } while (snakeRef.current.some((p) => p[0] === f[0] && p[1] === f[1]));
    foodRef.current = f;
  };

  const start = () => {
    snakeRef.current = [
      [8, 8],
      [7, 8],
      [6, 8],
    ];
    dirRef.current = [1, 0];
    nextDirRef.current = [1, 0];
    scoreRef.current = 0;
    spawnFood();
    runRef.current = true;
    setInfo(`Pontos: 0 · Recorde: ${recRef.current}`);
    draw();
  };

  const turn = (v: [number, number]) => {
    if (runRef.current && (v[0] + dirRef.current[0] || v[1] + dirRef.current[1])) {
      nextDirRef.current = v;
    }
  };

  useEffect(() => {
    draw();
    const key = (e: KeyboardEvent) => {
      if (!activeRef.current || !runRef.current) return;
      const map: Record<string, [number, number]> = {
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
      };
      const v = map[e.key];
      if (v) {
        e.preventDefault();
        turn(v);
      }
    };
    window.addEventListener("keydown", key);
    const iv = window.setInterval(() => {
      if (!runRef.current) return;
      dirRef.current = nextDirRef.current;
      const s = snakeRef.current;
      const h: [number, number] = [s[0][0] + dirRef.current[0], s[0][1] + dirRef.current[1]];
      if (
        h[0] < 0 ||
        h[1] < 0 ||
        h[0] >= N ||
        h[1] >= N ||
        s.some((p) => p[0] === h[0] && p[1] === h[1])
      ) {
        runRef.current = false;
        if (scoreRef.current > recRef.current) {
          recRef.current = scoreRef.current;
          onSaveRecord(recRef.current);
        }
        setInfo(`Fim de jogo! Pontos: ${scoreRef.current} · Recorde: ${recRef.current}`);
        return;
      }
      s.unshift(h);
      if (h[0] === foodRef.current[0] && h[1] === foodRef.current[1]) {
        scoreRef.current++;
        spawnFood();
        setInfo(`Pontos: ${scoreRef.current} · Recorde: ${recRef.current}`);
      } else {
        s.pop();
      }
      draw();
    }, 130);
    return () => {
      window.removeEventListener("keydown", key);
      clearInterval(iv);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex-1 overflow-auto flex flex-col items-center gap-2.5 p-3 bg-[var(--win)] text-[var(--ink)]">
      <b className="text-sm tabular-nums">{info}</b>
      <canvas
        ref={cvRef}
        width={N * P}
        height={N * P}
        aria-label="Jogo da cobrinha"
        className="bg-[#10162a] rounded-xl max-w-full"
      />
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={start}
          className="px-4 py-1.5 rounded-lg bg-[var(--acc)] text-white text-xs font-semibold cursor-pointer"
        >
          Jogar
        </button>
        {(
          [
            ["←", [-1, 0]],
            ["↑", [0, -1]],
            ["↓", [0, 1]],
            ["→", [1, 0]],
          ] as Array<[string, [number, number]]>
        ).map(([lbl, v]) => (
          <button
            key={lbl}
            type="button"
            onClick={() => turn(v)}
            className="px-3 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-bold cursor-pointer"
          >
            {lbl}
          </button>
        ))}
      </div>
      <small className="text-[11px] text-[var(--ink-muted)]">
        Use as setas do teclado ou os botões.
      </small>
    </div>
  );
};

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const VelhaApp: React.FC<{
  state: OSState;
  onSaveScore: (x: number, o: number) => void;
}> = ({ state, onSaveScore }) => {
  const [board, setBoard] = useState<string[]>(() => Array(9).fill(""));
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState("Sua vez (X)");
  const scoreX = state.velhaX ?? 0;
  const scoreO = state.velhaO ?? 0;

  const wins = (b: string[], m: string) => LINES.some((l) => l.every((i) => b[i] === m));
  const findBest = (b: string[], m: string) => {
    for (const l of LINES) {
      const vals = l.map((i) => b[i]);
      if (vals.filter((v) => v === m).length === 2 && vals.includes("")) {
        return l[vals.indexOf("")];
      }
    }
    return undefined;
  };

  const play = (idx: number) => {
    if (done || board[idx]) return;
    const b = [...board];
    b[idx] = "X";
    if (wins(b, "X")) {
      setBoard(b);
      setDone(true);
      setStatus("Você venceu!");
      onSaveScore(scoreX + 1, scoreO);
      return;
    }
    if (b.every(Boolean)) {
      setBoard(b);
      setDone(true);
      setStatus("Empate.");
      return;
    }
    let aiIdx = findBest(b, "O") ?? findBest(b, "X") ?? (b[4] ? undefined : 4);
    if (aiIdx === undefined) {
      const free = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      aiIdx = free[rnd32(free.length)];
    }
    b[aiIdx] = "O";
    setBoard(b);
    if (wins(b, "O")) {
      setDone(true);
      setStatus("O computador venceu.");
      onSaveScore(scoreX, scoreO + 1);
    } else if (b.every(Boolean)) {
      setDone(true);
      setStatus("Empate.");
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 bg-[var(--win)] text-[var(--ink)]">
      <b className="text-sm">{status}</b>
      <div className="grid grid-cols-3 gap-2">
        {board.map((v, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            aria-label={`Casa ${i + 1}${v ? `: ${v}` : ""}`}
            className="w-[72px] h-[72px] rounded-xl bg-[var(--soft)] hover:brightness-95 text-3xl font-bold cursor-pointer"
            style={{ color: v === "X" ? "var(--acc)" : "#ff6f7d" }}
          >
            {v}
          </button>
        ))}
      </div>
      <small className="text-xs text-[var(--ink-muted)] tabular-nums">
        Você {scoreX} × {scoreO} Computador
      </small>
      <button
        type="button"
        onClick={() => {
          setBoard(Array(9).fill(""));
          setDone(false);
          setStatus("Sua vez (X)");
        }}
        className="px-4 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
      >
        Nova partida
      </button>
    </div>
  );
};

interface Card {
  e: string;
  on: boolean;
  ok: boolean;
}

const EMOJIS = ["🐱", "🐶", "🦊", "🐼", "🐸", "🦉"];
const makeDeck = (): Card[] =>
  [...EMOJIS, ...EMOJIS]
    .map((e) => ({ e, on: false, ok: false, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ e, on, ok }) => ({ e, on, ok }));

export const MemoriaApp: React.FC = () => {
  const [cards, setCards] = useState<Card[]>(makeDeck);
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const pairs = cards.filter((c) => c.ok).length / 2;

  const flip = (idx: number) => {
    const card = cards[idx];
    if (locked || card.on || card.ok) return;
    const next = cards.map((c, i) => (i === idx ? { ...c, on: true } : c));
    const nextOpen = [...open, idx];
    setCards(next);
    setOpen(nextOpen);

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextOpen;
      if (next[a].e === next[b].e) {
        setCards(
          next.map((c, i) => (i === a || i === b ? { ...c, ok: true, on: false } : c))
        );
        setOpen([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, on: false } : c))
          );
          setOpen([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 bg-[var(--win)] text-[var(--ink)]">
      <b className="text-sm tabular-nums">
        Jogadas: {moves} · Pares: {pairs}/6{pairs === 6 ? " — Você venceu!" : ""}
      </b>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((c, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Carta ${i + 1}`}
            onClick={() => flip(i)}
            className={`w-16 h-16 rounded-xl bg-[var(--soft)] hover:brightness-95 text-2xl cursor-pointer transition ${
              c.ok ? "opacity-50" : ""
            }`}
          >
            {c.on || c.ok ? c.e : "?"}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          setCards(makeDeck());
          setOpen([]);
          setMoves(0);
          setLocked(false);
        }}
        className="px-4 py-1.5 rounded-lg bg-[var(--soft)] hover:brightness-95 text-xs font-medium cursor-pointer"
      >
        Reiniciar
      </button>
    </div>
  );
};

export const DadosApp: React.FC = () => {
  const [qty, setQty] = useState("2");
  const [total, setTotal] = useState<string>("—");
  const [detail, setDetail] = useState("");

  const roll = (sides: number) => {
    const k = Math.min(10, Math.max(1, Number(qty) || 1));
    const vals = Array.from({ length: k }, () => 1 + rnd32(sides));
    setTotal(String(vals.reduce((a, b) => a + b, 0)));
    setDetail(`${k}D${sides}: ${vals.join(" + ")}`);
  };

  return (
    <div className="flex-1 flex flex-col gap-3 p-4 bg-[var(--win)] text-[var(--ink)]">
      <div className="flex items-center gap-2 text-sm">
        <span>Quantidade</span>
        <input
          type="number"
          min={1}
          max={10}
          value={qty}
          aria-label="Quantidade de dados"
          onChange={(e) => setQty(e.target.value)}
          className="w-20 px-3 py-1.5 rounded-lg bg-[var(--soft)] tabular-nums"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {[4, 6, 8, 10, 12, 20].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => roll(s)}
            className="px-4 py-2 rounded-xl bg-[var(--soft)] hover:bg-[var(--acc)] hover:text-white font-semibold text-sm transition cursor-pointer"
          >
            D{s}
          </button>
        ))}
      </div>
      <div className="p-4 rounded-xl bg-[var(--soft)] text-center">
        <h2 className="text-3xl font-bold tabular-nums">{total}</h2>
        {detail && (
          <small className="block text-xs text-[var(--ink-muted)] mt-1">
            {detail}
          </small>
        )}
      </div>
    </div>
  );
};
