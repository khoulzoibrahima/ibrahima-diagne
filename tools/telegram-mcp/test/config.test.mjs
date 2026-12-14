import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { loadConfig } from "../src/config.mjs";

const cwd = "/workspace/project/tools/telegram-mcp";
const validEnv = {
  HOME: "/Users/example",
  TELEGRAM_API_ID: "123456",
  TELEGRAM_API_HASH: "secret-api-hash",
  TELEGRAM_SESSION: "serialized-session"
};

test("loadConfig rejects missing Telegram credentials", () => {
  assert.throws(
    () => loadConfig({ HOME: "/Users/example" }, cwd),
    /TELEGRAM_API_ID/
  );
});

test("loadConfig parses the numeric API ID", () => {
  const config = loadConfig(validEnv, cwd);

  assert.equal(config.apiId, 123456);
  assert.equal(config.apiHash, "secret-api-hash");
  assert.equal(config.session, "serialized-session");
});

test("loadConfig uses safe default local paths", () => {
  const config = loadConfig(validEnv, cwd);

  assert.equal(
    config.downloadDir,
    path.join("/Users/example", "Documents", "Ibrahima Diagne Telegram")
  );
  assert.equal(config.catalogPath, path.resolve(cwd, "../../data/tracks.json"));
  assert.equal(config.statePath, path.resolve(cwd, ".state/downloaded.json"));
  assert.equal(config.chatId, "");
});

test("loadConfig honors explicit path and chat overrides", () => {
  const config = loadConfig(
    {
      ...validEnv,
      TELEGRAM_DOWNLOAD_DIR: "/Volumes/Archive/Ibrahima",
      TELEGRAM_CHAT_ID: "-1001440825863",
      TELEGRAM_CATALOG_PATH: "/tmp/catalog.json",
      TELEGRAM_STATE_PATH: "/tmp/state.json"
    },
    cwd
  );

  assert.equal(config.downloadDir, "/Volumes/Archive/Ibrahima");
  assert.equal(config.chatId, "-1001440825863");
  assert.equal(config.catalogPath, "/tmp/catalog.json");
  assert.equal(config.statePath, "/tmp/state.json");
});

test("loadConfig errors never expose API hashes or sessions", () => {
  const env = {
    ...validEnv,
    TELEGRAM_API_ID: "not-a-number"
  };

  assert.throws(
    () => loadConfig(env, cwd),
    (error) => {
      assert.match(error.message, /TELEGRAM_API_ID/);
      assert.doesNotMatch(error.message, /secret-api-hash/);
      assert.doesNotMatch(error.message, /serialized-session/);
      return true;
    }
  );
});
