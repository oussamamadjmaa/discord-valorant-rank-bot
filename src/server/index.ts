import express, { type Express } from 'express';
import type { Server } from 'node:http';
import path from 'node:path';
import { HTTP_SERVER_PORT } from '../config/server.config.js';
import { env } from '../config/env.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { oauth2Callback } from './routes/oauth2.js';

export function createServer(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(createRateLimiter({
    maxRequests: env.serverRateLimitMaxRequests,
    windowMs: env.serverRateLimitWindowMs,
  }));
  app.set('view engine', 'ejs');
  app.set('views', path.resolve(process.cwd(), 'views'));
  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));
  app.get('/oauth2/callback', oauth2Callback);
  return app;
}

export function startServer(): Promise<Server> {
  const app = createServer();
  return new Promise((resolve, reject) => {
    const server = app.listen(HTTP_SERVER_PORT, () => {
      server.off('error', reject);
      console.info(`HTTP server listening on port ${HTTP_SERVER_PORT}.`);
      resolve(server);
    });
    server.once('error', reject);
  });
}
