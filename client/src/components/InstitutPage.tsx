import { Link } from 'react-router-dom';
import { Briefcase, Building2, Lightbulb, Target, Users } from 'lucide-react';
import { DIRECTION, HISTORY, MISSION, PROGRAM_HEADS, SCIENCE, SITE } from '../siteInfo';
import type { Person } from '../siteInfo';
import { LocationSection } from './ContactInfo';

const ASSETS = '/assets/';
const MISSION_ICONS = [Briefcase, Target, Users, Lightbulb];

const TITLES = ['pr.', 'mr', 'mme', 'dr', 'dr.'];
const initials = (name: string) => {
  const words = name.split(/\s+/).filter((w) => !TITLES.includes(w.toLowerCase()));
  return (words[0]?.[0] || '') + (words[1]?.[0] || '');
};

function PersonCard({ person }: { person: Person }) {
  return (
    <article className="person-card">
      {person.photo ? (
        <img className="person-photo" src={person.photo} alt={person.name} />
      ) : (
        <span className="person-avatar" aria-hidden="true">
          {initials(person.name)}
        </span>
      )}
      <div>
        <h3>{person.name}</h3>
        <p className="person-role">{person.role}</p>
        {person.summary && <p className="person-summary">{person.summary}</p>}
      </div>
    </article>
  );
}

/** Équipe de direction (réutilisable sur d'autres pages). */
export function ProgramHeads({ title = 'Les chefs de parcours' }: { title?: string }) {
  return (
    <section className="section-wrap people-section">
      <div className="section-title">
        <p className="eyebrow">Responsables pédagogiques</p>
        <h2>{title}</h2>
      </div>
      <div className="people-grid four">
        {PROGRAM_HEADS.map((p) => (
          <PersonCard key={p.role} person={p} />
        ))}
      </div>
    </section>
  );
}

