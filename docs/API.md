# HTTP API

The bot exposes a minimal Express HTTP surface. It exists to support Discord's OAuth2 redirect and basic health checks — it is **not** a general-purpose public API, has no public JSON endpoints for querying rank data, and should not be exposed as one.

Every request passes through a fixed-window per-IP rate limiter (`SERVER_RATE_LIMIT_MAX_REQUESTS` per `SERVER_RATE_LIMIT_WINDOW_SECONDS`) before reaching a route. Rate-limited responses include standard `RateLimit-*` headers and, when throttled, a `Retry-After` header.

## `GET /health`

Liveness check for process supervisors, container orchestrators, and uptime monitors.

**Response — `200 OK`**

```json
{ "status": "ok" }
```

This only confirms the HTTP server is accepting requests; it does not verify the MongoDB connection or the Discord gateway connection.

## `GET /oauth2/callback`

Reserved for Discord's OAuth2 redirect. A browser lands here after a member authorizes the bot from the Sync Rank flow — this route is never called directly by client code.

**Query parameters**

| Parameter | Required | Description |
| --- | --- | --- |
| `code` | Yes | Authorization code issued by Discord. |
| `state` | Yes | Opaque value that must match a session created when the member clicked **Sync Rank**. Single-use and expires after 10 minutes. |

**Behavior**

1. Rejects the request with `400` and an error page if `code` or `state` is missing, or if `state` does not match a live, unused session.
2. Exchanges `code` for an access/refresh token pair with Discord.
3. Confirms the authorizing Discord account matches the account that started the sync.
4. Upserts the member's `DiscordUser` record (see [Database](DATABASE.md)) and resumes the interrupted rank sync.
5. Renders `views/oauth2_success.ejs` on success or `views/oauth2_error.ejs` on failure, so the member sees a plain confirmation page in their browser; the actual sync result is delivered back in Discord.

**Responses**

| Status | Meaning |
| --- | --- |
| `200` | Token exchange succeeded; rank sync resumed. |
| `400` | Missing or invalid `code`/`state`. |
| `429` | Rate limit exceeded. |
| `500` / `502` | Discord token exchange, Discord API, or HenrikDev API call failed. |

## Rate limiting

`SERVER_RATE_LIMIT_MAX_REQUESTS` (default `30`) requests are allowed per source IP within `SERVER_RATE_LIMIT_WINDOW_SECONDS` (default `60`) seconds. This is a process-local, in-memory limiter — see [Deployment](DEPLOYMENT.md) for guidance on replacing it with a shared store if you run multiple instances behind a load balancer.
