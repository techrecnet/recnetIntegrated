import { Router } from 'express';
import CourseController from './course.controller.js';
import { authMiddleware } from '../../auth/index.js';

const router = Router();

/**
 * Course Routes
 * Base: /api/v1/courses
 */

// Get all courses
router.get('/', CourseController.getAll);

// Get course by ID
router.get('/:id', CourseController.getById);

// Create course (protected)
router.post('/', authMiddleware, CourseController.create);

// Update course (protected)
router.put('/:id', authMiddleware, CourseController.update);

// Delete course (protected)
router.delete('/:id', authMiddleware, CourseController.delete);

export default router;
