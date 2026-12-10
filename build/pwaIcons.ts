/**
 * Generator ikon PWA Ular Tangga Gizi.
 *
 * Ikon digambar sebagai kumpulan signed distance field (SDF) sederhana lalu
 * di-encode menjadi PNG RGBA 8-bit. Tidak ada dependensi biner (sharp/canvas),
 * sehingga ikon selalu tersedia dan konsisten di mesin build mana pun.
 * Dipanggil otomatis oleh plugin Vite saat `npm run build` maupun `npm run dev`.
 */

export const ICON_SIZES = [192, 512] as const;

type Color = readonly [number, number, number];
type Segment = readonly [number, number, number, number];
/** Satu kurva bezier kubik: x0, y0, x1, y1, x2, y2, x3, y3. */
type Bezier = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

/** Ruang gambar internal 512 x 512 unit; ukuran lain hanya diskalakan. */
const UNIT = 512;

const BG_IN: Color = [78, 212, 242];
const BG_MID: Color = [19, 139, 210];
const BG_OUT: Color = [11, 56, 147];
const PATTERN: Color = [3, 32, 88];
const GOLD_LIGHT: Color = [255, 238, 168];
const GOLD: Color = [255, 210, 87];
const GOLD_DARK: Color = [206, 134, 20];
const RAIL: Color = [235, 243, 250];
const RAIL_EDGE: Color = [173, 193, 211];
const SNAKE_EDGE: Color = [29, 92, 27];
const SNAKE_LIGHT: Color = [140, 219, 86];
const SNAKE_BODY: Color = [72, 160, 46];
const DIE_WHITE: Color = [255, 255, 255];
const DIE_SHADE: Color = [201, 219, 235];
const PIP: Color = [37, 55, 75];
const TONGUE: Color = [226, 72, 76];
const EYE_WHITE: Color = [255, 255, 255];
const EYE_INK: Color = [26, 44, 28];

/** Dua rel tangga; vektor antar-rel tegak lurus terhadap arah tangga. */
const RAILS: readonly Segment[] = [
  [192, 396, 326, 156],
  [241, 423, 375, 183],
];

const RUNG_STEPS = [0.14, 0.42, 0.7, 0.96];

const clamp01 = (value: number): number =>
  value < 0 ? 0 : value > 1 ? 1 : value;

function mixColor(from: Color, to: Color, t: number): Color {
  const k = clamp01(t);
  return [
    from[0] + (to[0] - from[0]) * k,
    from[1] + (to[1] - from[1]) * k,
    from[2] + (to[2] - from[2]) * k,
  ];
}

/** Tutup area dengan warna `color` memakai alpha `alpha` (0..1). */
function put(target: number[], color: Color, alpha: number): void {
  if (alpha <= 0) return;
  target[0] += (color[0] - target[0]) * alpha;
  target[1] += (color[1] - target[1]) * alpha;
  target[2] += (color[2] - target[2]) * alpha;
}

/** Anti-alias 1 piksel: jarak (unit) -> cakupan piksel (0..1). */
function coverage(distance: number, scale: number): number {
  const px = distance * scale;
  if (px <= -0.6) return 1;
  if (px >= 0.6) return 0;
  return (0.6 - px) / 1.2;
}

function sdRoundRect(
  x: number,
  y: number,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  radius: number,
): number {
  const qx = Math.abs(x - cx) - (halfW - radius);
  const qy = Math.abs(y - cy) - (halfH - radius);
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - radius;
}

function sdSegment(
  x: number,
  y: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  const t =
    lengthSq === 0
      ? 0
      : clamp01(((x - ax) * dx + (y - ay) * dy) / lengthSq);
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

function buildRungs(): Segment[] {
  const [a0x, a0y, a1x, a1y] = RAILS[0];
  const [b0x, b0y, b1x, b1y] = RAILS[1];
  return RUNG_STEPS.map<Segment>((f) => [
    a0x + (a1x - a0x) * f,
    a0y + (a1y - a0y) * f,
    b0x + (b1x - b0x) * f,
    b0y + (b1y - b0y) * f,
  ]);
}

/** Kurva S badan ular, diambil sebagai polilinha dari tiga bezier kubik. */
function buildSnakePath(): [number, number][] {
  const curves: readonly Bezier[] = [
    [176, 158, 120, 222, 186, 258, 240, 296],
    [240, 296, 292, 332, 306, 396, 244, 414],
    [244, 414, 198, 428, 156, 400, 154, 362],
  ];
  const points: [number, number][] = [];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of curves) {
    for (let step = 0; step <= 20; step++) {
      if (step === 0 && points.length > 0) continue;
      const t = step / 20;
      const mt = 1 - t;
      const a = mt * mt * mt;
      const b = 3 * mt * mt * t;
      const c = 3 * mt * t * t;
      const d = t * t * t;
      points.push([
        a * x0 + b * x1 + c * x2 + d * x3,
        a * y0 + b * y1 + c * y2 + d * y3,
      ]);
    }
  }
  return points;
}

