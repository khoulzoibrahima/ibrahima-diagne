import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { resolveAudioDestination } from "../src/paths.mjs";

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "telegram-audio-paths-"));
}

test("resolveAudioDestination places catalog matches in the album folder", () => {
  const root = makeTempDir();
  const match = { albumId: "ibrahima-diagne-2003", year: "2003" };

  const destination = resolveAudioDestination(
    root,
    match,
    "01-kima way yay ki.mp3",
    "42"
  );

  assert.equal(
    destination,
    path.join(root, "ibrahima-diagne-2003", "01-kima way yay ki.mp3")
  );
});

test("resolveAudioDestination puts unmatched files in unmatched", () => {
  const root = makeTempDir();
  const destination = resolveAudioDestination(
    root,
    null,
    "Archive inconnue.mp3",
    "43"
  );

  assert.equal(destination, path.join(root, "unmatched", "Archive inconnue.mp3"));
});

test("resolveAudioDestination strips traversal and preserves Unicode", () => {
  const root = makeTempDir();
  const destination = resolveAudioDestination(
    root,
    null,
    "../../Serigne Aïda.mp3",
    "44"
  );

  assert.equal(destination, path.join(root, "unmatched", "Serigne Aïda.mp3"));
  assert.ok(destination.startsWith(`${path.resolve(root)}${path.sep}`));
});

test("resolveAudioDestination suffixes duplicate filenames with message ID", () => {
  const root = makeTempDir();
  const first = resolveAudioDestination(root, null, "Même son.mp3", "45");
  fs.mkdirSync(path.dirname(first), { recursive: true });
  fs.writeFileSync(first, "existing");

  const second = resolveAudioDestination(root, null, "Même son.mp3", "46");

  assert.equal(second, path.join(root, "unmatched", "Même son--telegram-46.mp3"));
});

test("resolveAudioDestination creates a safe fallback filename", () => {
  const root = makeTempDir();
  const destination = resolveAudioDestination(root, null, "../..", "47");

  assert.equal(destination, path.join(root, "unmatched", "audio-47.mp3"));
});
