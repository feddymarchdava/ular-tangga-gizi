import { memo } from "react";
import type { DecorationKind } from "../data/boardThemes";

const frondAngles = [8, 26, 44, 62, 80];

function Fronds({ flip }: { flip?: boolean }) {
  return (
    <g transform={flip ? "scale(-1 1) translate(-200 0)" : undefined}>
      <g fill="#0c3a15" opacity="0.42">
        {frondAngles.map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-78"
            rx="15"
            ry="78"
            transform={`rotate(${angle})`}
          />
        ))}
      </g>
      <g fill="#072a10" opacity="0.34">
        {[20, 42, 64].map((angle) => (
          <ellipse
            key={angle}
            cx="0"
            cy="-52"
            rx="10"
            ry="52"
            transform={`rotate(${angle + 90})`}
          />
        ))}
      </g>
    </g>
  );
}

function PalmDeco() {
  return (
    <>
      <div className="deco-sunbeam" />
      <div className="deco-rays" />
      <svg className="deco-corner deco-tl" viewBox="0 0 200 200" aria-hidden="true">
        <Fronds />
      </svg>
      <svg className="deco-corner deco-tr" viewBox="0 0 200 200" aria-hidden="true">
        <Fronds flip />
      </svg>
      <svg
        className="deco-band deco-bottom"
        viewBox="0 0 400 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 100 C40 74 74 92 108 76 C142 60 176 84 214 68 C252 52 288 80 322 66 C352 54 380 72 400 62 L400 100 Z"
          fill="#0b3513"
          opacity="0.42"
        />
        <path
          d="M0 100 C52 86 96 96 140 86 C188 76 232 92 280 82 C324 74 366 88 400 80 L400 100 Z"
          fill="#06260d"
          opacity="0.38"
        />
        {[24, 58, 92, 268, 306, 344].map((x) => (
          <g key={x} stroke="#062a0f" strokeWidth="3" opacity="0.4" fill="none">
            <path d={`M${x} 100 q-10 -22 2 -40`} />
            <path d={`M${x + 4} 100 q12 -18 4 -34`} />
          </g>
        ))}
      </svg>
    </>
  );
}

function OceanDeco() {
  return (
    <>
      <div className="deco-rays" />
      <div className="deco-seafloor" />
      <svg
        className="deco-band deco-bottom"
        viewBox="0 0 400 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 120 L0 84 C22 74 30 52 40 34 C48 20 58 26 54 44 C50 62 44 78 58 92 C70 104 84 110 96 120 Z"
          fill="#063246"
          opacity="0.5"
        />
        <path
          d="M400 120 L400 76 C382 66 372 44 360 30 C352 20 342 30 348 48 C354 66 356 84 342 96 C332 106 320 112 310 120 Z"
          fill="#04283a"
          opacity="0.46"
        />
        <path
          d="M150 120 C154 96 146 82 154 66 C160 54 172 56 170 70 C168 86 176 100 172 120 Z"
          fill="#0a4055"
          opacity="0.4"
        />
        <path
          d="M232 120 C238 100 230 88 240 74 C248 62 258 68 252 82 C246 98 256 108 250 120 Z"
          fill="#0a4055"
          opacity="0.34"
        />
        <path
          d="M0 120 L400 120 L400 106 C340 96 300 108 250 100 C200 92 150 104 100 96 C60 90 30 98 0 94 Z"
          fill="#031f2d"
          opacity="0.45"
        />
      </svg>
    </>
  );
}

function GalaxyDeco() {
  return (
    <>
      <div className="deco-nebula" />
      <div className="deco-nebula deco-nebula-2" />
      <svg className="deco-corner deco-tr" viewBox="0 0 200 200" aria-hidden="true">
        <g transform="translate(118 74)">
          <circle r="46" fill="#7c3aed" opacity="0.4" />
          <circle r="46" fill="none" stroke="#22d3ee" strokeWidth="2" opacity="0.45" />
          <ellipse
            rx="72"
            ry="18"
            fill="none"
            stroke="#a5f3fc"
            strokeWidth="3"
            opacity="0.4"
            transform="rotate(-22)"
          />
          <circle cx="-14" cy="-10" r="9" fill="#1e1b4b" opacity="0.35" />
          <circle cx="16" cy="12" r="6" fill="#1e1b4b" opacity="0.3" />
        </g>
      </svg>
      <svg
        className="deco-band deco-bottom"
        viewBox="0 0 400 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 100 L0 82 C46 70 84 88 128 78 C170 68 208 86 250 76 C294 66 344 84 400 72 L400 100 Z"
          fill="#0a0620"
          opacity="0.55"
        />
        {[
          [30, 30],
          [96, 62],
          [150, 22],
          [214, 54],
          [286, 30],
          [356, 60],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2.4" fill="#e0f2fe" opacity="0.5" />
        ))}
      </svg>
    </>
  );
}

