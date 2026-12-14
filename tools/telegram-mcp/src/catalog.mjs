import fs from "node:fs";
import path from "node:path";

export function loadCatalog(catalogPath) {
  const parsed = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  if (!Array.isArray(parsed.albums)) {
    throw new Error("Catalog must contain an albums array");
  }

  const entries = [];
  for (const album of parsed.albums) {
    if (!Array.isArray(album.tracks)) continue;
    for (const track of album.tracks) {
      entries.push({
        albumId: String(album.id),
        year: String(album.year),
        track,
        keys: new Set([
          normalizeAudioName(track.title),
          normalizeAudioName(audioBasename(track.audio))
        ])
      });
    }
  }

  return { ...parsed, entries };
}

export function matchTrack(catalog, filename) {
  const key = normalizeAudioName(filename);
  if (!key) return null;

  const matches = catalog.entries.filter((entry) => entry.keys.has(key));
  return matches.length === 1 ? matches[0] : null;
}

export function normalizeAudioName(value) {
  return String(value || "")
    .trim()
    .replace(/\.mp3$/i, "")
    .replace(/^[0-9]{1,3}[-_\s]+/, "")
    .replace(/[+_]+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function audioBasename(audioPath) {
  const encoded = path.posix.basename(String(audioPath || ""));
  try {
    return decodeURIComponent(encoded.replace(/\+/g, " "));
  } catch {
    return encoded.replace(/\+/g, " ");
  }
}
