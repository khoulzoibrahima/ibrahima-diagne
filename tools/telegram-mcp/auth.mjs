import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import dotenv from "dotenv";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import { loadConfig } from "./src/config.mjs";

const envPath = path.resolve(process.cwd(), ".env.local");
dotenv.config({ path: envPath });

const config = loadConfig(process.env, process.cwd());
const session = new StringSession(config.session);
const client = new TelegramClient(session, config.apiId, config.apiHash, {
  connectionRetries: 5
});
const rl = readline.createInterface({ input, output });

try {
  console.log("Connexion a Telegram...");

  await client.start({
    phoneNumber: async () =>
      (await rl.question("Numero Telegram avec indicatif (ex. +221...): ")).trim(),
    phoneCode: async () =>
      (await rl.question("Code recu dans Telegram: ")).trim(),
    password: async () =>
      (await rl.question("Mot de passe Telegram 2FA (si demande): ")).trim(),
    onError: (error) => {
      console.error(`Telegram: ${friendlyError(error)}`);
    }
  });

  const savedSession = client.session.save();
  await updateEnvSession(envPath, savedSession);

  console.log("Authentification reussie.");
  console.log("La session a ete enregistree dans .env.local.");
} catch (error) {
  console.error(`Echec de l'authentification: ${friendlyError(error)}`);
  process.exitCode = 1;
} finally {
  rl.close();
  await client.disconnect().catch(() => {});
}

async function updateEnvSession(filePath, value) {
  let contents = "";

  try {
    contents = await fs.readFile(filePath, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const line = `TELEGRAM_SESSION=${value}`;
  const pattern = /^TELEGRAM_SESSION=.*$/m;
  const updated = pattern.test(contents)
    ? contents.replace(pattern, line)
    : `${contents.trimEnd()}${contents ? "\n" : ""}${line}\n`;

  await fs.writeFile(filePath, updated, { mode: 0o600 });
  await fs.chmod(filePath, 0o600);
}

function friendlyError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/[\r\n]+/g, " ").slice(0, 300);
}
