/* Generates placeholder SVG "paintings" into ../images from data/paintings.json.
   Run once: node tools/make-placeholders.js
   Replace these SVGs with real JPGs later (keep the same filename or update the JSON). */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const paintings = JSON.parse(fs.readFileSync(path.join(root, "data", "paintings.json"), "utf8"));
const outDir = path.join(root, "images");
fs.mkdirSync(outDir, { recursive: true });

const palettes = [
  ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff"],
  ["#f72585", "#7209b7", "#3a0ca3", "#4361ee"],
  ["#ffde59", "#ff914d", "#ff5757", "#8c52ff"],
  ["#06d6a0", "#118ab2", "#073b4c", "#1b9aaa"],
  ["#f9c80e", "#f86624", "#ea3546", "#662e9b"],
  ["#ffafbd", "#ffc3a0", "#2193b0", "#6dd5ed"],
  ["#f3a683", "#f7d794", "#778beb", "#546de5"],
  ["#d53369", "#daae51", "#b8336a", "#e8c547"],
  ["#00c6ff", "#0072ff", "#c471ed", "#f64f59"],
];

function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

function painting(id, w, h) {
  const seed = hash(id);
  const pal = palettes[seed % palettes.length];
  const rnd = (n) => ((seed >> n) % 100) / 100;
  const blobs = [];
  for (let i = 0; i < 6; i++) {
    const cx = Math.round(rnd(i + 1) * w);
    const cy = Math.round(rnd(i + 5) * h);
    const r = Math.round((0.25 + rnd(i + 9) * 0.4) * Math.min(w, h));
    const col = pal[(seed + i) % pal.length];
    const op = (0.35 + rnd(i + 2) * 0.45).toFixed(2);
    blobs.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" opacity="${op}"/>`);
  }
  const ang = seed % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="g" gradientTransform="rotate(${ang})">
      <stop offset="0" stop-color="${pal[0]}"/><stop offset="0.5" stop-color="${pal[2]}"/><stop offset="1" stop-color="${pal[3]}"/>
    </linearGradient>
    <filter id="b"><feGaussianBlur stdDeviation="${Math.round(Math.min(w, h) * 0.06)}"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <g filter="url(#b)">${blobs.join("")}</g>
  <rect width="${w}" height="${h}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2"/>
</svg>`;
}

const ratios = [[900, 1200], [1200, 900], [1000, 1000], [900, 1350], [1200, 800]];
paintings.forEach((p, i) => {
  const [w, h] = ratios[i % ratios.length];
  const file = path.join(root, p.image);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, painting(p.id, w, h));
  console.log("wrote", p.image);
});

fs.writeFileSync(path.join(outDir, "portrait.svg"), painting("artist-portrait", 800, 1000));
fs.writeFileSync(
  path.join(outDir, "favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#1a1a1a"/><circle cx="24" cy="26" r="12" fill="#ff914d" opacity="0.9"/><circle cx="40" cy="30" r="12" fill="#4361ee" opacity="0.8"/><circle cx="32" cy="42" r="12" fill="#06d6a0" opacity="0.8"/></svg>`
);
console.log("wrote portrait.svg + favicon.svg");
