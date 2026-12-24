// Converts everything in photos/ to web-ready JPGs in public/photos/ and records
// each photo's capture date in data/photos.json.
//
//   npm run photos
//
// Originals are never modified. Safe to re-run: any date, caption or focus already in
// data/photos.json is kept, so fill in missing dates there by hand.
// "focus" is the CSS object-position that keeps the dog in frame when a card crops.
// HEIC files are decoded with `sips`, so those need macOS.

import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import exifr from "exifr";
import sharp from "sharp";

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");
const INPUT = path.join(root, "photos");
const OUTPUT = path.join(root, "public/photos");
const DATA = path.join(root, "data/photos.json");
const MAX_SIZE = 2000; // longest side, in pixels
const IMAGE = /\.(jpe?g|png|hei[cf]|webp|tiff?)$/i;

// Local time as the camera saw it, e.g. "2022-05-14T17:02:06". Deliberately not
// converted through Date, which would shift it into this computer's timezone.
async function readDate(file) {
  const tags = await exifr.parse(file, { reviveValues: false, xmp: true });
  // ModifyDate is ignored: it can be the date of an edit, not the photo.
  for (const value of [tags?.DateTimeOriginal, tags?.CreateDate, tags?.DateCreated]) {
    const m = /^(\d{4})[:-](\d\d)[:-](\d\d)[T ](\d\d:\d\d:\d\d)/.exec(value ?? "");
    if (m && m[1] !== "0000") return `${m[1]}-${m[2]}-${m[3]}T${m[4]}`;
  }
  return null;
}

async function convert(file, dest, tmp) {
  let input = file;
  if (/\.hei[cf]$/i.test(file)) {
    input = path.join(tmp, "decoded.jpg");
    await run("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "100", file, "--out", input]);
  }
  // sharp drops all metadata by default, including GPS location.
  return sharp(input)
    .autoOrient()
    .resize(MAX_SIZE, MAX_SIZE, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: "white" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(dest);
}

function uniqueId(source, taken) {
  const base = path.parse(source).name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "photo";
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

const existing = await readFile(DATA, "utf8").then(JSON.parse, (err) => {
  if (err.code === "ENOENT") return [];
  throw err; // don't overwrite hand-entered dates because of a JSON typo
});
const previous = new Map(existing.map((p) => [p.source, p]));
const taken = new Set(existing.map((p) => p.id));

const files = (await readdir(INPUT)).filter((f) => !f.startsWith("."));
const sources = files.filter((f) => IMAGE.test(f)).sort();
const skipped = files.filter((f) => !IMAGE.test(f));

await mkdir(OUTPUT, { recursive: true });
await mkdir(path.dirname(DATA), { recursive: true });
const tmp = await mkdtemp(path.join(tmpdir(), "photos-"));

const photos = [];
const failed = [];
try {
  for (const source of sources) {
    const file = path.join(INPUT, source);
    const prev = previous.get(source);
    try {
      const id = prev?.id ?? uniqueId(source, taken);
      const { width, height } = await convert(file, path.join(OUTPUT, `${id}.jpg`), tmp);
      const date = prev?.date || (await readDate(file));
      photos.push({ id, source, src: `/photos/${id}.jpg`, width, height, date, caption: prev?.caption ?? "", focus: prev?.focus ?? "50% 50%" });
      console.log(`${date ?? "NO DATE            "}  ${source}`);
    } catch (err) {
      failed.push(`${source}: ${err.message}`);
      if (prev) photos.push(prev);
    }
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}

// Keep entries whose original has gone, so hand-entered details aren't lost.
const orphans = existing.filter((p) => !sources.includes(p.source));
photos.push(...orphans);

// Oldest first, undated at the end.
photos.sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999") || a.id.localeCompare(b.id));
await writeFile(DATA, JSON.stringify(photos, null, 2) + "\n");

const undated = photos.filter((p) => !p.date);
console.log(`\n${photos.length} photos, ${undated.length} without a date`);
if (undated.length) console.log(`Add dates in data/photos.json for:\n  ${undated.map((p) => p.source).join("\n  ")}`);
if (orphans.length) console.log(`Kept, but original is missing:\n  ${orphans.map((p) => p.source).join("\n  ")}`);
if (skipped.length) console.log(`Skipped (not an image):\n  ${skipped.join("\n  ")}`);
if (failed.length) {
  console.error(`FAILED:\n  ${failed.join("\n  ")}`);
  process.exitCode = 1;
}
