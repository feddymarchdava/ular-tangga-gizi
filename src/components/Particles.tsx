import { memo, type CSSProperties } from "react";
import type { ParticleKind } from "../data/boardThemes";

const configs: Record<
  ParticleKind,
  { count: number; chars: string[]; cls: string }
> = {
  leaves: { count: 14, chars: ["\u{1F343}", "\u{1F33F}"], cls: "p-fall" },
  bubbles: { count: 18, chars: ["\u25CB", "\u25E6", "\u25CF"], cls: "p-rise" },
  stars: { count: 26, chars: ["\u2726", "\u2727", "\u00B7", "\u2726"], cls: "p-twinkle" },
  snow: { count: 20, chars: ["\u2744", "\u2745", "\u00B7", "\u2746"], cls: "p-fall" },
  coins: { count: 12, chars: ["\u2728", "\u2B50"], cls: "p-float" },
  none: { count: 0, chars: [], cls: "" },
};

export const Particles = memo(function Particles({
  kind,
  reduced,
}: {
  kind: ParticleKind;
  reduced: boolean;
}) {
  if (kind === "none" || reduced) return null;
  const cfg = configs[kind];
  return (
    <div className="particles" aria-hidden="true">
      {Array.from({ length: cfg.count }, (_, i) => (
        <span
          key={i}
          className={cfg.cls}
          style={
            {
              "--p-delay": `${(i * 0.83) % 8}s`,
              "--p-dur": `${7 + (i % 6)}s`,
              "--p-left": `${(i * 37 + 5) % 100}%`,
              "--p-top": `${(i * 53 + 7) % 100}%`,
              "--p-size": `${12 + (i % 4) * 5}px`,
            } as CSSProperties
          }
        >
          {cfg.chars[i % cfg.chars.length]}
        </span>
      ))}
    </div>
  );
});