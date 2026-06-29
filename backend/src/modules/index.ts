/**
 * Main API Routes Consolidation
 * Imports and registers all module routes
 */

import { Router } from 'express';

// Auth routes
import authRoutes from './auth/index.js';

// LMS routes
import instituteRoutes from './lms/institutes/index.js';
import batchRoutes from './lms/batches/index.js';
import courseRoutes from './lms/courses/index.js';
import { questionBankRoutes } from './lms/questions/index.js';
import { topicLibraryRoutes } from './lms/topics/index.js';
import codingProblemRoutes from './lms/problems/index.js';

// TestPad routes
import testRoutes from './testpad/tests/index.js';
import attemptRoutes from './testpad/attempts/index.js';
import reportRoutes from './testpad/reports/index.js';
import codeRoutes from './testpad/code/index.js';

// User routes
import { userRoutes } from './users/index.js';

const router = Router();

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API is running',
    timestamp: new Date().toISOString()
  });
});

/**
 * Auth Module Routes
 * Base: /api/v1/auth
 */
router.use('/auth', authRoutes);

/**
 * LMS Module Routes
 */
router.use('/institutes', instituteRoutes);
router.use('/batches', batchRoutes);
router.use('/courses', courseRoutes);
router.use('/questions', questionBankRoutes);
router.use('/topics-lib', topicLibraryRoutes);
router.use('/problems', codingProblemRoutes);

/**
 * TestPad Module Routes
 */
router.use('/tests', testRoutes);
router.use('/attempts', attemptRoutes);
router.use('/reports', reportRoutes);
router.use('/code', codeRoutes);

/**
 * User Management Routes
 * Base: /api/v1/users
 */
router.use('/users', userRoutes);

export default router;
