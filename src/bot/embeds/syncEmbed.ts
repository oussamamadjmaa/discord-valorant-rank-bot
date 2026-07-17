import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import type { SuccessEmbedOptions } from '../../types/index.js';
const createSyncEmbed = () => {
    const embed = new EmbedBuilder()
        .setColor('#D13639')
        .setTitle('Sync Your Valorant Rank')
        .setDescription(
            `Ready to **sync your Valorant rank** and show it off? 🎯\n\n` +
            `Click **Sync Now** below to automatically update your Discord role based on your in-game rank!\n\n` +
            `__**Requirements:**__\n` +
            `• Your Riot account must be linked to Discord\n` +
            `• You must have played Competitive mode recently\n\n` +
            `__**How to Link Riot Account:**__\n` +
            `1️⃣ Go to **User Settings → Connections**\n` +
            `2️⃣ Click **"Add" → Riot Games**\n` +
            `3️⃣ Login and authorize access\n` +
            `4️⃣ Return here and click **Sync Now** 🕹️`
        )
        .setFooter({ text: 'Your rank role will update automatically once synced.' })
        .setTimestamp();

    const button = new ButtonBuilder()
        .setCustomId('sync_rank')
        .setLabel('Sync Rank')
        .setEmoji('🎮')
        .setStyle(ButtonStyle.Danger);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

    return { embeds: [embed], components: [row] };
};

const createSuccessEmbed = ({ playerName, rankData, rankName }: SuccessEmbedOptions) => {
    const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('✅ Rank Synced Successfully!')
        .setDescription(
            `**Account:** ${playerName}\n` +
            `**Rank:** ${rankData.current.tier.name || 'N/A'}\n` +
            `**RR:** ${rankData.current.rr ?? 'N/A'}/100\n` +
            `**Elo:** ${rankData.current.elo ?? 'N/A'}\n` +
            `**Peak Rank:** ${rankData.peak.tier.name || 'N/A'}\n` +
            `**Role:** ${rankName}`
        )
        .setFooter({ text: 'Your rank role will update automatically once synced.' })
        .setTimestamp();

    return { embeds: [embed] };
};

export { createSyncEmbed, createSuccessEmbed };
