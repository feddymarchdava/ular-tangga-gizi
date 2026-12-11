import { memo, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { maps } from "../data/maps";
import { boardThemes } from "../data/boardThemes";
import { BoardSnakes } from "./BoardSnake";
import { center } from "../engine/boardGeometry";
import { pawnColors, type Game, type MovementSpeed } from "../engine/game";
import { pawnImage } from "./PawnIcon";

// Angka kotak 1–100: satu ukuran, satu ketebalan, satu posisi tengah untuk semua kotak.
// Baseline digeser sedikit ke bawah agar glyph benar-benar terlihat di tengah kotak.
const NUMBER_SIZE = 36;
const NUMBER_BASELINE = 13;
const NUMBER_STROKE = 5; // garis tepi tema (teks putih di ubin vivid)
const NUMBER_HALO = 7; // halo terang agar angka tetap terbaca di atas ular/tangga

// Ukuran kotak gambar pion di papan. PNG pion berkanvas 512×512 dengan isi
// pion terpusat (±85,5% tinggi kanvas), sehingga kotak 76 menghasilkan tinggi
// tampak pion ±65 satuan dari kotak 100 (rentang target 62–68%) dan tetap
// terpusat di tengah kotak — pion tidak mepet ke garis tepi kotak.
const BOARD_PAWN_SIZE = 76;

// Skala tumpukan: bidak mengecil bertahap saat 2–4 pion berada di petak yang
// sama supaya semua tetap proporsional & muat di dalam kotak.
//   1 pion → 1.00 | 2 pion → 0.82 | 3 pion → 0.74 | 4 pion → 0.66
const PAWN_STACK_SCALE = [1, 0.82, 0.74, 0.66];

const rainbowRungs = [
  "#ef4444",
  "#f97316",
  "#facc15",
  "#22c55e",
  "#3b82f6",
  "#9333ea",
];

/**
 * Ikon Kotak Misteri: kotak hadiah bertanda "?" di pojok kanan atas petak.
 * Total jejak ±27×27 (±27% petak 100), berupa piringan terang + kotak oranye
 * cerah agar tetap terbaca di semua 7 tema papan tanpa menutupi angka tengah.
 */
function MysteryBoxIcon({ x, y }: { x: number; y: number }) {
  return (
    <g
      className="mystery-box"
      transform={`translate(${x} ${y})`}
      pointerEvents="none"
      aria-hidden="true"
    >
      {/* piringan terang agar ikon cerah tetap terlihat di semua tema */}
      <rect
        x="-13.5"
        y="-13.5"
        width="27"
        height="27"
        rx="6.5"
        fill="#fffef8"
        opacity="0.9"
      />
      {/* badan kotak hadiah */}
      <rect
        x="-11"
        y="-5"
        width="22"
        height="18"
        rx="4"
        fill="#ff9f1c"
        stroke="#7c3f00"
        strokeWidth="2"
      />
      {/* tutup kotak lebih terang */}
      <rect x="-11" y="-5" width="22" height="6.5" rx="3" fill="#ffd166" />
      {/* busur pita di atas kotak */}
      <path
        d="M0 -5.5 C -1.5 -10.5 -7 -12 -7 -8 C -7 -5.5 -3.5 -5 0 -5.5 Z"
        fill="#ffe08a"
        stroke="#7c3f00"
        strokeWidth="1.4"
      />
      <path
        d="M0 -5.5 C 1.5 -10.5 7 -12 7 -8 C 7 -5.5 3.5 -5 0 -5.5 Z"
        fill="#ffe08a"
        stroke="#7c3f00"
        strokeWidth="1.4"
      />
      {/* tanda tanya putih dengan garis tepi cokelat */}
      <text
        x="0"
        y="9"
        textAnchor="middle"
        fontSize="13.5"
        fontWeight="900"
        fill="#ffffff"
        stroke="#7c3f00"
        strokeWidth="2.2"
        paintOrder="stroke"
        fontFamily='"Fredoka Variable", Fredoka, "Trebuchet MS", sans-serif'
      >
        ?
      </text>
    </g>
  );
}

function Ladder({
  from,
  to,
  themeStyle,
}: {
  from: number;
  to: number;
  themeStyle: number;
}) {
  const a = center(from),
    b = center(to),
    dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy),
    count = Math.max(3, Math.round(len / 33)),
    style = themeStyle % 6;

  // Style 1: Bamboo ladder with rope knots & leaves
  if (style === 1) {
    const segs = Math.max(3, Math.round(len / 48));
    return (
      <g
        transform={`translate(${a.x} ${a.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
        strokeLinecap="round"
      >
        {Array.from({ length: count }, (_, i) => {
          const x = ((i + 0.5) * len) / count;
          return (
            <g key={i}>
              <path d={`M${x} -14 v28`} stroke="#3a5c14" strokeWidth="10" />
              <path d={`M${x} -14 v28`} stroke="#9cd645" strokeWidth="6" />
              <path d={`M${x - 1} -14 v28`} stroke="#dcf78a" strokeWidth="2" />
            </g>
          );
        })}
        {[-15, 15].map((y) => (
          <g key={y}>
            <path d={`M0 ${y} h${len}`} stroke="#3a5c14" strokeWidth="12" />
            <path d={`M0 ${y} h${len}`} stroke="#7ec234" strokeWidth="8" />
            <path d={`M0 ${y - 2} h${len}`} stroke="#c9f073" strokeWidth="2" />
            {Array.from({ length: segs - 1 }, (_, j) => {
              const nx = ((j + 1) * len) / segs;
              return (
                <path
                  key={j}
                  d={`M${nx} ${y - 4} v8`}
                  stroke="#3a5c14"
                  strokeWidth="3"
                />
              );
            })}
          </g>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const x = ((i + 0.5) * len) / count;
          return (
            <g key={"k" + i} stroke="#6b441f" strokeWidth="2.5">
              <path d={`M${x - 3} -19 l6 8`} stroke="#d8a05a" />
              <path d={`M${x - 3} 11 l6 8`} stroke="#d8a05a" />
            </g>
          );
        })}
        <ellipse
          cx={len * 0.28}
          cy="-23"
          rx="9"
          ry="4"
          transform={`rotate(-25 ${len * 0.28} -23)`}
          fill="#6bc435"
          stroke="#2f5211"
          strokeWidth="2"
        />
        <ellipse
          cx={len * 0.72}
          cy="23"
          rx="9"
          ry="4"
          transform={`rotate(25 ${len * 0.72} 23)`}
          fill="#6bc435"
          stroke="#2f5211"
          strokeWidth="2"
        />
      </g>
    );
  }

  // Style 2: Rustic tree-branch bridge with plank rungs & leaves
  if (style === 2) {
    const waveA = `M 0 -16 Q ${len * 0.3} -21 ${len * 0.55} -14 T ${len} -16`;
    const waveB = `M 0 16 Q ${len * 0.35} 12 ${len * 0.65} 20 T ${len} 16`;
    return (
      <g
        transform={`translate(${a.x} ${a.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
        strokeLinecap="round"
        fill="none"
      >
        {Array.from({ length: count }, (_, i) => {
          const x = ((i + 0.5) * len) / count;
          const tilt = i % 2 ? 2 : -2;
          return (
            <g key={i} transform={`rotate(${tilt} ${x} 0)`}>
              <path d={`M${x} -17 v34`} stroke="#4a2b12" strokeWidth="12" />
              <path d={`M${x} -17 v34`} stroke="#b87a42" strokeWidth="8" />
              <path d={`M${x - 1.5} -16 v32`} stroke="#deb07a" strokeWidth="2.5" />
              <circle cx={x} cy="-12" r="2" fill="#4a2b12" />
              <circle cx={x} cy="12" r="2" fill="#4a2b12" />
            </g>
          );
        })}
        <path d={waveA} stroke="#45270f" strokeWidth="13" />
        <path d={waveA} stroke="#8a5328" strokeWidth="8" />
        <path d={waveB} stroke="#45270f" strokeWidth="13" />
        <path d={waveB} stroke="#8a5328" strokeWidth="8" />
        <ellipse
          cx={len * 0.22}
          cy="-24"
          rx="8"
          ry="4"
          transform={`rotate(-30 ${len * 0.22} -24)`}
          fill="#62bf36"
          stroke="#2b5212"
          strokeWidth="2"
        />
        <ellipse
          cx={len * 0.78}
          cy="24"
          rx="8"
          ry="4"
          transform={`rotate(28 ${len * 0.78} 24)`}
          fill="#7cd145"
          stroke="#2b5212"
          strokeWidth="2"
        />
      </g>
    );
  }

  // Style 5: Rope & vine garden bridge
  if (style === 5) {
    return (
      <g
        transform={`translate(${a.x} ${a.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
        strokeLinecap="round"
        fill="none"
      >
        {Array.from({ length: count }, (_, i) => {
          const x = ((i + 0.5) * len) / count;
          return (
            <g key={i}>
              <path d={`M${x} -15 v30`} stroke="#543217" strokeWidth="11" />
              <path d={`M${x} -15 v30`} stroke="#c98e4e" strokeWidth="7" />
              <path d={`M${x - 1.5} -14 v28`} stroke="#f0c78e" strokeWidth="2" />
            </g>
          );
        })}
        {[-15, 15].map((y) => (
          <g key={y}>
            <path d={`M0 ${y} h${len}`} stroke="#66401d" strokeWidth="10" />
            <path
              d={`M0 ${y} h${len}`}
              stroke="#dfb16b"
              strokeWidth="6"
              strokeDasharray="6 4"
            />
          </g>
        ))}
        <path
          d={`M ${len * 0.1} -15 Q ${len * 0.35} -22 ${len * 0.6} -13 T ${len * 0.9} -15`}
          stroke="#4ea832"
          strokeWidth="3.5"
        />
        <ellipse
          cx={len * 0.45}
          cy="-21"
          rx="7"
          ry="3.5"
          fill="#78d94c"
          stroke="#295913"
          strokeWidth="1.5"
        />
        <ellipse
          cx={len * 0.68}
          cy="21"
          rx="7"
          ry="3.5"
          fill="#78d94c"
          stroke="#295913"
          strokeWidth="1.5"
        />
      </g>
    );
  }

  // Styles 0 (Rainbow), 3 (Classic Wood), 4 (Sky Aqua)
  const railBorder = style === 4 ? "#0e5c7d" : "#703c14";
  const railFill = style === 4 ? "#26c4eb" : "#e3953d";
  const railHi = style === 4 ? "#99f3ff" : "#ffe08c";

  return (
    <g
      transform={`translate(${a.x} ${a.y}) rotate(${(Math.atan2(dy, dx) * 180) / Math.PI})`}
      strokeLinecap="round"
    >
      {Array.from({ length: count }, (_, i) => {
        const x = ((i + 0.5) * len) / count;
        const rungColor =
          style === 0
            ? rainbowRungs[i % rainbowRungs.length]
            : style === 4
              ? "#4de0f5"
              : "#f0ab51";
        return (
          <g key={i}>
            <path d={`M${x} -14 v28`} stroke={railBorder} strokeWidth="11" />
            <path d={`M${x} -14 v28`} stroke={rungColor} strokeWidth="7" />
            <path d={`M${x - 1.5} -13 v26`} stroke="#ffffff66" strokeWidth="2" />
          </g>
        );
      })}
      {[-15, 15].map((y) => (
        <g key={y}>
          <path d={`M0 ${y} h${len}`} stroke={railBorder} strokeWidth="12" />
          <path d={`M0 ${y - 0.5} h${len}`} stroke={railFill} strokeWidth="7.5" />
          <path d={`M0 ${y - 2} h${len}`} stroke={railHi} strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

export const MapArt = memo(function MapArt({
  index,
  themeIndex,
  showMystery = false,
}: {
  index: number;
  themeIndex: number;
  /** Kotak Misteri hanya digambar saat mode kuis/pertanyaan aktif. */
  showMystery?: boolean;
}) {
  const map = maps[index];
  const theme = boardThemes[themeIndex] ?? boardThemes[0];
  return (
    <>
      <rect x="0" y="0" width="1000" height="1000" rx="14" fill={theme.boardGap} />
      <g>
        {Array.from({ length: 100 }, (_, i) => {
          const { x, y } = center(i + 1);
          const row = Math.floor(i / 10);
          const col = i % 10;
          const t =
            theme.tiles[(row * 3 + col * 2 + (i % 2)) % theme.tiles.length];
          return (
            <g key={i}>
              <rect
                x={x - 47}
                y={y - 47}
                width="94"
                height="94"
                rx="11"
                fill={t.bottom}
              />
              <rect
                x={x - 47}
                y={y - 47}
                width="94"
                height="89"
                rx="11"
                fill={t.bg}
              />
              <rect
                x={x - 43}
                y={y - 44}
                width="86"
                height="16"
                rx="7"
                fill={t.top}
                opacity="0.38"
              />
            </g>
          );
        })}
      </g>
      {/* Angka kotak digambar sebelum tangga & ular agar berada DI BAWAHNYA.
          Urutan layer (bawah → atas): background kotak → angka → tangga & ular → bidak. */}
      <g className="tile-numbers" pointerEvents="none">
        {Array.from({ length: 100 }, (_, i) => {
          const cell = i + 1;
          const p = center(cell);
          const row = Math.floor(i / 10);
          const col = i % 10;
          const t =
            theme.tiles[(row * 3 + col * 2 + (i % 2)) % theme.tiles.length];
          return (
            <text
              key={i}
              x={p.x}
              y={p.y + NUMBER_BASELINE}
              textAnchor="middle"
              fill={t.text}
              stroke={t.stroke ?? "#fffaf0"}
              strokeWidth={t.stroke ? NUMBER_STROKE : NUMBER_HALO}
              paintOrder="stroke"
              fontSize={NUMBER_SIZE}
              fontWeight="800"
            >
              {cell}
            </text>
          );
        })}
      </g>
      {Object.entries(map.ladders).map(([a, b]) => (
        <Ladder key={a} from={+a} to={b} themeStyle={theme.ladderStyle} />
      ))}
      <BoardSnakes
        routes={map.snakes}
        boardIndex={index}
        snakeFilter={theme.snakeFilter}
      />
      {/* Kotak Misteri digambar setelah angka, tangga & ular — namun sebelum
          bidak — supaya berada di atas warna kotak & angka tanpa menutupi pion. */}
      {showMystery &&
        map.mystery.map((cell) => {
          const p = center(cell);
          return <MysteryBoxIcon key={cell} x={p.x + 31.5} y={p.y - 31.5} />;
        })}
      {/* Badge finish dipindah ke sudut kotak 100 agar angka 100 tetap di tengah. */}
      <g className="finish-badge">
        <rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="13"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          opacity="0.55"
        />
        <circle cx="79" cy="79" r="13" fill="#ffffff" opacity="0.9" />
        <text x="79" y="85" textAnchor="middle" fontSize="17">
          {theme.tile100}
        </text>
      </g>
    </>
  );
});
const speedFactor: Record<MovementSpeed, number> = {
  slow: 1.7,
  medium: 1,
  fast: 0.45,
};
/** Durasi geser bidak keluar dari dok tunggu → Kotak 1. */
export function dockExitDuration(
  reduced: boolean,
  _speed: MovementSpeed = "medium",
) {
  if (reduced) return 140;
  return 1100;
}
function dockExitEase(t: number) {
  const curve = (u: number, p1: number, p2: number) =>
    3 * (1 - u) ** 2 * u * p1 + 3 * (1 - u) * u ** 2 * p2 + u ** 3;
  let low = 0,
    high = 1,
    u = t;
  for (let i = 0; i < 12; i++) {
    u = (low + high) / 2;
    if (curve(u, 0.22, 0.3) < t) low = u;
    else high = u;
  }
  return curve(u, 0.9, 1);
}
export function delayFor(
  g: Game,
  reduced: boolean,
  speed: MovementSpeed = "medium",
) {
  const factor = speedFactor[speed];
  // Lemparan dadu punya tempo konsisten di semua mode dan pilihan kecepatan;
  // pilihan kecepatan hanya mengatur gerakan bidak setelah dadu berhenti.
  if (g.phase === "roll") return reduced ? 110 : 1000;
  if (g.phase === "step") {
    // Bidak keluar dari dok tunggu (Wajib Dadu 6) → Kotak 1: geseran lebih panjang.
    const fromDock =
      g.rules.forceSix && g.origin === 0 && g.players[g.turn].pos === 1;
    if (fromDock) return dockExitDuration(reduced, speed);
    return reduced ? 80 : Math.round(220 * factor);
  }
  if (g.phase === "capture") return reduced ? 140 : Math.round(720 * factor);
  if (g.phase === "special") {
    const a = center(g.origin),
      b = center(g.players[g.turn].pos);
    return reduced
      ? 145
      : Math.round(
          (200 + Math.min(1030, 620 + Math.hypot(b.x - a.x, b.y - a.y) * 0.65)) *
            factor,
        );
  }
  return 0;
}
function DockEntryOverlay({
  g,
  playerIndex,
  source,
  reduced,
}: {
  g: Game;
  playerIndex: number;
  source?: { x: number; y: number };
  reduced: boolean;
}) {
  const imageRef = useRef<HTMLImageElement>(null),
    paused = useRef(g.paused);
  paused.current = g.paused;
  useLayoutEffect(() => {
    const image = imageRef.current,
      destination = document.querySelector<SVGCircleElement>("[data-tile-center='1']"),
      board = document.querySelector<SVGSVGElement>("svg.board");
    if (!image || !destination || !board) return;
    const targetRect = destination.getBoundingClientRect(),
      boardRect = board.getBoundingClientRect();
    if (!boardRect.width || !targetRect.width) return;
    const from = source ?? { x: targetRect.left + targetRect.width / 2, y: window.innerHeight },
      to = { x: targetRect.left + targetRect.width / 2, y: targetRect.top + targetRect.height / 2 },
      size = boardRect.width * BOARD_PAWN_SIZE / 1000,
      duration = dockExitDuration(reduced),
      started = performance.now();
    let frame = 0,
      elapsed = 0,
      last = started;
    const paint = (now: number) => {
      if (!paused.current) elapsed += now - last;
      last = now;
      const t = Math.min(1, elapsed / duration),
        progress = dockExitEase(t),
        lift = reduced ? 0 : Math.sin(t * Math.PI) * boardRect.width * 0.03,
        scale = 1 + (reduced ? 0 : Math.sin(t * Math.PI) * 0.055),
        x = from.x + (to.x - from.x) * progress,
        y = from.y + (to.y - from.y) * progress - lift;
      image.style.width = `${size}px`;
      image.style.height = `${size}px`;
      image.style.transform = `translate3d(${x - size / 2}px,${y - size / 2}px,0) scale(${scale})`;
      if (t < 1) frame = requestAnimationFrame(paint);
    };
    paint(started);
    return () => cancelAnimationFrame(frame);
  }, [source?.x, source?.y, reduced]);
  const player = g.players[playerIndex];
  if (!player) return null;
  return createPortal(
    <div className="pawn-flight-overlay" aria-hidden="true">
      <img ref={imageRef} src={pawnImage(player.icon)} alt="" className="pawn-flight-image" />
    </div>,
    document.body,
  );
}

function Pawn({
  g,
  i,
  reduced,
  speed,
}: {
  g: Game;
  i: number;
  reduced: boolean;
  speed: MovementSpeed;
}) {
  const ref = useRef<SVGGElement>(null),
    p = g.players[i],
    peers = g.players.filter((v) => v.pos === p.pos),
    slot = peers.indexOf(p);
  const end = center(p.pos),
    dx = peers.length > 1 ? (slot % 2 ? 20 : -18) : 0,
    dy = peers.length > 1 ? (slot > 1 ? 25 : -8) : 7;
  const pos = useRef({ x: end.x + dx, y: end.y + dy }),
    paused = useRef(g.paused);
  paused.current = g.paused;
  useLayoutEffect(() => {
    const node = ref.current!;
    const a = { ...pos.current },
      b = { x: end.x + dx, y: end.y + dy };
    const moving = i === g.turn,
      special = moving && g.phase === "special",
      step = moving && g.phase === "step",
      capture = g.phase === "capture" && !moving && (a.x !== b.x || a.y !== b.y),
      back = moving && g.phase === "feedback" && g.result !== "correct";
    const path =
      special && g.origin > p.pos
        ? (document.getElementById(
            "snake-" + g.origin,
          ) as unknown as SVGPathElement)
        : null;
    const factor = speedFactor[speed];
    const len = path?.getTotalLength() ?? 0,
      time =
        special || step || capture
          ? delayFor(g, reduced, speed)
          : reduced
            ? 90
            : Math.round((back ? 280 : 200) * factor);
    let frame = 0,
      elapsed = 0,
      last = performance.now();
    const draw = (now: number) => {
      if (!paused.current) elapsed += now - last;
      last = now;
      const t = Math.min(1, elapsed / time),
        travel =
          special && !reduced
            ? Math.max(0, (elapsed - 190 * factor) / (time - 190 * factor))
            : t,
        ease = (1 - Math.cos(Math.min(1, travel) * Math.PI)) / 2,
        arc = Math.sin(t * Math.PI);
      let x = a.x + (b.x - a.x) * ease,
        y = a.y + (b.y - a.y) * ease;
      if (path) {
        const point = path.getPointAtLength(ease * len);
        x = point.x + (1 - ease) * (a.x - center(g.origin).x) + ease * dx;
        y = point.y + (1 - ease) * (a.y - center(g.origin).y) + ease * dy;
      }
      if (!reduced && (step || back || capture))
        y -= arc * (capture ? 32 : back ? 10 : 24);
      const shake =
        path && !reduced && elapsed < 190 * factor
          ? Math.sin(elapsed / 17) * 3
          : 0;
      const squash =
        step && !reduced
          ? Math.max(0, Math.sin(((t - 0.7) / 0.3) * Math.PI)) *
            Number(t > 0.7) *
            0.09
          : 0;
      // Skala bertahap mengikuti jumlah pion di petak yang sama (2–4 pion)
      // agar tumpukan tetap proporsional & tidak melampaui kotak.
      const stackScale =
        PAWN_STACK_SCALE[Math.min(peers.length, PAWN_STACK_SCALE.length) - 1];
      const scale = stackScale;
      // Transform gerak hanya translate + scale (tanpa rotasi) agar gambar
      // pion selalu berdiri tegak saat melangkah, naik tangga, & turun ular.
      node.style.transform = `translate3d(${x + shake}px,${y}px,0) scale(${scale * (1 + squash)},${scale * (1 - squash)})`;
      pos.current = { x, y };
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [
    end.x,
    end.y,
    dx,
    dy,
    peers.length,
    g.phase,
    g.turn,
    g.origin,
    g.rules.forceSix,
    p.pos,
    reduced,
    speed,
  ]);
  return (
    <g
      ref={ref}
      aria-label={`${p.name}, pion ${pawnColors[p.icon % 4]}, petak ${p.pos}`}
    >
      {i === g.turn &&
        g.phase === "special" &&
        p.pos > g.origin &&
        !reduced && (
          <g
            className="sparkles"
            aria-hidden="true"
            fill="#fff290"
            stroke="#ac711f"
            strokeWidth="2"
          >
            <path d="M-28 4l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
            <path d="M20 19l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
          </g>
        )}
      {/* Gambar pion PNG transparan: kotak 76×76 (isi pion terpusat), tinggi
          tampak ±65% kotak 100, terpusat di tengah kotak. preserveAspectRatio
          "meet" = object-contain; pointer-events none; tanpa bayangan. */}
      <image
        href={pawnImage(p.icon)}
        x={-BOARD_PAWN_SIZE / 2}
        y={-BOARD_PAWN_SIZE / 2}
        width={BOARD_PAWN_SIZE}
        height={BOARD_PAWN_SIZE}
        preserveAspectRatio="xMidYMid meet"
        className="board-pawn-img"
        aria-hidden="true"
      />
    </g>
  );
}
export function Board({
  g,
  reduced,
  speed = "medium",
  themeIndex = 0,
  dockOrigins,
}: {
  g: Game;
  reduced: boolean;
  speed?: MovementSpeed;
  themeIndex?: number;
  dockOrigins?: Record<number, { x: number; y: number }>;
}) {
  const current = g.players[g.turn],
    c = center(Math.max(1, current.pos)),
    dockEntry = g.rules.forceSix && g.phase === "step" && g.origin === 0 && current.pos === 1;
  return (
    <svg
      className="board"
      viewBox="0 0 1000 1000"
      role="img"
      aria-label={`Papan ${maps[g.map].name}, 100 petak`}
    >
      <MapArt
        index={g.map}
        themeIndex={themeIndex}
        showMystery={g.rules.quizEnabled}
      />
      {current.pos >= 1 &&
        (g.phase === "step" ||
          g.phase === "feedback" ||
          g.phase === "capture") && (
          <rect
            key={current.pos + "-" + g.phase}
            className="tile-pulse"
            x={c.x - 47}
            y={c.y - 47}
            width="94"
            height="94"
            rx="7"
            fill={
              g.phase === "capture"
                ? "#ff8450"
                : g.phase === "feedback" && g.result !== "correct"
                  ? "#ff78aa"
                  : "#ffffa2"
            }
            opacity=".28"
          />
        )}
      {dockEntry && (
        <DockEntryOverlay
          g={g}
          playerIndex={g.turn}
          source={dockOrigins?.[g.turn]}
          reduced={reduced}
        />
      )}
      {g.players.map((p, i) =>
        p.pos >= 1 && !(dockEntry && i === g.turn) ? (
          <Pawn
            key={i}
            g={g}
            i={i}
            reduced={reduced}
            speed={speed}
          />
        ) : null,
      )}
      <circle
        cx={center(1).x}
        cy={center(1).y}
        r="2"
        fill="transparent"
        pointerEvents="none"
        data-tile-center="1"
        aria-hidden="true"
      />
    </svg>
  );
}
