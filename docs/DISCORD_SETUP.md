# Discord Application and Bot Setup

This guide creates the two Discord integrations the project needs: a bot that can assign roles and an OAuth2 application that lets a member grant access to their linked connections.

## 1. Create the application

1. Sign in at the [Discord Developer Portal](https://discord.com/developers/applications).
2. Click **New Application**, choose a clear name, and create it.
3. Keep this application private while testing. Do not share its client secret or bot token.

## 2. Add and configure the bot

1. Select **Bot** in the side menu and click **Add Bot**.
2. Under **Token**, click **Reset Token** only when needed, then copy the token into `DISCORD_BOT_TOKEN`.
3. Under **Privileged Gateway Intents**, enable:
   - **Server Members Intent** — used when fetching a member before role assignment.
   - **Message Content Intent** — required for the administrator setup command.
4. Do not enable Presence Intent for this project; it is not used.

Treat the token like a password. If it is ever exposed, reset it immediately in the Developer Portal and update the deployed secret.

## 3. Configure OAuth2

1. Select **OAuth2 → General**.
2. Copy **Client ID** to `CLIENT_ID` and **Client Secret** to `CLIENT_SECRET`.
3. Under **Redirects**, add the callback URL exactly as the application will use it:

   ```text
   http://localhost:3000/oauth2/callback
   ```

   For production, use the public HTTPS URL instead:

   ```text
   https://bot.example.com/oauth2/callback
   ```

4. Click **Save Changes**.

The configured redirect must exactly equal `APP_URL/oauth2/callback`: path, scheme, host, and port all matter. `/callback` alone is not the route used by this project.

When a member clicks Sync Rank, the bot requests the `identify` and `connections` user scopes. It uses the Riot Games connection name to look up rank data; it does not request or store Riot credentials.

## 4. Invite the bot

1. Open **OAuth2 → URL Generator**.
2. Select the **bot** scope. `applications.commands` is not required because the current setup command is a message command.
3. Choose the least permissions necessary:
   - View Channels
   - Send Messages
   - Read Message History
   - Manage Roles
   - Use External Emojis
4. Copy the generated URL, open it in a browser, choose a server you manage, and authorize the bot.

For a quick private test, Discord’s Administrator permission will work, but production bots should use the narrower permission set above.

## 5. Role hierarchy and first setup

Discord does not allow a bot to manage roles at or above its highest role. In the server’s role settings, drag the bot’s role above the Valorant rank roles. Then run this command as a server administrator:

```text
!setup-valorant-rank-bot
```

The command creates missing rank roles and posts the button members use to sync. It can be run again safely; existing roles are left in place.

If commands appear to do nothing, check `DISCORD_GUILD_IDS`: use `*` for all servers or add the current server ID to its comma-separated allow-list.
