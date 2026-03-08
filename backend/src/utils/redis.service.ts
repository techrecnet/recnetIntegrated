import { createClient } from 'redis';
import { appConfig } from '../config/app.config.js';
import { logger } from './logger.js';

class RedisService {
  private client: ReturnType<typeof createClient>;
  private isConnected = false;

  constructor() {
    this.client = createClient({
      socket: {
        host: appConfig.redis.host,
        port: appConfig.redis.port,
      },
      password: appConfig.redis.password || undefined,
      database: appConfig.redis.db,
    });

    this.client.on('error', (err) => logger.error('Redis error', err));
    this.client.on('connect', () => {
      this.isConnected = true;
      logger.info('Redis connected');
    });
  }

  async connect(): Promise<void> {
    if (!this.isConnected) {
      await this.client.connect();
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await this.client.quit();
      this.isConnected = false;
    }
  }

  /**
   * Set value in cache
   */
  async set(key: string, value: any, expiresIn?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      if (expiresIn) {
        await this.client.setEx(key, expiresIn, serialized);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (error) {
      logger.error('Redis set error', error);
    }
  }

  /**
   * Get value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      return value ? (JSON.parse(value) as T) : null;
    } catch (error) {
      logger.error('Redis get error', error);
      return null;
    }
  }

  /**
   * Delete key
   */
  async delete(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      logger.error('Redis delete error', error);
    }
  }

  /**
   * Clear all keys
   */
  async flush(): Promise<void> {
    try {
      await this.client.flushDb();
    } catch (error) {
      logger.error('Redis flush error', error);
    }
  }

  /**
   * Set test timer in cache
   */
  async setTestTimer(attemptId: string, endTime: Date): Promise<void> {
    const ttl = Math.floor((endTime.getTime() - Date.now()) / 1000);
    if (ttl > 0) {
      await this.set(`test:${attemptId}`, { attemptId, endTime }, ttl);
    }
  }

  /**
   * Get test timer
   */
  async getTestTimer(attemptId: string): Promise<Date | null> {
    const timer = await this.get<{ attemptId: string; endTime: string }>(`test:${attemptId}`);
    return timer ? new Date(timer.endTime) : null;
  }
}

export const redisService = new RedisService();
