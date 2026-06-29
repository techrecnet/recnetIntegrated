import { Router, Request, Response, NextFunction } from 'express';
import AuthController from './auth.controller.js';
import AuthService from './auth.service.js';

const router = Router();

const getCookieValue = (req: Request, key: string): string | undefined => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;

  const cookies = cookieHeader.split(';').map((part) => part.trim());
  const cookie = cookies.find((entry) => entry.startsWith(`${key}=`));
  if (!cookie) return undefined;

  return decodeURIComponent(cookie.substring(key.length + 1));
};

/**
 * Authentication Middleware
 * Validates JWT token from Authorization header or cookies
 */
export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    // Try to get token from Authorization header
    let token = req.headers.authorization?.replace('Bearer ', '');

    // If not in header, try cookies
    if (!token) {
      token = getCookieValue(req, 'accessToken');
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No authentication token provided'
      });
    }

    // Verify token
    const decoded = AuthService.verifyAccessToken(token);

    // Attach user to request (handle both GraphQL tokens with 'userId' and REST tokens with 'id')
    const userId = (decoded as any).userId || (decoded as any).id;
    
    req.user = {      
      userId: userId,
      email: decoded.email,
      role: decoded.role || 'user'
    };

    next();
  } catch (error: any) {
    if (error.message.includes('expired')) {
      return res.status(401).json({
        success: false,
        message: 'Token expired',
        code: 'TOKEN_EXPIRED'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token'
    });
  }
};

/**
 * Authentication Routes
 * Base: /api/v1/auth
 */

// User Registration
router.post('/register', AuthController.register);

// User Login
router.post('/login', AuthController.login);

// Mentor Registration
router.post('/mentor/register', AuthController.registerMentor);

// Refresh Token
router.post('/refresh-token', AuthController.refreshToken);

// Get Current User
router.get('/me', authMiddleware, AuthController.getCurrentUser);

// Logout
router.post('/logout', authMiddleware, AuthController.logout);

export { authMiddleware as authenticate };
export default router;
