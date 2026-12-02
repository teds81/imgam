import { useMemo, useState } from 'react';
import { FileText, Loader2, Sparkles, Upload } from 'lucide-react';
import { api } from '../lib/api';

type Field = [string, string];
type Extracted = {
  text: string;
  tables: string[][][];
  scanned: boolean;
  pagesOcr: number;
  warning: string | null;
};
const resourceNames: Record<string, string> = {
  student_registry: 'Matricules autorisés',
  students: 'Étudiants',
  programs: 'Formations',
  courses: 'Cours',
  enrollments: 'Inscriptions',
  grades: 'Notes et résultats',
  attendance: 'Présences',
  timetable: 'Emploi du temps des cours',
  academic_calendar: 'Calendrier académique',
  exam_schedule: 'Emploi des examens',
  news: 'Actualités',
  events: 'Événements',
  partners: 'Partenaires',
  student_life: 'Vie étudiante',
  resources: 'Ressources',
  pages: 'Pages du site',
  notifications: 'Notifications',
  academic_years: 'Années académiques',
  course_assignments: 'Affectations de cours',
};

const clean = (value: unknown) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const aliases: Record<string, string[]> = {
  title: ['titre', 'intitule', 'nom', 'objet', 'matiere', 'cours', 'evenement'],
  full_name: ['nom', 'nom complet', 'nom et prenoms', 'nom prenoms', 'etudiant', 'nom etudiant'],
  matricule: ['matricule', 'numero matricule', 'n matricule'],
  email: ['email', 'courriel', 'adresse email'],
  phone: ['telephone', 'tel', 'contact'],
  level: ['niveau', 'classe', 'annee etude'],
  score: ['note', 'note sur 20', 'score', 'resultat'],
  coefficient: ['coefficient', 'coef'],
  term: ['periode', 'semestre', 'session'],
  student_id: ['etudiant', 'nom etudiant', 'matricule', 'numero matricule'],
  comment: ['appreciation', 'commentaire', 'observation'],
  academic_year: ['annee academique', 'annee universitaire', 'annee scolaire'],
  name: ['nom', 'nom du partenaire'],
  code: ['code', 'code cours', 'code matiere'],
  description: ['description', 'descriptif', 'details', 'resume', 'presentation'],
  summary: ['resume', 'chapeau', 'accroche'],
  body: ['contenu', 'texte', 'article', 'message', 'details'],
  content: ['contenu', 'texte', 'article', 'description'],
  category: ['categorie', 'rubrique', 'type'],
  status: ['statut', 'publication'],
  event_date: ['date', 'date evenement', 'date de l evenement'],
  exam_date: ['date', 'date examen', 'date de l examen', 'jour'],
  starts_on: ['date debut', 'date de debut'],
  ends_on: ['date fin', 'date de fin'],
  start_time: ['heure debut', 'heure de debut', 'debut examen'],
  end_time: ['heure fin', 'heure de fin'],
  room: ['salle', 'salle de cours', 'local', 'lieu'],
  location: ['lieu', 'adresse', 'salle'],
  teacher: ['enseignant', 'professeur', 'intervenant'],
  semester: ['niveau', 'semestre', 'classe', 'annee etude'],
  exam_type: ['type examen', 'type d examen', 'session', 'epreuve'],
  day_of_week: ['jour', 'jour semaine', 'jour de la semaine'],
  program_id: ['formation', 'filiere', 'programme'],
  course_id: ['cours', 'matiere', 'intitule cours', 'intitule du cours'],
  academic_year_id: ['annee academique'],
  degree: ['diplome', 'grade'],
  duration: ['duree'],
  image_url: ['image', 'photo', 'url image'],
  file_url: ['fichier', 'document', 'url fichier', 'lien'],
  resource_type: ['type ressource', 'format'],
  visibility: ['visibilite'],
  partner_type: ['type partenariat'],
  website: ['site web', 'site internet', 'url'],
  sort_order: ['ordre', 'position'],
  section: ['rubrique', 'section'],
  page_key: ['identifiant page', 'cle page'],
  hero_image: ['image principale', 'banniere'],
  day: ['jour'],
};

function suggestedResource(text: string): string | null {
  const t = clean(text);
  const rules: [string, RegExp][] = [
    ['exam_schedule', /\b(examen|epreuve|partiel|session d examen)\b/],
    ['timetable', /\b(emploi du temps|horaire des cours|planning des cours)\b/],
    [
      'academic_calendar',
      /\b(calendrier academique|calendrier universitaire|rentree|vacances|inscription academique)\b/,
    ],
    ['events', /\b(evenement|conference|ceremonie|reunion|atelier)\b/],
    ['courses', /\b(cours|matiere|syllabus|unite d enseignement)\b/],
    ['programs', /\b(formation|filiere|diplome|programme d etudes)\b/],
    ['news', /\b(actualite|communique|article|annonce)\b/],
    ['resources', /\b(ressource|support de cours|document pedagogique)\b/],
    ['student_life', /\b(vie etudiante|sport|club|association)\b/],
  ];
  return rules.find(([, pattern]) => pattern.test(t))?.[0] || null;
}

