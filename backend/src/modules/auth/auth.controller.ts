import { Request, Response } from 'express';
import AuthService from './auth.service.js';
import { logger } from '../../utils/logger.js';

const getCookieValue = (req: Request, key: string): string | undefined => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;

  const cookies = cookieHeader.split(';').map((part) => part.trim());
  const cookie = cookies.find((entry) => entry.startsWith(`${key}=`));
  if (!cookie) return undefined;

  return decodeURIComponent(cookie.substring(key.length + 1));
};

export class AuthController {
  /**
   * User Registration
   * POST /api/v1/auth/register
   */
  static async register(req: Request, res: Response) {
    try {
      const { firstName, lastName, email, password, role, instituteId } = req.body;

      // Validation
      if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: firstName, lastName, email, password'
        });
      }

      const user = await AuthService.register({
        firstName,
        lastName,
        email,
        password,
        role: role || 'user',
        instituteId
      });

      logger.info(`User registered: ${email}`);

      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: user
      });
    } catch (error: any) {
      logger.error('Registration error:', error);

      if (error.message.includes('Email already')) {
        return res.status(409).json({
          success: false,
          message: error.message
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Registration failed',
        error: error.message
      });
    }
  }

  /**
   * User Login
   * POST /api/v1/auth/login
   */
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;

      // Validation
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
      }

      const { accessToken, refreshToken, user } = await AuthService.login(email, password);

      // Configure cookie options
      const refreshCookieOptions: any = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      };

      const accessCookieOptions: any = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      };

      // Set domain only in production
      if (process.env.NODE_ENV === 'production') {
        refreshCookieOptions.domain = process.env.COOKIE_DOMAIN || '.recnet.in';
        accessCookieOptions.domain = process.env.COOKIE_DOMAIN || '.recnet.in';
      }

      // Set refresh token in httpOnly cookie
      res.cookie('refreshToken', refreshToken, refreshCookieOptions);

      // Set access token in httpOnly cookie
      res.cookie('accessToken', accessToken, accessCookieOptions);

      logger.info(`User logged in: ${email}`);

      return res.json({
        success: true,
        message: 'Login successful',
        data: {
          user,
          accessToken // Also return token in response for flexibility
        }
      });
    } catch (error: any) {
      logger.error('Login error:', error);

      if (error.message.includes('User not found')) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      if (error.message.includes('Invalid credentials')) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      if (error.message.includes('Account')) {
        return res.status(403).json({
          success: false,
          message: error.message
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Login failed',
        error: error.message
      });
    }
  }

  /**
   * Refresh Access Token
   * POST /api/v1/auth/refresh-token
   */
  static async refreshToken(req: Request, res: Response) {
    try {
      const refreshToken = getCookieValue(req, 'refreshToken') || req.body.refreshToken;

      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token not provided'
        });
      }

      // Verify refresh token
      const decoded = AuthService.verifyRefreshToken(refreshToken);

      // Get user
      const user = await AuthService.getUserFromToken(decoded.id);

      // Generate new access token
      const newAccessToken = AuthService.generateAccessToken({
        id: user._id.toString(),
        email: user.email,
        role: ('role' in user ? user.role : null) || 'user'
      });

      // Configure cookie options
      const accessCookieOptions: any = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
      };

      // Set domain only in production
      if (process.env.NODE_ENV === 'production') {
        accessCookieOptions.domain = process.env.COOKIE_DOMAIN || '.recnet.in';
      }

      // Set new access token cookie
      res.cookie('accessToken', newAccessToken, accessCookieOptions);

      logger.info(`Token refreshed for user: ${decoded.email}`);

      return res.json({
        success: true,
        message: 'Token refreshed',
        data: {
          accessToken: newAccessToken
        }
      });
    } catch (error: any) {
      logger.error('Token refresh error:', error);

      return res.status(401).json({
        success: false,
        message: 'Token refresh failed',
        error: error.message
      });
    }
  }

  /**
   * Get Current User
   * GET /api/v1/auth/me
   */
  static async getCurrentUser(req: Request, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Not authenticated'
        });
      }

      logger.info(`getCurrentUser called with req.user:`, req.user);

      const user = await AuthService.getUserFromToken(req.user.userId);

      return res.json({
        success: true,
        data: user
      });
    } catch (error: any) {
      logger.error('Get user error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to get user',
        error: error.message
      });
    }
  }

  /**
   * Logout
   * POST /api/v1/auth/logout
   */
  static async logout(req: Request, res: Response) {
    try {
      // Clear cookies
      const clearCookieOptions: any = {};

      if (process.env.NODE_ENV === 'production') {
        clearCookieOptions.domain = process.env.COOKIE_DOMAIN || '.recnet.in';
      }

      res.clearCookie('accessToken', clearCookieOptions);
      res.clearCookie('refreshToken', clearCookieOptions);

      logger.info(`User logged out: ${req.user?.email}`);

      return res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error: any) {
      logger.error('Logout error:', error);

      return res.status(500).json({
        success: false,
        message: 'Logout failed',
        error: error.message
      });
    }
  }

  /**
   * Mentor Registration
   * POST /api/v1/auth/mentor/register
   */
  static async registerMentor(req: Request, res: Response) {
    try {
      const { name, email, password, phone } = req.body;

      // Validation
      if (!name || !email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: name, email, password'
        });
      }

      const mentor = await AuthService.registerMentor({
        name,
        email,
        password,
        phone
      });

      logger.info(`Mentor registered: ${email}`);

      return res.status(201).json({
        success: true,
        message: 'Mentor registered successfully',
        data: mentor
      });
    } catch (error: any) {
      logger.error('Mentor registration error:', error);

      if (error.message.includes('Email already')) {
        return res.status(409).json({
          success: false,
          message: error.message
        });
      }

      return res.status(500).json({
        success: false,
        message: 'Mentor registration failed',
        error: error.message
      });
    }
  }
}

export default AuthController;
