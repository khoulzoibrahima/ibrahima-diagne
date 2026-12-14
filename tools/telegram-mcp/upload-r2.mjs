import path from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import { loadConfig } from "./src/config.mjs";
import {
  createR2Client,
  listAudioFiles,
  objectKey,
  uploadFile
} from "./src/r2.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const config = loadConfig(process.env, process.cwd());
const files = listAudioFiles(config.downloadDir);
const client = createR2Client(config.r2);

console.log(`${files.length} fichiers a envoyer vers R2.`);

let completed = 0;
try {
  for (const file of files) {
    const key = objectKey(config.downloadDir, file);
    console.log(`[${completed + 1}/${files.length}] ${key}`);
    await uploadFile(client, config.r2, file, key);
    completed += 1;
  }

  console.log(`\nEnvoi termine : ${completed} fichiers dans ${config.r2.bucket}.`);
  if (config.r2.publicBaseUrl) {
    console.log(`URL publique : ${config.r2.publicBaseUrl}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  client.destroy();
}
