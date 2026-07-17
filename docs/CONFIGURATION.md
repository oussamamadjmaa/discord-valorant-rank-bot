# Configuration

The application validates configuration at startup and exits when required values are absent or malformed. Copy `.env.example` to `.env` for local use; production should inject the same values via a secret manager or protected environment file.

## Required values

| Variable | Description | Example |
| --- | --- | --- |
| `APP_URL` | Public HTTP(S) base URL. The OAuth callback becomes `APP_URL/oauth2/callback`. | `https://bot.example.com` |
| `DISCORD_BOT_TOKEN` | Bot token from Discord Developer Portal. | Secret |
| `CLIENT_ID` | Discord application Client ID. | Snowflake ID |
| `CLIENT_SECRET` | Discord OAuth2 client secret. | Secret |
| `MONGO_URI` | MongoDB connection URI. | `mongodb://127.0.0.1:27017/valorant-rank-bot` |
| `HTTP_SERVER_PORT` | Local port from 1–65535. | `3000` |
| `HENRIKDEV_API_KEY` | HenrikDev API key. | Secret |
| `ENCRYPTION_SECRET` | Persistent high-entropy token encryption secret. | Generated value |

Generate the encryption secret:

```bash
npm run generate-secret
```

Do not use a short phrase, example value, or generated value from another environment. Rotating `ENCRYPTION_SECRET` makes existing OAuth token ciphertext unreadable. The bot safely asks affected users to authorize again, but plan the rotation and notify users first.

## Optional controls

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime environment label. Use `production` on deployed systems. |
| `DISCORD_GUILD_IDS` | `*` | `*` enables all servers. Otherwise, use comma-separated Discord server IDs. |
| `RANK_SYNC_COOLDOWN_SECONDS` | `300` | Time after a successful sync before a user may sync again. `0` disables it. |
| `SERVER_RATE_LIMIT_MAX_REQUESTS` | `30` | Maximum requests per source IP during the window. |
| `SERVER_RATE_LIMIT_WINDOW_SECONDS` | `60` | Fixed rate-limit window in seconds. |

## Local versus production URLs

For local testing, use `APP_URL=http://localhost:3000` and register `http://localhost:3000/oauth2/callback` in Discord. Discord must be able to redirect the browser to that address; it works only for the same local machine.

For production, use an HTTPS domain such as `APP_URL=https://bot.example.com` and register `https://bot.example.com/oauth2/callback`. Do not use a self-signed certificate or an HTTP callback in production.
