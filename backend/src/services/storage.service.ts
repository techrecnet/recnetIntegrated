import { promises as fs } from 'fs';
import path from 'path';
import { createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import crypto from 'crypto';
import { appConfig } from '../config/app.config.js';
import { logger } from '../utils/logger.js';

export interface IStorageService {
  upload(file: Express.Multer.File): Promise<string>;
  delete(filename: string): Promise<void>;
  getUrl(filename: string): string;
  getPath(filename: string): string;
  exists(filename: string): Promise<boolean>;
}

export class LocalStorageService implements IStorageService {
  private uploadDir: string;
  private baseUrl: string;

  constructor() {
    this.uploadDir = appConfig.upload.path;
    this.baseUrl = `${appConfig.baseAppUrl}/uploads`;
    this.ensureUploadDir();
  }

  /**
   * Ensure upload directory exists
   */
  private async ensureUploadDir(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      logger.info(`Upload directory ensured at: ${this.uploadDir}`);
    } catch (error) {
      logger.error('Failed to create upload directory', error);
      throw error;
    }
  }

  /**
   * Upload file to local storage
   */
  async upload(file: Express.Multer.File): Promise<string> {
    try {
      await this.ensureUploadDir();

      // Generate unique filename
      const timestamp = Date.now();
      const random = crypto.randomBytes(8).toString('hex');
      const ext = path.extname(file.originalname);
      const filename = `${timestamp}-${random}${ext}`;
      const filepath = path.join(this.uploadDir, filename);

      // Write file
      await fs.writeFile(filepath, file.buffer);

      logger.info(`File uploaded successfully: ${filename}`);
      return filename;
    } catch (error) {
      logger.error('File upload failed', error);
      throw new Error('Failed to upload file');
    }
  }

  /**
   * Delete file from local storage
   */
  async delete(filename: string): Promise<void> {
    try {
      const filepath = path.join(this.uploadDir, filename);

      // Check if file exists
      try {
        await fs.access(filepath);
      } catch {
        logger.warn(`File not found: ${filename}`);
        return;
      }

      // Delete file
      await fs.unlink(filepath);
      logger.info(`File deleted successfully: ${filename}`);
    } catch (error) {
      logger.error('File deletion failed', error);
      throw new Error('Failed to delete file');
    }
  }

  /**
   * Get public URL for file
   */
  getUrl(filename: string): string {
    return `${this.baseUrl}/${filename}`;
  }

  /**
   * Get absolute file path
   */
  getPath(filename: string): string {
    return path.join(this.uploadDir, filename);
  }

  /**
   * Check if file exists
   */
  async exists(filename: string): Promise<boolean> {
    try {
      const filepath = path.join(this.uploadDir, filename);
      await fs.access(filepath);
      return true;
    } catch {
      return false;
    }
  }
}

// Cloud storage service interface (for future implementation)
export class S3StorageService implements IStorageService {
  async upload(file: Express.Multer.File): Promise<string> {
    throw new Error('S3 storage not yet implemented');
  }

  async delete(filename: string): Promise<void> {
    throw new Error('S3 storage not yet implemented');
  }

  getUrl(filename: string): string {
    throw new Error('S3 storage not yet implemented');
  }

  getPath(filename: string): string {
    throw new Error('S3 storage not yet implemented');
  }

  async exists(filename: string): Promise<boolean> {
    throw new Error('S3 storage not yet implemented');
  }
}

// Factory function for easy switching
export function getStorageService(): IStorageService {
  // Can be configured via env var in future
  return new LocalStorageService();
}

export const storageService = getStorageService();
