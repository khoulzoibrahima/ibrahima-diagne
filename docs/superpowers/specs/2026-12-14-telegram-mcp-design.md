# Telegram Audio MCP Design

## Intent

Recover the Ibrahima Diagne audio archive from a Telegram group the user can access, then keep a local copy synchronized without downloading the same media twice.

## Goals

- Authenticate as the user's Telegram account with the user's own API ID and API Hash.
- List accessible groups and channels so the archive source can be selected safely.
- Scan historical audio documents without modifying Telegram.
- Download MP3 and audio documents to a local directory.
- Match downloaded filenames against `data/tracks.json` and place recognized files under `ibrahima-diagne-YEAR/`.
- Place unmatched audio under `unmatched/` without discarding it.
- Record downloaded Telegram message and document identifiers so later syncs fetch only new media.
- Expose the workflow through local MCP tools.

## Non-goals

- Sending, editing, forwarding, or deleting Telegram messages.
- Scraping groups the authenticated account cannot access.
- Uploading recovered audio to a public storage provider.
- Committing credentials, Telegram sessions, downloaded audio, or synchronization state to Git.

## Constraints

- The site remains static and its deployment workflows must not install or package the MCP.
- Authentication secrets and the serialized Telegram session stay on the user's Mac.
- The user enters verification codes and two-factor passwords interactively; they are never logged.
- The implementation uses the existing Node.js runtime because the available system Python is 3.9.6.
- Telegram API use is limited to archiving content the user is authorized to access.

## Approaches

### Selected: Telegram user client with GramJS

Use the user's Telegram account through MTProto. This can read historical group media, supports incremental downloads, and does not require adding a bot to the group.

### Rejected: Telegram Bot API

A bot is easier to authenticate but generally cannot recover the historical archive that predates its membership and permissions.

### Rejected: Telegram Desktop export watcher

An export is useful for one-time recovery but is manual and cannot provide a reliable ongoing synchronization tool.

## Architecture

`tools/telegram-mcp/` is an isolated Node.js package. `auth.mjs` performs the one-time interactive login and stores a serialized session in `.env.local`. `server.mjs` exposes MCP tools over stdio. Focused modules handle Telegram access, catalog filename matching, download placement, and atomic JSON synchronization state.

The server is read-only with respect to Telegram. A selected chat is identified by its stable Telegram ID. Downloads are streamed to a temporary file and atomically renamed only after completion. The state file is updated only after the final file exists.

## MCP Tools

- `telegram_status`: report whether credentials, session, catalog, and download directory are usable without exposing secret values.
- `list_groups`: return accessible groups and channels with stable IDs and display titles.
- `scan_audio`: count and summarize downloadable audio in a selected chat without writing files.
- `download_audio`: download historical audio from a selected chat, optionally bounded by message ID or limit.
- `sync_audio`: download only audio not already recorded in local state.

## Local Data

- `.env.local`: `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `TELEGRAM_SESSION`, optional `TELEGRAM_DOWNLOAD_DIR` and `TELEGRAM_CHAT_ID`.
- `.state/downloaded.json`: downloaded message/document identities and final relative paths.
- Default destination: `~/Documents/Ibrahima Diagne Telegram`.

## Failure Behavior

- Missing credentials or session produces an actionable MCP error without secret values.
- Expired or revoked sessions instruct the user to rerun authentication.
- Duplicate filenames gain a stable message-ID suffix rather than overwriting another file.
- Interrupted downloads leave only a `.part` file, which a later run may safely replace.
- Flood-wait responses are surfaced with the required retry duration; the server does not loop aggressively.

## Security

The package and repository ignore `.env.local`, session files, `.state/`, `.part` files, and recovered audio. Logs contain chat titles, message IDs, filenames, and counts, but never API Hashes, login codes, passwords, or serialized sessions.
