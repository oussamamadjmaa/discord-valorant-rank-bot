import type { Message } from 'discord.js';
import { isGuildAllowed } from '../../config/guilds.js';
import setupBot from '../commands/setupBot.js';

const SETUP_COMMAND = '!setup-valorant-rank-bot';

export default async function messageCreate(message: Message): Promise<void> {
  if (message.author.bot || !message.inGuild() || !isGuildAllowed(message.guildId) || message.content.trim().toLowerCase() !== SETUP_COMMAND) return;
  await setupBot(message);
}
