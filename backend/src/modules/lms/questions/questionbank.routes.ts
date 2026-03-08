import { Router } from 'express';
import { QuestionBankController } from './questionbank.controller.js';
import { authMiddleware } from '../../auth/index.js';

const router = Router();

// Public routes (can be accessed by anyone)
router.get('/', QuestionBankController.getAll as any);
router.get('/:id', QuestionBankController.getById as any);

// Admin-only routes (protected)
router.post('/', authMiddleware, QuestionBankController.create as any);
router.put('/:id', authMiddleware, QuestionBankController.update as any);
router.delete('/:id', authMiddleware, QuestionBankController.delete as any);

export default router;
