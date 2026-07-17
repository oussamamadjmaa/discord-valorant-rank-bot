import { PermissionFlagsBits, type Message } from 'discord.js';
import RANKS from '../../constants/ranks.js';
import { createSyncEmbed } from '../embeds/syncEmbed.js';

export default async function setupBot(message: Message<true>): Promise<void> {
  const member = message.member;
  if (!member?.permissions.has(PermissionFlagsBits.Administrator)) {
    await message.reply('❌ You need Administrator permission to set up rank roles.');
    return;
  }

  const status = await message.reply('⚙️ Setting up Valorant rank roles…');
  try {
    const existingRoles = await message.guild.roles.fetch();
    for (const rank of RANKS) {
      if (!existingRoles.some((role) => role?.name === rank.name)) {
        await message.guild.roles.create({
          colors: { primaryColor: rank.color },
          name: rank.name,
          permissions: [],
          reason: 'Setting up Valorant rank roles',
        });
      }
    }
    await message.channel.send(createSyncEmbed());
    
    await status.delete().catch(() => {}); // Ignore errors if the status message can't be deleted
    await message.delete().catch(() => {}); // Ignore errors if the original message can't be deleted
  } catch (error) {
    console.error('Bot setup failed:', error);
    await status.edit('❌ Setup failed. Check that the bot can manage roles and send messages.');
  }
}
