import { normalizeMatricule } from '../matricule';
export type Decision = 'admis' | 'rattrapage' | 'redoublement';

export interface ParsedLine {
  label: string;
  coefficient: number | null;
  score: number;
}

export type ExtraSection = 'parcours' | 'vie_etudiante';

export interface ParsedExtra {
  section: ExtraSection;
  category: string;
  title: string;
  details: string | null;
  academicYear: string | null;
}

export interface ParsedBulletin {
  pageStart: number;
  pageEnd: number;
  matricule: string | null;
  studentName: string | null;
  semester: string | null;
  academicYear: string | null;
  average: number | null;
  rank: number | null;
  decision: Decision | null;
  studyYear: string | null;
  programName: string | null;
  lines: ParsedLine[];
  extras: ParsedExtra[];
}

const toNumber = (value: string) => Number(value.replace(',', '.'));

const SKIP_LINE =
  /^(moyenne|total|rang|matricule|semestre|d[ée]cision|nom|pr[ée]nom|date|ann[ée]e|classe|niveau|mention|observation|[ée]tudiant|bulletin|relev[ée]|unit[ée]|ue\b|coef|note|page|cr[ée]dits?|r[ée]sultat|total)/i;

export function parseMatricule(text: string): string | null {
  const m = text.match(/MATRICULE\s*(?:N[°ºo]\s*)?[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]*)/i);
  return m ? normalizeMatricule(m[1]) || null : null;
}

/**
 * Tableau « DÉTAIL DES NOTES » : Code · Intitulé de la matière · Note /20 · Coeff. · Points
 * ex. « MAT-001 Matière 1 14,50 2 29,00 ». Points = note × coefficient sert de contrôle.
 */
const TABLE_ROW =
  /^([A-Z]{2,}[A-Z0-9]*-?\d+)\s+(.+?)\s+(\d{1,2}(?:[.,]\d{1,2})?)\s+(\d{1,2}(?:[.,]\d{1,2})?)\s+(\d{1,3}(?:[.,]\d{1,2})?)$/;

function parseTableRow(line: string): ParsedLine | null {
  const m = line.match(TABLE_ROW);
  if (!m) return null;
  const score = toNumber(m[3]);
  const coefficient = toNumber(m[4]);
  const points = toNumber(m[5]);
  if (!(score >= 0 && score <= 20) || !(coefficient > 0 && coefficient <= 20)) return null;
  if (Math.abs(score * coefficient - points) > 0.05) return null;
  // Le code est gardé dans le libellé : il sert à retrouver la matière du catalogue (MAT-001…).
  return { label: `${m[1]} ${m[2].trim()}`, coefficient, score };
}

