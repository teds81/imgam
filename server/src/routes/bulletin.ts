import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { authenticate, allowRoles } from '../middleware/auth';
import {
  importBulletin,
  listBulletins,
  getBulletin,
  updateEntry,
  updateLine,
  deleteLine,
  validateBulletin,
  removeBulletin,
  addExtra,
  updateExtra,
  deleteExtra,
} from '../controllers/bulletin.controller';

const uploadDir = path.resolve(process.cwd(), 'server/uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (_req, file, cb) => {
      const safe = file.originalname
        .normalize('NFKD')
        .replace(/[^a-zA-Z0-9._-]/g, '-')
        .slice(-100);
      cb(null, `bulletin-${Date.now()}-${Math.round(Math.random() * 1e9)}-${safe}`);
    },
  }),
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.mimetype === 'application/pdf';
    if (ok) cb(null, true);
    else cb(new Error('Format non accepté : importez un fichier PDF.'));
  },
});

const router = Router();
router.use(authenticate, allowRoles('admin', 'staff'));

router.get('/', listBulletins);
router.post('/import', upload.single('pdf'), importBulletin);
router.put('/entries/:id', updateEntry);
router.put('/lines/:id', updateLine);
router.delete('/lines/:id', deleteLine);
router.post('/entries/:id/extras', addExtra);
router.put('/extras/:id', updateExtra);
router.delete('/extras/:id', deleteExtra);
router.get('/:id', getBulletin);
router.post('/:id/validate', validateBulletin);
router.delete('/:id', allowRoles('admin'), removeBulletin);

export default router;
