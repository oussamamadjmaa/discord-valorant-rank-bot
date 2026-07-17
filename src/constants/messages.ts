type MessageValues = Record<string, string | number>;

export const MESSAGES = {
  authorizationExpired: '❌ Authorization link expired. Please try again.',
  botUnavailable: '❌ This bot is not enabled for this server.',
  cooldown: '🕒 You are in the chill zone. Try syncing again in {{remaining}}.',
  guildOnly: '❌ This command can only be used in a server.',
  noRank: 'You do not have a current Valorant rank. Play competitive matches and try again.',
  noRiotConnection: '❌ Link your Riot Games account in Discord User Settings → Connections, then try again.',
  rankAlreadySynced: '✅ Your Valorant rank is already synced to {{rankName}}.',
  rankRoleMissing: '❌ No {{rankName}} rank role exists in this server. Ask an administrator to run `!setup-valorant-rank-bot`.',
  syncFailed: '❌ Rank sync failed. Please try again later.',
} as const;

export function formatMessage(template: string, values: MessageValues): string {
  return template.replace(/{{(\w+)}}/g, (placeholder, key: string) => {
    const value = values[key];
    return value === undefined ? placeholder : String(value);
  });
}
