import type { Interaction } from 'discord.js';
import { syncRank } from '../interactions/syncRank.js';
import { MESSAGES } from '../../constants/messages.js';

export default async function interactionCreate(interaction: Interaction): Promise<void> {
  if (!interaction.isButton() || interaction.customId !== 'sync_rank') return;

  try {
    await syncRank(interaction);
  } catch (error) {
    console.error('Rank sync failed:', error);
    const reply = { content: MESSAGES.syncFailed, embeds: [], components: [] };
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(reply).catch(() => undefined);
    } else {
      await interaction.reply({ ...reply, ephemeral: true }).catch(() => undefined);
    }
  }
}
