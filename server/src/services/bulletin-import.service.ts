import fs from 'fs';
import path from 'path';
import { pool } from '../db';
import { parseBulletinPages, LIFE_CATEGORIES } from './bulletin-parser';
import { normalizeMatricule } from '../matricule';

// pdf-parse v2 : API par classe (PDFParse), plus de fonction par défaut.
const { PDFParse } = require('pdf-parse');

const normalize = (value: string) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const LOCKED = ['validated', 'stored'];

function matchCourse(label: string, courses: any[]): number | null {
  const n = normalize(label);
  if (!n) return null;
  for (const c of courses) {
    const code = normalize(c.code || '');
    if (code && ` ${n} `.includes(` ${code} `)) return c.id;
  }
  for (const c of courses) {
    const t = normalize(c.title);
    if (t && t === n) return c.id;
  }
  for (const c of courses) {
    const t = normalize(c.title);
    if (
      t.length >= 5 &&
      n.length >= 5 &&
      (` ${n} `.includes(` ${t} `) || ` ${t} `.includes(` ${n} `))
    )
      return c.id;
  }
  return null;
}

/** Crée une matière manquante depuis le libellé du bulletin au moment de sa publication. */
async function ensureCourse(label: string, entry: any): Promise<number | null> {
  const raw = String(label || '').trim();
  if (!raw) return null;
  const codeMatch = raw.match(/^([A-Z]{2,}[A-Z0-9-]{1,})\s+(.+)$/i);
  const code = codeMatch ? codeMatch[1].toUpperCase().slice(0, 50) : null;
  const title = (codeMatch ? codeMatch[2] : raw).trim().slice(0, 180);
  if (!title) return null;

  if (code) {
    const [[byCode]]: any = await pool.query(
      'SELECT id FROM courses WHERE UPPER(code)=UPPER(?) LIMIT 1',
      [code]
    );
    if (byCode) return Number(byCode.id);
  }
  const wanted = normalize(title);
  const [existing]: any = await pool.query('SELECT id,title FROM courses');
  const same = existing.find((c: any) => normalize(c.title) === wanted);
  if (same) return Number(same.id);

  let programId: number | null = null;
  if (entry.program_name) {
    const [programs]: any = await pool.query('SELECT id,title FROM programs');
    const target = normalize(entry.program_name);
    const found = programs.find((p: any) => {
      const name = normalize(p.title);
      return name && (name === target || target.includes(name) || name.includes(target));
    });
    if (found) programId = Number(found.id);
  }
  const [created]: any = await pool.query(
    "INSERT INTO courses(program_id,title,code,semester,status) VALUES(?,?,?,?, 'published')",
    [programId, title, code, entry.semester || null]
  );
  return Number(created.insertId);
}

/** Compte étudiant ACTIF pour ce matricule (un compte en attente de validation n'est pas actif). */
async function findActiveStudent(matricule: string) {
  const [rows]: any = await pool.query(
    "SELECT s.id,s.user_id,u.full_name FROM students s JOIN users u ON u.id=s.user_id WHERE s.matricule=? AND u.status='active' LIMIT 1",
    [matricule]
  );
  return rows[0] || null;
}

/** Mémorise le matricule pour que l'étudiant puisse créer son compte plus tard. */
async function rememberMatricule(
  matricule: string,
  name: string | null,
  academicYear: string | null
) {
  await pool.query(
    "INSERT IGNORE INTO student_registry(matricule,full_name,academic_year,source) VALUES(?,?,?,'pdf')",
    [matricule, name, academicYear]
  );
  if (name)
    await pool.query(
      "UPDATE student_registry SET full_name=? WHERE matricule=? AND (full_name IS NULL OR full_name='')",
      [name, matricule]
    );
}