export function parseLine(raw: string): ParsedLine | null {
  const line = raw
    .replace(/\s*\/\s*20\b/g, '')
    .replace(/[|;\t]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const row = parseTableRow(line);
  if (row) return row;
  if (line.length < 4 || SKIP_LINE.test(line)) return null;
  // « Matière » seul ou suivi d'un titre de colonne = en-tête de tableau ; « Matière 12 … » = vraie matière.
  if (
    /^mati[eè]res?\b(?!\s*\d)/i.test(line) &&
    /^mati[eè]res?\s+(coef|note|cr[ée]dit|unit|intitul|d[ée]signation|libell)/i.test(line)
  )
    return null;

  const tail = line.match(/((?:\s\d{1,3}(?:[.,]\d{1,2})?){1,4})$/);
  if (!tail) return null;

  const rawLabel = line
    .slice(0, line.length - tail[1].length)
    .replace(/[.:\-–\s]+$/, '')
    .trim();
  if (rawLabel.length < 3 || !/[A-Za-zÀ-ÿ]{3}/.test(rawLabel)) return null;

  let nums = tail[1].trim().split(' ').map(toNumber);
  // « Matière 1 12 » : le premier nombre fait partie du nom de la matière, pas du coefficient.
  let label = rawLabel;
  if (/^mati[eè]re$/i.test(rawLabel) && nums.length >= 2) {
    label = `${rawLabel} ${tail[1].trim().split(' ')[0]}`;
    nums = nums.slice(1);
  }
  let coefficient: number | null = null;
  let score: number;

  if (nums.length === 1) {
    score = nums[0];
  } else if (nums[0] <= 10 && nums[1] <= 20) {
    coefficient = nums[0];
    score = nums[1];
  } else if (nums[0] <= 20 && nums[1] <= 10) {
    score = nums[0];
    coefficient = nums[1];
  } else {
    return null;
  }

  if (!Number.isFinite(score) || score < 0 || score > 20) return null;
  return { label, coefficient, score };
}

function parseHeader(text: string) {
  // Les PDF générés depuis un tableau n'ont pas toujours de deux-points après les libellés.
  // On coupe le nom avant la prochaine colonne (matricule, formation, niveau, etc.).
  const name = text.match(
    /(?:NOM\s*(?:ET|&)\s*PR[ÉE]NOMS?|[ÉE]TUDIANT(?:E)?)\s*:?\s*(.+?)(?=\s+(?:MATRICULE|FORMATION|FILI[ÈE]RE|NIVEAU|PARCOURS|SESSION)\b|[\r\n]|$)/i
  );
  const semester = text.match(/SEMESTRE\s*:?\s*S?\s*(\d+)/i) || text.match(/\bS(\d)\b/);
  const year = text.match(/(20\d{2})\s*[-\/–]\s*(20\d{2})/);
  const average = text.match(
    /MOYENNE(?:\s+G[ÉE]N[ÉE]RALE)?(?:\s+DU\s+SEMESTRE)?\s*:?\s*(\d{1,2}(?:[.,]\d{1,2})?)/i
  );
  const rank = text.match(/RANG\s*:?\s*(\d+)/i);
  const decision = text.match(/\b(ADMIS(?:E)?|RATTRAPAGE|REDOUBL\w*|AJOURN\w*)\b/i);

  let mapped: Decision | null = null;
  if (decision) {
    const d = decision[1].toLowerCase();
    mapped = d.startsWith('admis')
      ? 'admis'
      : d.startsWith('rattr')
        ? 'rattrapage'
        : 'redoublement';
  }

  return {
    studentName: name ? name[1].replace(/\s{2,}.*$/, '').trim() : null,
    semester: semester ? `Semestre ${semester[1]}` : null,
    academicYear: year ? `${year[1]}-${year[2]}` : null,
    average: average ? toNumber(average[1]) : null,
    rank: rank ? Number(rank[1]) : null,
    decision: mapped,
  };
}

type Section = 'notes' | 'parcours' | 'vie' | 'other';

const HEAD_NOTES =
  /^(bulletin de notes|relev[ée] de notes|notes?|r[ée]sultats?(\s+acad[ée]miques?)?)\s*:?$/i;
const HEAD_PARCOURS =
  /^(parcours(\s+(acad[ée]mique|scolaire|universitaire))?|cursus|historique\s+acad[ée]mique)\s*:?$/i;
const HEAD_VIE =
  /^(vie\s+[ée]tudiante|activit[ée]s?(\s+(extra|para)-?scolaires)?|engagements?|loisirs(\s+et\s+activit[ée]s)?)\s*:?$/i;
const HEAD_OTHER =
  /^(identit[ée]|informations?\s+(personnelles?|g[ée]n[ée]rales?)|coordonn[ée]es)\s*:?$/i;

const LIFE_KEY =
  /^(sports?|musique|clubs?|associations?|loisirs?|art|arts|culture|th[ée][aâ]tre|danse|b[ée]n[ée]volat|activit[ée]s?)\s*:\s*(.+)$/i;

export const LIFE_CATEGORIES = [
  'sport',
  'musique',
  'art',
  'club',
  'association',
  'loisir',
  'benevolat',
  'autre',
];

function lifeCategory(key: string): string {
  const k = key
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (k.startsWith('sport')) return 'sport';
  if (k.startsWith('musique')) return 'musique';
  if (k.startsWith('club')) return 'club';
  if (k.startsWith('association')) return 'association';
  if (k.startsWith('loisir')) return 'loisir';
  if (['art', 'arts', 'culture', 'theatre', 'danse'].includes(k)) return 'art';
  if (k.startsWith('benevolat')) return 'benevolat';
  return 'autre';
}

const yearOf = (text: string) => {
  const m = text.match(/(20\d{2})\s*[-\/–]\s*(20\d{2})/);
  return m ? `${m[1]}-${m[2]}` : null;
};

function detectSection(line: string): Section | null {
  const t = line.trim();
  if (/^d[ée]tails?\s+(des\s+)?notes\b/i.test(t)) return 'notes';
  if (!t || t.length > 40) return null;
  if (HEAD_PARCOURS.test(t)) return 'parcours';
  if (HEAD_VIE.test(t)) return 'vie';
  if (HEAD_OTHER.test(t)) return 'other';
  if (HEAD_NOTES.test(t)) return 'notes';
  return null;
}

function pushExtra(list: ParsedExtra[], extra: ParsedExtra) {
  const key = `${extra.section}|${extra.category}|${extra.title.toLowerCase()}`;
  if (!list.some((e) => `${e.section}|${e.category}|${e.title.toLowerCase()}` === key))
    list.push(extra);
}

function parseLifeLine(raw: string): ParsedExtra[] {
  const line = raw.trim();
  const m = line.match(LIFE_KEY);
  if (m) {
    return m[2]
      .split(/[,;\/]|\set\s/i)
      .map((x) => x.trim())
      .filter((x) => x.length > 1)
      .map((title) => ({
        section: 'vie_etudiante' as const,
        category: lifeCategory(m[1]),
        title: title.slice(0, 200),
        details: null,
        academicYear: null,
      }));
  }
  return [];
}

function parseParcoursLine(raw: string): ParsedExtra | null {
  let line = raw.replace(/^[\-•*·–]+\s*/, '').trim();
  if (line.length < 3) return null;
  // « 2024-2025 : L1 Gestion - Admis » : l'année sert à classer l'étape, le reste est le libellé.
  const academicYear = yearOf(line);
  const lead = line.match(/^20\d{2}\s*[-\/–]\s*20\d{2}\s*(?::|[-–])?\s*(.+)$/);
  if (lead) line = lead[1].trim();
  const split = line.match(/^(.+?)\s*(?::|\s[-–]\s)\s*(.+)$/);
  return {
    section: 'parcours',
    category: 'etude',
    title: (split ? split[1] : line).slice(0, 200),
    details: split ? split[2].slice(0, 480) : null,
    academicYear,
  };
}

function parseStudyFields(text: string) {
  const year = text.match(
    /(?:ANN[ÉE]E\s+D['’ ]?[ÉE]TUDES?|NIVEAU(?:\s+D['’ ]?[ÉE]TUDES?)?)\s*:?\s*(.+?)(?=\s+(?:FORMATION|FILI[ÈE]RE|PARCOURS|SESSION|MATRICULE)\b|[\r\n]|$)/i
  );
  const program = text.match(
    /(?:FILI[ÈE]RE|FORMATION)\s*:?\s*(.+?)(?=\s+(?:NIVEAU|ANN[ÉE]E|PARCOURS|SESSION|MATRICULE)\b|[\r\n]|$)/i
  );
  const clean = (v: string) =>
    v
      .trim()
      .replace(/[•·]+$/, '')
      .slice(0, 150);
  return {
    studyYear: year ? clean(year[1]) : null,
    programName: program ? clean(program[1]) : null,
  };
}