function canonicalValue(key: string, value: string, refs: Record<string, [string, string][]>) {
  const raw = value.trim();
  if (key === 'program_id' || key === 'course_id' || key === 'student_id') {
    const options = refs[key] || [];
    const n = clean(raw);
    const matches = options.filter(
      ([, label]) => clean(label) === n || (n.length > 2 && clean(label).includes(n))
    );
    return matches.length === 1 ? matches[0][0] : '';
  }
  if (key === 'day_of_week') {
    const n = clean(raw);
    const days: [string, string][] = [
      ['1', 'lundi'],
      ['2', 'mardi'],
      ['3', 'mercredi'],
      ['4', 'jeudi'],
      ['5', 'vendredi'],
      ['6', 'samedi'],
      ['7', 'dimanche'],
    ];
    return (
      days.find(([, day]) => n === day || (n.length > 2 && day.startsWith(n)))?.[0] ||
      (/^[1-7]$/.test(raw) ? raw : '')
    );
  }
  if (['starts_on', 'ends_on', 'event_date', 'exam_date', 'attendance_date'].includes(key)) {
    const date = raw.match(/(20\d{2})[./-](\d{1,2})[./-](\d{1,2})/);
    const fr = raw.match(/(\d{1,2})[./-](\d{1,2})[./-](20\d{2})/);
    if (date) return `${date[1]}-${date[2].padStart(2, '0')}-${date[3].padStart(2, '0')}`;
    if (fr) return `${fr[3]}-${fr[2].padStart(2, '0')}-${fr[1].padStart(2, '0')}`;
    return '';
  }
  if (['start_time', 'end_time'].includes(key)) {
    const time = raw.match(/\b([01]?\d|2[0-3])[:h]([0-5]\d)\b/i);
    return time ? `${time[1].padStart(2, '0')}:${time[2]}` : '';
  }
  if (key === 'is_current')
    return /^(1|oui|yes|vrai|true|en cours|actuelle)$/i.test(raw)
      ? '1'
      : /^(0|non|no|faux|false)$/i.test(raw)
        ? '0'
        : '';
  if (key === 'section') {
    const n = clean(raw);
    if (n.startsWith('sport')) return 'sport';
    if (n.startsWith('musique')) return 'musique';
    if (n.startsWith('ceremon') || n.startsWith('sortie')) return 'ceremonie';
    if (n.startsWith('galerie')) return 'galerie';
    return '';
  }
  if (key === 'visibility') {
    const n = clean(raw);
    if (n === 'tous' || n === 'tout le monde' || n === 'public') return 'all';
    if (n.startsWith('etudiant')) return 'students';
    if (n.startsWith('personnel') || n.startsWith('equipe')) return 'staff';
  }
  if (['score', 'coefficient', 'sort_order'].includes(key)) {
    const number = raw.match(/-?\d+(?:[.,]\d+)?/);
    return number ? number[0].replace(',', '.') : '';
  }
  if (key === 'status') {
    const n = clean(raw);
    const status: Record<string, string> = {
      publie: 'published',
      publiee: 'published',
      publication: 'published',
      brouillon: 'draft',
      actif: 'active',
      active: 'active',
      inactif: 'inactive',
      attente: 'pending',
      'en attente': 'pending',
      present: 'present',
      absent: 'absent',
      retard: 'late',
      justifie: 'excused',
      planifie: 'planned',
      planifiee: 'planned',
      ferme: 'closed',
      cloture: 'closed',
      nouveau: 'new',
      lu: 'read',
      archive: 'archived',
    };
    return status[n] || raw;
  }
  return raw;
}

function mapRow(fields: Field[], values: string[], refs: Record<string, [string, string][]>) {
  const mapped: Record<string, string> = {};
  fields.forEach(([key]) => {
    if (key === 'status') return;
    const wanted = (aliases[key] || [key.replaceAll('_', ' ')]).map(clean);
    const index = values.findIndex((cell) => wanted.includes(clean(cell)));
    if (index >= 0) mapped[key] = values[index + 1] || '';
  });
  return Object.fromEntries(
    Object.entries(mapped).map(([key, value]) => [key, canonicalValue(key, value, refs)])
  );
}

function mapText(fields: Field[], text: string, refs: Record<string, [string, string][]>) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const values: Record<string, string> = {};
  const consumed = new Set<number>();
  for (const [key] of fields) {
    if (key === 'status') continue;
    const wanted = (aliases[key] || [key.replaceAll('_', ' ')]).map(clean);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^\s*([^:=|–—-]{2,50})\s*[:=|–—-]\s*(.+)\s*$/);
      if (m && wanted.includes(clean(m[1]))) {
        values[key] = m[2].trim();
        consumed.add(i);
        break;
      }
    }
  }
  const headingKey = fields.find(([key]) => ['title', 'full_name', 'name'].includes(key))?.[0];
  if (headingKey && !values[headingKey]) {
    const first = lines.find(
      (line, i) =>
        !consumed.has(i) && line.length >= 4 && line.length <= 220 && !/^page\s+\d+/i.test(line)
    );
    if (first) values[headingKey] = first;
  }
  const descriptionKey = fields.find(([key]) =>
    ['description', 'body', 'content'].includes(key)
  )?.[0];
  if (descriptionKey && !values[descriptionKey]) {
    const rest = lines.filter((_line, i) => !consumed.has(i));
    if (rest.length > 1) values[descriptionKey] = rest.join('\n').slice(0, 5000);
  }
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, canonicalValue(key, value, refs)])
  );
}

