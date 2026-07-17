import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import discordConfig from '../../config/discord.config.js';

const createOauth2Embed = (state: string) => {
    // Build OAuth2 URL
    const oauthUrl = `https://discord.com/api/oauth2/authorize?` +
        `client_id=${discordConfig.clientId}&` +
        `redirect_uri=${encodeURIComponent(discordConfig.redirectUri)}&` +
        `response_type=code&` +
        `scope=identify%20connections&` +
        `state=${encodeURIComponent(state)}`;

    const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('🔐 Authorization Required')
        .setDescription(
            'To sync your Valorant rank, I need permission to view your linked Riot Games account.\n\n' +
            '**This is completely safe!** I only access:\n' +
            '✅ Your linked Riot Games account\n' +
            '✅ Your Discord username\n\n' +
            '**Click the button below to authorize:**'
        )
        .setFooter({ text: 'This link expires in 10 minutes' })
        .setTimestamp();

    const button = new ButtonBuilder()
        .setLabel('Authorize Access')
        .setStyle(ButtonStyle.Link)
        .setEmoji('🔗')
        .setURL(oauthUrl);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

    return {
        embeds: [embed],
        components: [row]
    };
};

export default createOauth2Embed;
