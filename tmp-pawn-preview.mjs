import { writeFileSync } from "node:fs";

const palettes = [
  ["Biru", "#8fc6ff", "#1f74e0", "#0c4695"],
  ["Merah", "#ff9c98", "#e0392f", "#9c1812"],
  ["Hijau", "#8ce8a8", "#2fae48", "#177a2c"],
  ["Kuning", "#ffe58a", "#f2c220", "#b88400"],
];

function pawn(n, light, base, dark) {
  const ph = `ph-${n}`, pb = `pb-${n}`, pf = `pf-${n}`;
  return `<svg viewBox="0 0 48 54" width="100%" height="100%" aria-hidden="true">
  <defs>
    <radialGradient id="${ph}" cx="33%" cy="25%" r="82%">
      <stop offset="0%" stop-color="${light}"/><stop offset="46%" stop-color="${base}"/><stop offset="100%" stop-color="${dark}"/>
    </radialGradient>
    <linearGradient id="${pb}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${light}"/><stop offset="38%" stop-color="${base}"/><stop offset="100%" stop-color="${dark}"/>
    </linearGradient>
    <radialGradient id="${pf}" cx="34%" cy="27%" r="85%">
      <stop offset="0%" stop-color="${light}"/><stop offset="48%" stop-color="${base}"/><stop offset="100%" stop-color="${dark}"/>
    </radialGradient>
  </defs>
  <ellipse cx="24" cy="45.4" rx="20.8" ry="9" fill="${dark}"/>
  <ellipse cx="24" cy="44.2" rx="20.8" ry="8.8" fill="url(#${pf})"/>
  <ellipse cx="24" cy="44.2" rx="19.2" ry="7.7" fill="none" stroke="${light}" stroke-width="1.2" opacity="0.5"/>
  <ellipse cx="18.2" cy="42.2" rx="9.4" ry="2.9" fill="#ffffff" opacity="0.2" transform="rotate(-16 18.2 42.2)"/>
  <path d="M15.9 42.4C16.6 37.8 17.9 33.8 18.7 30.6C19.1 28.9 19.4 27.6 19.5 26.6L28.5 26.6C28.6 27.6 28.9 28.9 29.3 30.6C30.1 33.8 31.4 37.8 32.1 42.4C30.1 44 27.3 44.7 24 44.7C20.7 44.7 17.9 44 15.9 42.4Z" fill="url(#${pb})"/>
  <path d="M18.7 39.2C19.3 35 20.1 31.9 20.7 29.5" stroke="${light}" stroke-width="2.1" stroke-linecap="round" fill="none" opacity="0.5"/>
  <path d="M29.3 39.6C28.7 35.4 27.9 32.3 27.3 29.9" stroke="${dark}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.4"/>
  <ellipse cx="24" cy="27.3" rx="6.6" ry="2.5" fill="${dark}"/>
  <ellipse cx="24" cy="26.4" rx="6.6" ry="2.5" fill="${base}"/>
  <circle cx="24" cy="15.4" r="10.1" fill="url(#${ph})"/>
  <ellipse cx="20.3" cy="11.1" rx="3.7" ry="2.5" fill="#ffffff" opacity="0.88" transform="rotate(-28 20.3 11.1)"/>
  <path d="M15.4 20.2A10.1 10.1 0 0 0 24 25.5" fill="none" stroke="${light}" stroke-width="1.5" stroke-linecap="round" opacity="0.32"/>
  <circle cx="28.5" cy="19.9" r="1.25" fill="#ffffff" opacity="0.3"/>
</svg>`;
}

const bigRow = palettes
  .map(([name, l, b, d], i) => `<div class="big"><div class="art" data-n="${i}">${pawn("b" + i, l, b, d)}</div><div class="label">${name}</div></div>`)
  .join("");

const cellRow = palettes
  .map(([name, l, b, d], i) => `<div class="cell"><span class="num">${i + 1}</span><div class="art board" data-n="${i}">${pawn("c" + i, l, b, d)}</div></div>`)
  .join("");

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { margin:0; font-family: sans-serif; background:#f4ead3; display:flex; flex-direction:column; align-items:center; gap:26px; padding:22px; }
  .row { display:flex; gap:26px; align-items:flex-end; }
  .big { width:150px; height:170px; display:flex; flex-direction:column; align-items:center; }
  .big .art { width:150px; height:168.75px; }
  .label { margin-top:4px; font-size:12px; color:#4a3416; }
  .cell { position:relative; width:100px; height:100px; background:#fff3d6; outline:1px solid #cbbfa4; display:grid; place-items:center; }
  .cell .num { position:absolute; inset:0; display:grid; place-items:center; font-size:36px; font-weight:700; color:#3b2f2f; opacity:.28; }
  .cell .art { position:relative; width:68px; height:76.5px; }
  .hint { font-size:13px; color:#5b4a2a; }
</style></head><body>
  <div class="hint">Pion high-angle (alas piringan, leher pendek, kepala bola) — 4 warna</div>
  <div class="row">${bigRow}</div>
  <div class="hint">Skala papan: ikon 68×76.5 di kotak 100 (tinggi tampak ±69%)</div>
  <div class="row">${cellRow}</div>
</body></html>`;

writeFileSync("tmp-pawn-preview.html", html);
console.log("written", html.length);