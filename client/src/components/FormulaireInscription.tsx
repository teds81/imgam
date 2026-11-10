import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, RotateCcw } from 'lucide-react';
import { ADMISSION_INFO } from '../siteInfo';

export const FORM_PDF = '/assets/formulaire-inscription-imgam.pdf';

const PARCOURS = [
  'Administration',
  'Banque',
  'Finance et Comptabilité',
  'Marketing et Commercialisation',
  'Création d’Entreprise',
];

const EMPTY = {
  vague: '',
  date: '',
  matricule: '',
  nom: '',
  prenoms: '',
  naissance: '',
  lieuNaissance: '',
  sexe: '',
  nationalite: '',
  adresse: '',
  telephone: '',
  telPere: '',
  telMere: '',
  telTuteur: '',
  anneeBac: '',
  serie: '',
  centre: '',
  numeroBac: '',
  parcours: '',
  m1Code: '',
  m1Nom: '',
  m1Montant: '',
  m2Code: '',
  m2Nom: '',
  m2Montant: '',
  m3Code: '',
  m3Nom: '',
  m3Montant: '',
  droitEntree: '',
  diplome: '',
  mention: '',
  dateObtention: '',
  etablissement: '',
};
type Form = typeof EMPTY;

const num = (v: string) => Number(String(v).replace(/[^\d]/g, '')) || 0;
const ar = (n: number) => (n ? `${n.toLocaleString('fr-FR')} Ar` : '');

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="insc-line">
      <label>{label}</label>
      <div>{children}</div>
    </div>
  );
}

