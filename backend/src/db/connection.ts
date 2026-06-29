import mongoose from 'mongoose';
import { appConfig } from '../config/app.config.js';
import { logger } from '../utils/logger.js';

export async function connectDatabase(): Promise<void> {
  try {
    const dbType = appConfig.database.type;

    if (dbType === 'mongodb') {
      const mongoUri = appConfig.database.mongodbUri;
      if (!mongoUri) {
        throw new Error('MONGODB_URI is required for MongoDB connection in production');
      }

      await mongoose.connect(mongoUri);
      const maskedMongoUri = mongoUri.replace(/\/\/([^:/]+):([^@]+)@/, '//$1:****@');
      logger.info(`MongoDB connected successfully: ${maskedMongoUri}`);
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