export class BulletinImportService {
  static async extractPages(filePath: string): Promise<string[]> {
    const buffer = fs.readFileSync(filePath);
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      if (Array.isArray(result.pages) && result.pages.length) {
        return result.pages.map((p: any) => String(p.text || ''));
      }
      return String(result.text || '').split('\f');
    } catch (error: any) {
      throw new Error(
        'Fichier PDF illisible ou corrompu. Réexportez-le depuis votre logiciel et réessayez.'
      );
    } finally {
      await parser.destroy().catch(() => undefined);
    }
  }

  /** Analyse le PDF et enregistre un brouillon à vérifier. Aucune note n'est publiée ici. */
  static async process(filePath: string, originalName: string, userId: number | null) {
    const [ins]: any = await pool.query(
      "INSERT INTO bulletin_imports(original_file_name,stored_file_name,status,imported_by) VALUES(?,?, 'processing', ?)",
      [originalName.slice(0, 255), path.basename(filePath), userId]
    );
    const importId: number = ins.insertId;

    try {
      const pages = await this.extractPages(filePath);
      const chars = pages.join('').replace(/\s/g, '').length;
      if (chars < 40) {
        throw new Error(
          "Aucun texte exploitable : ce PDF semble être un scan (image). L'import automatique nécessite un PDF généré par ordinateur."
        );
      }

      const bulletins = parseBulletinPages(pages);
      if (!bulletins.length)
        throw new Error('Aucun bulletin reconnu dans ce PDF (matricule ou notes introuvables).');

      const [courses]: any = await pool.query('SELECT id,title,code FROM courses');
      let totalGrades = 0,
        totalExtras = 0,
        matched = 0,
        waiting = 0;

      for (const b of bulletins) {
        let studentId: number | null = null;
        let studentName = b.studentName;
        let status: 'matched' | 'waiting' | 'unmatched' = 'unmatched';

        if (b.matricule) {
          const student = await findActiveStudent(b.matricule);
          if (student) {
            studentId = student.id;
            studentName = student.full_name;
            status = 'matched';
            matched++;
          } else {
            status = 'waiting';
            waiting++;
            await rememberMatricule(b.matricule, b.studentName, b.academicYear);
          }
        }

        const [entry]: any = await pool.query(
          `INSERT INTO bulletin_entries(import_id,page_start,page_end,matricule,student_id,student_name,semester,academic_year,average_score,rank_position,decision,study_year,program_name,status)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [
            importId,
            b.pageStart,
            b.pageEnd,
            b.matricule,
            studentId,
            studentName,
            b.semester,
            b.academicYear,
            b.average,
            b.rank,
            b.decision,
            b.studyYear,
            b.programName,
            status,
          ]
        );
        for (const x of b.extras) {
          await pool.query(
            'INSERT INTO bulletin_entry_extras(entry_id,section,category,title,details,academic_year) VALUES(?,?,?,?,?,?)',
            [entry.insertId, x.section, x.category, x.title, x.details, x.academicYear]
          );
          totalExtras++;
        }

        for (const l of b.lines) {
          await pool.query(
            'INSERT INTO bulletin_entry_lines(entry_id,label,course_id,coefficient,score) VALUES(?,?,?,?,?)',
            [
              entry.insertId,
              l.label.slice(0, 220),
              matchCourse(l.label, courses),
              l.coefficient,
              l.score,
            ]
          );
          totalGrades++;
        }

        if (!b.matricule) {
          await pool.query(
            'INSERT INTO import_errors(import_id,error_type,student_identifier,description) VALUES(?,?,?,?)',
            [
              importId,
              'matricule_missing',
              `pages ${b.pageStart}-${b.pageEnd}`,
              'Matricule introuvable sur ces pages : saisissez-le dans le brouillon.',
            ]
          );
        }
      }

      await pool.query(
        "UPDATE bulletin_imports SET status='processed',total_students=?,processed_students=?,total_grades=? WHERE id=?",
        [bulletins.length, matched, totalGrades, importId]
      );
      return {
        id: importId,
        students: bulletins.length,
        matched,
        waiting,
        grades: totalGrades,
        extras: totalExtras,
      };
    } catch (error: any) {
      await pool.query("UPDATE bulletin_imports SET status='failed',error_log=? WHERE id=?", [
        String(error.message || error),
        importId,
      ]);
      const e: any = new Error(error.message || 'Analyse du PDF impossible.');
      e.importId = importId;
      throw e;
    }
  }

  static async list() {
    const [rows]: any = await pool.query(
      `SELECT i.id,i.original_file_name,i.status,i.total_students,i.processed_students,i.total_grades,i.error_log,i.created_at,u.full_name AS imported_by_name,
        (SELECT COUNT(*) FROM bulletin_entries e WHERE e.import_id=i.id AND e.status='validated') AS validated_students,
        (SELECT COUNT(*) FROM bulletin_entries e WHERE e.import_id=i.id AND e.status='stored') AS stored_students,
        (SELECT COUNT(*) FROM bulletin_entries e WHERE e.import_id=i.id AND e.status IN ('matched','waiting')) AS pending_students,
        (SELECT COUNT(*) FROM bulletin_entries e WHERE e.import_id=i.id AND e.status='unmatched') AS unmatched_students
       FROM bulletin_imports i LEFT JOIN users u ON u.id=i.imported_by ORDER BY i.created_at DESC LIMIT 200`
    );
    return rows;
  }

  static async detail(id: number) {
    const [[imp]]: any = await pool.query('SELECT * FROM bulletin_imports WHERE id=?', [id]);
    if (!imp) return null;
    const [entries]: any = await pool.query(
      'SELECT * FROM bulletin_entries WHERE import_id=? ORDER BY page_start,id',
      [id]
    );
    const ids = entries.map((e: any) => e.id);
    let lines: any[] = [];
    if (ids.length) {
      [lines] = (await pool.query(
        'SELECT l.*,c.title AS course_title FROM bulletin_entry_lines l LEFT JOIN courses c ON c.id=l.course_id WHERE l.entry_id IN (?) ORDER BY l.id',
        [ids]
      )) as any;
    }
    let extras: any[] = [];
    if (ids.length)
      [extras] = (await pool.query(
        'SELECT * FROM bulletin_entry_extras WHERE entry_id IN (?) ORDER BY section,id',
        [ids]
      )) as any;
    const [errors]: any = await pool.query(
      'SELECT * FROM import_errors WHERE import_id=? ORDER BY id',
      [id]
    );
    return {
      import: imp,
      entries: entries.map((e: any) => ({
        ...e,
        lines: lines.filter((l) => l.entry_id === e.id),
        extras: extras.filter((x) => x.entry_id === e.id),
      })),
      errors,
    };
  }

  static async updateEntry(entryId: number, body: any) {
    const [[entry]]: any = await pool.query('SELECT * FROM bulletin_entries WHERE id=?', [entryId]);
    if (!entry) return null;
    if (LOCKED.includes(entry.status)) throw new Error('Ce bulletin est déjà validé.');

    const fields: Record<string, any> = {};
    for (const k of ['semester', 'academic_year', 'decision', 'study_year', 'program_name'])
      if (body[k] !== undefined) fields[k] = body[k] === '' ? null : String(body[k]).slice(0, 190);
    if (body.average_score !== undefined) {
      const v = body.average_score === '' ? null : Number(body.average_score);
      if (v !== null && (!Number.isFinite(v) || v < 0 || v > 20))
        throw new Error('La moyenne doit être comprise entre 0 et 20.');
      fields.average_score = v;
    }
    if (body.rank_position !== undefined)
      fields.rank_position = body.rank_position === '' ? null : Number(body.rank_position);
    if (fields.decision && !['admis', 'rattrapage', 'redoublement'].includes(fields.decision))
      throw new Error('Décision invalide.');

    if (body.matricule !== undefined) {
      const m = normalizeMatricule(body.matricule);
      if (String(body.matricule).trim() && !m)
        throw new Error('Matricule invalide : 5 chiffres attendus (ex. 00001).');
      fields.matricule = m || null;
      if (!m) {
        fields.student_id = null;
        fields.status = 'unmatched';
      } else {
        const student = await findActiveStudent(m);
        if (student) {
          fields.student_id = student.id;
          fields.student_name = student.full_name;
          fields.status = 'matched';
        } else {
          fields.student_id = null;
          fields.status = 'waiting';
          await rememberMatricule(
            m,
            entry.student_name,
            fields.academic_year ?? entry.academic_year
          );
        }
      }
    }
    if (body.status === 'skipped') fields.status = 'skipped';
    if (body.status === 'restore' && entry.status === 'skipped') {
      const m = fields.matricule ?? entry.matricule;
      fields.status = !m ? 'unmatched' : (await findActiveStudent(m)) ? 'matched' : 'waiting';
    }

    const keys = Object.keys(fields);
    if (!keys.length) throw new Error('Aucune modification fournie.');
    await pool.query(
      `UPDATE bulletin_entries SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`,
      [...keys.map((k) => fields[k]), entryId]
    );
    const [[updated]]: any = await pool.query('SELECT * FROM bulletin_entries WHERE id=?', [
      entryId,
    ]);
    return updated;
  }

  static async updateLine(lineId: number, body: any) {
    const [[line]]: any = await pool.query(
      'SELECT l.*,e.status AS entry_status FROM bulletin_entry_lines l JOIN bulletin_entries e ON e.id=l.entry_id WHERE l.id=?',
      [lineId]
    );
    if (!line) return null;
    if (LOCKED.includes(line.entry_status)) throw new Error('Ce bulletin est déjà validé.');

    const fields: Record<string, any> = {};
    if (body.label !== undefined) fields.label = String(body.label).slice(0, 220);
    if (body.course_id !== undefined)
      fields.course_id =
        body.course_id === '' || body.course_id === null ? null : Number(body.course_id);
    if (body.coefficient !== undefined) {
      const c = body.coefficient === '' ? null : Number(body.coefficient);
      if (c !== null && (!Number.isFinite(c) || c <= 0)) throw new Error('Coefficient invalide.');
      fields.coefficient = c;
    }
    if (body.score !== undefined) {
      const s = Number(body.score);
      if (!Number.isFinite(s) || s < 0 || s > 20)
        throw new Error('Une note doit être comprise entre 0 et 20.');
      fields.score = s;
    }
    const keys = Object.keys(fields);
    if (!keys.length) throw new Error('Aucune modification fournie.');
    await pool.query(
      `UPDATE bulletin_entry_lines SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`,
      [...keys.map((k) => fields[k]), lineId]
    );
    return { ok: true };
  }

  static async deleteLine(lineId: number) {
    const [[line]]: any = await pool.query(
      'SELECT e.status FROM bulletin_entry_lines l JOIN bulletin_entries e ON e.id=l.entry_id WHERE l.id=?',
      [lineId]
    );
    if (!line) return false;
    if (LOCKED.includes(line.status)) throw new Error('Ce bulletin est déjà validé.');
    await pool.query('DELETE FROM bulletin_entry_lines WHERE id=?', [lineId]);
    return true;
  }

  private static cleanExtra(body: any, partial: boolean) {
    const out: Record<string, any> = {};
    if (body.section !== undefined || !partial) {
      if (!['parcours', 'vie_etudiante'].includes(body.section))
        throw new Error('Rubrique invalide.');
      out.section = body.section;
    }
    if (body.category !== undefined || !partial) {
      const c = String(body.category || (body.section === 'parcours' ? 'etude' : 'autre'));
      if (body.section !== 'parcours' && body.section !== undefined && !LIFE_CATEGORIES.includes(c))
        throw new Error('Catégorie invalide.');
      out.category = c.slice(0, 40);
    }
    if (body.title !== undefined || !partial) {
      const t = String(body.title || '').trim();
      if (!t) throw new Error('Le libellé est obligatoire.');
      out.title = t.slice(0, 220);
    }
    if (body.details !== undefined)
      out.details = body.details === '' ? null : String(body.details).slice(0, 500);
    if (body.academic_year !== undefined)
      out.academic_year =
        body.academic_year === '' ? null : String(body.academic_year).slice(0, 20);
    return out;
  }

  static async addExtra(entryId: number, body: any) {
    const [[entry]]: any = await pool.query(
      'SELECT status,academic_year FROM bulletin_entries WHERE id=?',
      [entryId]
    );
    if (!entry) return null;
    if (LOCKED.includes(entry.status)) throw new Error('Ce bulletin est déjà validé.');
    const f = this.cleanExtra(body, false);
    const [r]: any = await pool.query(
      'INSERT INTO bulletin_entry_extras(entry_id,section,category,title,details,academic_year) VALUES(?,?,?,?,?,?)',
      [
        entryId,
        f.section,
        f.category,
        f.title,
        f.details ?? null,
        f.academic_year ?? (f.section === 'vie_etudiante' ? entry.academic_year : null),
      ]
    );
    const [[row]]: any = await pool.query('SELECT * FROM bulletin_entry_extras WHERE id=?', [
      r.insertId,
    ]);
    return row;
  }

  static async updateExtra(extraId: number, body: any) {
    const [[x]]: any = await pool.query(
      'SELECT x.section,e.status FROM bulletin_entry_extras x JOIN bulletin_entries e ON e.id=x.entry_id WHERE x.id=?',
      [extraId]
    );
    if (!x) return null;
    if (LOCKED.includes(x.status)) throw new Error('Ce bulletin est déjà validé.');
    const f = this.cleanExtra({ ...body, section: x.section }, true);
    delete f.section;
    const keys = Object.keys(f);
    if (!keys.length) throw new Error('Aucune modification fournie.');
    await pool.query(
      `UPDATE bulletin_entry_extras SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`,
      [...keys.map((k) => f[k]), extraId]
    );
    return { ok: true };
  }

  static async deleteExtra(extraId: number) {
    const [[x]]: any = await pool.query(
      'SELECT e.status FROM bulletin_entry_extras x JOIN bulletin_entries e ON e.id=x.entry_id WHERE x.id=?',
      [extraId]
    );
    if (!x) return false;
    if (LOCKED.includes(x.status)) throw new Error('Ce bulletin est déjà validé.');
    await pool.query('DELETE FROM bulletin_entry_extras WHERE id=?', [extraId]);
    return true;
  }

  /** Écrit les notes dans le compte de l'étudiant (notes, relevé, notification). Remplace le même semestre. */
  private static async publish(entry: any, studentId: number, userId: number | null) {
    const [lines]: any = await pool.query('SELECT * FROM bulletin_entry_lines WHERE entry_id=?', [
      entry.id,
    ]);
    // Si le catalogue contient encore des matières provisoires, crée les matières absentes
    // depuis le code et le libellé du bulletin afin que les notes ne soient pas écartées.
    for (const line of lines) {
      if (!line.course_id) {
        const courseId = await ensureCourse(line.label, entry);
        if (courseId) {
          line.course_id = courseId;
          await pool.query('UPDATE bulletin_entry_lines SET course_id=? WHERE id=?', [
            courseId,
            line.id,
          ]);
        }
      }
    }
    const usable = lines.filter((l: any) => l.course_id);
    const [extras]: any = await pool.query('SELECT * FROM bulletin_entry_extras WHERE entry_id=?', [
      entry.id,
    ]);
    if (!usable.length && !extras.length && !entry.study_year && !entry.program_name) {
      throw new Error(
        'rien à publier (aucune note associée à un cours, aucun parcours ni activité)'
      );
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      let totalPoints = 0,
        totalCoef = 0;
      for (const l of usable) {
        const coef = l.coefficient ? Number(l.coefficient) : 1;
        await conn.query(
          'DELETE FROM grades WHERE student_id=? AND course_id=? AND term<=>? AND academic_year<=>?',
          [studentId, l.course_id, entry.semester, entry.academic_year]
        );
        await conn.query(
          'INSERT INTO grades(student_id,course_id,score,coefficient,term,academic_year,import_id) VALUES(?,?,?,?,?,?,?)',
          [
            studentId,
            l.course_id,
            l.score,
            coef,
            entry.semester,
            entry.academic_year,
            entry.import_id,
          ]
        );
        totalPoints += Number(l.score) * coef;
        totalCoef += coef;
      }
      const average =
        entry.average_score !== null && entry.average_score !== undefined
          ? Number(entry.average_score)
          : totalCoef
            ? Math.round((totalPoints / totalCoef) * 100) / 100
            : null;

      if (usable.length || average !== null) {
        await conn.query(
          'DELETE FROM student_report_cards WHERE student_id=? AND semester<=>? AND academic_year<=>?',
          [studentId, entry.semester, entry.academic_year]
        );
        await conn.query(
          'INSERT INTO student_report_cards(student_id,import_id,semester,academic_year,average_score,rank_position,decision) VALUES(?,?,?,?,?,?,?)',
          [
            studentId,
            entry.import_id,
            entry.semester,
            entry.academic_year,
            average,
            entry.rank_position,
            entry.decision,
          ]
        );
        await conn.query(
          'DELETE FROM student_results WHERE student_id=? AND semester<=>? AND academic_year<=>?',
          [studentId, entry.semester, entry.academic_year]
        );
        await conn.query(
          'INSERT INTO student_results(student_id,semester,academic_year,average_score,total_points,total_coefficients,rank_position,decision) VALUES(?,?,?,?,?,?,?,?)',
          [
            studentId,
            entry.semester,
            entry.academic_year,
            average,
            totalPoints,
            totalCoef,
            entry.rank_position,
            entry.decision,
          ]
        );
      }

      // Parcours (remplacé par le dernier import) et vie étudiante (remplacée pour la même année)
      if (extras.some((x: any) => x.section === 'parcours')) {
        await conn.query(
          "DELETE FROM student_profile_items WHERE student_id=? AND section='parcours' AND import_id IS NOT NULL",
          [studentId]
        );
      }
      if (extras.some((x: any) => x.section === 'vie_etudiante')) {
        await conn.query(
          "DELETE FROM student_profile_items WHERE student_id=? AND section='vie_etudiante' AND import_id IS NOT NULL AND academic_year<=>?",
          [studentId, entry.academic_year]
        );
      }
      for (const x of extras) {
        await conn.query(
          'INSERT INTO student_profile_items(student_id,section,category,title,details,academic_year,import_id) VALUES(?,?,?,?,?,?,?)',
          [
            studentId,
            x.section,
            x.category,
            x.title,
            x.details,
            x.section === 'parcours' ? x.academic_year : x.academic_year || entry.academic_year,
            entry.import_id,
          ]
        );
      }
      // Année d'étude et filière lues dans le PDF
      if (entry.academic_year)
        await conn.query(
          'UPDATE students SET academic_year=? WHERE id=? AND (academic_year IS NULL OR academic_year<?)',
          [entry.academic_year, studentId, entry.academic_year]
        );
      if (entry.study_year)
        await conn.query('UPDATE students SET level=? WHERE id=?', [
          String(entry.study_year).slice(0, 80),
          studentId,
        ]);
      if (entry.program_name) {
        const [progs]: any = await conn.query('SELECT id,title FROM programs');
        const wanted = normalize(entry.program_name);
        const hit = progs.find((p: any) => {
          const t = normalize(p.title);
          return t && (t === wanted || wanted.includes(t) || t.includes(wanted));
        });
        if (hit)
          await conn.query('UPDATE students SET program_id=? WHERE id=?', [hit.id, studentId]);
      }

      const [[owner]]: any = await conn.query('SELECT user_id FROM students WHERE id=?', [
        studentId,
      ]);
      if (owner) {
        await conn.query('INSERT INTO notifications(user_id,title,message,kind) VALUES(?,?,?,?)', [
          owner.user_id,
          'Bulletin publié',
          `Vos résultats ${entry.semester || ''} ${entry.academic_year || ''} sont disponibles dans votre relevé.`.replace(
            /\s+/g,
            ' '
          ),
          'academic',
        ]);
      }
      await conn.query(
        "UPDATE bulletin_entries SET status='validated',student_id=?,validated_at=NOW() WHERE id=?",
        [studentId, entry.id]
      );
      await conn.query(
        'INSERT INTO audit_logs(user_id,action,entity,entity_id,details) VALUES(?,?,?,?,?)',
        [
          userId,
          'publish',
          'bulletin_entries',
          entry.id,
          JSON.stringify({ importId: entry.import_id, studentId, grades: usable.length }),
        ]
      );
      await conn.commit();
      // « Mes documents » : le bulletin importé (pages de cet étudiant uniquement) devient consultable.
      await this.createStudentDocument(entry, studentId).catch((e) =>
        console.error('Document étudiant non créé :', e?.message || e)
      );
      return {
        grades: usable.length,
        extras: extras.length,
        skippedLines: lines.length - usable.length,
      };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  /**
   * Extrait du PDF importé les seules pages de cet étudiant et les range dans « Mes documents ».
   * Le fichier est nommé releve-entry-<id>.pdf : republier le même bulletin le remplace sans doublon.
   */
  static async createStudentDocument(entry: any, studentId: number) {
    const [[imp]]: any = await pool.query(
      'SELECT stored_file_name FROM bulletin_imports WHERE id=?',
      [entry.import_id]
    );
    if (!imp?.stored_file_name) return null;
    const uploadDir = path.resolve(process.cwd(), 'server/uploads');
    const source = path.join(uploadDir, imp.stored_file_name);
    if (!fs.existsSync(source)) return null;

    const { PDFDocument } = require('pdf-lib');
    const original = await PDFDocument.load(fs.readFileSync(source), { ignoreEncryption: true });
    const total = original.getPageCount();
    const first = Math.max(1, Number(entry.page_start) || 1);
    const last = Math.min(total, Number(entry.page_end) || first);
    if (first > total) return null;
    const out = await PDFDocument.create();
    const indexes = Array.from({ length: last - first + 1 }, (_, i) => first - 1 + i);
    const pages = await out.copyPages(original, indexes);
    pages.forEach((p: any) => out.addPage(p));
    const fileName = `releve-entry-${entry.id}.pdf`;
    fs.writeFileSync(path.join(uploadDir, fileName), await out.save());

    const url = `/uploads/${fileName}`;
    const title =
      `Bulletin de notes ${[entry.semester, entry.academic_year].filter(Boolean).join(' · ')}`.trim();
    const [[existing]]: any = await pool.query(
      'SELECT id FROM student_documents WHERE student_id=? AND file_url=? LIMIT 1',
      [studentId, url]
    );
    if (existing) {
      await pool.query('UPDATE student_documents SET title=?,status=? WHERE id=?', [
        title,
        'validated',
        existing.id,
      ]);
      return existing.id;
    }
    const [r]: any = await pool.query(
      "INSERT INTO student_documents(student_id,title,document_type,file_url,status,import_id) VALUES(?,?,'Bulletin importé',?,'validated',?)",
      [studentId, title, url, entry.import_id]
    );
    return r.insertId;
  }

  /** Crée les documents des bulletins déjà publiés avant cette mise à jour (appelé à l'ouverture de « Mes documents »). */
  static async syncStudentDocuments(studentId: number) {
    const [entries]: any = await pool.query(
      "SELECT * FROM bulletin_entries WHERE student_id=? AND status='validated'",
      [studentId]
    );
    for (const entry of entries) {
      const [[has]]: any = await pool.query(
        'SELECT id FROM student_documents WHERE student_id=? AND file_url=? LIMIT 1',
        [studentId, `/uploads/releve-entry-${entry.id}.pdf`]
      );
      if (has) continue;
      // Bulletin que l'étudiant a supprimé de « Mes documents » : on ne le recrée pas.
      const [removed]: any = await pool
        .query(
          'SELECT id FROM student_document_removed WHERE student_id=? AND file_url=? LIMIT 1',
          [studentId, `/uploads/releve-entry-${entry.id}.pdf`]
        )
        .catch(() => [[]]);
      if (removed.length) continue;
      await this.createStudentDocument(entry, studentId).catch(() => undefined);
    }
  }

  /**
   * Validation admin :
   *  - étudiant avec compte actif → notes publiées dans son espace ;
   *  - étudiant sans compte → bulletin conservé en base (« stored ») et publié automatiquement à la création du compte.
   */
  static async validate(importId: number, userId: number | null, entryIds?: number[]) {
    const params: any[] = [importId];
    let filter = "status IN ('matched','waiting')";
    if (entryIds?.length) {
      filter += ' AND id IN (?)';
      params.push(entryIds);
    }
    const [entries]: any = await pool.query(
      `SELECT * FROM bulletin_entries WHERE import_id=? AND ${filter}`,
      params
    );

    let validated = 0,
      stored = 0,
      gradesPublished = 0,
      linesSkipped = 0;
    const skipped: string[] = [];

    for (const entry of entries) {
      const who = entry.matricule || entry.student_name || '#' + entry.id;
      try {
        const student = entry.matricule ? await findActiveStudent(entry.matricule) : null;
        if (student) {
          const r = await this.publish(entry, student.id, userId);
          validated++;
          gradesPublished += r.grades;
          linesSkipped += r.skippedLines;
        } else {
          const [lines]: any = await pool.query(
            'SELECT course_id FROM bulletin_entry_lines WHERE entry_id=?',
            [entry.id]
          );
          const [[ex]]: any = await pool.query(
            'SELECT COUNT(*) AS n FROM bulletin_entry_extras WHERE entry_id=?',
            [entry.id]
          );
          // Les notes lues dans le PDF sont conservées même si leur matière n'est pas encore dans le
          // catalogue (matières provisoires « Matière N ») : le cours est associé ou créé à la
          // publication, quand le compte de l'étudiant devient actif.
          if (!lines.length && !ex.n && !entry.study_year && !entry.program_name)
            throw new Error(
              'rien à enregistrer : aucune note, aucun parcours ni aucune activité n’a été lu dans le PDF pour ce matricule'
            );
          await pool.query(
            "UPDATE bulletin_entries SET status='stored',student_id=NULL,validated_at=NOW() WHERE id=?",
            [entry.id]
          );
          stored++;
        }
      } catch (e: any) {
        skipped.push(`${who} : ${e.message}`);
      }
    }
    return { validated, stored, gradesPublished, linesSkipped, skipped };
  }

  /**
   * À appeler quand un compte étudiant devient actif (création automatique, validation admin, connexion).
   * Publie les bulletins déjà validés et conservés en base, et rattache ceux encore en attente de validation.
   */
  static async attachStudent(matricule: string, studentId: number, userId: number | null = null) {
    const m = normalizeMatricule(matricule);
    if (!m) return { published: 0, pending: 0 };
    await pool.query(
      'UPDATE student_registry SET student_id=? WHERE matricule=? AND student_id IS NULL',
      [studentId, m]
    );

    const [stored]: any = await pool.query(
      "SELECT * FROM bulletin_entries WHERE matricule=? AND status='stored' ORDER BY id",
      [m]
    );
    let published = 0;
    for (const entry of stored) {
      try {
        await this.publish(entry, studentId, userId);
        published++;
      } catch (e) {
        console.error('Publication différée impossible', entry.id, e);
      }
    }
    const [res]: any = await pool.query(
      "UPDATE bulletin_entries SET status='matched',student_id=? WHERE matricule=? AND status='waiting'",
      [studentId, m]
    );
    return { published, pending: res.affectedRows || 0 };
  }

  static async remove(importId: number) {
    const [[imp]]: any = await pool.query(
      'SELECT stored_file_name FROM bulletin_imports WHERE id=?',
      [importId]
    );
    if (!imp) return false;
    await pool.query('DELETE FROM bulletin_imports WHERE id=?', [importId]);
    const target = path.resolve(
      process.cwd(),
      'server/uploads',
      path.basename(imp.stored_file_name)
    );
    if (fs.existsSync(target)) fs.unlinkSync(target);
    return true;
  }
}
