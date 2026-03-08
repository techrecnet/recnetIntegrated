import mongoose from 'mongoose';
import { appConfig } from '../config/app.config.js';
import { logger } from '../utils/logger.js';

export async function connectDatabase(): Promise<void> {
  try {
    const dbType = appConfig.database.type;

    if (dbType === 'mongodb') {
      await mongoose.connect(appConfig.database.mongodbUri);
      logger.info('MongoDB connected successfully');
    } else {
      throw new Error('PostgreSQL support not yet implemented');
    }
  } catch (error) {
    logger.error('Database connection failed', error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  try {
    await mongoose.disconnect();
    logger.info('Database disconnected');
  } catch (error) {
    logger.error('Database disconnection failed', error);
    throw error;
  }
}

export { connectDatabase as default };
