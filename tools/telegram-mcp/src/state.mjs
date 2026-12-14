import fs from "node:fs";
import path from "node:path";

export function loadState(statePath) {
  if (!fs.existsSync(statePath)) {
    return { version: 1, downloads: [] };
  }

  const parsed = JSON.parse(fs.readFileSync(statePath, "utf8"));
  if (!Array.isArray(parsed.downloads)) {
    throw new Error("Synchronization state must contain a downloads array");
  }

  return {
    version: Number(parsed.version) || 1,
    downloads: parsed.downloads
  };
}

export function hasDownloaded(state, identity) {
  const expected = identityKey(identity);
  return state.downloads.some((entry) => identityKey(entry) === expected);
}

export function recordDownload(statePath, state, entry) {
  validateIdentity(entry);
  const downloads = hasDownloaded(state, entry)
    ? [...state.downloads]
    : [...state.downloads, { ...entry }];
  const updated = { version: 1, downloads };

  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const temporaryPath = `${statePath}.tmp`;
  fs.writeFileSync(temporaryPath, `${JSON.stringify(updated, null, 2)}\n`, {
    mode: 0o600
  });
  fs.renameSync(temporaryPath, statePath);

  return updated;
}

function identityKey(identity) {
  validateIdentity(identity);
  return [identity.chatId, identity.messageId, identity.documentId]
    .map(String)
    .join(":");
}

function validateIdentity(identity) {
  for (const field of ["chatId", "messageId", "documentId"]) {
    if (identity?.[field] === undefined || identity[field] === null) {
      throw new Error(`Download identity is missing ${field}`);
    }
  }
}
