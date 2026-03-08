import { Router } from 'express';
import InstituteController from './institute.controller.js';
import { authMiddleware } from '../../auth/index.js';

const router = Router();

/**
 * Institute Routes
 * Base: /api/v1/institutes
 */

// Get all institutes (public)
router.get('/', InstituteController.getAll as any);

// Get institute by ID (public)
router.get('/:id', InstituteController.getById as any);

// Create institute (admin only)
router.post('/', authMiddleware, InstituteController.create as any);

// Update institute (admin only)
router.put('/:id', authMiddleware, InstituteController.update as any);

// Delete institute (admin only)
router.delete('/:id', authMiddleware, InstituteController.delete as any);

export default router;
