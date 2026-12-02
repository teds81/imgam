import { useEffect, useState } from 'react';
import { GraduationCap, Music2, Trophy, Users } from 'lucide-react';
import { api } from '../lib/api';

type Item = {
  id: number | string;
  section: 'parcours' | 'vie_etudiante';
  category: string;
  title: string;
  details: string | null;
  academic_year: string | null;
};
type Profile = { student: any; items: Item[] } | null;

const LIFE_LABEL: Record<string, string> = {
  sport: 'Sport',
  musique: 'Musique',
  art: 'Art & culture',
  club: 'Clubs',
  association: 'Associations',
  loisir: 'Loisirs',
  benevolat: 'Bénévolat',
  autre: 'Autres activités',
};
const LIFE_ORDER = [
  'sport',
  'musique',
  'art',
  'club',
  'association',
  'loisir',
  'benevolat',
  'autre',
];

export default function StudentProfile() {
  const [profile, setProfile] = useState<Profile>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<NonNullable<Profile>>('/student/profile')
      .then((value) => {
        setProfile(value);
        setError('');
      })
      .catch((e: any) => setError(e.message || 'Le profil étudiant est indisponible.'));
  }, []);

  const s = profile?.student;
  const parcours = (profile?.items || []).filter((i) => i.section === 'parcours');
  const life = (profile?.items || []).filter((i) => i.section === 'vie_etudiante');
  const years = Array.from(new Set(parcours.map((p) => p.academic_year || ''))).sort((a, b) =>
    a === '' ? 1 : b === '' ? -1 : b.localeCompare(a)
  );

  return (
    <>
      {error && <p className="notice error">Profil et vie étudiante non chargés : {error}</p>}
      <div className="dash-panel">
        <h3>
          <GraduationCap /> Mon profil académique
        </h3>
        {s ? (
          <>
            <div className="result-row">
              <span>Matricule</span>
              <b>{s.matricule}</b>
            </div>
            <div className="result-row">
              <span>Année d’étude</span>
              <b>{s.level || '—'}</b>
            </div>
            <div className="result-row">
              <span>Filière</span>
              <b>{s.program || '—'}</b>
            </div>
            <div className="result-row">
              <span>Année académique</span>
              <b>{s.academic_year || '—'}</b>
            </div>
            {(s.city || s.country) && (
              <div className="result-row">
                <span>Résidence</span>
                <b>{[s.city, s.country].filter(Boolean).join(', ')}</b>
              </div>
            )}
          </>
        ) : (
          <p className="muted">Votre profil sera affiché ici.</p>
        )}
      </div>

      <div className="dash-panel">
        <h3>
          <Users /> Mon parcours
        </h3>
        {parcours.length ? (
          years.map((y) => (
            <div key={y} className="profile-year">
              <b>{y || 'Parcours antérieur'}</b>
              {parcours
                .filter((p) => (p.academic_year || '') === y)
                .map((p) => (
                  <div className="result-row" key={p.id}>
                    <span>{p.title}</span>
                    <b>{p.details || ''}</b>
                  </div>
                ))}
            </div>
          ))
        ) : (
          <p className="muted">
            Votre parcours apparaîtra ici après l’import de votre dossier par l’administration.
          </p>
        )}
      </div>

      <div className="dash-panel">
        <h3>
          <Trophy /> Ma vie étudiante
        </h3>
        {life.length ? (
          LIFE_ORDER.filter((c) => life.some((l) => l.category === c)).map((c) => (
            <div className="life-group" key={c}>
              <span className="life-label">
                {c === 'musique' && <Music2 size={13} />} {LIFE_LABEL[c] || c}
              </span>
              <div className="life-chips">
                {life
                  .filter((l) => l.category === c)
                  .map((l) => (
                    <span className="chip on" key={l.id} title={l.academic_year || ''}>
                      {l.title}
                    </span>
                  ))}
              </div>
            </div>
          ))
        ) : (
          <p className="muted">Sport, musique, clubs… vos activités apparaîtront ici.</p>
        )}
      </div>
    </>
  );
}