/** Jarak terdekat sebuah titik ke polilinha. */
function distanceToPath(
  x: number,
  y: number,
  path: readonly [number, number][],
): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    const distance = sdSegment(x, y, from[0], from[1], to[0], to[1]);
    if (distance < best) best = distance;
  }
  return best;
}


/** Render ikon pada ukuran tertentu menjadi piksel RGBA. */
export function renderIcon(size: number): Uint8ClampedArray {
  const scale = size / UNIT;
  const data = new Uint8ClampedArray(size * size * 4);
  const rungs = buildRungs();
  const snake = buildSnakePath();
  const angle = (12 * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const pixel = [0, 0, 0];

  for (let row = 0; row < size; row++) {
    const y = (row + 0.5) / scale;
    for (let col = 0; col < size; col++) {
      const x = (col + 0.5) / scale;

      // 1. Latar gradasi radial biru khas game.
      const radial = Math.hypot(x - 256, y - 196) / 430;
      pixel[0] = 0;
      pixel[1] = 0;
      pixel[2] = 0;
      if (radial <= 0.5) {
        put(pixel, mixColor(BG_IN, BG_MID, radial / 0.5), 1);
      } else {
        put(pixel, mixColor(BG_MID, BG_OUT, (radial - 0.5) / 0.55), 1);
      }

      // 2. Pola wajik halus.
      const u = (((x + y) % 96) + 96) % 96;
      const v = (((x - y) % 96) + 96) % 96;
      if (u < 6 || v < 6) put(pixel, PATTERN, 0.07);

      // 3. Bingkai emas membulat.
      const outer = sdRoundRect(x, y, 256, 256, 236, 236, 104);
      const inner = sdRoundRect(x, y, 256, 256, 216, 216, 86);
      const ring = Math.max(outer, -inner);
      if (ring < 2) {
        const goldT = clamp01((y - 24) / 448);
        const gold = mixColor(
          mixColor(GOLD_LIGHT, GOLD, clamp01(goldT * 1.5)),
          GOLD_DARK,
          clamp01((goldT - 0.62) / 0.38),
        );
        put(pixel, gold, coverage(ring, scale));
      }

      // 4. Tangga.
      for (const [ax, ay, bx, by] of RAILS) {
        const distance = sdSegment(x, y, ax, ay, bx, by);
        put(pixel, RAIL_EDGE, coverage(distance - 12, scale));
        put(pixel, RAIL, coverage(distance - 8, scale));
      }
      for (const [ax, ay, bx, by] of rungs) {
        const distance = sdSegment(x, y, ax, ay, bx, by);
        put(pixel, GOLD_DARK, coverage(distance - 10, scale));
        put(pixel, RAIL, coverage(distance - 6.5, scale));
      }

      // 5. Badan ular (kurva S) dengan garis luar dan kilau.
      if (x > 96 && x < 330 && y > 110 && y < 452) {
        const distance = distanceToPath(x, y, snake);
        put(pixel, SNAKE_EDGE, coverage(distance - 26, scale));
        put(
          pixel,
          mixColor(SNAKE_LIGHT, SNAKE_BODY, (y - 150) / 300),
          coverage(distance - 21, scale),
        );
        const shine = distanceToPath(x - 7, y - 9, snake);
        put(pixel, SNAKE_LIGHT, coverage(shine - 6, scale) * 0.55);
      }

      // 6. Kepala, mata, dan lidah ular.
      const head = Math.hypot(x - 172, y - 152) - 31;
      put(pixel, SNAKE_EDGE, coverage(head - 5, scale));
      put(pixel, mixColor(SNAKE_LIGHT, SNAKE_BODY, 0.25), coverage(head, scale));
      put(pixel, EYE_WHITE, coverage(Math.hypot(x - 158, y - 138) - 9.5, scale));
      put(pixel, EYE_WHITE, coverage(Math.hypot(x - 190, y - 142) - 9.5, scale));
      put(pixel, EYE_INK, coverage(Math.hypot(x - 160, y - 139) - 4.4, scale));
      put(pixel, EYE_INK, coverage(Math.hypot(x - 192, y - 143) - 4.4, scale));
      put(pixel, EYE_WHITE, coverage(Math.hypot(x - 158.5, y - 135.5) - 1.7, scale));
      put(pixel, EYE_WHITE, coverage(Math.hypot(x - 190.5, y - 139.5) - 1.7, scale));
      put(pixel, TONGUE, coverage(sdSegment(x, y, 150, 176, 126, 184) - 3.2, scale));
      put(pixel, TONGUE, coverage(sdSegment(x, y, 126, 184, 114, 176) - 2.6, scale));
      put(pixel, TONGUE, coverage(sdSegment(x, y, 126, 184, 118, 196) - 2.6, scale));

      // 7. Dadu putih sebagai aksen gizi.
      const dx = x - 352;
      const dy = y - 366;
      const localX = dx * cos + dy * sin;
      const localY = -dx * sin + dy * cos;
      const die = sdRoundRect(localX, localY, 0, 0, 62, 62, 22);
      if (die < 8) {
        put(pixel, GOLD_DARK, coverage(die - 5, scale));
        put(
          pixel,
          mixColor(DIE_WHITE, DIE_SHADE, (localY + 62) / 124),
          coverage(die, scale),
        );
        put(pixel, EYE_WHITE, coverage(Math.hypot(localX + 30, localY + 32) - 15, scale) * 0.45);
        for (const [ox, oy] of [[0, 0], [-27, 0], [27, 0], [0, -27], [0, 27]]) {
          put(pixel, PIP, coverage(Math.hypot(localX - ox, localY - oy) - 9, scale));
        }
      }

      const index = (row * size + col) * 4;
      data[index] = pixel[0];
      data[index + 1] = pixel[1];
      data[index + 2] = pixel[2];
      data[index + 3] = 255;
    }
  }

  return data;
}

let crcTable: Uint32Array | null = null;

function buildCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let value = n;
    for (let bit = 0; bit < 8; bit++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[n] = value >>> 0;
  }
  return table;
}

