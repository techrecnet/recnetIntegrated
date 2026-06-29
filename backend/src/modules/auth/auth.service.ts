import  jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { User, Mentor } from '../../db/index.js';
import { appConfig } from '../../config/app.config.js';
import { logger } from '../../utils/logger.js';

interface TokenPayload {
  id: string;
  email: string;
  role?: string;
}

interface RefreshTokenPayload {
  id: string;
  email: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: any;
}

interface RegisterResponse {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface MentorRegisterResponse {
  _id: Types.ObjectId;
  name: string;
  email: string;
  isActive: boolean;
}

class AuthService {
  /**
   * Register a new user (student or admin)
   */
  static async register(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role?: 'user' | 'admin';
    instituteId?: string;
  }): Promise<RegisterResponse> {
    const normalizedEmail = data.email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new Error('Email already registered');
    }

    // Create new user (password will be hashed by pre-save middleware)
    const user = new User({
      firstName: data.firstName,
      lastName: data.lastName,
      email: normalizedEmail,
      password: data.password,
      role: data.role || 'user',
      instituteId: data.instituteId,
      isActive: true
    });

    await user.save();

    // Return user without password
    const userData = user.toObject();
    return {
      _id: userData._id,
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      role: userData.role,
      isActive: userData.isActive
    };
  }

  /**
   * Login user (student, mentor, or admin)
   */
  static async login(email: string, password: string): Promise<LoginResponse> {
    const normalizedEmail = email.trim().toLowerCase();

    // Check User collection first
    let user: any = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      // Check Mentor collection
      user = await Mentor.findOne({ email: normalizedEmail }).select('+password');

      if (!user) {
        throw new Error('User not found');
      }
    }

    // Verify password
    const isPasswordValid = await user.verifyPassword(password);
    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // Check if user is active (applies to both User and Mentor)
    if (!user.isActive) {
      throw new Error('Account has been deactivated');
    }

    // Generate tokens
    const accessToken = this.generateAccessToken({
      id: user._id.toString(),
      email: user.email,
      role: user.role || 'user'
    });

    const refreshToken = this.generateRefreshToken({
      id: user._id.toString(),
      email: user.email
    });

    // Return user data without password
    var userData = user.toObject();
    userData.password = "";

    return {
      accessToken,
      refreshToken,
      user: userData
    };
  }

  /**
   * Register a new mentor
   */
  static async registerMentor(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<MentorRegisterResponse> {
    const normalizedEmail = data.email.trim().toLowerCase();

    // Check if mentor already exists
    const existingMentor = await Mentor.findOne({ email: normalizedEmail });
    if (existingMentor) {
      throw new Error('Email already registered');
    }

    // Create new mentor (password will be hashed by pre-save middleware)
    const mentor = new Mentor({
      name: data.name,
      email: normalizedEmail,
      password: data.password,
      phone: data.phone,
      isActive: true
    });

    await mentor.save();

    // Return mentor without password
    const mentorData = mentor.toObject();
    return {
      _id: mentorData._id,
      name: mentorData.name,
      email: mentorData.email,
      isActive: mentorData.isActive
    };
  }

  /**
   * Generate JWT access token (24 hours expiry)
   */
  static generateAccessToken(payload: TokenPayload): string {
    const secret: string = String(process.env.JWT_SECRET || appConfig.jwt.secret);
    const expiresIn: string = String(process.env.JWT_EXPIRY || appConfig.jwt.expiresIn || '24h');

    return jwt.sign(payload, secret, {
      expiresIn,
      issuer: 'recnet'
    });
  }

  /**
   * Generate JWT refresh token (7 days expiry)
   */
  static generateRefreshToken(payload: RefreshTokenPayload): string {
    const secret: string = String(process.env.JWT_REFRESH_SECRET || appConfig.jwt.refreshSecret);
    const expiresIn: string = String(process.env.JWT_REFRESH_EXPIRY || '7d');

    return jwt.sign(payload, secret, {
      expiresIn,
      issuer: 'recnet'
    });
  }

  /**
   * Verify and decode access token
   */
  static verifyAccessToken(token: string): TokenPayload {
    try {
      const secret: string = String(process.env.JWT_SECRET || appConfig.jwt.secret);
      return jwt.verify(token, secret) as TokenPayload;
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Access token expired');
      }
      throw new Error('Invalid access token');
    }
  }

  /**
   * Verify and decode refresh token
   */
  static verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const secret: string = String(process.env.JWT_REFRESH_SECRET || appConfig.jwt.refreshSecret);
      return jwt.verify(token, secret) as RefreshTokenPayload;
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Refresh token expired');
      }
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Get user from token (User or Mentor)
   */
  static async getUserFromToken(userId: string): Promise<any> {
    logger.info(`Looking up user with ID: ${userId}`);
    
    const user = await User.findById(userId).select('-password');
    if (user) {
      logger.info(`Found user: ${user.email}`);
      return user.toObject();
    }

    const mentor = await Mentor.findById(userId).select('-password');
    if (mentor) {
      logger.info(`Found mentor: ${mentor.email}`);
      return mentor.toObject();
    }

    logger.error(`User not found for ID: ${userId}`);
    throw new Error('User not found');
  }

  /**
   * Logout user (clear any server-side sessions if needed)
   */
  static async logout(userId: string): Promise<{ success: boolean }> {
    // Optional: Add token to blacklist or invalidate it
    // For now, client handles token deletion
    return { success: true };
  }

  /**
   * Refresh authentication tokens
   */
  static async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const decoded = this.verifyRefreshToken(refreshToken);
      const user = await this.getUserFromToken(decoded.id);

      const newAccessToken = this.generateAccessToken({
        id: decoded.id,
        email: decoded.email,
        role: ('role' in user ? user.role : null) || 'user'
      });

      return { accessToken: newAccessToken };
    } catch (error: any) {
      throw new Error(`Token refresh failed: ${error.message}`);
    }
  }
}

export default AuthService;
