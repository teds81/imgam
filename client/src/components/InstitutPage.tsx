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
          src={ASSETS + 'imgam-campus-exterieur.jpg'}
          alt="Campus IMGAM"
        />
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
