import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { pool } from './db';
import auth from './routes/auth';
import api from './routes/api';
import bulletin from './routes/bulletin';
import { authenticate, allowRoles, AuthRequest } from './middleware/auth';
dotenv.config();
const app = express();
const port = Number(process.env.PORT || 4000);
const uploadDir = path.resolve(process.cwd(), 'server/uploads');
fs.mkdirSync(uploadDir, { recursive: true });
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(uploadDir));
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});
app.use('/api/auth', auth);
app.get('/api/public/partners', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id,name,website,logo_url,description,partner_type FROM partners WHERE status='published' ORDER BY sort_order,id"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Partenaires indisponibles.' });
  }
});
app.get('/api/public/news', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id,title,category,summary,image_url,published_at FROM news WHERE status='published' ORDER BY published_at DESC LIMIT 30"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Actualités indisponibles.' });
  }
});
app.get('/api/public/events', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id,title,description,event_date,location,image_url FROM events WHERE status='published' AND (event_date IS NULL OR event_date>=NOW()) ORDER BY event_date ASC LIMIT 30"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Événements indisponibles.' });
  }
});
app.get('/api/public/programs', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id,title,degree,duration,description,image_url FROM programs WHERE status='published' ORDER BY title"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Formations indisponibles.' });
  }
});
app.get('/api/public/student-life', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id,section,title,description,image_url,sort_order FROM student_life WHERE status='published' ORDER BY section, sort_order, id"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Vie étudiante indisponible.' });
  }
});
app.use('/api/admin/bulletins', bulletin);
app.use('/api', api);
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const safe = file.originalname
      .normalize('NFKD')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(-100);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}-${safe}`);
  },
});
const uploader = multer({
  storage,
  limits: { fileSize: 150 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime)|application\/pdf)$/.test(
      file.mimetype
    );
    ok
      ? cb(null, true)
      : cb(new Error('Format non accepté. Utilisez JPG, PNG, WEBP, MP4, WEBM ou PDF.'));
  },
});
app.post(
  '/api/media/upload',
  authenticate,
  allowRoles('admin', 'staff'),
  uploader.single('file'),
  async (req: AuthRequest, res) => {
    if (!req.file) return res.status(400).json({ message: 'Aucun fichier reçu.' });
    const type = req.file.mimetype.startsWith('image/')
      ? 'image'
      : req.file.mimetype.startsWith('video/')
        ? 'video'
        : 'document';
    const url = `/uploads/${req.file.filename}`;
    try {
      const [result]: any = await pool.query(
        'INSERT INTO media(original_name,file_name,mime_type,file_size,url,media_type,alt_text,uploaded_by) VALUES(?,?,?,?,?,?,?,?)',
        [
          req.file.originalname,
          req.file.filename,
          req.file.mimetype,
          req.file.size,
          url,
          type,
          req.body.altText || '',
          req.user!.id,
        ]
      );
      res
        .status(201)
        .json({ id: result.insertId, url, type, name: req.file.originalname, size: req.file.size });
    } catch (e) {
      fs.unlinkSync(req.file.path);
      res.status(500).json({ message: 'Fichier reçu mais indexation impossible.' });
    }
  }
);
app.post(
  '/api/student/documents/upload',
  authenticate,
  allowRoles('student'),
  uploader.single('file'),
  async (req: AuthRequest, res) => {
    if (!req.file) return res.status(400).json({ message: 'Aucun fichier reçu.' });
    try {
      const [[student]]: any = await pool.query('SELECT id FROM students WHERE user_id=?', [
        req.user!.id,
      ]);
      if (!student) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: 'Profil étudiant introuvable.' });
      }
      const url = `/uploads/${req.file.filename}`;
      const title = String(req.body.title || req.file.originalname).slice(0, 220);
      const docType = String(req.body.documentType || 'Autre').slice(0, 80);
      const [result]: any = await pool.query(
        // Document privé : visible uniquement par l'étudiant (« Mes documents »), sans validation.
        "INSERT INTO student_documents(student_id,title,document_type,file_url,status) VALUES(?,?,?,?,'validated')",
        [student.id, title, docType, url]
      );
      res
        .status(201)
        .json({ id: result.insertId, url, message: 'Document ajouté à vos documents.' });
    } catch (e) {
      fs.unlinkSync(req.file.path);
      res.status(500).json({ message: 'Enregistrement du document impossible.' });
    }
  }
);
const photoUploader = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new Error('Photo non acceptée. Utilisez une image JPG, PNG ou WEBP (5 Mo maximum).')),
});
/** Supprime l'ancienne photo de profil du disque (uniquement si elle vient de /uploads). */
function removeUploadedFile(url?: string | null) {
  if (!url || !url.startsWith('/uploads/')) return;
  const target = path.join(uploadDir, path.basename(url));
  if (target.startsWith(uploadDir + path.sep) && fs.existsSync(target)) fs.unlinkSync(target);
}
// Photo de profil de l'étudiant (affichée dans l'icône utilisateur de son espace).
app.post(
  '/api/student/photo',
  authenticate,
  allowRoles('student'),
  photoUploader.single('photo'),
  async (req: AuthRequest, res) => {
    if (!req.file) return res.status(400).json({ message: 'Aucune photo reçue.' });
    try {
      const [[student]]: any = await pool.query(
        'SELECT id,photo_url FROM students WHERE user_id=?',
        [req.user!.id]
      );
      if (!student) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: 'Profil étudiant introuvable.' });
      }
      const url = `/uploads/${req.file.filename}`;
      await pool.query('UPDATE students SET photo_url=? WHERE id=?', [url, student.id]);
      removeUploadedFile(student.photo_url);
      res.status(201).json({ photo_url: url, message: 'Photo de profil mise à jour.' });
    } catch (e) {
      console.error(e);
      fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);
      res.status(500).json({ message: 'Enregistrement de la photo impossible.' });
    }
  }
);
app.delete(
  '/api/student/photo',
  authenticate,
  allowRoles('student'),
  async (req: AuthRequest, res) => {
    try {
      const [[student]]: any = await pool.query(
        'SELECT id,photo_url FROM students WHERE user_id=?',
        [req.user!.id]
      );
      if (!student) return res.status(404).json({ message: 'Profil étudiant introuvable.' });
      await pool.query('UPDATE students SET photo_url=NULL WHERE id=?', [student.id]);
      removeUploadedFile(student.photo_url);
      res.json({ photo_url: null, message: 'Photo supprimée.' });
    } catch (e) {
      console.error(e);
      res.status(500).json({ message: 'Suppression de la photo impossible.' });
    }
  }
);
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) =>
  res.status(400).json({ message: err.message || 'Erreur de traitement.' })
);
app.listen(port, () => console.log(`IMGAM API disponible sur http://localhost:${port}`));
