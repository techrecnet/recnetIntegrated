import { Router } from 'express';
import AttemptController from './attempt.controller.js';
import { authMiddleware } from '../../../modules/auth/index.js';

const router = Router();

/**
 * Attempt Routes
 * Base: /api/v1/attempts
 */

// Get all attempts (protected)
router.get('/', authMiddleware, AttemptController.getAll);

// Get attempt by ID (protected)
router.get('/:id', authMiddleware, AttemptController.getById);

// Start new attempt (protected)
router.post('/start', authMiddleware, AttemptController.startAttempt);

// Save answer during attempt (protected)
router.post('/:id/save-answer', authMiddleware, AttemptController.saveAnswer);

// Submit attempt (protected)
router.post('/:id/submit', authMiddleware, AttemptController.submitAttempt);

export default router;
