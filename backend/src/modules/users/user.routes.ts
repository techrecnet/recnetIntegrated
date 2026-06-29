import { Router } from 'express';
import UserController from './user.controller.js';
import { authMiddleware } from '../auth/index.js';

const router = Router();

/**
 * User Routes
 * Base: /api/v1/users
 */

// Get current user (protected)
router.get('/me', authMiddleware, UserController.getCurrentUser);

// Get all users (admin only)
router.get('/', authMiddleware, UserController.getAll);

// Create user (admin only)
router.post('/', authMiddleware, UserController.create);

// Get user details with progress (admin/mentor)
router.get('/:id/progress', authMiddleware, UserController.getUserProgress);

// Get user by ID
router.get('/:id', UserController.getById);

// Update user profile (protected)
router.put('/:id', authMiddleware, UserController.updateProfile);

// Change password (protected)
router.post('/:id/change-password', authMiddleware, UserController.changePassword);

// Update user role (admin only)
router.put('/:id/role', authMiddleware, UserController.updateRole);

// Delete user (admin only)
router.delete('/:id', authMiddleware, UserController.deleteUser);

export default router;