export default function ContentImportAssistant({
  resource,
  fields,
  refs,
  onApply,
}: {
  resource: string;
  fields: Field[];
  refs: Record<string, [string, string][]>;
  onApply: (values: Record<string, string>) => void;
}) {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Extracted | null>(null);
  const [tableIndex, setTableIndex] = useState(0);
  const [rowIndex, setRowIndex] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const suggestion = useMemo(() => result && suggestedResource(result.text), [result]);
  const preview = useMemo(() => {
    if (!result) return {};
    const table = result.tables[tableIndex];
    if (table?.length > 1 && table[rowIndex]) return mapRow(fields, table[0], refs);
    return mapText(fields, result.text, refs);
  }, [result, tableIndex, rowIndex, fields, refs]);

  async function parse() {
    setError('');
    if (!file && !text.trim()) {
      setError('Choisissez un PDF ou collez le texte à importer.');
      return;
    }
    setBusy(true);
    try {
      let extracted: Extracted;
      if (file) {
        if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf')
          throw new Error('Le fichier doit être un PDF.');
        const body = new FormData();
        body.append('file', file);
        extracted = await api<Extracted>('/admin/content-import/parse', { method: 'POST', body });
      } else {
        extracted = await api<Extracted>('/admin/content-import/parse', {
          method: 'POST',
          body: JSON.stringify({ text }),
        });
      }
      setResult(extracted);
      setTableIndex(0);
      setRowIndex(1);
    } catch (e: any) {
      setError(e.message || 'Analyse impossible.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-import">
      <div className="content-import-heading">
        <FileText size={19} />
        <div>
          <b>Préremplir depuis un PDF ou un texte</b>
          <small>Vérifiez les champs avant l’enregistrement.</small>
        </div>
      </div>
      {!result ? (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder={
              'Collez le texte ici, par exemple :\nTitre : Rentrée universitaire\nDate début : 2026-11-30\nDescription : ...'
            }
          />
          <label className="content-import-file">
            <Upload size={16} /> {file?.name || 'Choisir un PDF (texte, scan ou tableau)'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          {error && <p className="content-import-error">{error}</p>}
          <button type="button" className="button secondary" onClick={parse} disabled={busy}>
            {busy ? (
              <>
                <Loader2 size={16} className="spin" /> Analyse en cours…
              </>
            ) : (
              <>
                <Sparkles size={16} /> Analyser
              </>
            )}
          </button>
        </>
      ) : (
        <>
          <p className="content-import-result">
            {suggestion && suggestion !== resource
              ? `Le document ressemble à « ${resourceNames[suggestion] || suggestion} ». `
              : ''}
            Vérifiez la rubrique choisie : <b>{resourceNames[resource] || resource}</b>. L’import ne
            change pas de rubrique tout seul.
          </p>
          {result.scanned && (
            <p className="content-import-result">
              Pages scannées analysées par OCR : {result.pagesOcr}.
            </p>
          )}
          {result.warning && <p className="content-import-error">{result.warning}</p>}
          {result.tables.length > 0 && (
            <div className="content-import-table-select">
              <label>
                Tableau{' '}
                <select
                  value={tableIndex}
                  onChange={(e) => {
                    setTableIndex(Number(e.target.value));
                    setRowIndex(1);
                  }}
                >
                  {result.tables.map((_, i) => (
                    <option value={i} key={i}>
                      Tableau {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ligne à utiliser{' '}
                <select value={rowIndex} onChange={(e) => setRowIndex(Number(e.target.value))}>
                  {(result.tables[tableIndex] || []).slice(1).map((row, i) => (
                    <option value={i + 1} key={i}>
                      {row.filter(Boolean).join(' · ').slice(0, 100) || `Ligne ${i + 2}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="content-import-preview">
            {fields
              .filter(([key]) => preview[key])
              .map(([key, label]) => (
                <p key={key}>
                  <b>{label} :</b>{' '}
                  {refs[key]?.find(([id]) => id === preview[key])?.[1] || preview[key]}
                </p>
              ))}
            {!Object.values(preview).some(Boolean) && (
              <p>
                Aucun champ reconnu automatiquement. Vous pouvez tout de même saisir les champs
                ci-dessous.
              </p>
            )}
          </div>
          <details>
            <summary>Texte extrait : vérifier la lecture du document</summary>
            <pre>{result.text || 'Aucun texte détecté.'}</pre>
          </details>
          {error && <p className="content-import-error">{error}</p>}
          <div className="content-import-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setResult(null);
                setError('');
              }}
            >
              Choisir un autre contenu
            </button>
            <button type="button" className="button" onClick={() => onApply(preview)}>
              Remplir les champs
            </button>
          </div>
        </>
      )}
    </section>
  );
}
