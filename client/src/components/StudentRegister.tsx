import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Eye, EyeOff, Loader2 } from 'lucide-react';
import { api } from '../lib/api';

const COUNTRIES = [
  'Madagascar',
  'France',
  'Comores',
  'Maurice',
  'La Réunion',
  'Mayotte',
  'Seychelles',
  'Mozambique',
  'Belgique',
  'Suisse',
  'Canada',
  'Autre',
];
const LEVELS = ['L1', 'L2', 'L3', 'M1', 'M2'];

const RULES: [string, (p: string) => boolean][] = [
  ['8 caractères minimum', (p) => p.length >= 8],
  ['1 chiffre', (p) => /\d/.test(p)],
  ['1 minuscule', (p) => /[a-z]/.test(p)],
  ['1 majuscule', (p) => /[A-Z]/.test(p)],
  ['1 caractère non alphanumérique (*, - ou #)', (p) => /[^A-Za-z0-9]/.test(p)],
];

const EMPTY = {
  username: '',
  password: '',
  email: '',
  emailConfirm: '',
  firstName: '',
  lastName: '',
  city: 'Antananarivo',
  country: 'Madagascar',
  level: 'L1',
  matricule: '',
  programId: '',
};

function Row({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="reg-row">
      <label>
        {label}
        {required && (
          <span className="req" title="Champ obligatoire" aria-label="Champ obligatoire">
            !
          </span>
        )}
      </label>
      <div>
        {children}
        {error && <small className="reg-error">{error}</small>}
      </div>
    </div>
  );
}

function Section({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <fieldset className={`reg-section ${open ? '' : 'closed'}`}>
      <legend>
        <button type="button" onClick={onToggle} aria-expanded={open}>
          <ChevronDown size={16} /> {title}
        </button>
      </legend>
      {open && <div className="reg-fields">{children}</div>}
    </fieldset>
  );
}

