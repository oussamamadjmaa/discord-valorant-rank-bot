import { model, Schema, type HydratedDocument } from 'mongoose';
import { decryptToken, encryptToken } from '../../utils/crypto.js';

export interface DiscordUserRecord {
  discordId: string;
  username: string;
  discriminator: string;
  avatar?: string | null;
  lastSyncedRank?: Date | null;
  accessToken: string;
  refreshToken: string;
  scopes: string[];
  tokenExpiry: Date;
}

export type DiscordUserDocument = HydratedDocument<DiscordUserRecord>;

const discordUserSchema = new Schema<DiscordUserRecord>(
  {
    discordId: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true },
    discriminator: { type: String, required: true },
    avatar: { type: String, default: null },
    lastSyncedRank: { type: Date, default: null },
    accessToken: { type: String, required: true, get: decryptToken, set: encryptToken },
    refreshToken: { type: String, required: true, get: decryptToken, set: encryptToken },
    scopes: { type: [String], default: [] },
    tokenExpiry: { type: Date, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      getters: true,
      transform: (_document, result: Record<string, unknown>) => {
        const { accessToken: _accessToken, refreshToken: _refreshToken, ...safeResult } = result;
        return safeResult;
      },
    },
    toObject: { getters: true },
  },
);

const DiscordUser = model<DiscordUserRecord>('DiscordUser', discordUserSchema);

export default DiscordUser;
