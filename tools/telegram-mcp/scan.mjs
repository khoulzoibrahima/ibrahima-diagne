import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import { loadConfig } from "./src/config.mjs";
import {
  createTelegramClient,
  iterateTelegramAudio
} from "./src/telegram-client.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

let client;
try {
  const config = loadConfig(process.env, process.cwd());
  client = await createTelegramClient(config);

  const audio = [];
  let totalBytes = 0;
  for await (const item of iterateTelegramAudio(client, config.chatId)) {
    audio.push({
      messageId: item.messageId,
      documentId: item.documentId,
      filename: item.filename,
      caption: item.caption,
      date: item.date,
      size: item.size
    });
    totalBytes += item.size;
    if (audio.length % 50 === 0) {
      console.log(`${audio.length} fichiers audio analyses...`);
    }
  }

  const outputPath = path.resolve(process.cwd(), ".state/telegram-audio.json");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(audio, null, 2)}\n`, {
    mode: 0o600
  });

  console.log(`\n${audio.length} fichiers audio trouves.`);
  console.log(`${(totalBytes / 1024 / 1024 / 1024).toFixed(2)} Go au total.`);
  console.log(`Inventaire enregistre dans ${outputPath}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await client?.disconnect().catch(() => {});
}
