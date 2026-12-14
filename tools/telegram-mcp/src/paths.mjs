import fs from "node:fs";
import path from "node:path";

export function resolveAudioDestination(
  downloadDir,
  match,
  filename,
  messageId
) {
  const root = path.resolve(downloadDir);
  const folder = match?.albumId || "unmatched";
  const safeName = sanitizeFilename(filename, messageId);
  let destination = path.resolve(root, folder, safeName);

  assertInsideRoot(root, destination);

  if (fs.existsSync(destination)) {
    const extension = path.extname(safeName) || ".mp3";
    const stem = path.basename(safeName, extension);
    destination = path.resolve(
      root,
      folder,
      `${stem}--telegram-${sanitizeMessageId(messageId)}${extension}`
    );
    assertInsideRoot(root, destination);
  }

  return destination;
}

function sanitizeFilename(value, messageId) {
  const portable = String(value || "").replace(/\\/g, "/");
  let name = path.posix.basename(portable)
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();

  if (!name || name === "." || name === "..") {
    return `audio-${sanitizeMessageId(messageId)}.mp3`;
  }

  if (!path.extname(name)) name += ".mp3";
  return name;
}

function sanitizeMessageId(messageId) {
  const safe = String(messageId || "unknown").replace(/[^a-zA-Z0-9_-]+/g, "-");
  return safe || "unknown";
}

function assertInsideRoot(root, destination) {
  if (!destination.startsWith(`${root}${path.sep}`)) {
    throw new Error("Resolved audio destination escapes the download directory");
  }
}
