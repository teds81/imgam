import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  FileText,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';

type Line = {
  id: number;
  entry_id: number;
  label: string;
  course_id: number | null;
  coefficient: number | string | null;
  score: number | string;
};
type Extra = {
  id: number;
  entry_id: number;
  section: 'parcours' | 'vie_etudiante';
  category: string;
  title: string;
  details: string | null;
  academic_year: string | null;
};
type Entry = {
  id: number;
  page_start: number;
  page_end: number;
  matricule: string | null;
  student_id: number | null;
  student_name: string | null;
  semester: string | null;
  academic_year: string | null;
  average_score: number | string | null;
  rank_position: number | null;
  decision: string | null;
  study_year: string | null;
  program_name: string | null;
  extras: Extra[];
  status: 'matched' | 'waiting' | 'stored' | 'unmatched' | 'validated' | 'skipped';
  lines: Line[];
};
type ImportRow = {
  id: number;
  original_file_name: string;
  status: string;
  total_students: number;
  total_grades: number;
  error_log: string | null;
  created_at: string;
  imported_by_name: string | null;
  validated_students: number;
  stored_students: number;
  pending_students: number;
  unmatched_students: number;
};
type Detail = { import: ImportRow; entries: Entry[]; errors: any[] };

const LIFE: [string, string][] = [
  ['sport', 'Sport'],
  ['musique', 'Musique'],
  ['art', 'Art & culture'],
  ['club', 'Club'],
  ['association', 'Association'],
  ['loisir', 'Loisir'],
  ['benevolat', 'Bénévolat'],
  ['autre', 'Autre'],
];
const ENTRY_LABEL: Record<string, string> = {
  matched: 'Compte actif · prêt à publier',
  waiting: 'Sans compte · à valider',
  stored: 'Enregistré · en attente du compte',
  unmatched: 'Matricule manquant',
  validated: 'Publié',
  skipped: 'Ignoré',
};

function importState(r: ImportRow): [string, string] {
  const done = Number(r.validated_students || 0) + Number(r.stored_students || 0);
  if (r.status === 'failed') return ['Échec', 'bad'];
  if (r.status === 'processing' || r.status === 'uploaded') return ['Analyse…', 'wait'];
  if (Number(r.pending_students) > 0) return ['À vérifier', 'warn'];
  if (done > 0 && Number(r.unmatched_students) === 0) return ['Validé', 'ok'];
  if (done > 0) return ['Validé en partie', 'warn'];
  return ['À corriger', 'warn'];
}

