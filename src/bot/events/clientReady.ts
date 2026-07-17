import { ActivityType, type Client } from 'discord.js';

export default function clientReady(client: Client<true>): void {
  console.info(`Bot logged in as ${client.user.tag}; serving ${client.guilds.cache.size} server(s).`);
  client.user.setActivity('Valorant Ranks 🎮', { type: ActivityType.Watching });
}
