# Database

## Overview

The bot uses MongoDB through Mongoose with a single collection: `DiscordUser`. One document is stored per Discord member who has completed OAuth2 authorization at least once. `src/database/connection.ts` opens the connection at startup using `MONGO_URI`, and `src/database/models/discordUser.ts` defines the schema.

## `DiscordUser` schema

| Field | Type | Notes |
| --- | --- | --- |
| `discordId` | `string` | Discord user snowflake. Unique and indexed; this is the lookup key for every sync. |
| `username` | `string` | Discord username at last authorization. |
| `discriminator` | `string` | Discord discriminator at last authorization (usually `"0"` on the current username system). |
| `avatar` | `string \| null` | Discord avatar hash, if any. |
| `lastSyncedRank` | `Date \| null` | Timestamp of the last successful role sync. Used to enforce `RANK_SYNC_COOLDOWN_SECONDS`. |
| `accessToken` | `string` | Discord OAuth2 access token. **Encrypted at rest** — see below. |
| `refreshToken` | `string` | Discord OAuth2 refresh token. **Encrypted at rest** — see below. |
| `scopes` | `string[]` | OAuth2 scopes granted (expected: `identify`, `connections`). |
| `tokenExpiry` | `Date` | When `accessToken` expires. Checked before each sync; an expired token is refreshed automatically. |

Mongoose's `timestamps: true` option also adds `createdAt` and `updatedAt` automatically.

## Token encryption

`accessToken` and `refreshToken` are stored as ciphertext, not plaintext. The schema attaches `encryptToken`/`decryptToken` (from `src/utils/crypto.ts`) as a Mongoose setter and getter, so:

- Writing `discordUser.accessToken = "..."` encrypts it (AES-256-GCM, key derived from `ENCRYPTION_SECRET`) before it is saved.
- Reading `discordUser.accessToken` decrypts it transparently.
- The schema's `toJSON` transform additionally strips both token fields from any JSON representation of the document, so they can never leak through an accidental `res.json(document)`-style call.

If `ENCRYPTION_SECRET` changes, previously stored ciphertext can no longer be decrypted. `syncRank` detects this (`hasReadableTokens`) and transparently starts a new OAuth2 authorization rather than crashing — see [Configuration](CONFIGURATION.md) for rotation guidance.

## Indexes

`discordId` has a unique index, which both enforces one document per Discord user and makes the primary lookup (`DiscordUser.findOne({ discordId })`) efficient without additional indexing.

## Operational guidance

- **Provisioning:** any MongoDB 6+ deployment works — a local instance for development, or a managed service (Atlas, a cloud provider's managed MongoDB, etc.) for production. Point `MONGO_URI` at it.
- **Backups:** back up the `DiscordUser` collection like any other sensitive data store. Encrypted OAuth tokens are still valuable to an attacker who also obtains `ENCRYPTION_SECRET`, so protect backups and the secret with the same care.
- **Data minimization:** the bot never requests or stores a Riot Games password. It only stores the Discord OAuth2 tokens needed to read the member's linked Riot Games connection, plus basic Discord profile fields used to render responses.
- **Deleting a member's data:** removing a member's `DiscordUser` document (for example, `DiscordUser.deleteOne({ discordId })` in a `mongosh` session or a small script) revokes the bot's ability to sync that member until they authorize again. It does not revoke the OAuth grant on Discord's side — the member (or you, via Discord's authorized-apps settings) can do that separately if needed.
