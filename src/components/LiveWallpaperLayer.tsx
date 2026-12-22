import React from "react";
import { getSpeedMultiplier } from "../lib/liveWallpapers";
import type { LiveWallpaperId, LiveWallpaperSpeed } from "../lib/types";

interface LiveWallpaperLayerProps {
  id: LiveWallpaperId;
  speed?: LiveWallpaperSpeed;
  preview?: boolean;
}

const STARS = [
  { x: 8, y: 14, s: 2, d: "0s" },
  { x: 18, y: 28, s: 1.5, d: "0.7s" },
  { x: 27, y: 11, s: 2.5, d: "1.3s" },
  { x: 39, y: 22, s: 1.5, d: "0.4s" },
  { x: 48, y: 9, s: 2, d: "1.9s" },
  { x: 58, y: 31, s: 1.8, d: "0.9s" },
  { x: 67, y: 16, s: 2.4, d: "2.1s" },
  { x: 76, y: 25, s: 1.5, d: "1.1s" },
  { x: 84, y: 12, s: 2.2, d: "0.3s" },
  { x: 92, y: 29, s: 1.8, d: "1.6s" },
  { x: 14, y: 44, s: 1.5, d: "2.4s" },
  { x: 63, y: 42, s: 2, d: "1.5s" },
];

const PARTICLES = [
  { x: 12, y: 82, s: 5, d: "0s" },
  { x: 24, y: 75, s: 4, d: "1.1s" },
  { x: 35, y: 88, s: 6, d: "2.3s" },
  { x: 47, y: 79, s: 4, d: "0.6s" },
  { x: 58, y: 86, s: 5, d: "1.8s" },
  { x: 69, y: 76, s: 6, d: "2.9s" },
  { x: 79, y: 85, s: 4, d: "1.4s" },
  { x: 90, y: 80, s: 5, d: "0.9s" },
];

