import { Router } from 'express';
import BatchController from './batch.controller.js';
import { authMiddleware } from '../../auth/index.js';

const router = Router();

/**
 * Batch Routes
 * Base: /api/v1/batches
 */

// Get all batches
router.get('/', BatchController.getAll as any);

// Get batch by ID
router.get('/:id', BatchController.getById as any);

// Create batch (protected)
router.post('/', authMiddleware, BatchController.create as any);

// Update batch (protected)
router.put('/:id', authMiddleware, BatchController.update as any);

// Enroll students in batch (protected)
router.post('/:id/enroll', authMiddleware, BatchController.enrollStudents as any);

// Delete batch (protected)
router.delete('/:id', authMiddleware, BatchController.delete as any);

export default router;
