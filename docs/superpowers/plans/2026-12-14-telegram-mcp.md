# Telegram Audio MCP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local, read-only Telegram MCP server that restores historical audio from an authorized group and incrementally synchronizes new files into year-based album folders.

**Architecture:** Add an isolated Node.js package under `tools/telegram-mcp/`. GramJS handles MTProto access, the official MCP SDK exposes stdio tools, and small pure modules handle catalog matching, safe paths, and atomic synchronization state.

**Tech Stack:** Node.js 20+, JavaScript ES modules, GramJS, `@modelcontextprotocol/sdk`, Zod, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-14-telegram-mcp-design.md`

## Global Constraints

- Never send, edit, forward, or delete Telegram messages.
- Never print or commit API credentials, login codes, two-factor passwords, or serialized sessions.
- Keep the static site and deployment workflows independent of the MCP package.
- Download only audio visible to the authenticated Telegram account.
- Preserve unmatched files under `unmatched/`.

## Review Focus

- Filename traversal and unusual Unicode must remain inside the configured destination.
- Two distinct Telegram documents with the same filename must not overwrite each other.
- An interrupted download must not be recorded as complete.
- Revoked sessions and Telegram flood waits must return actionable errors without retries that hammer Telegram.
- Catalog matching must tolerate accents, case, track-number prefixes, underscores, and repeated whitespace.

---

### Task 1: Package, secret boundaries, and configuration

**Files:**
- Create: `tools/telegram-mcp/package.json`
- Create: `tools/telegram-mcp/.env.example`
- Create: `tools/telegram-mcp/src/config.mjs`
- Create: `tools/telegram-mcp/test/config.test.mjs`
- Modify: `.gitignore`
- Modify: `README.md`

**Interfaces:**
- Produces: `loadConfig(env, cwd) -> { apiId, apiHash, session, downloadDir, chatId, catalogPath, statePath }`

- [ ] **Step 1: Write failing configuration tests**

Test missing credentials, numeric API ID parsing, default download directory, explicit overrides, and error messages that never include secret values.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tools/telegram-mcp/test/config.test.mjs`
Expected: FAIL because `src/config.mjs` does not exist.

- [ ] **Step 3: Implement package and configuration**

Create an ES-module package with scripts `test`, `auth`, and `start`; add GramJS, MCP SDK, Zod, and dotenv dependencies. Extend `.gitignore` for `.env.local`, Telegram session files, `.state/`, `.part`, and recovered-audio directories.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test --prefix tools/telegram-mcp`
Expected: all configuration tests PASS.

- [ ] **Step 5: Commit**

```bash
git add .gitignore README.md tools/telegram-mcp
git commit -m "feat: scaffold telegram audio mcp"
```

### Task 2: Catalog matching and safe destination paths

**Files:**
- Create: `tools/telegram-mcp/src/catalog.mjs`
- Create: `tools/telegram-mcp/src/paths.mjs`
- Create: `tools/telegram-mcp/test/catalog.test.mjs`
- Create: `tools/telegram-mcp/test/paths.test.mjs`

**Interfaces:**
- Consumes: `config.catalogPath`, `config.downloadDir`
- Produces: `loadCatalog(path)`, `matchTrack(catalog, filename)`, `resolveAudioDestination(downloadDir, match, filename, messageId)`

- [ ] **Step 1: Write failing matching and path tests**

Assert exact matching for known 2003 filenames, accent/case/underscore normalization, unmatched fallback, traversal stripping, Unicode preservation, and duplicate message-ID suffix behavior.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tools/telegram-mcp/test/catalog.test.mjs tools/telegram-mcp/test/paths.test.mjs`
Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Implement catalog and path functions**

Match normalized filename stems to `data/tracks.json`; place matches under `ibrahima-diagne-YEAR/` and unmatched files under `unmatched/`. Resolve and validate every destination against the configured root.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test --prefix tools/telegram-mcp`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add tools/telegram-mcp/src tools/telegram-mcp/test
git commit -m "feat: classify recovered telegram audio"
```

### Task 3: Atomic synchronization state

**Files:**
- Create: `tools/telegram-mcp/src/state.mjs`
- Create: `tools/telegram-mcp/test/state.test.mjs`

**Interfaces:**
- Produces: `loadState(path)`, `hasDownloaded(state, identity)`, `recordDownload(path, state, entry)`
- Entry identity: `{ chatId: string, messageId: string, documentId: string }`

- [ ] **Step 1: Write failing state tests**

