# Architecture

## Overview

The application is a single Node.js process that runs two things side by side: a `discord.js` gateway client and a small Express HTTP server. They share one MongoDB connection and hand off work to each other exactly once, at the OAuth2 callback.

```text
Discord member                Discord Gateway              This process                MongoDB / HenrikDev
      |  clicks Sync Rank            |                            |                              |
      |------------------------------>  interactionCreate          |                              |
      |                               |-------------------------->  syncRank()                    |
      |                               |                            |-- has valid tokens? --------->|
      |                               |                            |<-- yes: fetch rank ----------->|
      |                               |                            |-- assign role ---------------->|
      |  no valid tokens: browser opens OAuth2 URL                 |                              |
      |------------------------------------------------------------>  GET /oauth2/callback         |
      |                                                             |-- exchange code, store token->|
      |                                                             |-- resume syncRank() --------->|
```

## Module boundaries

| Path | Responsibility |
| --- | --- |
| `src/index.ts` | Process entry point. Connects MongoDB, starts the HTTP server, starts the Discord client, and wires up graceful shutdown on `SIGINT`/`SIGTERM`. |
| `src/bot/` | Everything Discord-facing: client bootstrap (`index.ts`), gateway event handlers (`events/`), the `!setup-valorant-rank-bot` message command (`commands/setupBot.ts`), the Sync Rank button flow (`interactions/syncRank.ts`), and the embeds it sends (`embeds/`). |
| `src/server/` | The Express app (`index.ts`) and the single route it exposes beyond `/health`: `routes/oauth2.ts`, which handles Discord's OAuth2 redirect. |
| `src/clients/` | Thin, typed HTTP clients: `discord.ts` (OAuth2 token exchange, refresh, user/connections lookups), `henrikDev.ts` (Valorant MMR lookups), and a shared `http.ts` Axios instance. |
| `src/services/oauthSessions.ts` | An in-memory map from OAuth `state` to the Discord interaction that started the flow. Entries expire after 10 minutes and are consumed exactly once. |
| `src/database/` | `connection.ts` opens the Mongoose connection; `models/discordUser.ts` defines the `DiscordUser` schema, including transparent token encryption via Mongoose getters/setters. |
| `src/middleware/rateLimit.ts` | A process-local, fixed-window rate limiter applied to every HTTP request. |
| `src/constants/` | Static data: the ten Valorant rank names/colors (`ranks.ts`) and user-facing message templates (`messages.ts`). |
| `src/config/` | `env.ts` validates and freezes every environment variable at startup and fails fast if something required is missing or malformed; the other files re-export narrow, typed slices of it for each subsystem. |
| `src/utils/crypto.ts` | AES-256-GCM encryption/decryption used for stored OAuth tokens. |
| `views/` | EJS templates rendered by the OAuth2 callback route (`oauth2_success.ejs`, `oauth2_error.ejs`). |

## Request and interaction flow

1. A server administrator runs `!setup-valorant-rank-bot`. `src/bot/commands/setupBot.ts` creates any missing rank roles from `src/constants/ranks.ts` and posts a message with a **Sync Rank** button.
2. A member clicks the button. `src/bot/events/interactionCreate.ts` routes the click to `src/bot/interactions/syncRank.ts`.
3. If the member has no stored, decryptable tokens with the `connections` scope, `syncRank` starts a fresh OAuth2 authorization: it generates a random `state`, stores it via `createOAuthSession`, and replies with a Discord OAuth2 authorize link.
4. The member authorizes in their browser. Discord redirects to `GET /oauth2/callback` (`src/server/routes/oauth2.ts`), which validates `state` via `consumeOAuthSession`, exchanges the `code` for tokens, upserts a `DiscordUser` document, and calls back into `syncRank` to finish the sync without asking the member to click anything again.
5. `syncRank` reads the member's Riot Games connection, requests the current competitive rank from HenrikDev, adds the matching rank role, and removes any previous rank role.

## Security-relevant design choices

- **OAuth state is single-use and time-boxed.** `oauthSessions.ts` deletes a state as soon as it is consumed and expires unused ones after 10 minutes, which limits replay and stale-link risk.
- **Tokens are encrypted at rest.** `discordUser.ts` wires `encryptToken`/`decryptToken` (AES-256-GCM, key derived from `ENCRYPTION_SECRET` via `scrypt`) as Mongoose getters and setters, so tokens are only ever plaintext in memory, never in MongoDB.
- **The account that authorizes must match the account that clicked.** The callback route rejects the exchange if the authorized Discord user ID does not match the interaction's user ID.
- **Least-privilege by default.** The recommended bot permission set (see [Discord setup](DISCORD_SETUP.md)) avoids `Administrator`, and the guild allow-list (`DISCORD_GUILD_IDS`) lets you restrict which servers the bot will act in at all.

## Scaling notes

`oauthSessions.ts` and `middleware/rateLimit.ts` both hold state in process memory. That is correct for a single instance but does not coordinate across replicas. If you need to run more than one instance behind a load balancer, replace both with a shared store (for example Redis) before scaling out — see [Deployment](DEPLOYMENT.md).
