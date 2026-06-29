import { Router } from 'express';
import CodeController from './code.controller.js';

const router = Router();

router.post('/run', CodeController.run);

export default router;