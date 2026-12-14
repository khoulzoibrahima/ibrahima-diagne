import path from "node:path";
import process from "node:process";
import dotenv from "dotenv";
import { loadConfig } from "./src/config.mjs";
import {
  createTelegramClient,
  listTelegramGroups
} from "./src/telegram-client.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

let client;
try {
  const config = loadConfig(process.env, process.cwd());
  client = await createTelegramClient(config);
  const groups = await listTelegramGroups(client);

  console.log("\nGroupes et chaines Telegram accessibles :\n");
  for (const group of groups) {
    console.log(`${group.id}\t${group.title}`);
  }
  console.log(`\n${groups.length} groupe(s) ou chaine(s) trouve(s).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  await client?.disconnect().catch(() => {});
}