export const LiveWallpaperLayer: React.FC<LiveWallpaperLayerProps> = React.memo(
  ({ id, speed = "normal", preview = false }) => {
    const mult = getSpeedMultiplier(speed);
    const style = { "--lw-mult": String(mult) } as React.CSSProperties;

    return (
      <div
        aria-hidden="true"
        style={style}
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        {id === "aurora-viva" && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#040b18] via-[#0a1d33] to-[#0f172a]">
            {STARS.slice(0, preview ? 6 : 12).map((st, i) => (
              <span
                key={i}
                className="lw-twinkle absolute rounded-full bg-white"
                style={{
                  left: `${st.x}%`,
                  top: `${st.y}%`,
                  width: st.s,
                  height: st.s,
                  animationDelay: st.d,
                }}
              />
            ))}
            <div
              className="lw-drift-a absolute -inset-x-[15%] -top-[10%] h-[75%] rounded-full opacity-65 blur-2xl"
              style={{
                background:
                  "radial-gradient(ellipse at 35% 45%, rgba(45,212,191,0.58), rgba(56,189,248,0.22) 45%, transparent 72%)",
              }}
            />
            <div
              className="lw-drift-b absolute -inset-x-[15%] top-[10%] h-[75%] rounded-full opacity-60 blur-2xl"
              style={{
                background:
                  "radial-gradient(ellipse at 68% 40%, rgba(168,85,247,0.52), rgba(34,197,94,0.24) 48%, transparent 74%)",
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-[28%] opacity-90"
              style={{
                background:
                  "linear-gradient(180deg, transparent, rgba(5,10,22,0.85) 55%, #030712)",
              }}
            />
          </div>
        )}

        {id === "ondas-sunset" && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#1e1035] via-[#6b2137] to-[#d97706]">
            <div
              className="lw-drift-a absolute -top-[18%] -left-[12%] w-[75%] h-[75%] rounded-full opacity-65 blur-2xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(251,146,60,0.68), rgba(236,72,153,0.25) 55%, transparent 75%)",
              }}
            />
            <div
              className="lw-drift-b absolute top-[18%] right-[8%] w-[52%] h-[52%] rounded-full opacity-75 blur-xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(253,224,71,0.55), rgba(249,115,22,0.3) 50%, transparent 75%)",
              }}
            />
            <svg
              className="lw-wave-slow absolute bottom-0 left-0 w-[200%] h-[36%] opacity-45"
              viewBox="0 0 1200 180"
              preserveAspectRatio="none"
            >
              <path
                d="M0,90 C150,30 300,140 450,90 C600,40 750,140 900,90 C1050,40 1150,110 1200,90 L1200,180 L0,180 Z"
                fill="#1f102e"
              />
            </svg>
            <svg
              className="lw-wave-fast absolute bottom-0 left-0 w-[200%] h-[25%] opacity-75"
              viewBox="0 0 1200 180"
              preserveAspectRatio="none"
            >
              <path
                d="M0,110 C200,160 400,50 600,110 C800,160 1000,50 1200,110 L1200,180 L0,180 Z"
                fill="#130921"
              />
            </svg>
            {PARTICLES.slice(0, preview ? 4 : 8).map((p, i) => (
              <span
                key={i}
                className="lw-float-up absolute rounded-full bg-amber-300"
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: p.s,
                  height: p.s,
                  animationDelay: p.d,
                  boxShadow: "0 0 10px rgba(251,191,36,0.9)",
                }}
              />
            ))}
          </div>
        )}

        {id === "cosmos" && (
          <div className="absolute inset-0 bg-gradient-to-br from-[#040612] via-[#100d2d] to-[#1f103d]">
            <div
              className="lw-drift-a absolute -inset-[10%] opacity-65 blur-2xl"
              style={{
                background:
                  "radial-gradient(circle at 30% 35%, rgba(99,102,241,0.52), transparent 52%), radial-gradient(circle at 75% 65%, rgba(236,72,153,0.42), transparent 48%)",
              }}
            />
            <div
              className="lw-drift-b absolute inset-0 opacity-50 blur-xl"
              style={{
                background:
                  "radial-gradient(circle at 55% 45%, rgba(56,189,248,0.34), transparent 50%)",
              }}
            />
            {STARS.slice(0, preview ? 7 : 12).map((st, i) => (
              <span
                key={i}
                className="lw-twinkle absolute rounded-full bg-white"
                style={{
                  left: `${st.x}%`,
                  top: `${st.y}%`,
                  width: st.s + 0.5,
                  height: st.s + 0.5,
                  animationDelay: st.d,
                  boxShadow: "0 0 6px rgba(255,255,255,0.8)",
                }}
              />
            ))}
            {!preview && (
              <span
                className="lw-shoot absolute top-[14%] right-[12%] w-16 h-[2px] rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, #ffffff, rgba(165,243,252,0.5), transparent)",
                }}
              />
            )}
          </div>
        )}

        {id === "synthwave" && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#110524] via-[#340d52] to-[#0a0214]">
            <div
              className="lw-drift-a absolute left-1/2 top-[16%] -translate-x-1/2 rounded-full"
              style={{
                width: preview ? "44%" : "210px",
                aspectRatio: "1",
                background:
                  "linear-gradient(180deg, #fde047 0%, #fb7185 60%, #c026d3 100%)",
                boxShadow: "0 0 42px rgba(244,63,94,0.55)",
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-[44%] overflow-hidden border-t border-fuchsia-400/50"
              style={{
                background: "linear-gradient(180deg, #1b0536, #070112)",
                perspective: "260px",
              }}
            >
              <div
                className="lw-grid-scroll absolute -inset-x-[35%] -top-[10%] bottom-0"
                style={{
                  transform: "rotateX(62deg)",
                  transformOrigin: "top center",
                  backgroundImage:
                    "linear-gradient(to bottom, rgba(232,121,249,0.45) 1.5px, transparent 1.5px), linear-gradient(to right, rgba(34,211,238,0.38) 1.5px, transparent 1.5px)",
                  backgroundSize: "36px 36px",
                }}
              />
            </div>
          </div>
        )}

        {id === "oceano" && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#061124] via-[#0c2748] to-[#071e38]">
            <div
              className="lw-drift-b absolute right-[18%] top-[14%] rounded-full"
              style={{
                width: preview ? "28px" : "68px",
                height: preview ? "28px" : "68px",
                background: "radial-gradient(circle, #fef9c3, #fde68a 60%, transparent 72%)",
                boxShadow: "0 0 36px rgba(254,240,138,0.45)",
              }}
            />
            <svg
              className="lw-wave-slow absolute bottom-[12%] left-0 w-[200%] h-[30%] opacity-55"
              viewBox="0 0 1200 180"
              preserveAspectRatio="none"
            >
              <path
                d="M0,80 C180,25 340,135 520,80 C700,25 880,135 1200,80 L1200,180 L0,180 Z"
                fill="#0e4472"
              />
            </svg>
            <svg
              className="lw-wave-fast absolute bottom-0 left-0 w-[200%] h-[28%] opacity-85"
              viewBox="0 0 1200 180"
              preserveAspectRatio="none"
            >
              <path
                d="M0,100 C160,150 360,50 600,100 C840,150 1040,50 1200,100 L1200,180 L0,180 Z"
                fill="#072a4a"
              />
            </svg>
          </div>
        )}

        {id === "floresta-viva" && (
          <div className="absolute inset-0 bg-gradient-to-b from-[#041310] via-[#0c2d23] to-[#051a14]">
            <div
              className="lw-drift-a absolute inset-0 opacity-60 blur-2xl"
              style={{
                background:
                  "radial-gradient(circle at 45% 40%, rgba(16,185,129,0.34), transparent 55%), radial-gradient(circle at 75% 70%, rgba(132,204,22,0.22), transparent 50%)",
              }}
            />
            {PARTICLES.slice(0, preview ? 5 : 8).map((p, i) => (
              <span
                key={i}
                className="lw-float-up absolute rounded-full bg-lime-300"
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: p.s,
                  height: p.s,
                  animationDelay: p.d,
                  boxShadow: "0 0 12px rgba(190,242,100,0.95)",
                }}
              />
            ))}
            <svg
              className="absolute bottom-0 inset-x-0 w-full h-[30%] opacity-90"
              viewBox="0 0 800 150"
              preserveAspectRatio="none"
            >
              <path
                d="M0,150 L0,90 Q120,40 240,95 T520,85 T800,75 L800,150 Z"
                fill="#03120e"
              />
            </svg>
          </div>
        )}
      </div>
    );
  }
);
LiveWallpaperLayer.displayName = "LiveWallpaperLayer";
