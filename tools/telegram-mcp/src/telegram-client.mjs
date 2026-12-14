import bigInt from "big-integer";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";

export async function createTelegramClient(config) {
  if (!config.session) {
    throw new Error("TELEGRAM_SESSION is empty. Run npm run auth first.");
  }

  const client = new TelegramClient(
    new StringSession(config.session),
    config.apiId,
    config.apiHash,
    { connectionRetries: 5 }
  );

  await client.connect();
  if (!(await client.checkAuthorization())) {
    await client.disconnect();
    throw new Error("Telegram session is no longer authorized. Run npm run auth.");
  }

  return client;
}

export async function listTelegramGroups(client) {
  const dialogs = await client.getDialogs({ limit: 500 });

  return dialogs
    .filter((dialog) => dialog.isGroup || dialog.isChannel)
    .map((dialog) => ({
      id: String(dialog.id),
      title: String(dialog.title || dialog.name || "Sans nom"),
      type: dialog.isChannel ? "channel" : "group"
    }))
    .sort((left, right) => left.title.localeCompare(right.title, "fr"));
}

export async function* iterateTelegramAudio(client, chatId, options = {}) {
  const entity = await client.getEntity(parseChatId(chatId));
  const limit = Number(options.limit) > 0 ? Number(options.limit) : undefined;

  for await (const message of client.iterMessages(entity, {
    limit,
    reverse: options.reverse !== false
  })) {
    const document = message.document;
    if (!document || !isAudioDocument(document)) continue;

    yield {
      message,
      chatId: String(chatId),
      messageId: String(message.id),
      documentId: String(document.id),
      filename: documentFilename(document, message.id),
      caption: String(message.message || "").trim(),
      date: message.date instanceof Date ? message.date.toISOString() : null,
      size: Number(document.size || 0)
    };
  }
}

function parseChatId(value) {
  const raw = String(value || "").trim();
  if (!raw) throw new Error("TELEGRAM_CHAT_ID is empty");
  return /^-?\d+$/.test(raw) ? bigInt(raw) : raw;
}

function isAudioDocument(document) {
  if (String(document.mimeType || "").startsWith("audio/")) return true;
  return document.attributes?.some((attribute) =>
    String(attribute.fileName || "").toLowerCase().endsWith(".mp3")
  );
}

function documentFilename(document, messageId) {
  const attribute = document.attributes?.find((item) => item.fileName);
  return String(attribute?.fileName || `telegram-${messageId}.mp3`);
}