function crc32(bytes: Uint8Array): number {
  if (!crcTable) crcTable = buildCrcTable();
  const table = crcTable;
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** Fallback zlib tanpa kompresi (deflate stored block) bila CompressionStream tidak ada. */
function storedZlib(data: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const blocks = Math.max(1, Math.ceil(data.length / maxBlock));
  const out = new Uint8Array(2 + data.length + blocks * 5 + 4);
  let cursor = 0;
  out[cursor++] = 0x78;
  out[cursor++] = 0x01;
  for (let block = 0; block < blocks; block++) {
    const start = block * maxBlock;
    const length = Math.min(maxBlock, data.length - start);
    out[cursor++] = block === blocks - 1 ? 1 : 0;
    out[cursor++] = length & 0xff;
    out[cursor++] = (length >>> 8) & 0xff;
    out[cursor++] = ~length & 0xff;
    out[cursor++] = (~length >>> 8) & 0xff;
    out.set(data.subarray(start, start + length), cursor);
    cursor += length;
  }
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  out[cursor++] = (b >>> 8) & 0xff;
  out[cursor++] = b & 0xff;
  out[cursor++] = (a >>> 8) & 0xff;
  out[cursor++] = a & 0xff;
  return out.subarray(0, cursor);
}

async function deflateZlib(data: Uint8Array): Promise<Uint8Array> {
  const Compressor = (
    globalThis as { CompressionStream?: typeof CompressionStream }
  ).CompressionStream;
  if (!Compressor) return storedZlib(data);
  try {
    const source = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(data);
        controller.close();
      },
    });
    const transform = new Compressor("deflate") as unknown as ReadableWritablePair<
      Uint8Array,
      Uint8Array
    >;
    return new Uint8Array(await new Response(source.pipeThrough(transform)).arrayBuffer());
  } catch {
    return storedZlib(data);
  }
}

/** Encode piksel RGBA menjadi berkas PNG 8-bit truecolor + alpha. */
export async function encodePng(
  size: number,
  rgba: Uint8ClampedArray,
): Promise<Uint8Array> {
  const stride = size * 4;
  const raw = new Uint8Array((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const idat = await deflateZlib(raw);
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, size);
  view.setUint32(4, size);
  ihdr.set([8, 6, 0, 0, 0], 8);
  return concatBytes([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

export async function buildIconPng(size: number): Promise<Uint8Array> {
  return encodePng(size, renderIcon(size));
}

/** Cek keberadaan berkas tanpa bergantung pada `@types/node`. */
async function fileExists(path: string): Promise<boolean> {
  const { readFile } = await import("node:fs/promises");
  try {
    await readFile(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Pastikan `icons/icon-192.png` & `icons/icon-512.png` tersedia di `<publicDir>`.
 *
 * Ikon resmi kini berupa berkas statis di `public/icons/`, jadi generator hanya
 * menjadi cadangan: berkas yang sudah ada tidak pernah ditimpa. Dipanggil plugin
 * Vite agar build tetap berjalan walau ikon belum disalin ke folder publik.
 */
export async function writePwaIcons(publicDir: string): Promise<string[]> {
  if (!publicDir) return [];
  const { mkdir, writeFile } = await import("node:fs/promises");
  const folder = `${publicDir.replace(/[\\/]+$/, "")}/icons`;
  await mkdir(folder, { recursive: true });
  const written: string[] = [];
  for (const size of ICON_SIZES) {
    const target = `${folder}/icon-${size}.png`;
    if (await fileExists(target)) continue;
    await writeFile(target, await buildIconPng(size));
    written.push(`icons/icon-${size}.png`);
  }
  return written;
}

