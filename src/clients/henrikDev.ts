import { API_KEY } from '../config/henrik.config.js';
import type { ValorantAccount, ValorantRankResponse } from '../types/index.js';
import { http } from './http.js';

const API_BASE_URL = 'https://api.henrikdev.xyz/valorant';
const headers = {
  Authorization: API_KEY,
  'User-Agent': 'discord-valorant-rank-bot/1.0 (https://github.com/oussamamadjmaa/discord-valorant-rank-bot)',
};

function splitRiotName(riotName: string): [string, string] {
  const separator = riotName.lastIndexOf('#');
  const gameName = riotName.slice(0, separator).trim();
  const tagLine = riotName.slice(separator + 1).trim();
  if (separator < 1 || !gameName || !tagLine) throw new Error('Invalid Riot name format. Expected GameName#TagLine.');
  return [gameName, tagLine];
}

export async function getValorantAccount(riotName: string): Promise<ValorantAccount | null> {
  const [gameName, tagLine] = splitRiotName(riotName);
  const response = await http.get<{ data?: ValorantAccount }>(`${API_BASE_URL}/v2/account/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`, { headers });
  return response.data.data ?? null;
}

export async function getValorantRank(riotName: string): Promise<ValorantRankResponse | null> {
  const account = await getValorantAccount(riotName);
  if (!account?.region || !account.puuid) throw new Error('Could not retrieve the Valorant account region or PUUID.');
  const response = await http.get<{ data?: ValorantRankResponse }>(`${API_BASE_URL}/v3/by-puuid/mmr/${encodeURIComponent(account.region)}/pc/${encodeURIComponent(account.puuid)}`, { headers });
  return response.data.data ?? null;
}
