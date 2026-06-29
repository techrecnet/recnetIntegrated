import { Router, type RequestHandler } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { appConfig } from '../../../config/app.config.js';
import { TopicLibraryController } from './topiclibrary.controller.js';
import { authMiddleware } from '../../auth/index.js';
import { requireRole } from '../../../middleware/auth.middleware.js';

const router = Router();

const uploadDir = path.join(appConfig.upload.path, 'audios');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, '-');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('Invalid audio file type'));
  },
});

// Cast multer middleware to local Express RequestHandler to tolerate duplicated @types/express trees in CI/server installs.
const uploadSingleAudio = upload.single('audio') as unknown as RequestHandler;

router.post('/bulk', authMiddleware, requireRole('admin'), TopicLibraryController.bulkImport as any);
router.get('/', TopicLibraryController.list as any);
router.get('/:id', TopicLibraryController.getById as any);
router.post(
  '/',
  authMiddleware,
  requireRole('admin'),
  uploadSingleAudio,
  TopicLibraryController.create as any,
);
router.put(
  '/:id',
  authMiddleware,
  requireRole('admin'),
  uploadSingleAudio,
  TopicLibraryController.update as any,
);
router.delete('/:id', authMiddleware, requireRole('admin'), TopicLibraryController.remove as any);

export default router;
