import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db';
import { BulletinImportService } from '../services/bulletin-import.service';
import { isValidMatricule, normalizeMatricule } from '../matricule';
const router = Router();
router.post('/login', async (req, res) => {
  try {
    const identifier = String(
      req.body.identifier || req.body.matricule || req.body.email || ''
    ).trim();
    const password = String(req.body.password || '');
    if (!identifier || !password)
      return res.status(400).json({ message: 'Identifiant et mot de passe obligatoires.' });
    let rows: any;
    if (identifier.includes('@')) {
      [rows] = await pool.query(
        'SELECT id,full_name,email,password_hash,role,status FROM users WHERE email=? LIMIT 1',
        [identifier.toLowerCase()]
      );
    } else {
      [rows] = await pool.query(
        'SELECT u.id,u.full_name,u.email,u.password_hash,u.role,u.status,s.matricule FROM users u LEFT JOIN students s ON s.user_id=u.id WHERE s.matricule=? OR u.username=? LIMIT 1',
        [normalizeMatricule(identifier) || identifier.toUpperCase(), identifier.toLowerCase()]
      );
    }
    const user = rows[0];
    if (!user || user.status !== 'active' || !(await bcrypt.compare(password, user.password_hash)))
      return res
        .status(401)
        .json({ message: 'Identifiant ou mot de passe incorrect, ou compte pas encore activé.' });
    if (user.role === 'student') {
      try {
        const [[st]]: any = await pool.query('SELECT id,matricule FROM students WHERE user_id=?', [
          user.id,
        ]);
        if (st) await BulletinImportService.attachStudent(st.matricule, st.id, null);
      } catch (err) {
        console.error('Rattachement des bulletins impossible', err);
      }
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'development-secret',
      { expiresIn: '12h' }
    );
    delete user.password_hash;
    res.json({ token, user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Erreur de connexion.' });
  }
});
const nameTokens = (v: string) =>
  String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1);
function sameName(a: string, b: string) {
  const x = nameTokens(a),
    y = nameTokens(b);
  if (!x.length || !y.length) return false;
  const [small, large] = x.length <= y.length ? [x, y] : [y, x];
  if (small.length < 2 && large.length > 1) return false;
  return small.every((t) => large.includes(t));
}
/** Politique de mot de passe du formulaire IMGAM : 8 caractères, 1 chiffre, 1 minuscule, 1 majuscule, 1 caractère spécial. */
const passwordProblem = (p: string) =>
  p.length < 8
    ? 'au moins 8 caractères'
    : !/\d/.test(p)
      ? 'au moins 1 chiffre'
      : !/[a-z]/.test(p)
        ? 'au moins 1 minuscule'
        : !/[A-Z]/.test(p)
          ? 'au moins 1 majuscule'
          : !/[^A-Za-z0-9]/.test(p)
            ? 'au moins 1 caractère non alphanumérique (*, - ou #)'
            : null;
const LEVELS = ['L1', 'L2', 'L3', 'M1', 'M2'];
router.get('/programs', async (_req, res) => {
  try {
    const [rows]: any = await pool.query('SELECT id,title FROM programs ORDER BY id');
    res.json(rows);
  } catch {
    res.status(500).json({ message: 'Formations indisponibles.' });
  }
});
router.post('/register', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const b = req.body || {};
    const username = String(b.username || '')
      .trim()
      .toLowerCase();
    const password = String(b.password || '');
    const email = String(b.email || '')
      .trim()
      .toLowerCase();
    const emailConfirm = String(b.emailConfirm || '')
      .trim()
      .toLowerCase();
    const firstName = String(b.firstName || '').trim();
    const lastName = String(b.lastName || '').trim();
    const city =
      String(b.city || '')
        .trim()
        .slice(0, 120) || null;
    const country =
      String(b.country || '')
        .trim()
        .slice(0, 80) || null;
    const level = String(b.level || '')
      .trim()
      .toUpperCase();
    const matricule = normalizeMatricule(b.matricule);
    const programId = Number(b.programId) || null;
    if (!/^[a-z0-9._-]{3,60}$/.test(username))
      return res.status(400).json({
        message:
          'Nom d’utilisateur : 3 à 60 caractères (lettres minuscules, chiffres, point, tiret, underscore).',
      });
    const pwd = passwordProblem(password);
    if (pwd) return res.status(400).json({ message: `Le mot de passe doit comporter ${pwd}.` });
    if (!email || !/^\S+@\S+\.\S+$/.test(email))
      return res.status(400).json({ message: 'Adresse de courriel invalide.' });
    if (email !== emailConfirm)
      return res
        .status(400)
        .json({ message: 'Les deux adresses de courriel ne sont pas identiques.' });
    if (!firstName || !lastName)
      return res.status(400).json({ message: 'Prénom et nom obligatoires.' });
    if (!LEVELS.includes(level)) return res.status(400).json({ message: 'Niveau invalide.' });
    if (!isValidMatricule(matricule))
      return res
        .status(400)
        .json({ message: 'Numéro matricule invalide : 5 chiffres attendus (ex. 00001).' });
    if (!programId) return res.status(400).json({ message: 'Choisissez votre filière.' });
    const [prog]: any = await conn.query('SELECT id FROM programs WHERE id=?', [programId]);
    if (!prog.length) return res.status(400).json({ message: 'Filière inconnue.' });
    const [existing]: any = await conn.query('SELECT id FROM students WHERE matricule=? LIMIT 1', [
      matricule,
    ]);
    if (existing.length)
      return res.status(409).json({
        message: 'Un compte existe déjà pour ce matricule. Connectez-vous avec votre matricule.',
      });
    const fullName = `${firstName} ${lastName}`;
    const [regRows]: any = await conn.query(
      'SELECT * FROM student_registry WHERE matricule=? LIMIT 1',
      [matricule]
    );
    const reg = regRows[0] || null;
    // Matricule connu de l'école + nom concordant => compte actif tout de suite. Sinon => acceptation par un administrateur.
    const known = !!reg && (!reg.full_name || sameName(fullName, reg.full_name));
    const academicYear =
      reg?.academic_year || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password, 12);
    const [u]: any = await conn.query(
      "INSERT INTO users(full_name,email,username,password_hash,role,status) VALUES(?,?,?,?,'student',?)",
      [fullName, email, username, hash, known ? 'active' : 'pending']
    );
    const [st]: any = await conn.query(
      'INSERT INTO students(user_id,matricule,first_name,last_name,city,country,program_id,level,academic_year) VALUES(?,?,?,?,?,?,?,?,?)',
      [
        u.insertId,
        matricule,
        firstName,
        lastName,
        city,
        country,
        reg?.program_id || programId,
        reg?.level || level,
        academicYear,
      ]
    );
    await conn.query(
      'INSERT INTO enrollments(student_id,program_id,academic_year,status) VALUES(?,?,?,?)',
      [st.insertId, reg?.program_id || programId, academicYear, known ? 'approved' : 'pending']
    );
    await conn.commit();
    if (known) {
      const r = await BulletinImportService.attachStudent(matricule, st.insertId, null).catch(
        () => ({ published: 0, pending: 0 })
      );
      return res.status(201).json({
        active: true,
        matricule,
        results: r.published,
        message: r.published
          ? 'Compte créé. Vos résultats et votre parcours sont déjà disponibles : connectez-vous.'
          : 'Compte créé. Connectez-vous avec votre matricule (ou votre nom d’utilisateur) et votre mot de passe.',
      });
    }
    res.status(201).json({
      active: false,
      matricule,
      results: 0,
      message:
        'Demande reçue. Votre matricule doit être accepté par l’administration ; vous pourrez ensuite vous connecter et vos résultats seront rattachés à votre compte.',
    });
  } catch (e: any) {
    try {
      await conn.rollback();
    } catch {}
    if (e.code === 'ER_DUP_ENTRY') {
      const m = String(e.sqlMessage || '');
      return res.status(409).json({
        message: m.includes('username')
          ? 'Ce nom d’utilisateur est déjà pris.'
          : m.includes('email')
            ? 'Cette adresse de courriel est déjà utilisée.'
            : 'Ce matricule est déjà utilisé.',
      });
    }
    console.error(e);
    res.status(500).json({ message: 'Impossible de créer le compte.' });
  } finally {
    conn.release();
  }
});
export default router;
