# Development

## Prerequisites

- Node.js 22 or newer
- A MongoDB instance reachable from your machine (local or remote)
- A separate, non-production Discord application for testing (see [Discord setup](DISCORD_SETUP.md)) so you never test against a live server's roles

## Getting started

```bash
git clone https://github.com/oussamamadjmaa/discord-valorant-rank-bot.git
cd discord-valorant-rank-bot
npm ci
cp .env.example .env
npm run generate-secret   # paste the output into ENCRYPTION_SECRET in .env
# fill in the rest of .env with your test application's credentials
npm run dev
```

`npm run dev` runs `tsx watch src/index.ts`, which restarts the process on every source change. Register `http://localhost:3000/oauth2/callback` as an OAuth2 redirect on your test Discord application before exercising the Sync Rank flow locally.

## Available scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Run the bot with hot reload for local development. |
| `npm run check` | Strict TypeScript type-check with no output emitted. Run this before every commit. |
| `npm run build` | Compile `src/` to `dist/` for production. |
| `npm start` | Run the compiled output at `dist/index.js`. Requires `npm run build` first. |
| `npm run generate-secret` | Print a random 32-byte, base64url-encoded value suitable for `ENCRYPTION_SECRET`. |

## Project conventions

- **Modules:** the project uses native Node ESM (`"type": "module"` in `package.json`). Relative imports must include the `.js` extension even when importing from a `.ts` file, for example `import { env } from './env.js'`.
- **Strict TypeScript:** `npm run check` must pass with no errors before opening a pull request.
- **Configuration:** all environment access goes through `src/config/env.ts`. Add new environment variables there — with validation — rather than reading `process.env` directly elsewhere.
- **No token logging:** never log access tokens, refresh tokens, authorization codes, or full third-party API responses, even at debug level. This applies to new code as much as existing code.
- **Guild allow-list:** anything that acts on a Discord server should respect `isGuildAllowed()` from `src/config/guilds.ts`.

## Testing your changes

The project does not currently ship an automated test suite; verification is manual:

1. Run `npm run check` to confirm the types are sound.
2. Run `npm run dev` against your test Discord application and MongoDB instance.
3. Exercise the full flow: `!setup-valorant-rank-bot` → click **Sync Rank** → authorize → confirm the correct rank role is assigned and any previous rank role is removed.
4. If you touched the OAuth2 callback, the rate limiter, or session handling, also test the failure paths: an expired or reused `state`, a mismatched Discord account, and an expired access token that must be refreshed.
5. Check `GET /health` returns `{"status":"ok"}`.

## Submitting changes

See [CONTRIBUTING.md](../CONTRIBUTING.md) for the pull request process, [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) for community expectations, and [SECURITY.md](../SECURITY.md) for reporting vulnerabilities privately instead of through a public issue.
