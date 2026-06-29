import { Router } from 'express';
import { CodingProblemController } from './problems.controller.js';

const router = Router();

router.get('/', CodingProblemController.getAll);
router.get('/:id', CodingProblemController.getById);
router.post('/', CodingProblemController.create);
router.put('/:id', CodingProblemController.update);
router.delete('/:id', CodingProblemController.delete);

export default router;
