export interface TileStyle {
  bg: string;
  top: string;
  bottom: string;
  text: string;
  stroke: string | null;
}

export type ParticleKind = "leaves" | "bubbles" | "stars" | "snow" | "coins" | "none";
export type DecorationKind = "palm" | "ocean" | "galaxy" | "picnic" | "snow" | "map" | "none";

export interface BoardTheme {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  pageBg: string;
  frameBg: string;
  frameBorder: string;
  frameAccent: string;
  boardGap: string;
  tiles: TileStyle[];
  ladderStyle: number;
  tile100: string;
  particle: ParticleKind;
  decoration: DecorationKind;
  snakeFilter: string;
}

const cream = (bg = "#fff4d9", bottom = "#e9d2a6"): TileStyle => ({
  bg,
  top: "#ffffff",
  bottom,
  text: "#3e2615",
  stroke: null,
});

const vivid = (
  bg: string,
  top: string,
  bottom: string,
  stroke: string,
): TileStyle => ({
  bg,
  top,
  bottom,
  text: "#ffffff",
  stroke,
});

const pastel = (bg: string, bottom: string): TileStyle => ({
  bg,
  top: "#ffffff",
  bottom,
  text: "#1e293b",
  stroke: null,
});

export const boardThemes: BoardTheme[] = [
  {
    id: 0,
    slug: "tropical_jungle",
    name: "Hutan Tropis",
    tagline: "Bambu, daun palem, ular hutan",
    pageBg:
      "radial-gradient(ellipse at 50% 22%, #5eea92 0%, #22c55e 30%, #15803d 65%, #0f3d1e 100%)",
    frameBg: "linear-gradient(145deg, #a9713f, #7a4a22 45%, #4a2b11)",
    frameBorder: "#22c55e",
    frameAccent: "#2f5211",
    boardGap: "#1b3d0f",
    tiles: [
      vivid("#22c55e", "#5eea92", "#15803d", "#0f3d1e"),
      cream("#fff7e6", "#f2dcb4"),
      cream("#facc15", "#d19a05"),
      vivid("#ea580c", "#fb923c", "#c2410c", "#7c2d12"),
      vivid("#16a34a", "#4ade80", "#166534", "#14532d"),
      cream("#fff7e6", "#f2dcb4"),
      vivid("#f97316", "#fdba74", "#c2410c", "#7c2d12"),
    ],
    ladderStyle: 1,
    tile100: "🚩",
    particle: "leaves",
    decoration: "palm",
    snakeFilter: "none",
  },
  {
    id: 1,
    slug: "underwater_ocean",
    name: "Dunia Bawah Laut",
    tagline: "Tangga tali kapal, belut laut, gelembung",
    pageBg:
      "radial-gradient(ellipse at 50% 10%, #7dd3fc 0%, #0ea5e9 28%, #0369a1 62%, #082f49 100%)",
    frameBg: "linear-gradient(145deg, #b07b46, #7c4f26 45%, #3f2410)",
    frameBorder: "#14b8a6",
    frameAccent: "#0c4a6e",
    boardGap: "#07364f",
    tiles: [
      vivid("#0ea5e9", "#7dd3fc", "#0369a1", "#082f49"),
      cream("#fef3c7", "#fde68a"),
      vivid("#fb7185", "#fda4af", "#e11d48", "#881337"),
      vivid("#14b8a6", "#5eead4", "#0d9488", "#134e4a"),
      vivid("#0284c7", "#7dd3fc", "#075985", "#082f49"),
      cream("#fef3c7", "#fde68a"),
      vivid("#06b6d4", "#67e8f9", "#0e7490", "#164e63"),
    ],
    ladderStyle: 5,
    tile100: "🐚",
    particle: "bubbles",
    decoration: "ocean",
    snakeFilter: "hue-rotate(175deg) saturate(1.15) brightness(0.92)",
  },
  {
    id: 2,
    slug: "galaxy_space",
    name: "Petualangan Galaksi",
    tagline: "Tangga neon cyan, ular kosmik berbintang",
    pageBg:
      "radial-gradient(ellipse at 50% 35%, #4c1d95 0%, #2e1065 30%, #1e1b4b 60%, #050314 100%)",
    frameBg: "linear-gradient(145deg, #334155, #1e293b 45%, #020617)",
    frameBorder: "#22d3ee",
    frameAccent: "#6d28d9",
    boardGap: "#0f0a2e",
    tiles: [
      vivid("#6d28d9", "#a78bfa", "#5b21b6", "#3b0764"),
      vivid("#1e3a8a", "#60a5fa", "#1e40af", "#172554"),
      cream("#fefce8", "#eae5a8"),
      vivid("#db2777", "#f472b6", "#be185d", "#831843"),
      vivid("#7c3aed", "#c4b5fd", "#6d28d9", "#4c1d95"),
      cream("#fefce8", "#eae5a8"),
      vivid("#2563eb", "#93c5fd", "#1d4ed8", "#1e3a8a"),
    ],
    ladderStyle: 0,
    tile100: "⭐",
    particle: "stars",
    decoration: "galaxy",
    snakeFilter: "hue-rotate(250deg) saturate(1.4) brightness(0.9)",
  },
  {
    id: 3,
    slug: "healthy_picnic",
    name: "Dapur & Piknik Gizi",
    tagline: "Bingkai talenan, taplak piknik, ular buah",
    pageBg:
      "radial-gradient(ellipse at 50% 35%, #fef9c3 0%, #fde68a 28%, #f59e0b 62%, #b45309 100%)",
    frameBg: "linear-gradient(145deg, #d6a469, #a16207 45%, #713f12)",
    frameBorder: "#6ee7b7",
    frameAccent: "#7c2d12",
    boardGap: "#713f12",
    tiles: [
      pastel("#6ee7b7", "#34d399"),
      pastel("#fef9c3", "#fde047"),
      pastel("#fda4af", "#fb7185"),
      pastel("#fde047", "#facc15"),
      pastel("#a7f3d0", "#6ee7b7"),
      pastel("#fef3c7", "#fde047"),
      pastel("#fecdd3", "#fda4af"),
    ],
    ladderStyle: 3,
    tile100: "🧺",
    particle: "none",
    decoration: "picnic",
    snakeFilter: "hue-rotate(25deg) saturate(1.3) brightness(1.08)",
  },
  {
    id: 4,
    slug: "snow_kingdom",
    name: "Kerajaan Salju",
    tagline: "Bingkai kristal es, salju turun, ular salju",
    pageBg:
      "radial-gradient(ellipse at 50% 20%, #e0f2fe 0%, #bae6fd 28%, #7dd3fc 60%, #0369a1 100%)",
    frameBg: "linear-gradient(145deg, #e0f2fe, #a5d8f5 45%, #6baed6)",
    frameBorder: "#a5b4fc",
    frameAccent: "#0369a1",
    boardGap: "#5e9dc6",
    tiles: [
      pastel("#f8fafc", "#dbeafe"),
      pastel("#7dd3fc", "#38bdf8"),
      pastel("#99f6e4", "#5eead4"),
      pastel("#a5b4fc", "#818cf8"),
      pastel("#e0f2fe", "#bae6fd"),
      pastel("#bae6fd", "#7dd3fc"),
      pastel("#c7d2fe", "#a5b4fc"),
    ],
    ladderStyle: 4,
    tile100: "🏰",
    particle: "snow",
    decoration: "snow",
    snakeFilter: "brightness(1.25) saturate(0.55) hue-rotate(185deg)",
  },
  {
    id: 5,
    slug: "treasure_map",
    name: "Peta Harta Karun",
    tagline: "Perkamen peta kuno, peti harta di petak 100",
    pageBg:
      "radial-gradient(ellipse at 50% 40%, #fef3c7 0%, #fde68a 30%, #d97706 60%, #0d9488 100%)",
    frameBg: "linear-gradient(145deg, #92400e, #78350f 45%, #451a03)",
    frameBorder: "#fbbf24",
    frameAccent: "#422006",
    boardGap: "#78350f",
    tiles: [
      cream("#fde68a", "#f5c449"),
      vivid("#f59e0b", "#fcd34d", "#d97706", "#92400e"),
      vivid("#0d9488", "#2dd4bf", "#0f766e", "#134e4a"),
      vivid("#dc2626", "#fca5a5", "#b91c1c", "#7f1d1d"),
      cream("#fde68a", "#f5c449"),
      vivid("#b45309", "#f59e0b", "#92400e", "#78350f"),
      vivid("#0891b2", "#22d3ee", "#0e7490", "#155e75"),
    ],
    ladderStyle: 2,
    tile100: "💰",
    particle: "coins",
    decoration: "map",
    snakeFilter: "sepia(0.28) saturate(1.25) hue-rotate(-12deg)",
  },
];
