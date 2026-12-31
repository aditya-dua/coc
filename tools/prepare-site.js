/* Validates site content and prepares the published copy for GitHub Pages.

   Usage: node tools/prepare-site.js <output-dir>

   Run after copying the repository into <output-dir>. It
   - fails the deploy if data/site.json or data/paintings.json is broken, or a
     visible painting has no title or its photo is missing;
   - removes work-in-progress paintings (draft: true) from the published
     data/paintings.json, and deletes photos only those paintings use, so
     unfinished work is not reachable on the live site. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const out = process.argv[2];
if (!out) {
  console.error("Usage: node tools/prepare-site.js <output-dir>");
  process.exit(2);
}

const errors = [];
const read = (file) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  } catch (err) {
    errors.push(`${file}: ${err.message}`);
    return null;
  }
};

const site = read("data/site.json");
const paintings = read("data/paintings.json");

if (site && (!site.name || !site.email)) errors.push("data/site.json needs a name and email");
if (paintings && !Array.isArray(paintings)) errors.push("data/paintings.json must be a list");

const list = Array.isArray(paintings) ? paintings : [];
const visible = list.filter((p) => p && !p.draft);
const drafts = list.filter((p) => p && p.draft);
const paintingId = (painting) =>
  String(painting.id || painting.title || "artwork")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
const publicIds = new Set();

visible.forEach((p, i) => {
  const label = `Painting "${p.title || `#${i + 1}`}"`;
  if (!p.title) errors.push(`${label}: missing title`);
  if (!p.image) errors.push(`${label}: missing photo (add one, or mark it Work in progress)`);
  else if (!fs.existsSync(path.join(root, p.image))) errors.push(`${label}: photo not found at ${p.image}`);
  const id = paintingId(p);
  if (publicIds.has(id)) errors.push(`${label}: duplicate page ID "${id}"`);
  publicIds.add(id);
});

if (errors.length) {
  errors.forEach((e) => console.log(`::error::${e}`));
  process.exit(1);
}

fs.writeFileSync(path.join(out, "data", "paintings.json"), JSON.stringify(visible, null, 2) + "\n");

const publicImages = new Set(visible.map((p) => p.image));
const hiddenImages = [...new Set(drafts.map((p) => p.image).filter((img) => img && !publicImages.has(img)))];
const outDir = path.resolve(out);
hiddenImages.forEach((img) => {
  const target = path.resolve(outDir, img);
  if (target.startsWith(outDir + path.sep)) fs.rmSync(target, { force: true });
});

console.log(
  `OK: ${visible.length} paintings published (${visible.filter((p) => p.featured).length} featured), ` +
    `${drafts.length} work in progress hidden, ${hiddenImages.length} photo(s) withheld`
);
