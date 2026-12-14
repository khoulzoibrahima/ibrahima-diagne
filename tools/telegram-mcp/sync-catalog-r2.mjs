import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import { loadCatalog, normalizeAudioName } from "./src/catalog.mjs";
import { loadConfig } from "./src/config.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const config = loadConfig(process.env, process.cwd());
if (!config.r2.publicBaseUrl) {
  throw new Error("R2_PUBLIC_BASE_URL is required");
}

const catalog = loadCatalog(config.catalogPath);
const state = JSON.parse(fs.readFileSync(config.statePath, "utf8"));
catalog.s3BaseUrl = config.r2.publicBaseUrl;

for (const album of catalog.albums) {
  const files = state.downloads
    .filter((entry) => String(entry.year) === String(album.year))
    .sort((left, right) =>
      left.filename.localeCompare(right.filename, "fr", { numeric: true })
    );
  const existing = catalog.entries.filter((entry) => entry.albumId === album.id);

  album.tracks = files.map((file) => {
    const key = normalizeAudioName(file.filename);
    const match = existing.find((entry) => entry.keys.has(key));
    const relativePath = `${album.id}/${file.filename}`;

    return {
      ...(match?.track || newTrack(file, album.year)),
      audio: encodeObjectKey(relativePath)
    };
  });
}

delete catalog.entries;
fs.writeFileSync(config.catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);

const total = catalog.albums.reduce((sum, album) => sum + album.tracks.length, 0);
console.log(`${total} liens R2 enregistres dans le catalogue.`);

function newTrack(file, year) {
  const title = file.filename
    .replace(/\.[^.]+$/, "")
    .replace(/^[0-9]{1,3}[-_\s]+/, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    id: `${year}-${slug(title)}`,
    title,
    date: `${year}-01-01`,
    duration: "",
    price: "",
    lyrics: ["Paroles en cours de transcription."]
  };
}

function encodeObjectKey(value) {
  return value.split("/").map(encodeURIComponent).join("/");
}

function slug(value) {
  return normalizeAudioName(value).replace(/\s+/g, "-") || "audio";
}
