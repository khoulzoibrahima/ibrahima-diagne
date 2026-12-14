import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { loadCatalog, matchTrack } from "../src/catalog.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const catalogPath = path.resolve(here, "../../../data/tracks.json");

test("matchTrack finds a known 2003 filename", () => {
  const catalog = loadCatalog(catalogPath);
  const match = matchTrack(catalog, "01-kima way yay ki.mp3");

  assert.equal(match?.albumId, "ibrahima-diagne-2003");
  assert.equal(match?.year, "2003");
  assert.equal(match?.track.title, "kima way yay ki");
});

test("matchTrack tolerates accents case underscores and whitespace", () => {
  const catalog = loadCatalog(catalogPath);
  const match = matchTrack(
    catalog,
    "  02__NOUYO   BI MOY DIEUREUDIEUF.MP3  "
  );

  assert.equal(match?.albumId, "ibrahima-diagne-2003");
  assert.equal(match?.track.title, "Nouyo bi moy dieureudieuf");
});

test("matchTrack returns null for audio absent from the catalog", () => {
  const catalog = loadCatalog(catalogPath);

  assert.equal(matchTrack(catalog, "Archive inconnue.mp3"), null);
});

test("loadCatalog rejects malformed catalog structures", async () => {
  const invalidPath = path.resolve(here, "fixtures-invalid-catalog.json");
  await import("node:fs/promises").then(({ writeFile }) =>
    writeFile(invalidPath, JSON.stringify({ albums: "invalid" }))
  );

  try {
    assert.throws(() => loadCatalog(invalidPath), /albums/);
  } finally {
    await import("node:fs/promises").then(({ unlink }) => unlink(invalidPath));
  }
});
