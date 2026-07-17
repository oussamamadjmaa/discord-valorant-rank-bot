import { env } from './env.js';

export function isGuildAllowed(guildId: string): boolean {
  return env.allowedGuildIds === '*' || env.allowedGuildIds.has(guildId);
}
