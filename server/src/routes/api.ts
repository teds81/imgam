import { Router } from 'express';
import multer from 'multer';
import { BulletinImportService } from '../services/bulletin-import.service';
import { sendContactMail } from '../services/mailer';
import fs from 'node:fs';
import path from 'node:path';
import { pool } from '../db';
import { LAST_KNOWN_MATRICULE, isValidMatricule, normalizeMatricule } from '../matricule';
import { AuthRequest, authenticate, allowRoles } from '../middleware/auth';
import { extractDocument } from '../services/content-import.service';
const router = Router();
const contentImportUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 40 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')
      ? cb(null, true)
      : cb(new Error('Choisissez un fichier PDF.')),
});
function receiveContentImport(req: any, res: any, next: any) {
  contentImportUpload.single('file')(req, res, (error: any) => {
    if (!error) return next();
    const tooLarge = error.code === 'LIMIT_FILE_SIZE';
    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge ? 'Le PDF dépasse la limite de 40 Mo.' : error.message || 'PDF invalide.',
    });
  });
}
/** Prochain matricule libre : 5 chiffres, à partir de 50118 (le dernier connu est 50117). */
async function nextMatricule(conn: any): Promise<string> {
  const [[a]]: any = await conn.query(
    "SELECT MAX(CAST(matricule AS UNSIGNED)) AS m FROM students WHERE matricule REGEXP '^[0-9]{5}$'"
  );
  const [[b]]: any = await conn.query(
    "SELECT MAX(CAST(matricule AS UNSIGNED)) AS m FROM student_registry WHERE matricule REGEXP '^[0-9]{5}$'"
  );
  const next = Math.max(LAST_KNOWN_MATRICULE, Number(a?.m) || 0, Number(b?.m) || 0) + 1;
  return String(next).padStart(5, '0');
}
function dbValue(key: string, value: any) {
  if (key === 'matricule') {
    const m = normalizeMatricule(value);
    if (!isValidMatricule(m))
      throw new Error('Matricule invalide : 5 chiffres attendus (ex. 00001).');
    return m;
  }
  if (key === 'sort_order' && (value === '' || value === null)) return 0;
  if (
    value === '' &&
    ['program_id', 'user_id', 'event_date', 'published_at', 'starts_on', 'ends_on'].includes(key)
  )
    return null;
  return value;
}
async function audit(
  req: AuthRequest,
  action: string,
  entity: string,
  id: number | null,
  details: unknown = {}
) {
  try {
    await pool.query(
      'INSERT INTO audit_logs(user_id,action,entity,entity_id,details,ip_address) VALUES(?,?,?,?,?,?)',
      [req.user?.id || null, action, entity, id, JSON.stringify(details), req.ip]
    );
  } catch (err) {
    console.error('Audit log indisponible', err);
  }
}
router.post('/contact', async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message)
    return res.status(400).json({ message: 'Veuillez compléter les champs obligatoires.' });
  try {
    await pool.query('INSERT INTO messages(name,email,subject,message) VALUES(?,?,?,?)', [
      name,
      email,
      subject || '',
      message,
    ]);
    // Copie par courriel vers contact@imgam.ovh (sans attendre, sans bloquer la réponse).
    void sendContactMail({
      name: String(name).slice(0, 120),
      email: String(email).slice(0, 160),
      subject: String(subject || '').slice(0, 200),
      message: String(message).slice(0, 5000),
    });
    res.status(201).json({ message: 'Votre message a bien été envoyé.' });
  } catch {
    res.status(500).json({ message: 'Envoi impossible.' });
  }
});
router.use(authenticate);
router.post(
  '/admin/content-import/parse',
  allowRoles('admin', 'staff'),
  receiveContentImport,
  async (req, res) => {
    try {
      if (req.file) {
        if (req.file.buffer.subarray(0, 5).toString() !== '%PDF-')
          return res
            .status(400)
            .json({ message: 'Le fichier sélectionné ne semble pas être un PDF valide.' });
        return res.json(await extractDocument(req.file.buffer));
      }
      const text = String(req.body?.text || '').trim();
      if (!text) return res.status(400).json({ message: 'Collez du texte ou choisissez un PDF.' });
      if (text.length > 30000)
        return res
          .status(413)
          .json({ message: 'Le texte dépasse la limite de 30 000 caractères.' });
      return res.json({ text, tables: [], scanned: false, pagesOcr: 0, warning: null });
    } catch (error: any) {
      console.error('Import de contenu impossible', error);
      return res
        .status(422)
        .json({ message: error?.message || 'Le document n’a pas pu être analysé.' });
    }
  }
);
const tables: Record<string, string> = {
  students:
    'SELECT s.id,u.full_name,u.email,u.status,s.matricule,s.phone,s.level,s.academic_year,p.title AS program FROM students s JOIN users u ON u.id=s.user_id LEFT JOIN programs p ON p.id=s.program_id',
  users: 'SELECT id,full_name,email,role,status,created_at FROM users',
  programs: 'SELECT * FROM programs',
  partners: 'SELECT * FROM partners ORDER BY sort_order,id',
  courses: 'SELECT c.*,p.title AS program FROM courses c LEFT JOIN programs p ON p.id=c.program_id',
  news: 'SELECT * FROM news ORDER BY created_at DESC',
  events: 'SELECT * FROM events ORDER BY event_date DESC',
  media: 'SELECT * FROM media ORDER BY created_at DESC',
  resources: 'SELECT * FROM resources ORDER BY created_at DESC',
  messages: 'SELECT * FROM messages ORDER BY created_at DESC',
  pages: 'SELECT * FROM pages',
  student_life: 'SELECT * FROM student_life ORDER BY section, sort_order, id',
  enrollments:
    'SELECT e.*,u.full_name,s.matricule,p.title AS program FROM enrollments e JOIN students s ON s.id=e.student_id JOIN users u ON u.id=s.user_id JOIN programs p ON p.id=e.program_id ORDER BY e.created_at DESC',
  grades:
    'SELECT g.*,u.full_name,c.title AS course,s.matricule FROM grades g JOIN students s ON s.id=g.student_id JOIN users u ON u.id=s.user_id JOIN courses c ON c.id=g.course_id',
  attendance:
    'SELECT a.*,u.full_name,c.title AS course,s.matricule FROM attendance a JOIN students s ON s.id=a.student_id JOIN users u ON u.id=s.user_id JOIN courses c ON c.id=a.course_id',
  timetable:
    'SELECT t.*,c.title AS course,p.title AS program FROM timetable t JOIN courses c ON c.id=t.course_id LEFT JOIN programs p ON p.id=t.program_id',
  academic_calendar: 'SELECT * FROM academic_calendar ORDER BY starts_on DESC',
  exam_schedule:
    'SELECT e.*,c.title AS course,c.code,p.title AS program FROM exam_schedule e JOIN courses c ON c.id=e.course_id LEFT JOIN programs p ON p.id=e.program_id ORDER BY e.exam_date,e.start_time',
  notifications: 'SELECT * FROM notifications ORDER BY created_at DESC',
  course_assignments:
    'SELECT ca.*,u.full_name,s.matricule,c.title AS course FROM course_assignments ca JOIN students s ON s.id=ca.student_id JOIN users u ON u.id=s.user_id JOIN courses c ON c.id=ca.course_id ORDER BY ca.assigned_at DESC',
  academic_years: 'SELECT * FROM academic_years ORDER BY label DESC',
  student_registry: 'SELECT * FROM student_registry ORDER BY created_at DESC',
  audit_logs:
    'SELECT a.*,u.full_name FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.created_at DESC LIMIT 500',
};
router.get('/admin/:resource', allowRoles('admin', 'staff'), async (req, res) => {
  const sql = tables[req.params.resource];
  if (!sql) return res.status(404).json({ message: 'Ressource inconnue.' });
  try {
    const [rows] = await pool.query(sql);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Erreur de lecture.' });
  }
});
router.post('/admin/users', allowRoles('admin'), async (req: AuthRequest, res) => {
  const { full_name, email, password, role = 'staff', status = 'active' } = req.body;
  if (
    !full_name ||
    !email ||
    !password ||
    String(password).length < 10 ||
    !['admin', 'staff'].includes(role)
  )
    return res.status(400).json({
      message: 'Nom, email, mot de passe (10 caractères minimum) et rôle valide obligatoires.',
    });
  try {
    const bcrypt = (await import('bcryptjs')).default;
    const hash = await bcrypt.hash(String(password), 12);
    const [result]: any = await pool.query(
      'INSERT INTO users(full_name,email,password_hash,role,status) VALUES(?,?,?,?,?)',
      [String(full_name).trim(), String(email).toLowerCase().trim(), hash, role, status]
    );
    await audit(req, 'create', 'users', result.insertId, { email, role });
    res.status(201).json({ id: result.insertId, message: 'Compte créé.' });
  } catch (e: any) {
    res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 400).json({
      message: e.code === 'ER_DUP_ENTRY' ? 'Email déjà utilisé.' : 'Création du compte impossible.',
    });
  }
});
router.post('/admin/students', allowRoles('admin', 'staff'), async (req: AuthRequest, res) => {
  const { full_name, email, password, phone, program_id, level, academic_year } = req.body;
  const givenMatricule = normalizeMatricule(req.body.matricule);
  if (req.body.matricule && !givenMatricule)
    return res
      .status(400)
      .json({ message: 'Matricule invalide : 5 chiffres attendus (ex. 00001).' });
  if (!full_name || !email || !password || String(password).length < 10)
    return res.status(400).json({
      message: 'Nom, email et mot de passe temporaire (10 caractères minimum) obligatoires.',
    });
  const conn = await pool.getConnection();
  try {
    const bcrypt = (await import('bcryptjs')).default;
    await conn.beginTransaction();
    const hash = await bcrypt.hash(String(password), 12);
    const [u]: any = await conn.query(
      "INSERT INTO users(full_name,email,password_hash,role,status) VALUES(?,?,?,'student','active')",
      [String(full_name).trim(), String(email).toLowerCase().trim(), hash]
    );
    const matricule = givenMatricule || (await nextMatricule(conn));
    const [st]: any = await conn.query(
      'INSERT INTO students(user_id,matricule,phone,program_id,level,academic_year) VALUES(?,?,?,?,?,?)',
      [
        u.insertId,
        matricule,
        phone || null,
        program_id || null,
        level || null,
        academic_year || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      ]
    );
    if (program_id)
      await conn.query(
        "INSERT INTO enrollments(student_id,program_id,academic_year,status) VALUES(?,?,?,'approved')",
        [
          st.insertId,
          program_id,
          academic_year || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        ]
      );
    await conn.commit();
    await audit(req, 'create', 'students', st.insertId, { matricule, email });
    const attached = await BulletinImportService.attachStudent(
      matricule,
      st.insertId,
      req.user?.id || null
    ).catch(() => ({ published: 0, pending: 0 }));
    res.status(201).json({
      id: st.insertId,
      matricule,
      message: attached.published
        ? `Compte étudiant créé et activé. ${attached.published} bulletin(s) déjà enregistré(s) ont été publiés.`
        : 'Compte étudiant créé et activé.',
    });
  } catch (e: any) {
    await conn.rollback();
    res.status(e.code === 'ER_DUP_ENTRY' ? 409 : 400).json({
      message:
        e.code === 'ER_DUP_ENTRY'
          ? String(e.sqlMessage || '').includes('matricule')
            ? 'Ce matricule existe déjà.'
            : 'Cette adresse email existe déjà.'
          : 'Création impossible : vérifiez la formation et les informations.',
    });
  } finally {
    conn.release();
  }
});
router.put('/admin/enrollments/:id/review', allowRoles('admin', 'staff'), async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status))
    return res.status(400).json({ message: 'Décision invalide.' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows]: any = await conn.query(
      'SELECT e.student_id,s.user_id FROM enrollments e JOIN students s ON s.id=e.student_id WHERE e.id=?',
      [req.params.id]
    );
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Demande introuvable.' });
    }
    await conn.query('UPDATE enrollments SET status=? WHERE id=?', [status, req.params.id]);
    if (status === 'approved')
      await conn.query("UPDATE users SET status='active' WHERE id=?", [rows[0].user_id]);
    if (status === 'rejected')
      await conn.query("UPDATE users SET status='inactive' WHERE id=?", [rows[0].user_id]);
    await conn.query('INSERT INTO notifications(user_id,title,message,kind) VALUES(?,?,?,?)', [
      rows[0].user_id,
      'Mise à jour de votre inscription',
      status === 'approved'
        ? 'Votre inscription a été validée. Vous pouvez accéder à votre espace étudiant.'
        : status === 'rejected'
          ? 'Votre demande d’inscription n’a pas été retenue.'
          : 'Votre dossier est toujours en cours de traitement.',
      'academic',
    ]);
    await conn.commit();
    if (status === 'approved') {
      const [[m]]: any = await pool.query('SELECT matricule FROM students WHERE id=?', [
        rows[0].student_id,
      ]);
      if (m)
        await BulletinImportService.attachStudent(
          m.matricule,
          rows[0].student_id,
          (req as AuthRequest).user?.id || null
        ).catch(console.error);
    }
    await audit(req, 'review', 'enrollments', Number(req.params.id), { status });
    res.json({ message: 'Décision enregistrée et étudiant informé.' });
  } catch (e) {
    await conn.rollback();
    res.status(400).json({ message: 'Impossible de traiter cette inscription.' });
  } finally {
    conn.release();
  }
});
router.post('/admin/demo-schedules', allowRoles('admin'), async (req: AuthRequest, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[program]]: any = await conn.query(
      "SELECT id FROM programs WHERE slug='banque' LIMIT 1"
    );
    if (!program) {
      await conn.rollback();
      return res.status(400).json({ message: 'La formation Banque doit exister avant le chargement.' });
    }

    const examples = [
      { code: 'DEMO-BANQUE-GESTION', title: 'Gestion bancaire', day: 1, exam: '2026-12-03', examStart: '08:00:00', examEnd: '10:00:00', room: 'B-201' },
      { code: 'DEMO-BANQUE-ANALYSE', title: 'Analyse financière', day: 3, exam: '2026-12-07', examStart: '10:00:00', examEnd: '12:00:00', room: 'B-204' },
      { code: 'DEMO-BANQUE-TECHNIQUES', title: 'Techniques bancaires', day: 5, exam: '2026-12-10', examStart: '08:00:00', examEnd: '10:00:00', room: 'B-105' },
    ];
    for (const item of examples) {
      const [[existing]]: any = await conn.query('SELECT id FROM courses WHERE code=? LIMIT 1', [item.code]);
      let courseId = existing?.id;
      if (courseId) {
        await conn.query("UPDATE courses SET title=?,program_id=?,semester='L3',status='published' WHERE id=?", [item.title, program.id, courseId]);
      } else {
        const [created]: any = await conn.query(
          "INSERT INTO courses(program_id,title,code,description,semester,status) VALUES(?,?,?,'Donnée fictive de démonstration','L3','published')",
          [program.id, item.title, item.code]
        );
        courseId = created.insertId;
      }
      await conn.query(
        'INSERT INTO timetable(course_id,program_id,day_of_week,start_time,end_time,room) VALUES(?,?,?, ?,?,?) ON DUPLICATE KEY UPDATE room=VALUES(room)',
        [courseId, program.id, item.day, item.day === 3 ? '10:15:00' : '08:00:00', item.day === 3 ? '12:15:00' : '10:00:00', item.room]
      );
      await conn.query(
        "INSERT INTO exam_schedule(course_id,program_id,exam_date,start_time,end_time,room,exam_type,status) VALUES(?,?,?, ?,?,?, 'Examen de démonstration','published') ON DUPLICATE KEY UPDATE room=VALUES(room),status='published',exam_type=VALUES(exam_type)",
        [courseId, program.id, item.exam, item.examStart, item.examEnd, item.room]
      );
    }
    await conn.query(
      "INSERT INTO academic_calendar(title,academic_year,starts_on,ends_on,description,status) SELECT 'Calendrier académique fictif de test','2026-2027','2026-09-01','2027-07-31','Exemple fictif destiné aux essais de l’espace étudiant. Dates à confirmer par l’administration.', 'published' WHERE NOT EXISTS (SELECT 1 FROM academic_calendar WHERE title='Calendrier académique fictif de test' AND academic_year='2026-2027')"
    );
    await conn.query(
      "UPDATE academic_calendar SET status='published',starts_on='2026-09-01',ends_on='2027-07-31',description='Exemple fictif destiné aux essais de l’espace étudiant. Dates à confirmer par l’administration.' WHERE title='Calendrier académique fictif de test' AND academic_year='2026-2027'"
    );
    await conn.query(
      "INSERT INTO student_life(section,title,description,sort_order,status) SELECT 'sport','Activité sportive fictive de test','Donnée inventée pour vérifier l’affichage de la vie étudiante.',900,'published' WHERE NOT EXISTS (SELECT 1 FROM student_life WHERE title='Activité sportive fictive de test')"
    );
    await conn.query(
      "INSERT INTO student_life(section,title,description,sort_order,status) SELECT 'musique','Atelier musique fictif de test','Exemple de club musical inventé pour les essais.',901,'published' WHERE NOT EXISTS (SELECT 1 FROM student_life WHERE title='Atelier musique fictif de test')"
    );
    await conn.query(
      "INSERT INTO resources(title,description,file_url,resource_type,visibility) SELECT 'Guide pédagogique fictif de test','Support de démonstration pour vérifier la rubrique Ressources pédagogiques.','/assets/guide-pedagogique-test.pdf','PDF','students' WHERE NOT EXISTS (SELECT 1 FROM resources WHERE title='Guide pédagogique fictif de test')"
    );
    const [[demoStudent]]: any = await conn.query(
      "SELECT id FROM students WHERE matricule='00001' LIMIT 1"
    );
    if (demoStudent) {
      await conn.query(
        "UPDATE students SET program_id=?,level='L3',academic_year='2026-2027' WHERE id=?",
        [program.id, demoStudent.id]
      );
      const journey = [
        ['2024-2025', 'L1 Banque — parcours de démonstration'],
        ['2025-2026', 'L2 Banque — parcours de démonstration'],
        ['2026-2027', 'L3 Banque — année en cours (donnée fictive)'],
      ];
      for (const [year, title] of journey) {
        await conn.query(
          "INSERT INTO student_profile_items(student_id,section,category,title,details,academic_year) SELECT ?,'parcours','etude',?,'Information fictive chargée pour les essais.',? WHERE NOT EXISTS (SELECT 1 FROM student_profile_items WHERE student_id=? AND section='parcours' AND title=? AND academic_year=?)",
          [demoStudent.id, title, year, demoStudent.id, title, year]
        );
      }
    }
    await conn.commit();
    await audit(req, 'create', 'demo_schedules', null, { academic_year: '2026-2027' });
    res.json({ message: 'Exemples fictifs chargés : emploi de cours, calendrier, examens, vie étudiante, ressource et parcours de Teddy si son matricule de test 00001 existe.' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ message: 'Impossible de charger les exemples de démonstration.' });
  } finally {
    conn.release();
  }
});

