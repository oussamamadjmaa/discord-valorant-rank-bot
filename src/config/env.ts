import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function positivePort(value: string | undefined): number {
  const port = Number(value ?? '3000');
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('HTTP_SERVER_PORT must be an integer between 1 and 65535.');
  }

  return port;
}

function nonNegativeInteger(name: string, value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }
  return parsed;
}

function positiveInteger(name: string, value: string | undefined, fallback: number): number {
  const parsed = nonNegativeInteger(name, value, fallback);
  if (parsed === 0) throw new Error(`${name} must be greater than zero.`);
  return parsed;
}

function allowedGuildIds(value: string | undefined): '*' | ReadonlySet<string> {
  const rawValue = value?.trim() || '*';
  if (rawValue === '*') return '*';
  const ids = rawValue.split(',').map((id) => id.trim()).filter(Boolean);
  if (ids.length === 0 || ids.some((id) => !/^\d{17,20}$/.test(id))) {
    throw new Error('DISCORD_GUILD_IDS must be * or a comma-separated list of Discord server IDs.');
  }
  return new Set(ids);
}

function publicUrl(value: string | undefined): string {
  const url = new URL(value ?? 'http://localhost:3000');
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('APP_URL must use the http or https protocol.');
  }

  return url.toString().replace(/\/$/, '');
}

export const env = Object.freeze({
  appUrl: publicUrl(process.env.APP_URL),
  allowedGuildIds: allowedGuildIds(process.env.DISCORD_GUILD_IDS),
  botToken: required('DISCORD_BOT_TOKEN'),
  clientId: required('CLIENT_ID'),
  clientSecret: required('CLIENT_SECRET'),
  encryptionSecret: required('ENCRYPTION_SECRET'),
  henrikDevApiKey: required('HENRIKDEV_API_KEY'),
  httpServerPort: positivePort(process.env.HTTP_SERVER_PORT),
  mongoUri: required('MONGO_URI'),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  rankSyncCooldownMs: nonNegativeInteger('RANK_SYNC_COOLDOWN_SECONDS', process.env.RANK_SYNC_COOLDOWN_SECONDS, 300) * 1_000,
  serverRateLimitMaxRequests: positiveInteger('SERVER_RATE_LIMIT_MAX_REQUESTS', process.env.SERVER_RATE_LIMIT_MAX_REQUESTS, 30),
  serverRateLimitWindowMs: positiveInteger('SERVER_RATE_LIMIT_WINDOW_SECONDS', process.env.SERVER_RATE_LIMIT_WINDOW_SECONDS, 60) * 1_000,
});
