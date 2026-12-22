import React, { useId } from "react";
import type { IconKey } from "../lib/types";

export const ArcoLogo: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg
    className={`arco-logo inline-block align-middle ${className}`}
    viewBox="0 0 40 46"
    aria-hidden="true"
  >
    <path fill="#2fc4b2" d="M2 21C2 10 9 2 18 2v19z" />
    <path fill="#8d6bf2" d="M22 2c9 0 16 8 16 19H22z" />
    <path fill="#ff6f7d" d="M2 25h16v19H2z" />
    <path fill="#b8d83a" d="M22 25h16v19H22z" />
  </svg>
);

export const SunsetMascot: React.FC<{
  size?: "sm" | "md" | "lg";
  className?: string;
}> = ({ size = "md", className = "" }) => {
  const dim =
    size === "lg"
      ? "w-[140px] h-[116px] grande"
      : size === "sm"
        ? "w-[36px] h-[30px]"
        : "w-[44px] h-[38px]";
  return (
    <svg
      className={`sol overflow-visible shrink-0 ${dim} ${className}`}
      viewBox="0 0 120 100"
      aria-hidden="true"
    >
      <g
        className="raios"
        stroke="#ffb066"
        strokeWidth="6"
        strokeLinecap="round"
      >
        <path d="M60 6v12M26 20l8 9M94 20l-8 9M9 52l12 3M111 52l-12 3" />
      </g>
      <path d="M24 74a36 36 0 0172 0z" fill="#ff7a1a" />
      <g className="olhos" fill="#2b2b2f">
        <ellipse cx="48" cy="59" rx="4" ry="6" />
        <ellipse cx="72" cy="59" rx="4" ry="6" />
      </g>
      <path
        d="M53 67q7 6 14 0"
        fill="none"
        stroke="#2b2b2f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M14 80h92M30 89h60M46 97h28"
        stroke="#ff7a1a"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
};

const P = (d: string) => (
  <path
    d={d}
    fill="none"
    stroke="#fff"
    strokeWidth={3}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);

const ICON_DEFS: Record<
  IconKey,
  { from: string; to: string; glyph: React.ReactNode }
> = {
  pasta: {
    from: "#f7b53b",
    to: "#e58a12",
    glyph: (
      <>
        <path d="M7 11h7l3 3h12v15H7z" fill="#fff" />
        <path d="M7 18h22" stroke="#e58a12" strokeWidth={2} />
      </>
    ),
  },
  nota: {
    from: "#3aa0f3",
    to: "#1d64c8",
    glyph: (
      <>
        <path d="M10 7h12l5 5v17H10z" fill="#fff" />
        <path d="M14 16h9M14 20h9M14 24h6" stroke="#1d64c8" strokeWidth={2} />
      </>
    ),
  },
  term: {
    from: "#3b4358",
    to: "#151a27",
    glyph: <path d="M9 12l7 6-7 6M19 25h9" fill="none" stroke="#fff" strokeWidth={3} />,
  },
  calc: {
    from: "#24b89a",
    to: "#0f7d70",
    glyph: (
      <>
        <path d="M10 7h16v22H10z" fill="#fff" />
        <path
          d="M13 10h10v5H13zM13 18h3v3h-3zM20 18h3v3h-3zM13 23h3v3h-3zM20 23h3v3h-3z"
          fill="#0f7d70"
        />
      </>
    ),
  },
  ajuste: {
    from: "#8b93a7",
    to: "#545c72",
    glyph: (
      <>
        <circle
          cx="18"
          cy="18"
          r="8"
          fill="none"
          stroke="#fff"
          strokeWidth={5}
          strokeDasharray="4 2.3"
        />
        <circle cx="18" cy="18" r="5" fill="none" stroke="#fff" strokeWidth={3} />
      </>
    ),
  },
  sunset: {
    from: "#66666e",
    to: "#3b3b41",
    glyph: (
      <>
        <path d="M8 23a10 10 0 0120 0z" fill="#ff7a1a" />
        <g fill="#2b2b2f">
          <circle cx="15" cy="19" r="1.7" />
          <circle cx="21" cy="19" r="1.7" />
        </g>
        <path
          d="M6 26h24M11 30h14M18 6v4M9 10l3 3M27 10l-3 3"
          stroke="#ff7a1a"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </>
    ),
  },
  web: {
    from: "#3f51b5",
    to: "#00897b",
    glyph: (
      <>
        <circle cx="18" cy="18" r="11" fill="#fff" />
        <path d="M24 12l-4 8-8 4 4-8z" fill="#3f51b5" />
      </>
    ),
  },
  loja: {
    from: "#4b8ef7",
    to: "#5b3fd1",
    glyph: (
      <>
        <path d="M8 13h20l-2 17H10z" fill="#fff" />
        {P("M13 14v-2a5 5 0 0110 0v2")}
      </>
    ),
  },
  tinta: {
    from: "#ff8a65",
    to: "#d84374",
    glyph: (
      <>
        {P("M26 8L15 20")}
        <path d="M14 21c-5 0-4 6-8 7 5 3 12 1 11-4z" fill="#fff" />
      </>
    ),
  },
  cobra: {
    from: "#7cc243",
    to: "#2e7d32",
    glyph: P("M9 27h12a4.5 4.5 0 000-9h-6a4.5 4.5 0 010-9h11"),
  },
  velha: {
    from: "#7e6bf2",
    to: "#4b32b8",
    glyph: P("M14 8v20M22 8v20M8 14h20M8 22h20"),
  },
  memo: {
    from: "#f06292",
    to: "#ad1457",
    glyph: (
      <text
        x="18"
        y="25.9"
        fontSize="22"
        fontWeight="700"
        textAnchor="middle"
        fill="#fff"
        fontFamily="system-ui,sans-serif"
      >
        ?
      </text>
    ),
  },
  dado: {
    from: "#ef5350",
    to: "#b71c1c",
    glyph: (
      <>
        <rect x="8" y="8" width="20" height="20" rx="4" fill="#fff" />
        <g fill="#b71c1c">
          <circle cx="13" cy="13" r="2.3" />
          <circle cx="18" cy="18" r="2.3" />
          <circle cx="23" cy="23" r="2.3" />
        </g>
      </>
    ),
  },
  cal: {
    from: "#ff7043",
    to: "#c62828",
    glyph: (
      <>
        <rect x="7" y="9" width="22" height="20" rx="3" fill="#fff" />
        <path d="M7 15h22" stroke="#c62828" strokeWidth={2} />
        <text
          x="18"
          y="26"
          fontSize="10"
          fontWeight="700"
          textAnchor="middle"
          fill="#c62828"
        >
          31
        </text>
      </>
    ),
  },
  cron: {
    from: "#26c6da",
    to: "#00838f",
    glyph: P("M18 10a10 10 0 100 20 10 10 0 100-20M18 14v6l4 3M15 6h6"),
  },
  tarefa: {
    from: "#66bb6a",
    to: "#1b5e20",
    glyph: P("M9 12l3 3 5-6M9 24l3 3 5-6M21 13h7M21 25h7"),
  },
  senha: {
    from: "#ffb300",
    to: "#e65100",
    glyph: (
      <>
        <rect x="9" y="16" width="18" height="13" rx="3" fill="#fff" />
        {P("M13 16v-3a5 5 0 0110 0v3")}
      </>
    ),
  },
  conv: {
    from: "#5c9ded",
    to: "#1e5aa8",
    glyph: P("M9 13h17l-4-4M27 23H10l4 4"),
  },
  mundo: {
    from: "#29b6f6",
    to: "#01579b",
    glyph: P(
      "M18 8a10 10 0 100 20 10 10 0 100-20M8 18h20M18 8c-7 6-7 14 0 20 7-6 7-14 0-20"
    ),
  },
  mon: {
    from: "#455a64",
    to: "#102027",
    glyph: P("M6 20h6l3-9 6 16 3-7h6"),
  },
  livewall: {
    from: "#14b8a6",
    to: "#6366f1",
    glyph: (
      <>
        <rect
          x="6"
          y="8"
          width="24"
          height="20"
          rx="4"
          fill="none"
          stroke="#fff"
          strokeWidth={2.4}
        />
        <path
          d="M7 23q5-5 10 0t12-3"
          fill="none"
          stroke="#fff"
          strokeWidth={2.3}
          strokeLinecap="round"
        />
        <circle cx="13" cy="14" r="2.1" fill="#fde047" />
        <path d="M24 12l2 2-2 2" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  sungit: {
    from: "#ff8c2a",
    to: "#d9530f",
    glyph: (
      <>
        <circle cx="12" cy="11" r="2.5" fill="none" stroke="#fff" strokeWidth={2.4} />
        <circle cx="12" cy="25" r="2.5" fill="none" stroke="#fff" strokeWidth={2.4} />
        <circle cx="24" cy="15" r="2.5" fill="none" stroke="#fff" strokeWidth={2.4} />
        <path
          d="M12 13.5v9M24 17.5c0 4-3 5.5-12 5.5"
          fill="none"
          stroke="#fff"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </>
    ),
  },
};

export const AppIcon: React.FC<{ icon: IconKey; className?: string }> = React.memo(
  ({ icon, className = "w-[42px] h-[42px]" }) => {
    const uid = useId();
    const def = ICON_DEFS[icon] ?? ICON_DEFS.pasta;
    const gradId = `g-${icon}-${uid.replace(/:/g, "")}`;
    return (
      <svg
        className={`shrink-0 align-middle ${className}`}
        viewBox="0 0 36 36"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x2="0" y2="1">
            <stop stopColor={def.from} />
            <stop offset="1" stopColor={def.to} />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="8" fill={def.from} />
        <rect width="36" height="36" rx="8" fill={`url(#${gradId})`} />
        {def.glyph}
      </svg>
    );
  }
);
AppIcon.displayName = "AppIcon";
