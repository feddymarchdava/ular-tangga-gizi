import { useId } from "react";
import shapes from "../assets/snakes/shapes.json";
import { center } from "../engine/boardGeometry";
import { snakeLayout } from "../engine/snakeGeometry";

const sprites = import.meta.glob<string>("../assets/snakes/*.webp", {
  eager: true, import: "default",
});
const byLength = [
  ["plum", "jeruk", "lemon", "nila"],
  ["koral", "toska", "zamrud", "kayu-manis"],
  ["daun", "mangga", "bluberi", "rasberi"],
];

export function BoardSnakes({ routes, boardIndex, snakeFilter = "none" }: {
  routes: Record<number, number>;
  boardIndex: number;
  snakeFilter?: string;
}) {
  const counts = byLength.map(() => boardIndex);
  return Object.entries(routes).map(([start, to], i) => {
    const from = Number(start);
    const head = center(from), tail = center(to);
    const distance = Math.hypot(tail.x - head.x, tail.y - head.y);
    const size = distance < 230 ? 0 : distance < 390 ? 1 : 2;
    const pool = byLength[size];
    const name = pool[counts[size]++ % pool.length];
    return <BoardSnake key={from} from={from} to={to} name={name} variation={i + boardIndex} snakeFilter={snakeFilter} />;
  });
}

function BoardSnake({ from, to, name, variation, snakeFilter = "none" }: {
  from: number;
  to: number;
  name: string;
  variation: number;
  snakeFilter?: string;
}) {
  const head = center(from);
  const tail = center(to);
  const shape = shapes.find(item => item.name === name)!;
  const { path, head: headPiece, body } = snakeLayout(shape, head, tail, variation);
  const href = sprites[`../assets/snakes/${name}.webp`];
  // ID clipPath harus unik per ular dan aman dipakai di `url(#...)`.
  const uid = `snake-${from}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return <g style={snakeFilter && snakeFilter !== "none" ? { filter: snakeFilter } : undefined}>
    <path id={`snake-${from}`} d={path} fill="none" />
    {body ? <>
      <defs>
        <clipPath id={`${uid}-head`}>
          <rect x="0" y={headPiece.top} width={shape.width} height={headPiece.bottom - headPiece.top} />
        </clipPath>
        <clipPath id={`${uid}-body`}>
          <rect x="0" y={body.top} width={shape.width} height={body.bottom - body.top} />
        </clipPath>
      </defs>
      {/* Badan lebih dulu, lalu kepala di atasnya agar sambungan leher rapi.
          Clip dipasang pada <image> supaya koordinatnya pasti ruang sprite. */}
      <g transform={body.matrix}>
        <image
          href={href}
          width={shape.width}
          height={shape.height}
          clipPath={`url(#${uid}-body)`}
        />
      </g>
      <g transform={headPiece.matrix}>
        <image
          href={href}
          width={shape.width}
          height={shape.height}
          clipPath={`url(#${uid}-head)`}
        />
      </g>
    </> : <g transform={headPiece.matrix}>
      <image href={href} width={shape.width} height={shape.height} />
    </g>}
  </g>;
}
