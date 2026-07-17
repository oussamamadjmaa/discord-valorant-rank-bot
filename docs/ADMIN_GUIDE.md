# Administrator Guide

## Before enabling members

1. Complete [Discord setup](DISCORD_SETUP.md).
2. Set `DISCORD_GUILD_IDS` to `*` or include your server’s ID.
3. Place the bot role above each Valorant rank role.
4. Confirm the bot has Manage Roles and can send messages in the target channel.
5. Start the service and check `GET /health`.

## Create the rank panel

Send the following message in the chosen channel as a Discord administrator:

```text
!setup-valorant-rank-bot
```

The bot creates these roles when they do not already exist: Unranked, Iron, Bronze, Silver, Gold, Platinum, Diamond, Ascendant, Immortal, and Radiant. It then posts a Sync Rank button.

Role names are the matching contract between the setup command and rank syncing. If you change a role name, synchronizing members will fail until the name is restored or the rank constants are intentionally changed in the project.

## Operating controls

- **Server access:** `DISCORD_GUILD_IDS=*` enables every server. Use a comma-separated allow-list for a controlled rollout.
- **Sync cooldown:** `RANK_SYNC_COOLDOWN_SECONDS=300` is the five-minute default. It is recorded after a successful role update; users in the cooldown see a “chill zone” message.
- **HTTP protection:** configure `SERVER_RATE_LIMIT_MAX_REQUESTS` and `SERVER_RATE_LIMIT_WINDOW_SECONDS` to protect the health and OAuth callback endpoints.

## Security checklist

- Store credentials in your host’s secret manager, not in source control.
- Never share bot tokens, OAuth client secrets, MongoDB URIs, or `ENCRYPTION_SECRET`.
- Keep the bot role narrowly permissioned and below administrator-owned roles.
- Use HTTPS and a reverse proxy in production.
- Back up MongoDB as sensitive data: OAuth tokens are encrypted but remain sensitive.

## Common operational issues

See [Troubleshooting](TROUBLESHOOTING.md) for OAuth callback, role hierarchy, cooldown, and encrypted-token recovery guidance.
