import discordConfig from '../config/discord.config.js';
import { http } from './http.js';

const API_BASE_URL = 'https://discord.com/api/v10';

export interface DiscordOAuthToken {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
  token_type: 'Bearer';
}

export interface DiscordOAuthUser {
  id: string;
  username: string;
  discriminator: string;
  avatar: string | null;
}

export interface DiscordConnection {
  id: string;
  name: string;
  type: string;
}

async function requestToken(parameters: Record<string, string>): Promise<DiscordOAuthToken> {
  const response = await http.post<DiscordOAuthToken>(
    `${API_BASE_URL}/oauth2/token`,
    new URLSearchParams({ client_id: discordConfig.clientId, client_secret: discordConfig.clientSecret, ...parameters }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );
  return response.data;
}

export function getAccessToken(code: string): Promise<DiscordOAuthToken> {
  return requestToken({ code, grant_type: 'authorization_code', redirect_uri: discordConfig.redirectUri });
}

export function refreshAccessToken(refreshToken: string): Promise<DiscordOAuthToken> {
  return requestToken({ grant_type: 'refresh_token', refresh_token: refreshToken });
}

export async function getUserData(accessToken: string, tokenType: string): Promise<DiscordOAuthUser> {
  const response = await http.get<DiscordOAuthUser>(`${API_BASE_URL}/users/@me`, { headers: { Authorization: `${tokenType} ${accessToken}` } });
  return response.data;
}

export async function getUserConnections(accessToken: string, tokenType: string): Promise<DiscordConnection[]> {
  const response = await http.get<DiscordConnection[]>(`${API_BASE_URL}/users/@me/connections`, { headers: { Authorization: `${tokenType} ${accessToken}` } });
  return response.data;
}