export default function InstitutPage() {
  return (
    <>
      <section className="section-wrap intro">
        <div>
          <p className="eyebrow">PRÉSENTATION DE L’IMGAM</p>
          <h2>Un institut engagé pour la professionnalisation des métiers</h2>
          <p>
            Créé en octobre 1993, l’{SITE.fullName} (IMGAM) forme des étudiants et des
            professionnels aux métiers du management, de la gestion et de l’entrepreneuriat.
          </p>
          <p>
            Après LTC Ampefiloha puis Antanimena, l’institut est installé à Ivandry depuis 2011,
            avec un objectif constant : des compétences concrètes, utiles à l’économie nationale et
            ouvertes sur le monde.
          </p>
          <Link className="button" to="/formations">
            Découvrir nos formations
          </Link>
        </div>
        <img
          className="rounded-photo"
          src={ASSETS + 'imgam-facade-campus.jpg'}
          alt="Campus IMGAM"
        />
      </section>

      <section className="soft section-wrap" aria-labelledby="recognition-title">
        <div className="section-title">
          <p className="eyebrow">Reconnaissance académique à l’international</p>
          <h2 id="recognition-title">Un diplôme de Master IMGAM évalué au niveau 7</h2>
        </div>
        <p>
          France Éducation international, par l’intermédiaire du centre ENIC-NARIC France, a délivré
          une attestation de comparabilité pour un diplôme obtenu à l’Institut de Management des Arts
          et Métiers (IMGAM), à Antananarivo, Madagascar. Le document évalué est un Master en
          management d’entreprise et banque, spécialité finance, option contrôleur de gestion, obtenu
          le 13 septembre 2024.
        </p>
        <div className="mission-grid">
          <article className="mission-card">
            <h3>Niveau de comparaison</h3>
            <p>
              L’expertise situe ce diplôme au niveau 7 du Cadre national des certifications
              professionnelles français et au niveau 7 du Cadre européen des certifications (CEC).
            </p>
          </article>
          <article className="mission-card">
            <h3>Durée officielle</h3>
            <p>
              Deux années d’études supérieures après une Licence, elle-même sanctionnant trois années
              d’études supérieures dans le système éducatif malgache.
            </p>
          </article>
          <article className="mission-card">
            <h3>Perspectives mentionnées</h3>
            <p>
              Poursuite d’études à un niveau supérieur et accès au marché de l’emploi dans le domaine
              de spécialisation.
            </p>
          </article>
        </div>
        <div className="section-title">
          <p className="eyebrow">Repères français</p>
          <h3>Référencement des diplômes et grades français</h3>
        </div>
        <div className="grade-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Diplôme ou grade</th>
                <th>Cadre national</th>
                <th>Cadre européen (CEC)</th>
                <th>Crédits ECTS</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Doctorat</td><td>8</td><td>8</td><td>—</td></tr>
              <tr><td>Master</td><td>7</td><td>7</td><td>300</td></tr>
              <tr><td>Licence et BUT</td><td>6</td><td>6</td><td>180</td></tr>
              <tr><td>BTS</td><td>5</td><td>5</td><td>120</td></tr>
              <tr><td>Baccalauréat</td><td>4</td><td>4</td><td>—</td></tr>
              <tr><td>CAP et BEP</td><td>3</td><td>3</td><td>—</td></tr>
            </tbody>
          </table>
        </div>
        <p>
          En France, un semestre correspond à 30 crédits ECTS et une année universitaire à 60
          crédits. Le grade de Master correspond ainsi à 300 crédits ECTS dans le cursus français.
        </p>
        <div className="section-title">
          <h3>Comment lire une attestation de comparabilité ?</h3>
        </div>
        <p>
          L’évaluation s’appuie notamment sur la reconnaissance du diplôme par l’État du pays
          d’origine, le statut de l’établissement, la durée des études, les prérequis, les
          connaissances et compétences certifiées, les débouchés et les éléments d’assurance qualité.
          Elle aide les établissements et les employeurs à situer un diplôme étranger ; elle ne
          remplace pas leur appréciation du dossier.
        </p>
        <p>
          Cette attestation est une aide à la lecture d’un parcours académique. Elle ne constitue pas
          une authentification systématique du diplôme et n’autorise pas, à elle seule, l’exercice
          d’une profession réglementée en France. Le document indique qu’une révision de l’expertise
          peut être demandée au centre ENIC-NARIC France si de nouveaux éléments sont apportés.
        </p>
      </section>

      <section className="soft section-wrap">
        <div className="section-title">
          <p className="eyebrow">Notre histoire</p>
          <h2>Plus de trente ans de formation</h2>
        </div>
        <ol className="timeline">
          {HISTORY.map((h) => (
            <li key={h.when}>
              <span className="timeline-dot">
                <Building2 size={16} />
              </span>
              <b>{h.when}</b>
              <h3>{h.title}</h3>
              <p>{h.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section-wrap">
        <div className="section-title">
          <p className="eyebrow">Notre mission</p>
          <h2>Former des professionnels capables de réussir</h2>
        </div>
        <div className="mission-grid">
          {MISSION.map((m, i) => {
            const Icon = MISSION_ICONS[i % MISSION_ICONS.length];
            return (
              <article className="mission-card" key={m.title}>
                <span className="mission-icon">
                  <Icon size={22} />
                </span>
                <h3>{m.title}</h3>
                <p>{m.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="soft section-wrap people-section">
        <div className="section-title">
          <p className="eyebrow">Direction</p>
          <h2>L’équipe dirigeante</h2>
        </div>
        {DIRECTION.filter((p) => p.photo).map((p) => (
          <article className="president-card" key={p.role}>
            <img src={p.photo} alt={p.name} />
            <div>
              <p className="eyebrow">{p.role}</p>
              <h3>{p.name}</h3>
              {p.summary && <p>{p.summary}</p>}
            </div>
          </article>
        ))}
        <div className="people-grid four">
          {DIRECTION.filter((p) => !p.photo).map((p) => (
            <PersonCard key={p.role} person={p} />
          ))}
        </div>
        <div className="people-subtitle">Conseil scientifique et recherche</div>
        <div className="people-grid two">
          {SCIENCE.map((p) => (
            <PersonCard key={p.role} person={p} />
          ))}
        </div>
      </section>

      <ProgramHeads />

      <LocationSection />
    </>
  );
}