export default function FormulaireInscription() {
  const [f, setF] = useState<Form>(EMPTY);
  const [photo, setPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const filled = f.nom.trim() !== '' && f.prenoms.trim() !== '' && f.parcours !== '';

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setPhotoError('Choisissez un fichier image.');
    if (file.size > 5 * 1024 * 1024) return setPhotoError('Image trop lourde (5 Mo maximum).');
    setPhotoError('');
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result || ''));
    reader.readAsDataURL(file);
  }
  const set = (k: keyof Form) => (e: { target: { value: string } }) =>
    setF((s) => ({ ...s, [k]: e.target.value }));
  const total = num(f.m1Montant) + num(f.m2Montant) + num(f.m3Montant) + num(f.droitEntree);

  const text = (k: keyof Form, extra: Record<string, unknown> = {}) => (
    <input value={f[k]} onChange={set(k)} {...extra} />
  );
  const choice = (k: keyof Form, value: string, label: string) => (
    <label className="insc-check">
      <input
        type="radio"
        name={k}
        checked={f[k] === value}
        onChange={() => setF((s) => ({ ...s, [k]: value }))}
      />
      <span>{label}</span>
    </label>
  );

  return (
    <section className="section-wrap insc-wrap">
      <div className="insc-toolbar">
        <div>
          <p className="eyebrow">FORMULAIRE D’INSCRIPTION</p>
          <h1>Nouvelle inscription</h1>
          <p>
            Remplissez la fiche à l’écran puis imprimez-la, ou téléchargez le formulaire vierge pour
            le remplir à la main. Inscription {ADMISSION_INFO.hours.toLowerCase()}. À déposer au
            bureau de l’IMGAM, Ambodivoanjo, Ivandry, avec les pièces demandées (voir{' '}
            <Link className="textlink" to="/admissions">
              Admissions
            </Link>
            ).
          </p>
        </div>
        <div className="insc-actions">
          <a className="button" href={FORM_PDF} download="Formulaire-inscription-IMGAM.pdf">
            <Download size={16} /> Télécharger le formulaire (PDF)
          </a>
          <button
            type="button"
            className="button secondary"
            disabled={!filled}
            title={filled ? undefined : 'Renseignez au moins le nom, les prénoms et le parcours'}
            onClick={() => window.print()}
          >
            <Printer size={16} /> Imprimer la fiche remplie
          </button>
          {!filled && (
            <small className="insc-hint">
              Renseignez le nom, les prénoms et le parcours pour activer l’impression.
            </small>
          )}
          {photoError && <small className="insc-hint error">{photoError}</small>}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setF(EMPTY);
              setPhoto('');
            }}
          >
            <RotateCcw size={14} /> Effacer
          </button>
        </div>
      </div>

      <form className="insc-sheet" onSubmit={(e) => e.preventDefault()}>
        <div className="insc-top">
          <img src="/assets/imgam-logo.png" alt="IMGAM" />
          <div className="insc-photo">
            {photo ? (
              <>
                <img src={photo} alt="Photo d’identité" />
                <button type="button" className="insc-photo-remove" onClick={() => setPhoto('')}>
                  Retirer
                </button>
              </>
            ) : (
              <label className="insc-photo-label">
                <span>
                  Photo
                  <small>Cliquer pour importer</small>
                </span>
                <input type="file" accept="image/*" onChange={onPhoto} />
              </label>
            )}
          </div>
        </div>
        <h2 className="insc-title">NOUVELLE INSCRIPTION</h2>
        <div className="insc-meta">
          <Line label="Vague :">{text('vague', { maxLength: 3, className: 'boxes b3' })}</Line>
          <Line label="Date :">{text('date', { type: 'date' })}</Line>
        </div>

        <h3 className="insc-section">RENSEIGNEMENTS DE BASE</h3>
        <Line label="Numéro matricule :">
          {text('matricule', { maxLength: 5, className: 'boxes b5' })}
        </Line>
        <Line label="Nom :">{text('nom', { autoComplete: 'family-name' })}</Line>
        <Line label="Prénoms :">{text('prenoms', { autoComplete: 'given-name' })}</Line>
        <div className="insc-two">
          <Line label="Date de naissance :">{text('naissance', { type: 'date' })}</Line>
          <Line label="Lieu de naissance :">{text('lieuNaissance')}</Line>
        </div>
        <Line label="Sexe :">
          {choice('sexe', 'M', 'Masculin')}
          {choice('sexe', 'F', 'Féminin')}
        </Line>
        <Line label="Nationalité :">
          {choice('nationalite', 'MG', 'Malagasy')}
          {choice('nationalite', 'ET', 'Étranger')}
        </Line>
        <Line label="Adresse :">{text('adresse', { autoComplete: 'street-address' })}</Line>
        <Line label="Téléphone :">{text('telephone', { type: 'tel', autoComplete: 'tel' })}</Line>
        <Line label="Téléphone urgence :">
          <div className="insc-urgence">
            <span>
              Père : <input type="tel" value={f.telPere} onChange={set('telPere')} />
            </span>
            <span>
              Mère : <input type="tel" value={f.telMere} onChange={set('telMere')} />
            </span>
            <span>
              Tuteur : <input type="tel" value={f.telTuteur} onChange={set('telTuteur')} />
            </span>
          </div>
        </Line>
        <div className="insc-bac">
          <Line label="Année Bac :">
            {text('anneeBac', { maxLength: 4, inputMode: 'numeric' })}
          </Line>
          <Line label="Série :">{text('serie')}</Line>
          <Line label="Centre :">{text('centre')}</Line>
          <Line label="N° :">{text('numeroBac')}</Line>
        </div>
        <Line label="Parcours :">
          <div className="insc-parcours">
            {PARCOURS.map((p) => (
              <label className="insc-check" key={p}>
                <input
                  type="radio"
                  name="parcours"
                  checked={f.parcours === p}
                  onChange={() => setF((s) => ({ ...s, parcours: p }))}
                />
                <span>{p}</span>
              </label>
            ))}
          </div>
        </Line>

        <h3 className="insc-section">DROIT ET INSCRIPTION</h3>
        <table className="insc-table">
          <thead>
            <tr>
              <th></th>
              <th>Code</th>
              <th>Nom de matière</th>
              <th>Montant</th>
            </tr>
          </thead>
          <tbody>
            {([1, 2, 3] as const).map((i) => (
              <tr key={i}>
                <th>Matière {i}</th>
                <td>{text(`m${i}Code` as keyof Form)}</td>
                <td>{text(`m${i}Nom` as keyof Form)}</td>
                <td>{text(`m${i}Montant` as keyof Form, { inputMode: 'numeric' })}</td>
              </tr>
            ))}
            <tr>
              <th>Droit d’entrée</th>
              <td colSpan={2}></td>
              <td>{text('droitEntree', { inputMode: 'numeric' })}</td>
            </tr>
            <tr>
              <th colSpan={3} className="insc-total-label">
                Montant total
              </th>
              <td className="insc-total">{ar(total)}</td>
            </tr>
          </tbody>
        </table>

        <h3 className="insc-section">DIPLÔMES ET FORMATIONS APRÈS BAC</h3>
        <div className="insc-two">
          <Line label="Diplôme :">{text('diplome')}</Line>
          <Line label="Mention :">{text('mention')}</Line>
        </div>
        <div className="insc-two">
          <Line label="Date d’obtention :">{text('dateObtention', { type: 'date' })}</Line>
          <Line label="Établissement :">{text('etablissement')}</Line>
        </div>
      </form>
    </section>
  );
}
