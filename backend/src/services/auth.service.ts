import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { appConfig } from '../config/app.config.js';
import { User, type IUser } from '../db/models/lms/User.js';
import { logger } from '../utils/logger.js';

export interface ITokenPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export class AuthService {
  /**
   * Hash password
   */
  async hashPassword(password: string): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
  }

  /**
   * Compare password
   */
  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generate access token
   */
  generateAccessToken(user: IUser): string {
    const payload: ITokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, appConfig.jwt.secret as string, {
      expiresIn: appConfig.jwt.expiresIn as string,
    } as any);
  }

  /**
   * Generate refresh token
   */
  generateRefreshToken(user: IUser): string {
    const payload: ITokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, appConfig.jwt.refreshSecret as string, {
      expiresIn: appConfig.jwt.refreshExpiresIn as string,
    } as any);
  }

  /**
   * Verify access token
   */
  verifyAccessToken(token: string): ITokenPayload | null {
    try {
      return jwt.verify(token, appConfig.jwt.secret) as ITokenPayload;
    } catch (error) {
      if ((error as Error)?.name !== 'TokenExpiredError') {
        logger.error('Access token verification failed', error);
      }
      return null;
    }
  }

  /**
   * Verify refresh token
   */
  verifyRefreshToken(token: string): ITokenPayload | null {
    try {
      return jwt.verify(token, appConfig.jwt.refreshSecret) as ITokenPayload;
    } catch (error) {
      if ((error as Error)?.name !== 'TokenExpiredError') {
        logger.error('Refresh token verification failed', error);
      }
      return null;
    }
  }

  /**
   * Login user
   */
  async login(email: string, password: string): Promise<{ user: IUser; accessToken: string; refreshToken: string } | null> {
    try {
      const user = await User.findOne({ email, isDeleted: false }).select('+password');

      if (!user) {
        return null;
      }

      const isPasswordValid = await this.comparePassword(password, user.password);

      if (!isPasswordValid) {
        return null;
      }

      user.lastLogin = new Date();
      await user.save();

      const accessToken = this.generateAccessToken(user);
      const refreshToken = this.generateRefreshToken(user);

      return {
        user,
        accessToken,
        refreshToken,
      };
    } catch (error) {
      logger.error('Login failed', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<string | null> {
    const payload = this.verifyRefreshToken(refreshToken);

    if (!payload) {
      return null;
    }

    const user = await User.findById(payload.userId);

    if (!user || user.isDeleted || !user.isActive) {
      return null;
    }

    return this.generateAccessToken(user);
  }
}

export const authService = new AuthService();
