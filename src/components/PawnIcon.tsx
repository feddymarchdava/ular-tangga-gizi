import biru from "../assets/pions/pion-biru.png";
import merah from "../assets/pions/pion-merah.png";
import hijau from "../assets/pions/pion-hijau.png";
import kuning from "../assets/pions/pion-kuning.png";

export interface PawnPalette {
  name: string;
  /** URL gambar pion PNG transparan (kanvas 512x512, isi pion terpusat). */
  src: string;
}

/** Empat pion PNG, urutannya sama dengan `pawnColors` di engine permainan. */
export const pawnPalettes: PawnPalette[] = [
  { name: "Biru", src: biru },
  { name: "Merah", src: merah },
  { name: "Hijau", src: hijau },
  { name: "Kuning", src: kuning },
];

export function pawnPalette(icon: number): PawnPalette {
  return pawnPalettes[((icon % pawnPalettes.length) + pawnPalettes.length) %
    pawnPalettes.length];
}

/**
 * URL gambar pion untuk satu pemain. Dipakai `<img>` (UI) maupun `<image>`
 * SVG (bidak di atas papan) supaya sumber gambarnya selalu sama.
 */
export function pawnImage(icon: number): string {
  return pawnPalette(icon).src;
}

/**
 * Ikon bidak pion berupa gambar PNG transparan (menggantikan SVG lama).
 * - Proporsi gambar dijaga dengan `object-contain` (class `.pawn-img`).
 * - `pointer-events: none` agar tidak menghalangi klik elemen di sekitarnya.
 * - Tanpa box-shadow / drop-shadow apa pun di bawah gambar pion.
 * Dipakai konsisten di kartu pemain, dok tunggu, modal pengaturan pemain,
 * dropdown pemilih bidak, layar kemenangan, dan riwayat permainan.
 */
export function PawnIcon({
  icon,
  size = 40,
  className,
}: {
  icon: number;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={pawnImage(icon)}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className ? `pawn-img ${className}` : "pawn-img"}
      style={{ width: size, height: size }}
    />
  );
}