function PicnicDeco() {
  return (
    <>
      <div className="deco-wood" />
      <div className="deco-checker" />
      <svg
        className="deco-band deco-bottom"
        viewBox="0 0 400 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g transform="translate(330 62)" fill="#5b2b06" opacity="0.45">
          <path d="M-38 0 h76 l-9 42 h-58 Z" />
          <path d="M-46 -4 h92 v8 h-92 Z" />
          <path
            d="M-30 -4 q30 -34 60 0"
            fill="none"
            stroke="#5b2b06"
            strokeWidth="5"
          />
        </g>
        <g transform="translate(52 74)" opacity="0.34">
          <circle r="26" fill="#5b2b06" />
          <circle
            r="26"
            fill="none"
            stroke="#fde68a"
            strokeWidth="3"
            opacity="0.6"
          />
        </g>
      </svg>
    </>
  );
}

function SnowDeco() {
  return (
    <>
      <svg className="deco-corner deco-tl" viewBox="0 0 200 200" aria-hidden="true">
        <g stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.55">
          <path d="M0 26 h84 M0 62 h64" />
          <path d="M26 0 v84 M62 0 v64" />
          <path d="M8 8 l58 58 M66 8 l-58 58" />
        </g>
      </svg>
      <svg className="deco-corner deco-tr" viewBox="0 0 200 200" aria-hidden="true">
        <g
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.42"
          transform="scale(-1 1) translate(-200 0)"
        >
          <path d="M0 20 h70 M0 52 h52" />
          <path d="M20 0 v70 M52 0 v52" />
          <path d="M6 6 l48 48 M54 6 l-48 48" />
        </g>
      </svg>
      <svg
        className="deco-mountains"
        viewBox="0 0 400 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 100 L70 28 L128 72 L200 14 L272 62 L338 32 L400 78 L400 100 Z"
          fill="#ffffff"
          opacity="0.5"
        />
        <path
          d="M0 100 L58 54 L110 82 L164 46 L224 78 L282 52 L342 68 L400 56 L400 100 Z"
          fill="#dbeafe"
          opacity="0.45"
        />
      </svg>
      <svg
        className="deco-band deco-bottom"
        viewBox="0 0 400 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {[30, 74, 320, 366].map((x, i) => (
          <g key={x} fill="#0e5b8a" opacity={i % 2 ? 0.28 : 0.34}>
            <path d={`M${x} 100 L${x + 14} 44 L${x + 28} 100 Z`} />
            <path
              d={`M${x + 6} 76 L${x + 14} 56 L${x + 22} 76 Z`}
              fill="#f8fafc"
            />
          </g>
        ))}
        <path
          d="M0 100 C60 92 120 100 180 94 C240 88 300 98 400 90 L400 100 Z"
          fill="#f8fafc"
          opacity="0.5"
        />
      </svg>
    </>
  );
}

function MapDeco() {
  return (
    <>
      <div className="deco-parchment" />
      <svg className="deco-corner deco-br" viewBox="0 0 200 200" aria-hidden="true">
        <g transform="translate(118 118)" opacity="0.4">
          <circle r="56" fill="none" stroke="#78350f" strokeWidth="4" />
          <circle r="42" fill="none" stroke="#78350f" strokeWidth="2" />
          <path d="M0 -56 L12 0 L0 56 L-12 0 Z" fill="#78350f" />
          <path d="M-56 0 L0 -12 L56 0 L0 12 Z" fill="#92400e" />
          <path d="M0 -44 L7 0 L0 44 L-7 0 Z" fill="#fde68a" />
        </g>
      </svg>
      <svg
        className="deco-band deco-bottom"
        viewBox="0 0 400 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 100 C40 84 80 96 120 86 C160 76 200 92 240 84 C280 76 320 90 360 82 C380 78 392 82 400 80 L400 100 Z"
          fill="#0f766e"
          opacity="0.4"
        />
        <path
          d="M0 100 C46 92 92 100 138 94 C184 88 230 98 276 92 C322 86 366 94 400 90 L400 100 Z"
          fill="#134e4a"
          opacity="0.34"
        />
        <path
          d="M18 62 C74 44 128 66 186 48 C244 30 300 52 372 36"
          fill="none"
          stroke="#7c2d12"
          strokeWidth="3"
          strokeDasharray="10 9"
          opacity="0.4"
        />
        <g
          transform="translate(372 36)"
          stroke="#7c2d12"
          strokeWidth="5"
          opacity="0.45"
        >
          <path d="M-10 -10 L10 10 M10 -10 L-10 10" />
        </g>
      </svg>
    </>
  );
}

export const ThemeDecoration = memo(function ThemeDecoration({
  kind,
}: {
  kind: DecorationKind;
}) {
  if (kind === "none") return null;
  return (
    <div className="theme-deco" aria-hidden="true">
      {kind === "palm" && <PalmDeco />}
      {kind === "ocean" && <OceanDeco />}
      {kind === "galaxy" && <GalaxyDeco />}
      {kind === "picnic" && <PicnicDeco />}
      {kind === "snow" && <SnowDeco />}
      {kind === "map" && <MapDeco />}
    </div>
  );
});
