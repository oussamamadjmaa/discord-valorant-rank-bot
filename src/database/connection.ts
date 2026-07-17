import mongoose from 'mongoose';
import { MONGO_URI } from '../config/db.config.js';

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(MONGO_URI, {
    maxPoolSize: 10,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10_000,
  });
  console.info('Database connected successfully.');
}
