import { Client, Events, GatewayIntentBits } from 'discord.js';
import discordConfig from '../config/discord.config.js';
import clientReady from './events/clientReady.js';
import interactionCreate from './events/interactionCreate.js';
import messageCreate from './events/messageCreate.js';

export const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMembers, GatewayIntentBits.MessageContent],
});

client.once(Events.ClientReady, clientReady);
client.on(Events.MessageCreate, messageCreate);
client.on(Events.InteractionCreate, interactionCreate);

export async function startBot(): Promise<void> {
  await client.login(discordConfig.botToken);
}
