import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { hasDownloaded, loadState, recordDownload } from "../src/state.mjs";

function tempStatePath() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "telegram-state-"));
  return path.join(dir, ".state", "downloaded.json");
}

const firstEntry = {
  chatId: "-1001",
  messageId: "42",
  documentId: "9001",
  relativePath: "ibrahima-diagne-2003/01-kima way yay ki.mp3"
};

test("loadState initializes an empty state when the file is missing", () => {
  assert.deepEqual(loadState(tempStatePath()), {
    version: 1,
    downloads: []
  });
});

test("loadState rejects malformed state", () => {
  const statePath = tempStatePath();
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify({ downloads: "invalid" }));

  assert.throws(() => loadState(statePath), /downloads/);
});

test("hasDownloaded requires the complete Telegram identity", () => {
  const state = { version: 1, downloads: [firstEntry] };

  assert.equal(hasDownloaded(state, firstEntry), true);
  assert.equal(
    hasDownloaded(state, { ...firstEntry, documentId: "different" }),
    false
  );
});

test("recordDownload writes atomically and leaves no temporary file", () => {
  const statePath = tempStatePath();
  const state = { version: 1, downloads: [] };

  const updated = recordDownload(statePath, state, firstEntry);

  assert.deepEqual(loadState(statePath), updated);
  assert.equal(fs.existsSync(`${statePath}.tmp`), false);
});

test("recordDownload retains existing entries and ignores duplicates", () => {
  const statePath = tempStatePath();
  const state = { version: 1, downloads: [firstEntry] };
  const secondEntry = {
    chatId: "-1001",
    messageId: "43",
    documentId: "9002",
    relativePath: "unmatched/archive.mp3"
  };

  const withSecond = recordDownload(statePath, state, secondEntry);
  const unchanged = recordDownload(statePath, withSecond, {
    ...secondEntry,
    relativePath: "should-not-replace.mp3"
  });

  assert.equal(unchanged.downloads.length, 2);
  assert.equal(unchanged.downloads[0].relativePath, firstEntry.relativePath);
  assert.equal(unchanged.downloads[1].relativePath, secondEntry.relativePath);
});
