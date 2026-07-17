import crypto from 'node:crypto';
import { ButtonInteraction, MessageFlags } from 'discord.js';
import { getUserConnections, refreshAccessToken } from '../../clients/discord.js';
import { getValorantRank } from '../../clients/henrikDev.js';
import createOauth2Embed from '../embeds/oauth2Embed.js';
import { createSuccessEmbed } from '../embeds/syncEmbed.js';
import RANKS from '../../constants/ranks.js';
import { MESSAGES, formatMessage } from '../../constants/messages.js';
import { env } from '../../config/env.js';
import { isGuildAllowed } from '../../config/guilds.js';
import DiscordUser, { type DiscordUserDocument } from '../../database/models/discordUser.js';
import { createOAuthSession } from '../../services/oauthSessions.js';

function rankNameFromTier(tierName: string): string {
  return tierName.split(' ')[0] ?? 'Unranked';
}

function formatDuration(milliseconds: number): string {
  const seconds = Math.ceil(milliseconds / 1_000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`;
}

async function beginAuthorization(interaction: ButtonInteraction): Promise<void> {
  const state = crypto.randomBytes(32).toString('base64url');
  createOAuthSession(state, interaction);
  await interaction.editReply(createOauth2Embed(state));
}

/** Returns false when persisted ciphertext is stale or corrupt, allowing reauthorization. */
function hasReadableTokens(discordUser: DiscordUserDocument): boolean {
  try {
    void discordUser.accessToken;
    void discordUser.refreshToken;
    return true;
  } catch (error) {
    console.warn(`OAuth tokens for Discord user ${discordUser.discordId} cannot be decrypted; requesting reauthorization.`, error instanceof Error ? error.message : error);
    return false;
  }
}

export async function syncRank(interaction: ButtonInteraction, defer = true): Promise<void> {
  if (defer) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  }

  if (!interaction.inGuild()) {
    await interaction.editReply({ components: [], content: MESSAGES.guildOnly, embeds: [] });
    return;
  }
  const guild = interaction.guild;
  if (!guild) {
    await interaction.editReply({ components: [], content: MESSAGES.guildOnly, embeds: [] });
    return;
  }
  if (!isGuildAllowed(guild.id)) {
    await interaction.editReply({ components: [], content: MESSAGES.botUnavailable, embeds: [] });
    return;
  }

  const userId = interaction.user.id;
  const discordUser = await DiscordUser.findOne({ discordId: userId });
  if (!discordUser || !discordUser.scopes.includes('connections') || !hasReadableTokens(discordUser)) {
    await beginAuthorization(interaction);
    return;
  }

  const lastSyncedAt = discordUser.lastSyncedRank?.getTime();
  const remainingCooldown = lastSyncedAt === undefined
    ? 0
    : env.rankSyncCooldownMs - (Date.now() - lastSyncedAt);
  if (remainingCooldown > 0) {
    await interaction.editReply({
      components: [],
      content: formatMessage(MESSAGES.cooldown, { remaining: formatDuration(remainingCooldown) }),
      embeds: [],
    });
    return;
  }

  if (discordUser.tokenExpiry <= new Date()) {
    const token = await refreshAccessToken(discordUser.refreshToken);
    discordUser.accessToken = token.access_token;
    discordUser.refreshToken = token.refresh_token;
    discordUser.tokenExpiry = new Date(Date.now() + token.expires_in * 1_000);
    discordUser.scopes = token.scope.split(' ').filter(Boolean);
    await discordUser.save();
  }

  const connections = await getUserConnections(discordUser.accessToken, 'Bearer');
  const riotConnection = connections.find((connection) => connection.type === 'riotgames');
  if (!riotConnection) {
    await interaction.editReply({ components: [], content: MESSAGES.noRiotConnection, embeds: [] });
    return;
  }

  const rank = await getValorantRank(riotConnection.name);

  discordUser.lastSyncedRank = new Date();
  await discordUser.save();

  if (!rank) {
    await interaction.editReply({ components: [], content: MESSAGES.noRank, embeds: [] });
    return;
  }

  const rankName = rankNameFromTier(rank.current.tier.name);
  const role = guild.roles.cache.find((candidate) => candidate.name === rankName);
  if (!role) {
    await interaction.editReply({ components: [], content: formatMessage(MESSAGES.rankRoleMissing, { rankName }), embeds: [] });
    return;
  }

  const member = await guild.members.fetch(userId);
  if (member.roles.cache.has(role.id)) {
    await interaction.editReply({ components: [], content: formatMessage(MESSAGES.rankAlreadySynced, { rankName }), embeds: [] });
    return;
  }

  const rankRoleNames = new Set<string>(RANKS.map((item) => item.name));
  const oldRankRoles = member.roles.cache.filter((candidate) => rankRoleNames.has(candidate.name));
  if (oldRankRoles.size > 0) {
    await member.roles.remove(oldRankRoles, 'Updating Valorant rank role');
  }
  await member.roles.add(role, 'Syncing Valorant rank role');

  await interaction.editReply(createSuccessEmbed({ playerName: riotConnection.name, rankData: rank, rankName }));
}
