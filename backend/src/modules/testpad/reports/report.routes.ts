import { Router } from 'express';
import ReportController from './report.controller.js';

const router = Router();

/**
 * Report Routes
 * Base: /api/v1/reports
 */

// Get all reports
router.get('/', ReportController.getAll);

// Get report by ID
router.get('/:id', ReportController.getById);

// Get student reports
router.get('/student/:studentId', ReportController.getStudentReports);

// Get test analytics
router.get('/test/:testId/analytics', ReportController.getTestAnalytics);

export default router;
