import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import { loadConfig } from "./src/config.mjs";
import { resolveAudioDestination } from "./src/paths.mjs";
import { hasDownloaded, loadState, recordDownload } from "./src/state.mjs";
import {
  createTelegramClient,
  iterateTelegramAudio
} from "./src/telegram-client.mjs";

const ALBUM_RANGES = new Map([
  ["1999", [[836, 836]]],
  ["2000", [[852, 855]]],
  ["2001", [[857, 866]]],
  ["2002", [[869, 874]]],
  ["2003", [[876, 886]]],
  ["2004", [[903, 917]]],
  ["2005", [[919, 933]]],
  ["2006", [[935, 945]]],
  ["2007", [[947, 952]]],
  ["2008", [[974, 990]]],
  ["2010", [[992, 999]]],
  ["2011", [[1001, 1009]]],
  ["2012", [[1011, 1020]]],
  ["2014", [[1022, 1030]]],
  ["2015", [[1032, 1039]]],
  ["2016", [[1041, 1048]]],
  ["2017", [[1049, 1053]]]
]);

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

let client;
let state;
let downloaded = 0;
let skipped = 0;

try {
  const config = loadConfig(process.env, process.cwd());
  state = loadState(config.statePath);
  client = await createTelegramClient(config);

  for await (const item of iterateTelegramAudio(client, config.chatId)) {
    const year = albumYear(item.messageId);
    if (!year) continue;

    const identity = {
      chatId: item.chatId,
      messageId: item.messageId,
      documentId: item.documentId
    };

    if (hasDownloaded(state, identity)) {
      skipped += 1;
      continue;
    }

    const albumId = `ibrahima-diagne-${year}`;
    const destination = resolveAudioDestination(
      config.downloadDir,
      { albumId },
      item.filename,
      item.messageId
    );
    const temporary = `${destination}.part`;

    fs.mkdirSync(path.dirname(destination), { recursive: true });
    if (fs.existsSync(temporary)) fs.rmSync(temporary);

    console.log(`[${year}] ${item.filename}`);
    await client.downloadMedia(item.message, { outputFile: temporary });
    fs.renameSync(temporary, destination);

    state = recordDownload(config.statePath, state, {
      ...identity,
      year,
      filename: item.filename,
      path: destination,
      downloadedAt: new Date().toISOString()
    });
    downloaded += 1;
    console.log(`  termine (${downloaded} nouveau(x), ${skipped} ignore(s))`);
  }

  console.log(`\nTelechargement termine : ${downloaded} nouveau(x), ${skipped} deja present(s).`);
  console.log(`Dossier : ${config.downloadDir}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await client?.disconnect().catch(() => {});
}

function albumYear(messageId) {
  const id = Number(messageId);
  for (const [year, ranges] of ALBUM_RANGES) {
    if (ranges.some(([start, end]) => id >= start && id <= end)) return year;
  }
  return null;
}
