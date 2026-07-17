import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { client, startBot } from './bot/index.js';
import { connectDatabase } from './database/connection.js';
import { startServer } from './server/index.js';

async function main(): Promise<void> {
  await connectDatabase();
  const server = await startServer();
  await startBot();
  registerShutdown(server);
}

function registerShutdown(server: Server): void {
  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`Received ${signal}; shutting down.`);
    server.close(() => {
      client.destroy();
      void mongoose.disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

void main().catch((error: unknown) => {
  console.error('Application startup failed:', error);
  process.exit(1);
});