router.post('/admin/:resource', allowRoles('admin', 'staff'), async (req: AuthRequest, res) => {
  const r = req.params.resource;
  const allowed: Record<string, string[]> = {
    programs: ['title', 'slug', 'degree', 'duration', 'description', 'image_url', 'status'],
    partners: [
      'name',
      'website',
      'logo_url',
      'description',
      'partner_type',
      'status',
      'sort_order',
    ],
    courses: ['program_id', 'title', 'code', 'description', 'teacher', 'semester', 'status'],
    news: ['title', 'slug', 'category', 'summary', 'body', 'image_url', 'published_at', 'status'],
    events: ['title', 'description', 'event_date', 'location', 'image_url', 'status'],
    resources: ['title', 'description', 'file_url', 'resource_type', 'visibility'],
    pages: ['page_key', 'title', 'content', 'hero_image', 'status'],
    student_life: ['section', 'title', 'description', 'image_url', 'sort_order', 'status'],
    grades: ['student_id', 'course_id', 'score', 'coefficient', 'term', 'comment'],
    attendance: ['student_id', 'course_id', 'attendance_date', 'status'],
    timetable: [
      'course_id',
      'program_id',
      'day_of_week',
      'start_time',
      'end_time',
      'room',
      'teacher',
    ],
    academic_calendar: ['title', 'academic_year', 'starts_on', 'ends_on', 'description', 'status'],
    exam_schedule: [
      'course_id',
      'program_id',
      'exam_date',
      'start_time',
      'end_time',
      'room',
      'exam_type',
      'status',
    ],
    notifications: ['user_id', 'title', 'message', 'kind'],
    student_registry: ['matricule', 'full_name', 'program_id', 'level', 'academic_year'],
    academic_years: ['label', 'starts_on', 'ends_on', 'is_current', 'status'],
    enrollments: ['student_id', 'program_id', 'academic_year', 'status'],
    course_assignments: ['course_id', 'student_id', 'academic_year'],
  };
  const cols = allowed[r];
  if (!cols)
    return res.status(403).json({ message: 'Création non autorisée pour cette ressource.' });
  const keys = cols.filter((k) => req.body[k] !== undefined);
  if (!keys.length) return res.status(400).json({ message: 'Aucune donnée à enregistrer.' });
  if (
    r === 'grades' &&
    (Number(req.body.score) < 0 ||
      Number(req.body.score) > 20 ||
      !Number.isFinite(Number(req.body.score)))
  )
    return res.status(400).json({ message: 'Une note doit être comprise entre 0 et 20.' });
  if (r === 'attendance' && !['present', 'absent', 'late', 'excused'].includes(req.body.status))
    return res.status(400).json({ message: 'Statut de présence invalide.' });
  if (
    r === 'timetable' &&
    (!req.body.course_id ||
      !String(req.body.room || '').trim() ||
      !req.body.start_time ||
      !req.body.end_time ||
      Number(req.body.day_of_week) < 1 ||
      Number(req.body.day_of_week) > 7 ||
      String(req.body.end_time) <= String(req.body.start_time))
  )
    return res.status(400).json({ message: 'Vérifiez le jour et les horaires du cours.' });
  if (
    r === 'exam_schedule' &&
    (!req.body.course_id ||
      !String(req.body.room || '').trim() ||
      !req.body.exam_date ||
      !req.body.start_time ||
      !req.body.end_time ||
      String(req.body.end_time) <= String(req.body.start_time))
  )
    return res.status(400).json({ message: 'Vérifiez la date et les horaires de l’examen.' });
  if (
    r === 'academic_calendar' &&
    (!req.body.starts_on ||
      (req.body.ends_on && String(req.body.ends_on) < String(req.body.starts_on)))
  )
    return res.status(400).json({ message: 'Vérifiez les dates du calendrier académique.' });
  try {
    const values = keys.map((k) => dbValue(k, req.body[k]));
    const isRoomSchedule = r === 'timetable' || r === 'exam_schedule';
    let result: any;
    if (isRoomSchedule) {
      const updateKeys = keys.filter((key) => key === 'room');
      const assignments = [
        'id=LAST_INSERT_ID(id)',
        ...updateKeys.map((key) => `${key}=VALUES(${key})`),
      ];
      [result] = await pool.query(
        `INSERT INTO ${r} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')}) ON DUPLICATE KEY UPDATE ${assignments.join(',')}`,
        values
      );
    } else {
      [result] = await pool.query(
        `INSERT INTO ${r} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`,
        values
      );
    }
    const replaced = isRoomSchedule && result.affectedRows !== 1;
    await audit(
      req,
      replaced ? 'update' : 'create',
      r,
      result.insertId,
      keys.reduce((o: any, k) => {
        o[k] = req.body[k];
        return o;
      }, {})
    );
    if (r === 'grades') {
      const [[owner]]: any = await pool.query(
        'SELECT s.user_id,c.title FROM students s JOIN courses c ON c.id=? WHERE s.id=?',
        [req.body.course_id, req.body.student_id]
      );
      if (owner)
        await pool.query('INSERT INTO notifications(user_id,title,message,kind) VALUES(?,?,?,?)', [
          owner.user_id,
          'Nouveau résultat publié',
          `Une note a été publiée pour ${owner.title}.`,
          'academic',
        ]);
    }
    res.status(201).json({
      id: result.insertId,
      message: replaced
        ? 'La salle a été mise à jour pour ce cours et ce créneau.'
        : 'Enregistrement créé.',
    });
  } catch (e: any) {
    console.error(e);
    res.status(400).json({ message: 'Données invalides ou relation manquante.' });
  }
});
router.put('/admin/:resource/:id', allowRoles('admin', 'staff'), async (req: AuthRequest, res) => {
  const r = req.params.resource;
  if (r === 'users' && req.user?.role !== 'admin')
    return res.status(403).json({ message: 'Seul un administrateur peut modifier les comptes.' });
  if (r === 'users' && req.body.role !== undefined && !['admin', 'staff'].includes(req.body.role))
    return res
      .status(400)
      .json({ message: 'Les comptes étudiants doivent être créés depuis la rubrique Étudiants.' });
  const allowed: Record<string, string[]> = {
    students: ['phone', 'program_id', 'level', 'academic_year'],
    users: ['full_name', 'email', 'role', 'status'],
    messages: ['status'],
    programs: ['title', 'slug', 'degree', 'duration', 'description', 'image_url', 'status'],
    partners: [
      'name',
      'website',
      'logo_url',
      'description',
      'partner_type',
      'status',
      'sort_order',
    ],
    courses: ['program_id', 'title', 'code', 'description', 'teacher', 'semester', 'status'],
    news: ['title', 'slug', 'category', 'summary', 'body', 'image_url', 'published_at', 'status'],
    events: ['title', 'description', 'event_date', 'location', 'image_url', 'status'],
    resources: ['title', 'description', 'file_url', 'resource_type', 'visibility'],
    pages: ['title', 'content', 'hero_image', 'status'],
    student_life: ['section', 'title', 'description', 'image_url', 'sort_order', 'status'],
    grades: ['score', 'coefficient', 'term', 'comment'],
    attendance: ['attendance_date', 'status'],
    timetable: [
      'course_id',
      'program_id',
      'day_of_week',
      'start_time',
      'end_time',
      'room',
      'teacher',
    ],
    academic_calendar: ['title', 'academic_year', 'starts_on', 'ends_on', 'description', 'status'],
    exam_schedule: [
      'course_id',
      'program_id',
      'exam_date',
      'start_time',
      'end_time',
      'room',
      'exam_type',
      'status',
    ],
    academic_years: ['label', 'starts_on', 'ends_on', 'is_current', 'status'],
    course_assignments: ['course_id', 'student_id', 'academic_year'],
    notifications: ['title', 'message', 'kind', 'is_read'],
    enrollments: ['academic_year', 'status'],
    student_registry: ['full_name', 'program_id', 'level', 'academic_year'],
  };
  const cols = allowed[r];
  if (!cols) return res.status(403).json({ message: 'Modification non autorisée.' });
  const keys = cols.filter((k) => req.body[k] !== undefined);
  if (!keys.length) return res.status(400).json({ message: 'Aucune modification fournie.' });
  if (
    ['timetable', 'exam_schedule'].includes(r) &&
    req.body.room !== undefined &&
    !String(req.body.room || '').trim()
  )
    return res.status(400).json({ message: 'Une salle doit être indiquée pour ce créneau.' });
  if (
    r === 'exam_schedule' &&
    req.body.start_time !== undefined &&
    req.body.end_time !== undefined &&
    String(req.body.end_time) <= String(req.body.start_time)
  )
    return res
      .status(400)
      .json({ message: 'L’heure de fin de l’examen doit suivre l’heure de début.' });
  if (
    r === 'academic_calendar' &&
    req.body.starts_on &&
    req.body.ends_on &&
    String(req.body.ends_on) < String(req.body.starts_on)
  )
    return res.status(400).json({ message: 'La date de fin doit suivre la date de début.' });
  if (
    r === 'grades' &&
    req.body.score !== undefined &&
    (Number(req.body.score) < 0 ||
      Number(req.body.score) > 20 ||
      !Number.isFinite(Number(req.body.score)))
  )
    return res.status(400).json({ message: 'Une note doit être comprise entre 0 et 20.' });
  if (
    r === 'attendance' &&
    req.body.status !== undefined &&
    !['present', 'absent', 'late', 'excused'].includes(req.body.status)
  )
    return res.status(400).json({ message: 'Statut de présence invalide.' });
  try {
    const [result]: any = await pool.query(
      `UPDATE ${r} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`,
      [...keys.map((k) => dbValue(k, req.body[k])), req.params.id]
    );
    await audit(
      req,
      'update',
      r,
      Number(req.params.id),
      keys.reduce((o: any, k) => {
        o[k] = req.body[k];
        return o;
      }, {})
    );
    res.json({ affectedRows: result.affectedRows });
  } catch (e) {
    res.status(400).json({ message: 'Mise à jour impossible.' });
  }
});
router.delete('/admin/:resource/:id', allowRoles('admin'), async (req: AuthRequest, res) => {
  const r = req.params.resource;
  if (
    ![
      'programs',
      'partners',
      'courses',
      'news',
      'events',
      'resources',
      'messages',
      'media',
      'notifications',
      'enrollments',
      'grades',
      'attendance',
      'timetable',
      'academic_calendar',
      'exam_schedule',
      'academic_years',
      'pages',
      'student_life',
      'course_assignments',
      'student_registry',
    ].includes(r)
  )
    return res.status(403).json({ message: 'Suppression non autorisée.' });
  try {
    if (r === 'media') {
      const [files]: any = await pool.query('SELECT file_name FROM media WHERE id=?', [
        req.params.id,
      ]);
      if (files[0]?.file_name) {
        const target = path.resolve(
          process.cwd(),
          'server/uploads',
          path.basename(files[0].file_name)
        );
        if (fs.existsSync(target)) fs.unlinkSync(target);
      }
    }
    await pool.query(`DELETE FROM ${r} WHERE id=?`, [req.params.id]);
    await audit(req, 'delete', r, Number(req.params.id));
    res.json({ message: 'Élément supprimé.' });
  } catch (e) {
    res
      .status(400)
      .json({ message: 'Suppression impossible : cet élément est peut-être utilisé ailleurs.' });
  }
});
router.delete('/admin/audit-logs', allowRoles('admin'), async (req: AuthRequest, res) => {
  try {
    const [result]: any = await pool.query('DELETE FROM audit_logs');
    res.json({ message: 'Historique supprimé.', deletedRows: result.affectedRows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Impossible de supprimer l’historique.' });
  }
});
router.get(
  '/student/me',
  allowRoles('student', 'admin', 'staff'),
  async (req: AuthRequest, res) => {
    try {
      const [rows]: any = await pool.query(
        'SELECT u.id,u.full_name,u.email,s.matricule,s.phone,s.level,s.academic_year,s.photo_url,p.title AS program FROM users u LEFT JOIN students s ON s.user_id=u.id LEFT JOIN programs p ON p.id=s.program_id WHERE u.id=?',
        [req.user!.id]
      );
      res.json(rows[0] || null);
    } catch {
      res.status(500).json({ message: 'Erreur de profil.' });
    }
  }
);
router.get('/student/schedules', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [[student]]: any = await pool.query(
      'SELECT id,program_id FROM students WHERE user_id=?',
      [req.user!.id]
    );
    if (!student) return res.status(404).json({ message: 'Profil étudiant introuvable.' });
    const [schedule]: any = await pool.query(
      'SELECT t.*,c.title AS course,c.code AS course_code FROM timetable t JOIN courses c ON c.id=t.course_id WHERE (t.program_id IS NULL OR t.program_id=?) ORDER BY t.day_of_week,t.start_time',
      [student.program_id]
    );
    const [exams]: any = await pool.query(
      "SELECT e.*,c.title AS course,c.code AS course_code FROM exam_schedule e JOIN courses c ON c.id=e.course_id WHERE e.status='published' AND (e.program_id IS NULL OR e.program_id=?) ORDER BY e.exam_date,e.start_time",
      [student.program_id]
    );
    res.json({ schedule, exams });
  } catch {
    res.status(500).json({ message: 'Les emplois de cours et d’examens sont indisponibles.' });
  }
});
router.get('/student/dashboard', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [[student]]: any = await pool.query('SELECT id FROM students WHERE user_id=?', [
      req.user!.id,
    ]);
    if (!student) return res.status(404).json({ message: 'Profil étudiant introuvable.' });
    const [[grades]]: any = await pool.query(
      'SELECT COUNT(*) AS count,SUM(score*coefficient)/NULLIF(SUM(coefficient),0) AS average FROM grades WHERE student_id=?',
      [student.id]
    );
    const [[attendance]]: any = await pool.query(
      "SELECT COUNT(*) AS count,SUM(status='absent') AS absences FROM attendance WHERE student_id=?",
      [student.id]
    );
    const [results]: any = await pool.query(
      'SELECT g.*,c.title AS course,c.code FROM grades g JOIN courses c ON c.id=g.course_id WHERE g.student_id=? ORDER BY g.id DESC LIMIT 10',
      [student.id]
    );
    const [schedule]: any = await pool.query(
      'SELECT t.*,c.title AS course,c.code AS course_code FROM timetable t JOIN courses c ON c.id=t.course_id WHERE (t.program_id IS NULL OR t.program_id=(SELECT program_id FROM students WHERE id=?)) ORDER BY day_of_week,start_time',
      [student.id]
    );
    const [academicCalendar]: any = await pool.query(
      "SELECT * FROM academic_calendar WHERE status='published' ORDER BY starts_on"
    );
    const [exams]: any = await pool.query(
      "SELECT e.*,c.title AS course,c.code AS course_code FROM exam_schedule e JOIN courses c ON c.id=e.course_id WHERE e.status='published' AND (e.program_id IS NULL OR e.program_id=(SELECT program_id FROM students WHERE id=?)) ORDER BY e.exam_date,e.start_time",
      [student.id]
    );
    const [resources]: any = await pool.query(
      "SELECT * FROM resources WHERE visibility IN ('all','students') ORDER BY created_at DESC LIMIT 8"
    );
    const [courses]: any = await pool.query(
      "SELECT DISTINCT c.* FROM courses c LEFT JOIN course_assignments ca ON ca.course_id=c.id AND ca.student_id=? WHERE c.status='published' AND (c.program_id=(SELECT program_id FROM students WHERE id=?) OR ca.id IS NOT NULL) ORDER BY c.semester,c.title",
      [student.id, student.id]
    );
    res.json({
      courses,
      stats: {
        average: grades.average !== null && grades.average !== undefined
          ? Number(grades.average).toFixed(2)
          : '—',
        grades: grades.count,
        attendance: attendance.count,
        absences: attendance.absences || 0,
      },
      grades: results,
      schedule,
      academicCalendar,
      exams,
      resources,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Impossible de charger le tableau de bord.' });
  }
});
router.get('/student/documents', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [[me]]: any = await pool.query('SELECT id FROM students WHERE user_id=?', [req.user!.id]);
    if (me) await BulletinImportService.syncStudentDocuments(me.id).catch(console.error);
    const [rows]: any = await pool.query(
      'SELECT * FROM student_documents WHERE student_id=(SELECT id FROM students WHERE user_id=?) ORDER BY created_at DESC',
      [req.user!.id]
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Documents indisponibles.' });
  }
});
router.delete('/student/documents/:id', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [[doc]]: any = await pool.query(
      'SELECT d.* FROM student_documents d JOIN students s ON s.id=d.student_id WHERE d.id=? AND s.user_id=?',
      [req.params.id, req.user!.id]
    );
    if (!doc) return res.status(404).json({ message: 'Document introuvable.' });

    await pool.query('DELETE FROM student_documents WHERE id=?', [doc.id]);

    // Un bulletin généré automatiquement ne doit pas être recréé à la prochaine ouverture de la page.
    if (/^\/uploads\/releve-entry-\d+\.pdf$/.test(doc.file_url)) {
      await pool
        .query('INSERT IGNORE INTO student_document_removed(student_id,file_url) VALUES(?,?)', [
          doc.student_id,
          doc.file_url,
        ])
        .catch((err) => console.error('Mémorisation de la suppression impossible', err));
    }

    // Le fichier est effacé du serveur, sauf s'il est encore utilisé par un autre document.
    const [[stillUsed]]: any = await pool.query(
      'SELECT id FROM student_documents WHERE file_url=? LIMIT 1',
      [doc.file_url]
    );
    if (!stillUsed) {
      const uploadDir = path.resolve(process.cwd(), 'server/uploads');
      const target = path.join(uploadDir, path.basename(String(doc.file_url)));
      if (target.startsWith(uploadDir + path.sep) && fs.existsSync(target)) fs.unlinkSync(target);
    }

    res.json({ id: doc.id, message: 'Document supprimé.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Suppression du document impossible.' });
  }
});
router.get('/student/report', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [[student]]: any = await pool.query('SELECT id FROM students WHERE user_id=?', [
      req.user!.id,
    ]);
    if (!student) return res.status(404).json({ message: 'Profil étudiant introuvable.' });
    const [rows]: any = await pool.query(
      'SELECT g.term,g.academic_year,c.title AS course,c.code,g.score,g.coefficient,g.comment FROM grades g JOIN courses c ON c.id=g.course_id WHERE g.student_id=? ORDER BY g.academic_year,g.term,c.title',
      [student.id]
    );
    const grouped: Record<string, any[]> = {};
    for (const row of rows)
      (grouped[[row.term || 'Non classé', row.academic_year].filter(Boolean).join(' · ')] ??=
        []).push(row);
    res.json({ terms: grouped, grades: rows });
  } catch {
    res.status(500).json({ message: 'Impossible de charger le relevé.' });
  }
});
router.put('/student/notifications/read-all', async (req: AuthRequest, res) => {
  try {
    await pool.query('UPDATE notifications SET is_read=1 WHERE user_id IS NULL OR user_id=?', [
      req.user!.id,
    ]);
    res.json({ message: 'Notifications marquées comme lues.' });
  } catch {
    res.status(500).json({ message: 'Mise à jour impossible.' });
  }
});
router.get('/student/notifications', async (req: AuthRequest, res) => {
  const [rows]: any = await pool.query(
    'SELECT * FROM notifications WHERE user_id IS NULL OR user_id=? ORDER BY created_at DESC LIMIT 30',
    [req.user!.id]
  );
  res.json(rows);
});
router.get('/student/report-cards', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [rows]: any = await pool.query(
      'SELECT rc.id,rc.semester,rc.academic_year,rc.average_score,rc.rank_position,rc.decision FROM student_report_cards rc WHERE rc.student_id=(SELECT id FROM students WHERE user_id=?) ORDER BY rc.academic_year DESC,rc.semester',
      [req.user!.id]
    );
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Relevés indisponibles.' });
  }
});
router.get('/student/profile', allowRoles('student'), async (req: AuthRequest, res) => {
  try {
    const [[me]]: any = await pool.query(
      'SELECT s.id,s.matricule,s.first_name,s.last_name,s.city,s.country,s.level,s.academic_year,p.title AS program FROM students s LEFT JOIN programs p ON p.id=s.program_id WHERE s.user_id=?',
      [req.user!.id]
    );
    if (!me) return res.json({ student: null, items: [] });
    const [items]: any = await pool.query(
      'SELECT id,section,category,title,details,academic_year FROM student_profile_items WHERE student_id=? ORDER BY section,academic_year DESC,id',
      [me.id]
    );
    const [publishedLife]: any = await pool.query(
      "SELECT id,section,title,description FROM student_life WHERE status='published' ORDER BY sort_order,id"
    );
    const lifeItems = publishedLife.map((item: any) => ({
      id: `life-${item.id}`,
      section: 'vie_etudiante',
      category: ['sport', 'musique', 'art', 'club', 'association', 'loisir', 'benevolat'].includes(
        String(item.section).toLowerCase()
      )
        ? String(item.section).toLowerCase()
        : 'autre',
      title: item.title,
      details: item.description,
      academic_year: null,
    }));
    res.json({ student: me, items: [...items, ...lifeItems] });
  } catch {
    res.status(500).json({ message: 'Profil indisponible.' });
  }
});
export default router;