/** Regroupe les pages par matricule : un bulletin peut couvrir plusieurs pages. */
export function parseBulletinPages(pages: string[]): ParsedBulletin[] {
  const bulletins: ParsedBulletin[] = [];
  let current: ParsedBulletin | null = null;

  pages.forEach((pageText, index) => {
    const text = String(pageText || '');
    if (!text.trim()) return;
    const matricule = parseMatricule(text);

    const sameStudent =
      current && (!matricule || !current.matricule || current.matricule === matricule);
    if (!current || !sameStudent) {
      current = {
        pageStart: index + 1,
        pageEnd: index + 1,
        matricule: null,
        studentName: null,
        semester: null,
        academicYear: null,
        average: null,
        rank: null,
        decision: null,
        studyYear: null,
        programName: null,
        lines: [],
        extras: [],
      };
      bulletins.push(current);
    }

    const header = parseHeader(text);
    current.pageEnd = index + 1;
    current.matricule = current.matricule || matricule;
    current.studentName = current.studentName || header.studentName;
    current.semester = current.semester || header.semester;
    current.academicYear = current.academicYear || header.academicYear;
    current.average = current.average ?? header.average;
    current.rank = current.rank ?? header.rank;
    current.decision = current.decision || header.decision;
    const study = parseStudyFields(text);
    current.studyYear = current.studyYear || study.studyYear;
    current.programName = current.programName || study.programName;

    let section: Section = 'notes';
    // Certains PDF restituent plusieurs lignes du tableau à la suite : on sépare à chaque code (MAT-001…).
    const rows = text
      .split(/\r?\n/)
      .flatMap((l) => l.split(/(?<=\s)(?=[A-Z]{2,}[A-Z0-9]*-?\d{2,}\s)/));
    for (const raw of rows) {
      const line = raw.trim();
      if (!line) continue;

      const heading = detectSection(line);
      if (heading) {
        section = heading;
        continue;
      }

      // Activités (sport, musique…) reconnues partout, même hors de la section « Vie étudiante ».
      const life = parseLifeLine(line);
      if (life.length) {
        life.forEach((e) =>
          pushExtra(current!.extras, { ...e, academicYear: current!.academicYear })
        );
        continue;
      }

      if (section === 'parcours') {
        const item = parseParcoursLine(line);
        if (item && !/^(ann[ée]e d|niveau|fili[èe]re|formation)/i.test(item.title))
          pushExtra(current.extras, item);
      } else if (section === 'vie') {
        if (line.length > 2 && !/^(matricule|nom|semestre)/i.test(line)) {
          pushExtra(current.extras, {
            section: 'vie_etudiante',
            category: 'autre',
            title: line.replace(/^[\-•*·–]+\s*/, '').slice(0, 200),
            details: null,
            academicYear: current.academicYear,
          });
        }
      } else if (section === 'notes') {
        const parsed = parseLine(line);
        if (parsed) current.lines.push(parsed);
      }
    }
  });

  // L'année figure souvent seulement sur la première page : on la propage aux bulletins sans année.
  const sharedYear = bulletins.find((b) => b.academicYear)?.academicYear || null;
  const sharedSemester = bulletins.find((b) => b.semester)?.semester || null;
  for (const b of bulletins) {
    b.academicYear = b.academicYear || sharedYear;
    b.semester = b.semester || sharedSemester;
    b.extras.forEach((e) => {
      if (e.section === 'vie_etudiante') e.academicYear = e.academicYear || b.academicYear;
    });
  }

  return bulletins.filter((b) => b.matricule || b.lines.length || b.extras.length);
}