Test missing state initialization, malformed state rejection, duplicate identity detection, atomic replacement, and retention of existing entries.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tools/telegram-mcp/test/state.test.mjs`
Expected: FAIL because `src/state.mjs` does not exist.

- [ ] **Step 3: Implement atomic JSON state**

Write state to a sibling temporary file and rename it only after serialization succeeds.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test --prefix tools/telegram-mcp`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add tools/telegram-mcp/src/state.mjs tools/telegram-mcp/test/state.test.mjs
git commit -m "feat: track telegram audio synchronization"
```

### Task 4: Telegram authentication and read-only client

**Files:**
- Create: `tools/telegram-mcp/src/telegram-client.mjs`
- Create: `tools/telegram-mcp/auth.mjs`
- Create: `tools/telegram-mcp/test/telegram-client.test.mjs`

**Interfaces:**
- Consumes: API ID, API Hash, serialized session
- Produces: `createTelegramClient(config)`, `listGroups(client)`, `iterateAudio(client, chatId, options)`, and an interactive `npm run auth` command

- [ ] **Step 1: Write failing tests with a fake Telegram adapter**

Test group filtering, MP3/audio-document detection, stable identity extraction, chronological pagination, revoked-session errors, and flood-wait propagation.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tools/telegram-mcp/test/telegram-client.test.mjs`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement the read-only Telegram adapter and auth command**

The auth command prompts for phone, Telegram code, and optional two-factor password without logging them, then prints instructions for placing only the serialized session in `.env.local`.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test --prefix tools/telegram-mcp`
Expected: all tests PASS without contacting Telegram.

- [ ] **Step 5: Commit**

```bash
git add tools/telegram-mcp/auth.mjs tools/telegram-mcp/src tools/telegram-mcp/test
git commit -m "feat: authenticate telegram archive client"
```

### Task 5: Downloader and incremental sync

**Files:**
- Create: `tools/telegram-mcp/src/downloader.mjs`
- Create: `tools/telegram-mcp/test/downloader.test.mjs`

**Interfaces:**
- Consumes: Telegram audio iterator, catalog matcher, destination resolver, synchronization state
- Produces: `scanAudio(context, options)`, `downloadAudio(context, options)`, `syncAudio(context, options)`

- [ ] **Step 1: Write failing downloader tests**

Test dry scan, historical download, already-downloaded skip, duplicate filenames, `.part` cleanup/replacement, no state update on interruption, unmatched placement, and summary counts.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tools/telegram-mcp/test/downloader.test.mjs`
Expected: FAIL because the module does not exist.

- [ ] **Step 3: Implement streaming download and sync**

Download to `<destination>.part`, atomically rename after success, then record state. Return `{ scanned, downloaded, skipped, unmatched, failed }` and bounded error details.

- [ ] **Step 4: Run tests and verify pass**

Run: `npm test --prefix tools/telegram-mcp`
Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add tools/telegram-mcp/src/downloader.mjs tools/telegram-mcp/test/downloader.test.mjs
git commit -m "feat: download and sync telegram audio"
```

### Task 6: MCP tools and end-to-end local verification

**Files:**
- Create: `tools/telegram-mcp/server.mjs`
- Create: `tools/telegram-mcp/test/server.test.mjs`
- Modify: `README.md`

**Interfaces:**
- Consumes: all prior modules
- Produces MCP tools: `telegram_status`, `list_groups`, `scan_audio`, `download_audio`, `sync_audio`

- [ ] **Step 1: Write failing MCP registration tests**

Assert exact tool names, schemas, read-only descriptions, bounded defaults, and sanitized failures.

- [ ] **Step 2: Run tests and verify failure**

Run: `node --test tools/telegram-mcp/test/server.test.mjs`
Expected: FAIL because `server.mjs` does not exist.

- [ ] **Step 3: Implement stdio MCP server and documentation**

Register the five tools with Zod input schemas. Document installation, local environment creation, one-time auth, Codex MCP registration, group selection, scan, recovery, sync, backup, and credential revocation.

- [ ] **Step 4: Run complete verification**

Run: `npm test --prefix tools/telegram-mcp`
Expected: all tests PASS.

Run: `node --check tools/telegram-mcp/server.mjs`
Expected: exit code 0.

Run: `git status --short`
Expected: no secrets, sessions, state, partial downloads, or MP3 files staged.

- [ ] **Step 5: Perform user-authorized live smoke test**

Run authentication interactively, call `telegram_status`, list groups, scan the selected group, then download one file to confirm permissions and paths before starting the complete archive.

- [ ] **Step 6: Commit**

```bash
git add README.md tools/telegram-mcp
git commit -m "feat: expose telegram audio recovery mcp"
```
