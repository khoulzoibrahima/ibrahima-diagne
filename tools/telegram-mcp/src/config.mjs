import os from "node:os";
import path from "node:path";

export function loadConfig(env = process.env, cwd = process.cwd()) {
  const rawApiId = String(env.TELEGRAM_API_ID || "").trim();
  if (!rawApiId) {
    throw new Error("TELEGRAM_API_ID is required in .env.local");
  }

  const apiId = Number(rawApiId);
  if (!Number.isSafeInteger(apiId) || apiId <= 0) {
    throw new Error("TELEGRAM_API_ID must be a positive integer");
  }

  const apiHash = String(env.TELEGRAM_API_HASH || "").trim();
  if (!apiHash) {
    throw new Error("TELEGRAM_API_HASH is required in .env.local");
  }

  const homeDir = env.HOME || os.homedir();
  const resolveConfiguredPath = (value, fallback) =>
    path.resolve(expandHome(String(value || fallback), homeDir));

  return {
    apiId,
    apiHash,
    session: String(env.TELEGRAM_SESSION || "").trim(),
    downloadDir: resolveConfiguredPath(
      env.TELEGRAM_DOWNLOAD_DIR,
      path.join(homeDir, "Documents", "Ibrahima Diagne Telegram")
    ),
    chatId: String(env.TELEGRAM_CHAT_ID || "").trim(),
    catalogPath: resolveConfiguredPath(
      env.TELEGRAM_CATALOG_PATH,
      path.resolve(cwd, "../../data/tracks.json")
    ),
    statePath: resolveConfiguredPath(
      env.TELEGRAM_STATE_PATH,
      path.resolve(cwd, ".state/downloaded.json")
    ),
    r2: {
      accountId: String(env.R2_ACCOUNT_ID || "").trim(),
      accessKeyId: String(env.R2_ACCESS_KEY_ID || "").trim(),
      secretAccessKey: String(env.R2_SECRET_ACCESS_KEY || "").trim(),
      bucket: String(env.R2_BUCKET || "").trim(),
      publicBaseUrl: String(env.R2_PUBLIC_BASE_URL || "")
        .trim()
        .replace(/^[*\s]+/, "")
        .replace(/\/$/, "")
    }
  };
}

function expandHome(value, homeDir) {
  if (value === "~") return homeDir;
  if (value.startsWith("~/")) return path.join(homeDir, value.slice(2));
  return value;
}
