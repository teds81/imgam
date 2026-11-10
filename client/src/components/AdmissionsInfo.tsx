import { Clock, CalendarDays, Wallet, MapPin } from 'lucide-react';
import {
  ADMISSION_INFO,
  CALENDAR_YEAR,
  DEPOSIT_NOTE,
  GRADES,
  SYSTEM_POINTS,
  TRANSFER_NOTE,
  WAVES,
} from '../siteInfo';
import { FacebookButton, PhoneList } from './ContactInfo';

/** Bandeau « Admissions et inscriptions » : horaires, rentrée, paiement, contacts. */
export function AdmissionsHighlights() {
  return (
    <section className="section-wrap adm-highlights">
      <div className="section-title">
        <p className="eyebrow">ADMISSIONS ET INSCRIPTIONS</p>
        <h2>Constitution de dossier et inscription</h2>
      </div>
      <div className="adm-grid">
        <article className="adm-card">
          <Clock size={22} />
          <h3>Inscription</h3>
          <p>{ADMISSION_INFO.hours}</p>
        </article>
        <article className="adm-card">
          <CalendarDays size={22} />
          <h3>Rentrée</h3>
          <p>{ADMISSION_INFO.startCourses}</p>
        </article>
        <article className="adm-card">
          <Wallet size={22} />
          <h3>Mode de paiement</h3>
          <ul>
            {ADMISSION_INFO.payments.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </article>
        <article className="adm-card">
          <MapPin size={22} />
          <h3>Dépôt du dossier</h3>
          <p>{ADMISSION_INFO.depositAddress}</p>
        </article>
      </div>
      <div className="adm-phones">
        <h3>Service Scolarité</h3>
        <PhoneList compact />
        <FacebookButton />
      </div>
    </section>
  );
}

/** Système de formation, pièces à fournir et frais par grade, calendrier. */
export function AdmissionsDetails() {
  return (
    <>
      <section className="section-wrap adm-system">
        <div className="section-title">
          <p className="eyebrow">SYSTÈME DE FORMATION</p>
          <h2>Modulaire, « à la carte »</h2>
        </div>
        <ul className="adm-points">
          {SYSTEM_POINTS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section className="section-wrap adm-grades">
        <div className="section-title">
          <p className="eyebrow">PIÈCES À FOURNIR ET FRAIS</p>
          <h2>Licence et Master</h2>
        </div>
        <div className="adm-grade-grid">
          {GRADES.map((g) => (
            <article className="adm-grade" key={g.grade}>
              <header>
                <h3>{g.grade}</h3>
                <span>{g.intro}</span>
              </header>

              <h4>Pièces à fournir</h4>
              <ul>
                {g.documents.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>

              {g.extra && (
                <>
                  <h4>{g.extra.title}</h4>
                  <ul>
                    {g.extra.items.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </>
              )}

              <h4>Parcours</h4>
              <div className="adm-tags">
                {g.parcours.map((p) => (
                  <span key={p}>{p}</span>
                ))}
              </div>

              <h4>Frais d’étude</h4>
              <dl className="adm-fees">
                <div>
                  <dt>Nationaux</dt>
                  <dd>{g.feesNational}</dd>
                </div>
                <div>
                  <dt>Étrangers</dt>
                  <dd>{g.feesForeign}</dd>
                </div>
                {g.registration.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd>{r.value}</dd>
                  </div>
                ))}
              </dl>

              <h4>Modalité d’étude</h4>
              <p className="adm-modules">{g.modules}</p>
              <ul>
                {g.moduleDetails.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <p className="adm-limit">{g.limit}</p>
            </article>
          ))}
        </div>
        <p className="adm-note">{DEPOSIT_NOTE}</p>
        <p className="adm-note">{TRANSFER_NOTE}</p>
      </section>

      <section className="section-wrap adm-calendar">
        <div className="section-title">
          <p className="eyebrow">CALENDRIER {CALENDAR_YEAR}</p>
          <h2>Les vagues de l’année</h2>
          <p>
            3 semaines de cours suivies d’1 semaine d’examen. Rentrée de la première vague : lundi 4
            janvier.
          </p>
        </div>
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Vague</th>
                <th>Cours (3 semaines)</th>
                <th>Examen</th>
              </tr>
            </thead>
            <tbody>
              {WAVES.map((w) => (
                <tr key={w.n}>
                  <td>{w.n}</td>
                  <td>{w.courses}</td>
                  <td>{w.exams}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
