import type { ButtonInteraction } from 'discord.js';
import { MESSAGES } from '../constants/messages.js';

const AUTHORIZATION_TTL_MS = 10 * 60 * 1000;

interface PendingAuthentication {
  interaction: ButtonInteraction;
  userId: string;
  timeout: NodeJS.Timeout;
}

const sessions = new Map<string, PendingAuthentication>();

export function createOAuthSession(state: string, interaction: ButtonInteraction): void {
  const timeout = setTimeout(() => {
    const session = sessions.get(state);
    sessions.delete(state);
    void session?.interaction.editReply({
      components: [],
      content: MESSAGES.authorizationExpired,
      embeds: [],
    }).catch(() => undefined);
  }, AUTHORIZATION_TTL_MS);
  timeout.unref();

  sessions.set(state, { interaction, userId: interaction.user.id, timeout });
}

/** Removes the session before token exchange, so an OAuth state can only be used once. */
export function consumeOAuthSession(state: string): PendingAuthentication | undefined {
  const session = sessions.get(state);
  if (session) {
    clearTimeout(session.timeout);
    sessions.delete(state);
  }

  return session;
}
