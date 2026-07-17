import { env } from './env.js';

const discordConfig = Object.freeze({
  botToken: env.botToken,
  clientId: env.clientId,
  clientSecret: env.clientSecret,
  redirectUri: `${env.appUrl}/oauth2/callback`,
});

export default discordConfig;
