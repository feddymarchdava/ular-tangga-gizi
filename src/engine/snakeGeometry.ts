// Perhitungan ukuran & posisi sprite ular di papan.
// Dipisah dari komponen agar bisa diuji tanpa merender SVG.

export interface SnakeShape {
  width: number;
  height: number;
  /** Lebar badan sprite (px gambar) diukur pada bagian tengah badan. */
  body: number;
  /** Koordinat y sprite tempat kepala berakhir (leher). */
  neck: number;
  line: number[][];
}

export interface Point {
  x: number;
  y: number;
}

/** Lebar kanvas sprite maksimum di papan (px, skala viewBox 1000). */
export const MAX_CANVAS_WIDTH = 96;
/**
 * Lebar badan maksimum di papan (px). Ular dengan rute sangat panjang
 * (mis. 99 → 2) sebelumnya ikut melebar sampai ±39 px; batas ini membuat
 * badannya tetap ramping seperti ular lain di papan.
 */
export const MAX_BODY_WIDTH = 30;
/**
 * Skala memanjang maksimum untuk kepala. Tanpa batas ini kepala ikut melar
 * mengikuti panjang rute (mis. 1.06x) sehingga terlihat besar.
 */
export const MAX_HEAD_ALONG = 0.55;

export interface SnakePiece {
  matrix: string;
  /** Potongan sprite yang dipakai: y dari `top` sampai `bottom`. */
  top: number;
  bottom: number;
}

export interface SnakeLayout {
  /** Path rute penuh (dipakai bidak saat meluncur di badan ular). */
  path: string;
  head: SnakePiece;
  /** Diisi hanya bila kepala dipotong agar skalanya tidak melar. */
  body: SnakePiece | null;
}

function lineXAt(line: number[][], y: number) {
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const [bx, by] = line[i];
    if (ay <= y && by >= y) return ax + ((bx - ax) * (y - ay)) / (by - ay || 1);
  }
  return line[0][0];
}

export function snakeLayout(
  shape: SnakeShape,
  from: Point,
  to: Point,
  variation: number,
): SnakeLayout {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy) || 1;
  const [hx, hy] = shape.line[0];
  const [tx, ty] = shape.line[shape.line.length - 1];
  const span = ty - hy;
  const along = distance / span;

  // Skala lintang (lebar). Dibatasi oleh lebar kanvas dan lebar badan supaya
  // ular berute jauh tidak ikut melebar/gemuk.
  const across =
    Math.min(along, MAX_CANVAS_WIDTH / shape.width, MAX_BODY_WIDTH / shape.body) *
    (variation % 2 ? -1 : 1);

  const sideX = (dy / distance) * across;
  const sideY = (-dx / distance) * across;
  const drift = (tx - hx) / span;
  const downX = dx / span - sideX * drift;
  const downY = dy / span - sideY * drift;

  // Pemetaan sprite (koordinat gambar) ke papan dengan skala memanjang `scale`.
  const map = (scale: number, [px, py]: [number, number], at: Point) => {
    const k = scale / along;
    const ax = downX * k;
    const ay = downY * k;
    return {
      matrix: `matrix(${sideX} ${sideY} ${ax} ${ay} ${at.x - sideX * px - ax * py} ${
        at.y - sideY * px - ay * py
      })`,
      point: (lx: number, ly: number) => ({
        x: at.x + sideX * (lx - px) + ax * (ly - py),
        y: at.y + sideY * (lx - px) + ay * (ly - py),
      }),
    };
  };

  const full = map(along, [hx, hy], from);
  const path = shape.line
    .map(([px, py], i) => {
      const p = full.point(px, py);
      return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(" ");

  const headAlong = Math.min(along, MAX_HEAD_ALONG);
  if (headAlong >= along) {
    // Rute pendek: satu potong sprite seperti biasa.
    return {
      path,
      head: { matrix: full.matrix, top: 0, bottom: shape.height },
      body: null,
    };
  }

  // Rute panjang: kepala digambar dengan skala memanjang terbatas, badan
  // direntang ulang agar ekor tetap mendarat tepat di kotak tujuan.
  const neck = shape.neck;
  const neckX = lineXAt(shape.line, neck);
  const ratio = headAlong / along;
  const head = map(headAlong, [hx, hy], from);
  const neckAt = head.point(neckX, neck);
  const bodyAlong = (along * (span - ratio * (neck - hy))) / (ty - neck);
  const body = map(bodyAlong, [neckX, neck], neckAt);

  return {
    path,
    head: { matrix: head.matrix, top: 0, bottom: neck },
    body: { matrix: body.matrix, top: neck, bottom: shape.height },
  };
}
