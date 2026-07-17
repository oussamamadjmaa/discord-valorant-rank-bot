# Discord Valorant Rank Bot

[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Automatically give Discord members a Valorant rank role based on the Riot Games account they have linked to Discord. The bot uses Discord OAuth2 with one-time authorization state, encrypts stored tokens with AES-256-GCM, and reads competitive rank data through HenrikDev’s Valorant API.

Maintained by **Oussama Madjmaa** — [oussama@madjmaa.com](mailto:oussama@madjmaa.com)

> [!IMPORTANT]
> This bot needs a publicly reachable HTTPS callback in production. Set the Discord OAuth redirect URL to exactly `https://your-domain.example/oauth2/callback`.

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Discord application setup](#discord-application-setup)
- [HenrikDev API key](#henrikdev-api-key)
- [Configure the application](#configure-the-application)
- [Using the bot](#using-the-bot)
- [Production deployment](#production-deployment)
- [Project structure](#project-structure)
- [Documentation](#documentation)

## Features

- Button-based rank sync with private Discord responses
- Discord OAuth2 authorization for `identify` and `connections`
- Riot connection discovery; no Riot password is collected or stored
- Automatic creation of Valorant rank roles for server administrators
- Encrypted access and refresh tokens, token refresh, and one-time OAuth state
- Per-IP HTTP rate limiting and a configurable per-user sync cooldown
- Guild allow-list: operate in all servers or only selected server IDs
- Strict TypeScript, health endpoint, and graceful shutdown

## Requirements

- Node.js **22 or newer**
- MongoDB 6+ (self-hosted or managed)
- A Discord application, bot token, and OAuth2 credentials
- A HenrikDev API key
- A publicly reachable HTTPS URL for production OAuth2 callbacks

## Quick start

```bash
git clone https://github.com/oussamamadjmaa/discord-valorant-rank-bot.git
cd discord-valorant-rank-bot
npm ci
cp .env.example .env
# Fill in every required value in .env
npm run build
npm start
```

For local development, use `npm run dev`. Complete the [Discord application setup](#discord-application-setup), then have a server administrator send:

```text
!setup-valorant-rank-bot
```

This creates the rank roles when absent and posts the Sync Rank button.

## Discord application setup

Full instructions are in [docs/DISCORD_SETUP.md](docs/DISCORD_SETUP.md). In brief:

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and create an application.
2. On **Bot**, add a bot and copy its token into `DISCORD_BOT_TOKEN`.
3. Enable **Server Members Intent** and **Message Content Intent** under Privileged Gateway Intents. Presence Intent is not used by this project.
4. On **OAuth2 → General**, copy the Client ID and Client Secret.
5. Add an OAuth redirect URL that exactly matches `APP_URL/oauth2/callback`:
   - local: `http://localhost:3000/oauth2/callback`
   - production: `https://bot.example.com/oauth2/callback`
6. On **OAuth2 → URL Generator**, select the `bot` scope. Grant the least permissions needed: View Channels, Send Messages, Read Message History, Manage Roles, and Use External Emojis. `Administrator` also works, but is deliberately not recommended.
7. Open the generated URL, select a server you manage, and authorize the bot.

The bot’s role must be placed **above every rank role** it should assign.

## HenrikDev API key

1. Visit [HenrikDev API documentation](https://docs.henrikdev.xyz/).
2. Join the HenrikDev Discord community and request a free API key following their current instructions.
3. Save the key as `HENRIKDEV_API_KEY` in `.env` or your production secret manager.

HenrikDev provides the game-account and MMR data used by this project. See [API credits](docs/API_CREDITS.md) and respect its terms, rate limits, and availability policies.

## Configure the application

Copy `.env.example` and replace every placeholder. Generate a durable encryption secret with the built-in script:

```bash
npm run generate-secret
```

Store that output only in `ENCRYPTION_SECRET`; never commit it. Changing the secret means previously stored OAuth tokens cannot be decrypted and users will need to authorize again.

| Variable                             | Required | Description                                                  |
| ------------------------------------ | -------- | ------------------------------------------------------------ |
| `APP_URL`                          | Yes      | Public base URL; no trailing path                            |
| `DISCORD_BOT_TOKEN`                | Yes      | Discord Bot page token                                       |
| `CLIENT_ID` / `CLIENT_SECRET`    | Yes      | Discord OAuth2 credentials                                   |
| `MONGO_URI`                        | Yes      | MongoDB connection URI                                       |
| `HTTP_SERVER_PORT`                 | Yes      | Local HTTP listening port                                    |
| `HENRIKDEV_API_KEY`                | Yes      | HenrikDev credential                                         |
| `ENCRYPTION_SECRET`                | Yes      | Unique secret used to encrypt OAuth tokens                   |
| `DISCORD_GUILD_IDS`                | No       | `*` for all servers, or comma-separated server IDs         |
| `RANK_SYNC_COOLDOWN_SECONDS`       | No       | Minimum time after a successful sync; default `300`        |
| `SERVER_RATE_LIMIT_MAX_REQUESTS`   | No       | Requests per IP within the rate-limit window; default `30` |
| `SERVER_RATE_LIMIT_WINDOW_SECONDS` | No       | HTTP rate-limit window; default `60`                       |

See [configuration](docs/CONFIGURATION.md) for behavior, rotation, and multi-instance notes.

## Using the bot

### For server administrators

1. Invite the bot and move its role above rank roles.
2. Confirm the server is allowed by `DISCORD_GUILD_IDS`.
3. Run `!setup-valorant-rank-bot` in the channel where you want the Sync Rank button.
4. Do not rename the generated rank roles unless you also update the source constants.

### For Discord members

1. Link Riot Games under **Discord User Settings → Connections**.
2. Click **Sync Rank** in the server’s setup message.
3. Authorize Discord access in the browser when prompted.
4. Return to Discord; the bot assigns the role matching your current Valorant rank.

Users may sync again after the configured cooldown. See [User Guide](docs/USER_GUIDE.md) and [Administrator Guide](docs/ADMIN_GUIDE.md).

## Production deployment

Run the bot behind HTTPS, typically with Nginx or Caddy terminating TLS and proxying to the local Node.js server. Use a secret manager for credentials, expose only ports 80/443 publicly, and set `APP_URL` to the HTTPS URL. A ready-to-adapt Nginx configuration and systemd guidance are in [Deployment](docs/DEPLOYMENT.md).

```bash
npm ci --omit=dev
npm run build
NODE_ENV=production npm start
```

`GET /health` returns `{"status":"ok"}` for process health checks. For horizontally scaled deployments, replace the in-memory OAuth state and HTTP limiter stores with shared stores such as Redis.

## Project structure

```text
src/
├── bot/          Discord client, events, interactions, commands, embeds
├── clients/      Typed HTTP integrations for Discord and HenrikDev
├── config/       Environment validation and application configuration
├── constants/    Rank definitions and reusable message templates
├── database/     MongoDB connection and Mongoose models
├── middleware/   HTTP protections such as rate limiting
├── server/       Express app and OAuth2 callback route
├── services/     Short-lived OAuth session management
├── types/        Shared TypeScript types
└── utils/        Cryptographic utilities
```

## Documentation

- [Discord setup](docs/DISCORD_SETUP.md)
- [Configuration](docs/CONFIGURATION.md)
- [Administrator guide](docs/ADMIN_GUIDE.md)
- [User guide](docs/USER_GUIDE.md)
- [Development](docs/DEVELOPMENT.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [HTTP API](docs/API.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [API credits](docs/API_CREDITS.md)

## Development and quality

```bash
npm run dev      # watch mode
npm run check    # strict TypeScript check
npm run build    # compile to dist/
npm audit --omit=dev --audit-level=high
```

Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md). Report security issues privately to [oussama@madjmaa.com](mailto:oussama@madjmaa.com).

## License

Copyright © 2026 Oussama Madjmaa. Released under the [MIT License](LICENSE).

---

Made with ❤️ for the Valorant community