export default function StudentRegister() {
  const [f, setF] = useState(EMPTY);
  const [programs, setPrograms] = useState<{ id: number; title: string }[]>([]);
  const [open, setOpen] = useState({ account: true, details: true, studies: true });
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ message: string; active: boolean } | null>(null);

  useEffect(() => {
    api<{ id: number; title: string }[]>('/auth/programs')
      .then(setPrograms)
      .catch(() => undefined);
  }, []);

  const set = (k: keyof typeof EMPTY, v: string) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };
  const allOpen = open.account && open.details && open.studies;

  function validate() {
    const e: Record<string, string> = {};
    if (!/^[a-z0-9._-]{3,60}$/.test(f.username))
      e.username = '3 à 60 caractères : minuscules, chiffres, point, tiret ou underscore.';
    if (RULES.some(([, ok]) => !ok(f.password)))
      e.password = 'Le mot de passe ne respecte pas toutes les règles ci-dessus.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Adresse de courriel invalide.';
    if (f.email.trim().toLowerCase() !== f.emailConfirm.trim().toLowerCase())
      e.emailConfirm = 'Les deux adresses ne sont pas identiques.';
    if (!f.firstName.trim()) e.firstName = 'Veuillez saisir votre prénom.';
    if (!f.lastName.trim()) e.lastName = 'Veuillez saisir votre nom.';
    if (!/^\d{1,5}$/.test(f.matricule.trim()) || Number(f.matricule) < 1)
      e.matricule = 'Numéro matricule invalide : 5 chiffres (ex. 00001).';
    if (!f.programId) e.programId = 'Veuillez choisir votre filière.';
    setErrors(e);
    if (Object.keys(e).length) setOpen({ account: true, details: true, studies: true });
    return !Object.keys(e).length;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const d = await api<{ message: string; active: boolean }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...f, matricule: f.matricule.trim().padStart(5, '0') }),
      });
      setDone(d);
    } catch (err: any) {
      setServerError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <section className="section-wrap narrow">
        <div className="reg-card reg-done">
          <CheckCircle2 size={44} />
          <h1>{done.active ? 'Compte créé' : 'Demande envoyée'}</h1>
          <p>{done.message}</p>
          <Link className="button" to="/connexion">
            Aller à la connexion
          </Link>
        </div>
      </section>
    );

  return (
    <section className="section-wrap narrow">
      <form className="reg-card" onSubmit={submit} noValidate>
        <div className="reg-head">
          <p className="eyebrow">ESPACE ÉTUDIANT</p>
          <h1>Nouveau compte</h1>
          <p className="muted">
            Utilisez le numéro matricule communiqué par l’IMGAM. Si votre matricule est déjà
            enregistré et que votre nom correspond, le compte est activé immédiatement et vos
            résultats, votre parcours et votre vie étudiante apparaissent dans votre espace. Sinon,
            un administrateur valide votre demande.
          </p>
          <button
            type="button"
            className="text-button reg-toggle"
            onClick={() => setOpen({ account: !allOpen, details: !allOpen, studies: !allOpen })}
          >
            {allOpen ? 'Tout replier' : 'Tout déplier'}
          </button>
        </div>
        {serverError && (
          <p className="bulletin-alert" role="alert">
            {serverError}
          </p>
        )}

        <Section
          title="Créer un compte"
          open={open.account}
          onToggle={() => setOpen((o) => ({ ...o, account: !o.account }))}
        >
          <Row label="Nom d’utilisateur" required error={errors.username}>
            <input
              value={f.username}
              onChange={(e) => set('username', e.target.value.toLowerCase().replace(/\s/g, ''))}
              autoComplete="username"
              maxLength={60}
            />
          </Row>
          <Row label="Mot de passe" required error={errors.password}>
            <div className="reg-pwd">
              <input
                type={showPwd ? 'text' : 'password'}
                value={f.password}
                onChange={(e) => set('password', e.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <ul className="reg-rules">
              {RULES.map(([label, ok]) => (
                <li key={label} className={f.password && ok(f.password) ? 'ok' : ''}>
                  {label}
                </li>
              ))}
            </ul>
          </Row>
        </Section>

        <Section
          title="Plus de détails"
          open={open.details}
          onToggle={() => setOpen((o) => ({ ...o, details: !o.details }))}
        >
          <Row label="Adresse de courriel" required error={errors.email}>
            <input
              type="email"
              value={f.email}
              onChange={(e) => set('email', e.target.value)}
              autoComplete="email"
            />
          </Row>
          <Row label="Courriel (confirmation)" required error={errors.emailConfirm}>
            <input
              type="email"
              value={f.emailConfirm}
              onChange={(e) => set('emailConfirm', e.target.value)}
              autoComplete="off"
            />
          </Row>
          <Row label="Prénom" required error={errors.firstName}>
            <input
              value={f.firstName}
              onChange={(e) => set('firstName', e.target.value)}
              autoComplete="given-name"
            />
          </Row>
          <Row label="Nom" required error={errors.lastName}>
            <input
              value={f.lastName}
              onChange={(e) => set('lastName', e.target.value)}
              autoComplete="family-name"
            />
          </Row>
          <Row label="Ville">
            <input value={f.city} onChange={(e) => set('city', e.target.value)} />
          </Row>
          <Row label="Pays">
            <select value={f.country} onChange={(e) => set('country', e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Row>
        </Section>

        <Section
          title="Études"
          open={open.studies}
          onToggle={() => setOpen((o) => ({ ...o, studies: !o.studies }))}
        >
          <Row label="Niveau" required>
            <select value={f.level} onChange={(e) => set('level', e.target.value)}>
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Row>
          <Row label="Numéro Matricule" required error={errors.matricule}>
            <input
              value={f.matricule}
              onChange={(e) => set('matricule', e.target.value.replace(/\D/g, '').slice(0, 5))}
              placeholder="00001"
              inputMode="numeric"
              maxLength={5}
            />
          </Row>
          <Row label="Filière" required error={errors.programId}>
            <select value={f.programId} onChange={(e) => set('programId', e.target.value)}>
              <option value="">Choisir...</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </Row>
        </Section>

        <div className="reg-actions">
          <button className="button" disabled={busy}>
            {busy && <Loader2 className="spin" size={15} />} Créer mon compte
          </button>
          <Link className="button secondary" to="/connexion">
            Annuler
          </Link>
        </div>
        <p className="reg-legend">
          Ce formulaire comprend des champs requis, marqués <span className="req">!</span>.
        </p>
      </form>
    </section>
  );
}
