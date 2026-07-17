export interface ValorantAccount {
  puuid: string;
  region: string;
}

export interface ValorantRankResponse {
  current: { elo: number; rr: number; tier: { id: number; name: string } };
  peak: { tier: { id: number; name: string } };
}

export interface SuccessEmbedOptions {
  playerName: string;
  rankData: ValorantRankResponse;
  rankName: string;
}
