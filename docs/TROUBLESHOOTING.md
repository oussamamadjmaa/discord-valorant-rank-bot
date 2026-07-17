# Troubleshooting

## Startup

- **The process exits immediately with `Missing required environment variable: ...`.** A required value in `.env` is unset or empty. See the [required values table](CONFIGURATION.md#required-values) and confirm nothing is misspelled.
- **`APP_URL must use the http or https protocol.`** `APP_URL` is not a valid URL, or uses a scheme other than `http`/`https`. It should look like `http://localhost:3000` or `https://bot.example.com`, with no trailing slash or path.
- **`HTTP_SERVER_PORT must be an integer between 1 and 65535.`** Check `HTTP_SERVER_PORT` for a non-numeric value or a value outside the valid port range.
- **`DISCORD_GUILD_IDS must be * or a comma-separated list of Discord server IDs.`** Each ID must be a 17–20 digit Discord snowflake. Remove stray spaces or non-ID text, or set the value to `*`.
- **The process can't reach MongoDB.** Confirm `MONGO_URI` is correct and that the database is network-reachable from wherever the bot runs (firewall rules, IP allow-lists for managed MongoDB, etc.).

## Discord OAuth2 flow

- **"This authorization link is invalid or has expired."** The `state` value was already used, is more than 10 minutes old, or the process restarted between clicking Sync Rank and finishing authorization (sessions are in-memory and do not survive a restart). Click **Sync Rank** again for a fresh link.
- **"The Discord account that authorized access does not match the account that started sync."** The member authorized using a different Discord account in their browser than the one that clicked the button — for example, a browser already signed in as someone else. Sign out of Discord in the browser (or use a private window) and try again.
- **Callback returns `400 Missing authorization parameters.`** Discord's redirect did not include `code` and `state`. This usually means the redirect URL registered in the Discord Developer Portal does not exactly match `APP_URL/oauth2/callback`. Compare scheme, host, port, and path exactly — see [Discord setup](DISCORD_SETUP.md#3-configure-oauth2).
- **Callback returns `500`/`502` after authorizing.** Discord's token endpoint or user endpoint returned an error. Check that `CLIENT_ID`/`CLIENT_SECRET` are correct and current, and that the bot token hasn't been reset without updating `DISCORD_BOT_TOKEN`.

## Rank syncing

- **"No Riot account found" / similar message.** The member needs to link Riot Games under Discord **User Settings → Connections** and grant the `connections` scope during authorization, then sync again.
- **No rank is returned.** The linked Riot account may not have a competitive rank available through the HenrikDev API (for example, an account with no ranked games this act). This is expected and not a bug.
- **"chill zone" / cooldown message.** `RANK_SYNC_COOLDOWN_SECONDS` (default `300`) blocks repeated syncs for a short period after a successful one. Wait it out, or an administrator can lower/disable it (`0`) in configuration.
- **Role isn't assigned even though the sync reports success.** Confirm the bot's role sits **above** every Valorant rank role in the server's role list — Discord silently refuses role changes at or above the bot's own role — and that the rank role names haven't been renamed (see [Administrator Guide](ADMIN_GUIDE.md)).
- **Tokens keep becoming unreadable / members are repeatedly asked to reauthorize.** This happens when `ENCRYPTION_SECRET` changed since tokens were stored. It's expected after a deliberate rotation; if it's happening unexpectedly, confirm the deployed `ENCRYPTION_SECRET` is stable across restarts and deployments.

## Commands and permissions

- **`!setup-valorant-rank-bot` does nothing.** Confirm the server's ID is covered by `DISCORD_GUILD_IDS` (or that it's set to `*`), and that **Message Content Intent** is enabled for the bot in the Discord Developer Portal.
- **"You need Administrator permission to set up rank roles."** Only members with the server's Administrator permission can run the setup command; this is intentional.
- **Setup fails with a role/message error.** Verify the bot has `Manage Roles` and can send messages in the target channel, and that its role is positioned above the roles it needs to create or assign.

## HTTP layer

- **Requests are rejected with `429 Too many requests.`** The per-IP rate limit (`SERVER_RATE_LIMIT_MAX_REQUESTS` / `SERVER_RATE_LIMIT_WINDOW_SECONDS`) was exceeded. If this happens legitimately in production behind a reverse proxy, confirm the proxy forwards the real client IP (see [Deployment](DEPLOYMENT.md)) rather than the limiter treating every request as coming from the proxy itself.
- **`GET /health` is unreachable from outside the server.** In production this is often intentional — the Node.js process should listen on localhost only, with Nginx (or similar) proxying public traffic. Check the reverse proxy configuration rather than opening the Node.js port directly.

## Still stuck?

Check the process logs first — startup failures and OAuth/API errors are logged with context. If the issue persists, open an issue with the exact error message (with secrets redacted) and the steps that reproduce it.
