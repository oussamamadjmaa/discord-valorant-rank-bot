# Production Deployment

Production deployment needs three durable services: the Node.js bot, MongoDB, and an HTTPS reverse proxy. The Node.js process should listen only on localhost; Nginx handles public HTTP(S), TLS, and proxying.

## Prerequisites

- A Linux server and a domain such as `bot.example.com`
- DNS A/AAAA records pointing the domain to the server
- Node.js 22+, MongoDB connectivity, and Nginx
- A valid TLS certificate (for example, Let’s Encrypt)
- Discord OAuth redirect configured as `https://bot.example.com/oauth2/callback`

## Build and configure

```bash
git clone https://github.com/oussamamadjmaa/discord-valorant-rank-bot.git
cd discord-valorant-rank-bot
npm ci --omit=dev
npm run build
```

Create `/etc/discord-valorant-rank-bot.env` with restrictive permissions (`chmod 600`). Use your platform’s secret manager instead when available.

```dotenv
NODE_ENV=production
APP_URL=https://bot.example.com
HTTP_SERVER_PORT=3000
DISCORD_GUILD_IDS=*
DISCORD_BOT_TOKEN=replace-me
CLIENT_ID=replace-me
CLIENT_SECRET=replace-me
MONGO_URI=replace-me
HENRIKDEV_API_KEY=replace-me
ENCRYPTION_SECRET=replace-me
```

Generate `ENCRYPTION_SECRET` once and retain it securely:

```bash
npm run generate-secret
```

Changing it invalidates encrypted stored tokens and requires members to authorize again.

## Nginx reverse proxy

Create `/etc/nginx/sites-available/discord-valorant-rank-bot` and replace the domain:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name bot.example.com;

    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 301 https://$host$request_uri; }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name bot.example.com;

    ssl_certificate /etc/letsencrypt/live/bot.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/bot.example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable the site and obtain a certificate using your approved certificate workflow (for example Certbot), then test and reload Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/discord-valorant-rank-bot /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Do not expose port 3000 publicly. Allow only ports 80 and 443 at the firewall. Configure Discord’s redirect URL only after HTTPS is working.

## Run with systemd

Create `/etc/systemd/system/discord-valorant-rank-bot.service`:

```ini
[Unit]
Description=Discord Valorant Rank Bot
After=network.target

[Service]
Type=simple
User=discordbot
WorkingDirectory=/opt/discord-valorant-rank-bot
EnvironmentFile=/etc/discord-valorant-rank-bot.env
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Reload and enable it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now discord-valorant-rank-bot
sudo systemctl status discord-valorant-rank-bot
```

Inspect logs with `journalctl -u discord-valorant-rank-bot -f`. The service handles `SIGTERM` by closing its HTTP server, Discord client, and MongoDB connection.

## Verification and operations

```bash
curl --fail https://bot.example.com/health
```

Expected response:

```json
{ "status": "ok" }
```

Monitor process restarts, MongoDB availability, HenrikDev errors, and TLS renewal. Back up MongoDB securely. For multiple Node.js instances, move the in-memory OAuth-state and rate-limit stores to Redis or another shared, expiring store before load balancing.
