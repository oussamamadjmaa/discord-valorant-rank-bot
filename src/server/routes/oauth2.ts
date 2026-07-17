import type { RequestHandler } from 'express';
import axios from 'axios';
import { getAccessToken, getUserData } from '../../clients/discord.js';
import { syncRank } from '../../bot/interactions/syncRank.js';
import DiscordUser from '../../database/models/discordUser.js';
import { consumeOAuthSession } from '../../services/oauthSessions.js';

function queryValue(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export const oauth2Callback: RequestHandler = async (req, res) => {
  const code = queryValue(req.query.code);
  const state = queryValue(req.query.state);
  if (!code || !state) {
    res.status(400).render('oauth2_error', { message: 'Missing authorization parameters.' });
    return;
  }

  const session = consumeOAuthSession(state);
  if (!session) {
    res.status(400).render('oauth2_error', { message: 'This authorization link is invalid or has expired.' });
    return;
  }

  try {
    const token = await getAccessToken(code);
    const user = await getUserData(token.access_token, token.token_type);
    if (user.id !== session.userId) {
      throw new Error('The Discord account that authorized access does not match the account that started sync.');
    }

    await DiscordUser.findOneAndUpdate(
      { discordId: user.id },
      {
        accessToken: token.access_token,
        avatar: user.avatar,
        discriminator: user.discriminator,
        discordId: user.id,
        refreshToken: token.refresh_token,
        scopes: token.scope.split(' ').filter(Boolean),
        tokenExpiry: new Date(Date.now() + token.expires_in * 1_000),
        username: user.username,
      },
      { returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true, upsert: true },
    );

    await syncRank(session.interaction, false);
    res.render('oauth2_success', { username: user.username });
  } catch (error: unknown) {
    const status = axios.isAxiosError(error) ? (error.response?.status ?? 502) : 500;
    console.error('OAuth callback failed:', error instanceof Error ? error.message : error);
    await session.interaction.editReply({
      components: [],
      content: '❌ Authorization could not be completed. Please try again.',
      embeds: [],
    }).catch(() => undefined);
    res.status(status).render('oauth2_error', { message: 'Authorization could not be completed. Return to Discord and try again.' });
  }
};
