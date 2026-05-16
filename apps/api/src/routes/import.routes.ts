import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { authenticate } from '../middleware/auth';
import { importRateLimiter } from '../middleware/rateLimiter';
import * as ctrl from '../controllers/import.controller';

const upload = multer({
  dest: path.join(process.cwd(), 'uploads', 'tmp'),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.csv', '.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  },
});

const router = Router();

router.use(authenticate);

router.post('/', importRateLimiter, upload.single('file'), ctrl.uploadImport);
router.get('/:importId/preview', ctrl.getPreview);
router.post('/:importId/confirm', ctrl.confirmImport);
router.get('/:importId/status', ctrl.getImportStatus);
router.get('/:importId/errors', ctrl.downloadErrorReport);

export default router;
