import { Router } from 'express';
import TestController from './test.controller.js';
import { authMiddleware } from '../../auth/index.js';

const router = Router();

/**
 * Test Routes
 * Base: /api/v1/tests
 */

// Get all tests
router.get('/', TestController.getAll);

// Get test by ID
router.get('/:id', TestController.getById);

// Create test (protected)
router.post('/', authMiddleware, TestController.create);

// Update test (protected)
router.put('/:id', authMiddleware, TestController.update);

// Delete test (protected)
router.delete('/:id', authMiddleware, TestController.delete);

export default router;
