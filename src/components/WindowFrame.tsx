import React, { useRef } from "react";
import type { OpenWindow } from "../lib/types";
import { AppIcon } from "./Icons";

interface WindowFrameProps {
  win: OpenWindow;
  isActive: boolean;
  onFocus: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onClose: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  children: React.ReactNode;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({
  win,
  isActive,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onClose,
  onMove,
  children,
}) => {
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const winRef = useRef<HTMLElement>(null);

  const isSunset = win.appId === "sunset";

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button") || win.maximized) return;
    onFocus(win.id);
    const el = winRef.current;
    if (!el) return;
    dragRef.current = {
      dx: e.clientX - win.x,
      dy: e.clientY - win.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const desk = winRef.current?.parentElement;
    const maxW = desk ? desk.clientWidth - 60 : window.innerWidth - 60;
    const maxH = desk ? desk.clientHeight - 40 : window.innerHeight - 90;
    const nextX = Math.max(-150, Math.min(e.clientX - dragRef.current.dx, maxW));
    const nextY = Math.max(0, Math.min(e.clientY - dragRef.current.dy, maxH));
    onMove(win.id, nextX, nextY);
  };

  const handleTitlePointerUp = () => {
    dragRef.current = null;
  };

  const style: React.CSSProperties = win.maximized
    ? {
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: win.zIndex,
        borderRadius: 0,
      }
    : {
        left: `${win.x}px`,
        top: `${win.y}px`,
        width: `min(${win.width}px, 98%)`,
        height: `min(${win.height}px, 94%)`,
        zIndex: win.zIndex,
      };

  return (
    <section
      ref={winRef}
      hidden={win.hidden}
      style={style}
      onPointerDown={() => {
        if (!isActive) onFocus(win.id);
      }}
      data-testid={`window-${win.appId}`}
      aria-label={win.title}
      className={[
        "arco-win absolute flex flex-col overflow-hidden resize min-w-[260px] min-h-[190px] max-sm:!inset-0 max-sm:!w-full max-sm:!h-full max-sm:!rounded-none max-sm:!resize-none",
        win.maximized ? "rounded-none" : "rounded-[11px]",
        isActive ? "active" : "",
        win.closing ? "out" : "",
        isSunset
          ? "sun-win bg-[#3a3a3f] text-[#f4f4f5] border-[#55555c]"
          : "bg-[var(--win)] text-[var(--ink)]",
      ].join(" ")}
    >
      <div
        className={[
          "arco-t flex items-center select-none touch-none cursor-move shrink-0 h-[36px] pl-3 border-b",
          isSunset
            ? "bg-[#2d2d31] border-white/10"
            : isActive
              ? "bg-[var(--win)] border-[var(--border)]"
              : "bg-[var(--soft)]/70 border-[var(--border)]",
        ].join(" ")}
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onPointerCancel={handleTitlePointerUp}
        onDoubleClick={(e) => {
          if (!(e.target as HTMLElement).closest("button")) {
            onToggleMaximize(win.id);
          }
        }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0 pr-2">
          <AppIcon icon={win.icon} className="w-[18px] h-[18px]" />
          <span className="text-[13px] font-medium truncate">{win.title}</span>
        </div>
        <div className="flex items-stretch h-full shrink-0">
          <button
            type="button"
            aria-label={`Minimizar ${win.title}`}
            onClick={() => onMinimize(win.id)}
            className="w-11 h-full flex items-center justify-center text-sm transition-colors hover:bg-[var(--soft)] cursor-pointer"
          >
            –
          </button>
          <button
            type="button"
            aria-label={win.maximized ? `Restaurar ${win.title}` : `Maximizar ${win.title}`}
            onClick={() => onToggleMaximize(win.id)}
            className="w-11 h-full flex items-center justify-center text-xs transition-colors hover:bg-[var(--soft)] cursor-pointer"
          >
            {win.maximized ? "❐" : "□"}
          </button>
          <button
            type="button"
            aria-label={`Fechar ${win.title}`}
            onClick={() => onClose(win.id)}
            className="w-11 h-full flex items-center justify-center text-base transition-colors hover:bg-[#c42b1c] hover:text-white cursor-pointer"
          >
            ×
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden flex flex-col relative">
        {children}
      </div>
    </section>
  );
};