const fmtDate = (v: string) =>
  new Date(v).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export default function BulletinImport({ isAdmin }: { isAdmin: boolean }) {
  const [imports, setImports] = useState<ImportRow[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const say = (text: string, kind: 'ok' | 'error' = 'ok') => setNotice({ kind, text });

  async function loadList() {
    try {
      setImports(await api<ImportRow[]>('/admin/bulletins'));
    } catch (e: any) {
      say(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }
  async function loadDetail(id: number) {
    try {
      setDetail(await api<Detail>(`/admin/bulletins/${id}`));
      setFilter('all');
      setQuery('');
      setOpen(null);
    } catch (e: any) {
      say(e.message, 'error');
    }
  }

  useEffect(() => {
    loadList();
    api<any[]>('/admin/courses')
      .then(setCourses)
      .catch(() => undefined);
  }, []);

  async function upload(file?: File | null) {
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      say('Choisissez un fichier PDF.', 'error');
      return;
    }
    const body = new FormData();
    body.append('pdf', file);
    setBusy(true);
    setNotice(null);
    try {
      const r = await api<{
        id: number;
        students: number;
        matched: number;
        waiting: number;
        grades: number;
        extras: number;
      }>('/admin/bulletins/import', { method: 'POST', body });
      say(
        `${r.students} bulletin(s) détecté(s) : ${r.matched} avec un compte étudiant, ${r.waiting} sans compte (conservés pour leur future inscription), ${r.grades} note(s) et ${r.extras} élément(s) de parcours / vie étudiante extraits. Vérifiez avant de valider.`
      );
      await loadList();
      await loadDetail(r.id);
    } catch (e: any) {
      say(e.message, 'error');
      await loadList();
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function patchEntry(entry: Entry, patch: Record<string, any>) {
    try {
      const updated = await api<any>(`/admin/bulletins/entries/${entry.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setDetail(
        (d) =>
          d && {
            ...d,
            entries: d.entries.map((x) => (x.id === entry.id ? { ...x, ...updated } : x)),
          }
      );
    } catch (e: any) {
      say(e.message, 'error');
      if (detail) loadDetail(detail.import.id);
    }
  }
  async function patchLine(entryId: number, line: Line, patch: Record<string, any>) {
    try {
      await api(`/admin/bulletins/lines/${line.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setDetail(
        (d) =>
          d && {
            ...d,
            entries: d.entries.map((x) =>
              x.id === entryId
                ? { ...x, lines: x.lines.map((l) => (l.id === line.id ? { ...l, ...patch } : l)) }
                : x
            ),
          }
      );
    } catch (e: any) {
      say(e.message, 'error');
      if (detail) loadDetail(detail.import.id);
    }
  }
  async function removeLine(entryId: number, line: Line) {
    try {
      await api(`/admin/bulletins/lines/${line.id}`, { method: 'DELETE' });
      setDetail(
        (d) =>
          d && {
            ...d,
            entries: d.entries.map((x) =>
              x.id === entryId ? { ...x, lines: x.lines.filter((l) => l.id !== line.id) } : x
            ),
          }
      );
    } catch (e: any) {
      say(e.message, 'error');
    }
  }

  async function patchExtra(entryId: number, x: Extra, patch: Record<string, any>) {
    try {
      await api(`/admin/bulletins/extras/${x.id}`, { method: 'PUT', body: JSON.stringify(patch) });
      setDetail(
        (d) =>
          d && {
            ...d,
            entries: d.entries.map((e) =>
              e.id === entryId
                ? { ...e, extras: e.extras.map((y) => (y.id === x.id ? { ...y, ...patch } : y)) }
                : e
            ),
          }
      );
    } catch (e: any) {
      say(e.message, 'error');
      if (detail) loadDetail(detail.import.id);
    }
  }
  async function removeExtra(entryId: number, x: Extra) {
    try {
      await api(`/admin/bulletins/extras/${x.id}`, { method: 'DELETE' });
      setDetail(
        (d) =>
          d && {
            ...d,
            entries: d.entries.map((e) =>
              e.id === entryId ? { ...e, extras: e.extras.filter((y) => y.id !== x.id) } : e
            ),
          }
      );
    } catch (e: any) {
      say(e.message, 'error');
    }
  }
  async function addExtra(entry: Entry, section: Extra['section']) {
    const title = prompt(
      section === 'parcours'
        ? 'Étape du parcours (ex. 2024-2025 : L1 Gestion)'
        : 'Activité (ex. Football)'
    );
    if (!title?.trim()) return;
    try {
      const row = await api<Extra>(`/admin/bulletins/entries/${entry.id}/extras`, {
        method: 'POST',
        body: JSON.stringify({
          section,
          category: section === 'parcours' ? 'etude' : 'autre',
          title,
        }),
      });
      setDetail(
        (d) =>
          d && {
            ...d,
            entries: d.entries.map((e) =>
              e.id === entry.id ? { ...e, extras: [...e.extras, row] } : e
            ),
          }
      );
    } catch (e: any) {
      say(e.message, 'error');
    }
  }

  async function publish() {
    if (!detail) return;
    const withAccount = detail.entries.filter((e) => e.status === 'matched').length;
    const noAccount = detail.entries.filter((e) => e.status === 'waiting').length;
    if (!withAccount && !noAccount) return;
    if (
      !confirm(
        `Valider ${withAccount + noAccount} bulletin(s) ?\n\n• ${withAccount} publié(s) tout de suite dans l’espace des étudiants qui ont un compte (ils sont notifiés).\n• ${noAccount} conservé(s) en base pour les étudiants sans compte : ils apparaîtront automatiquement à la création de leur compte.`
      )
    )
      return;
    setBusy(true);
    try {
      const r = await api<{
        validated: number;
        stored: number;
        gradesPublished: number;
        linesSkipped: number;
        skipped: string[];
      }>(`/admin/bulletins/${detail.import.id}/validate`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      let text = `${r.validated} bulletin(s) publié(s) (${r.gradesPublished} note(s)) et ${r.stored} conservé(s) pour des étudiants sans compte.`;
      if (r.linesSkipped)
        text += ` ${r.linesSkipped} ligne(s) sans cours associé ont été ignorées.`;
      if (r.skipped.length) text += ` Non traités : ${r.skipped.join(' ; ')}`;
      say(text, r.skipped.length ? 'error' : 'ok');
      await loadDetail(detail.import.id);
      loadList();
    } catch (e: any) {
      say(e.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function removeImport(id: number) {
    if (
      !confirm('Supprimer cet import et son fichier PDF ? Les notes déjà publiées sont conservées.')
    )
      return;
    try {
      await api(`/admin/bulletins/${id}`, { method: 'DELETE' });
      setDetail(null);
      say('Import supprimé.');
      loadList();
    } catch (e: any) {
      say(e.message, 'error');
    }
  }

  const totals = useMemo(
    () => ({
      imports: imports.length,
      pending: imports.reduce((n, r) => n + Number(r.pending_students || 0), 0),
      stored: imports.reduce((n, r) => n + Number(r.stored_students || 0), 0),
      validated: imports.reduce((n, r) => n + Number(r.validated_students || 0), 0),
    }),
    [imports]
  );

  const entries = useMemo(
    () =>
      (detail?.entries || []).filter(
        (e) =>
          (filter === 'all' ||
            e.status === filter ||
            (filter === 'nocount' && (e.status === 'waiting' || e.status === 'stored'))) &&
          `${e.matricule} ${e.student_name}`.toLowerCase().includes(query.toLowerCase())
      ),
    [detail, filter, query]
  );

  const noticeEl = notice && (
    <p
      className={notice.kind === 'error' ? 'bulletin-alert' : 'notice'}
      onClick={() => setNotice(null)}
    >
      {notice.text}　×
    </p>
  );

  /* ---------- Vue détail ---------- */
  if (detail) {
    const d = detail;
    const count = (...st: string[]) => d.entries.filter((e) => st.includes(e.status)).length;
    const ready = count('matched', 'waiting');
    const [stateLabel, stateKind] = importState({
      ...d.import,
      pending_students: ready,
      validated_students: count('validated'),
      stored_students: count('stored'),
      unmatched_students: count('unmatched'),
    });
    return (
      <div className="bulletin">
        <button
          className="text-button bulletin-back"
          onClick={() => {
            setDetail(null);
            loadList();
          }}
        >
          <ArrowLeft size={15} /> Retour aux imports
        </button>
        <div className="bulletin-head">
          <div>
            <p className="eyebrow">IMPORT DE BULLETINS</p>
            <h2>
              <FileText size={22} /> {d.import.original_file_name}
            </h2>
            <small>
              Importé le {fmtDate(d.import.created_at)}
              {d.import.imported_by_name ? ` par ${d.import.imported_by_name}` : ''}
            </small>
          </div>
          <div className="bulletin-head-actions">
            <span className={`badge ${stateKind}`}>{stateLabel}</span>
            {isAdmin && (
              <button className="button secondary" onClick={() => removeImport(d.import.id)}>
                <Trash2 size={15} /> Supprimer
              </button>
            )}
            <button className="button" disabled={!ready || busy} onClick={publish}>
              {busy ? <Loader2 className="spin" size={15} /> : <CheckCircle2 size={15} />} Valider{' '}
              {ready || ''} bulletin{ready > 1 ? 's' : ''}
            </button>
          </div>
        </div>
        {noticeEl}
        {d.import.error_log && <p className="bulletin-alert">{d.import.error_log}</p>}
        <div className="bulletin-stats">
          <div>
            <span>Bulletins détectés</span>
            <b>{d.entries.length}</b>
          </div>
          <div>
            <span>Avec compte étudiant</span>
            <b>{count('matched', 'validated')}</b>
          </div>
          <div>
            <span>Sans compte (conservés)</span>
            <b>{count('waiting', 'stored')}</b>
          </div>
          <div>
            <span>Matricule manquant</span>
            <b>{count('unmatched')}</b>
          </div>
        </div>
        <div className="admin-toolbar">
          <div className="searchbox">
            <Search />
            <input
              placeholder="Rechercher un matricule ou un nom…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="bulletin-filters">
            {[
              ['all', 'Tous'],
              ['matched', 'Avec compte'],
              ['nocount', 'Sans compte'],
              ['unmatched', 'À corriger'],
              ['validated', 'Publiés'],
              ['skipped', 'Ignorés'],
            ].map(([k, l]) => (
              <button
                key={k}
                className={filter === k ? 'chip on' : 'chip'}
                onClick={() => setFilter(k)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {!entries.length && <p className="empty">Aucun bulletin dans cette vue.</p>}
        {entries.map((e) => {
          const locked = e.status === 'validated' || e.status === 'stored';
          const isOpen = open === e.id || e.status === 'unmatched';
          const noCourse = e.lines.filter((l) => !l.course_id).length;
          return (
            <article key={e.id} className={`bulletin-card ${e.status}`}>
              <header onClick={() => setOpen(open === e.id ? null : e.id)}>
                <div>
                  <b>{e.student_name || 'Étudiant non identifié'}</b>
                  <small>
                    {e.matricule || 'Matricule manquant'} · pages {e.page_start}
                    {e.page_end !== e.page_start ? `–${e.page_end}` : ''} · {e.lines.length} note(s)
                    · {e.extras.filter((x) => x.section === 'parcours').length} parcours ·{' '}
                    {e.extras.filter((x) => x.section === 'vie_etudiante').length} activité(s)
                  </small>
                </div>
                <div className="bulletin-card-right">
                  {noCourse > 0 && !locked && (
                    <span
                      className="badge warn"
                      title="Lignes sans cours associé : elles ne seront pas publiées"
                    >
                      <AlertTriangle size={12} /> {noCourse} sans cours
                    </span>
                  )}
                  <span className={`badge ${e.status}`}>{ENTRY_LABEL[e.status]}</span>
                </div>
              </header>
              {isOpen && (
                <div className="bulletin-body">
                  <div className="bulletin-fields">
                    <label>
                      Matricule
                      <input
                        disabled={locked}
                        defaultValue={e.matricule || ''}
                        onBlur={(ev) =>
                          ev.target.value.trim().toUpperCase() !== (e.matricule || '') &&
                          patchEntry(e, { matricule: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Semestre
                      <input
                        disabled={locked}
                        defaultValue={e.semester || ''}
                        onBlur={(ev) =>
                          ev.target.value !== (e.semester || '') &&
                          patchEntry(e, { semester: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Année académique
                      <input
                        disabled={locked}
                        defaultValue={e.academic_year || ''}
                        onBlur={(ev) =>
                          ev.target.value !== (e.academic_year || '') &&
                          patchEntry(e, { academic_year: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Moyenne /20
                      <input
                        disabled={locked}
                        type="number"
                        step="0.01"
                        min="0"
                        max="20"
                        defaultValue={e.average_score ?? ''}
                        onBlur={(ev) =>
                          String(ev.target.value) !== String(e.average_score ?? '') &&
                          patchEntry(e, { average_score: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Rang
                      <input
                        disabled={locked}
                        type="number"
                        min="1"
                        defaultValue={e.rank_position ?? ''}
                        onBlur={(ev) =>
                          String(ev.target.value) !== String(e.rank_position ?? '') &&
                          patchEntry(e, { rank_position: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Année d’étude
                      <input
                        disabled={locked}
                        defaultValue={e.study_year || ''}
                        placeholder="L2"
                        onBlur={(ev) =>
                          ev.target.value !== (e.study_year || '') &&
                          patchEntry(e, { study_year: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Filière
                      <input
                        disabled={locked}
                        defaultValue={e.program_name || ''}
                        onBlur={(ev) =>
                          ev.target.value !== (e.program_name || '') &&
                          patchEntry(e, { program_name: ev.target.value })
                        }
                      />
                    </label>
                    <label>
                      Décision
                      <select
                        disabled={locked}
                        value={e.decision || ''}
                        onChange={(ev) => patchEntry(e, { decision: ev.target.value })}
                      >
                        <option value="">—</option>
                        <option value="admis">Admis</option>
                        <option value="rattrapage">Rattrapage</option>
                        <option value="redoublement">Redoublement</option>
                      </select>
                    </label>
                  </div>
                  <div className="data-table-wrap">
                    <table className="data-table bulletin-lines">
                      <thead>
                        <tr>
                          <th>Matière lue dans le PDF</th>
                          <th>Cours IMGAM</th>
                          <th>Coef.</th>
                          <th>Note /20</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {e.lines.map((l) => (
                          <tr key={l.id} className={l.course_id ? '' : 'nocourse'}>
                            <td>{l.label}</td>
                            <td>
                              <select
                                disabled={locked}
                                value={l.course_id ?? ''}
                                onChange={(ev) =>
                                  patchLine(e.id, l, { course_id: ev.target.value })
                                }
                              >
                                <option value="">— Non associé —</option>
                                {courses.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.code ? `${c.code} · ` : ''}
                                    {c.title}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <input
                                disabled={locked}
                                type="number"
                                step="0.01"
                                min="0.01"
                                defaultValue={l.coefficient ?? ''}
                                onBlur={(ev) =>
                                  String(ev.target.value) !== String(l.coefficient ?? '') &&
                                  patchLine(e.id, l, { coefficient: ev.target.value })
                                }
                              />
                            </td>
                            <td>
                              <input
                                disabled={locked}
                                type="number"
                                step="0.01"
                                min="0"
                                max="20"
                                defaultValue={l.score}
                                onBlur={(ev) =>
                                  String(ev.target.value) !== String(l.score) &&
                                  patchLine(e.id, l, { score: ev.target.value })
                                }
                              />
                            </td>
                            <td>
                              {!locked && (
                                <button
                                  className="icon-button"
                                  title="Supprimer la ligne"
                                  onClick={() => removeLine(e.id, l)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!e.lines.length && (
                      <p className="empty">Aucune note extraite pour ce bulletin.</p>
                    )}
                  </div>
                  {(['parcours', 'vie_etudiante'] as const).map((section) => {
                    const rows = e.extras.filter((x) => x.section === section);
                    if (!rows.length && locked) return null;
                    return (
                      <div className="bulletin-extras" key={section}>
                        <div className="bulletin-extras-head">
                          <b>{section === 'parcours' ? 'Parcours' : 'Vie étudiante'}</b>
                          {!locked && (
                            <button className="text-button" onClick={() => addExtra(e, section)}>
                              + Ajouter
                            </button>
                          )}
                        </div>
                        {!rows.length && (
                          <p className="empty">
                            {section === 'parcours'
                              ? 'Aucun parcours détecté.'
                              : 'Aucune activité détectée (sport, musique, clubs…).'}
                          </p>
                        )}
                        {rows.map((x) => (
                          <div className="bulletin-extra-row" key={x.id}>
                            {section === 'vie_etudiante' && (
                              <select
                                disabled={locked}
                                value={x.category}
                                onChange={(ev) =>
                                  patchExtra(e.id, x, { category: ev.target.value })
                                }
                              >
                                {LIFE.map(([k, l]) => (
                                  <option key={k} value={k}>
                                    {l}
                                  </option>
                                ))}
                              </select>
                            )}
                            <input
                              disabled={locked}
                              defaultValue={x.title}
                              onBlur={(ev) =>
                                ev.target.value.trim() &&
                                ev.target.value !== x.title &&
                                patchExtra(e.id, x, { title: ev.target.value })
                              }
                            />
                            <input
                              disabled={locked}
                              placeholder="Détails"
                              defaultValue={x.details || ''}
                              onBlur={(ev) =>
                                ev.target.value !== (x.details || '') &&
                                patchExtra(e.id, x, { details: ev.target.value })
                              }
                            />
                            {!locked && (
                              <button
                                className="icon-button"
                                title="Supprimer"
                                onClick={() => removeExtra(e.id, x)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                  {!locked && (
                    <div className="bulletin-card-actions">
                      {e.status === 'skipped' ? (
                        <button
                          className="button secondary"
                          onClick={() => patchEntry(e, { status: 'restore' })}
                        >
                          <RotateCcw size={14} /> Restaurer
                        </button>
                      ) : (
                        <button
                          className="button secondary"
                          onClick={() => patchEntry(e, { status: 'skipped' })}
                        >
                          Ignorer ce bulletin
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
        {d.errors.length > 0 && (
          <div className="dash-panel bulletin-errors">
            <h3>
              <AlertTriangle /> Anomalies détectées
            </h3>
            {d.errors.map((er) => (
              <div className="result-row" key={er.id}>
                <span>{er.description}</span>
                <b>{er.student_identifier}</b>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ---------- Vue liste ---------- */
  return (
    <div className="bulletin">
      {noticeEl}
      <div className="bulletin-stats">
        <div>
          <span>Imports</span>
          <b>{totals.imports}</b>
        </div>
        <div>
          <span>Bulletins à valider</span>
          <b>{totals.pending}</b>
        </div>
        <div>
          <span>Conservés (sans compte)</span>
          <b>{totals.stored}</b>
        </div>
        <div>
          <span>Bulletins publiés</span>
          <b>{totals.validated}</b>
        </div>
      </div>

      <div
        className={`dropzone ${dragging ? 'over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files?.[0]);
        }}
      >
        {busy ? <Loader2 className="spin" size={34} /> : <FileUp size={34} />}
        <h3>{busy ? 'Analyse du PDF en cours…' : 'Importer des dossiers étudiants (PDF)'}</h3>
        <p>
          Glissez un PDF ici ou choisissez un fichier : notes, parcours, année d’étude et vie
          étudiante (sport, musique…) sont lus. Les matricules sont repérés automatiquement : les
          étudiants qui ont un compte reçoivent leurs notes, les autres les retrouveront dès la
          création de leur compte. Rien n’est publié avant votre validation.
        </p>
        <label className="button upload-button">
          <FileUp size={16} /> Choisir un PDF
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            hidden
            disabled={busy}
            onChange={(e) => upload(e.target.files?.[0])}
          />
        </label>
        <small>
          PDF généré par ordinateur · 40 Mo maximum · plusieurs étudiants possibles dans un même
          fichier
        </small>
      </div>

      <div className="bulletin-steps">
        <div>
          <b>1</b>
          <span>Importer le PDF</span>
        </div>
        <div>
          <b>2</b>
          <span>Vérifier matricules, matières et notes</span>
        </div>
        <div>
          <b>3</b>
          <span>
            Valider : publication dans les comptes, ou conservation en base si pas encore de compte
          </span>
        </div>
      </div>

      <h3 className="bulletin-title">Historique des imports</h3>
      {loading ? (
        <p>Chargement…</p>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fichier</th>
                <th>Date</th>
                <th>Par</th>
                <th>Bulletins</th>
                <th>Notes</th>
                <th>État</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {imports.map((r) => {
                const [label, kind] = importState(r);
                return (
                  <tr key={r.id}>
                    <td>{r.original_file_name}</td>
                    <td>{fmtDate(r.created_at)}</td>
                    <td>{r.imported_by_name || '—'}</td>
                    <td>
                      {Number(r.validated_students) + Number(r.stored_students)}/{r.total_students}
                    </td>
                    <td>{r.total_grades}</td>
                    <td>
                      <span className={`badge ${kind}`}>{label}</span>
                    </td>
                    <td>
                      <button className="text-button" onClick={() => loadDetail(r.id)}>
                        {r.status === 'failed' ? 'Détails' : 'Ouvrir'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!imports.length && <p className="empty">Aucun import pour le moment.</p>}
        </div>
      )}
    </div>
  );
}
