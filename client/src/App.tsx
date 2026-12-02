import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  BookOpen,
  Users,
  Globe,
  ShieldCheck,
  CalendarDays,
  Newspaper,
  Images,
  LayoutDashboard,
  LogOut,
  UserRound,
  ChevronRight,
  Mail,
  Phone,
  MapPin,
  Upload,
  Trash2,
  Edit3,
  Plus,
  Search,
  Download,
  CheckCircle2,
  Clock,
  FileText,
  BarChart3,
  Settings,
  Video,
  Landmark,
  Calculator,
  Rocket,
  Megaphone,
  Briefcase,
} from 'lucide-react';
import { api, logout, token } from './lib/api';
import BulletinImport from './components/BulletinImport';
import ContentImportAssistant from './components/ContentImportAssistant';
import StudentRegister from './components/StudentRegister';
import StudentProfile from './components/StudentProfile';
import InstitutPage, { ProgramHeads } from './components/InstitutPage';
import {
  ContactDetails,
  FacebookButton,
  LocationSection,
  PhoneList,
} from './components/ContactInfo';
import VieEtudiante from './components/VieEtudiante';
import FormulaireInscription from './components/FormulaireInscription';
import { AdmissionsDetails, AdmissionsHighlights } from './components/AdmissionsInfo';
import ImageField from './components/ImageField';
import NotificationBell from './components/NotificationBell';
import StudentAvatar from './components/StudentAvatar';
import { DOMAINS, PHONES, SITE } from './siteInfo';
const A = '/assets/';
type User = { id: number; full_name: string; email: string; role: string };
function Header() {
  const [open, setOpen] = useState(false);
  const head = useRef<HTMLElement>(null);
  // Le tiroir commence juste sous l'en-tête (qui reste visible, comme le bouton qui devient une croix).
  const toggleMenu = () => {
    if (!open && head.current)
      document.documentElement.style.setProperty(
        '--head-bottom',
        `${Math.round(head.current.getBoundingClientRect().bottom)}px`
      );
    setOpen(!open);
  };
  // Menu mobile : Échap le ferme, et la page derrière ne défile pas tant qu'il est ouvert.
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', esc);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', esc);
      document.body.style.overflow = previous;
    };
  }, [open]);
  return (
    <>
      <div className="topline">
        <span>{SITE.fullName}</span>
        <span>Antananarivo · Madagascar</span>
      </div>
      <header className="sitehead" ref={head}>
        <Link to="/" className="brand">
          <img src={A + 'imgam-logo.png'} />
          <span>
            <b>IMGAM</b>
            <small>INSTITUT DE MANAGEMENT</small>
          </span>
        </Link>
        <button
          className="mobile-toggle"
          onClick={toggleMenu}
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
        <div
          className={open ? 'nav-backdrop show' : 'nav-backdrop'}
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
        <nav className={open ? 'nav open' : 'nav'} aria-label="Navigation principale">
          {[
            ['Accueil', '/'],
            ['L’institut', '/institut'],
            ['Formations', '/formations'],
            ['Admissions', '/admissions'],
            ['Vie étudiante', '/vie-etudiante'],
            ['Actualités', '/actualites'],
            ['Contact', '/contact'],
          ].map(([t, u], i) => (
            <NavLink
              onClick={() => setOpen(false)}
              end={u === '/'}
              to={u}
              key={u}
              style={{ '--i': i } as React.CSSProperties}
            >
              {t}
            </NavLink>
          ))}
          <Link
            className="button headcta"
            to="/connexion"
            onClick={() => setOpen(false)}
            style={{ '--i': 7 } as React.CSSProperties}
          >
            Se connecter <ArrowRight size={15} />
          </Link>
        </nav>
      </header>
    </>
  );
}
function Footer() {
  const onContact = useLocation().pathname === '/contact';
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <div className="brand footer-brand">
            <img src={A + 'imgam-logo.png'} />
            <span>
              <b>IMGAM</b>
              <small>
                <Link to="/">INSTITUT DE MANAGEMENT</Link>
              </small>
            </span>
          </div>
          <p>
            Un établissement engagé dans la formation de compétences, l'excellence académique et
            l'insertion professionnelle.
          </p>
        </div>
        <div>
          <h4>Découvrir</h4>
          <Link to="/institut">L'institut</Link>
          <Link to="/formations">Nos formations</Link>
          <Link to="/admissions">Admissions</Link>
        </div>
        <div>
          <h4>Services</h4>
          <Link to="/vie-etudiante">Vie étudiante</Link>
          <Link to="/connexion">Espace étudiant</Link>
          <Link to="/actualites">Actualités & événements</Link>
        </div>
        <div>
          <h4>Nous contacter</h4>
          <p>
            <MapPin size={15} /> Ivandry, Antananarivo, Madagascar
          </p>
          <p>
            <Mail size={15} /> {SITE.email}
          </p>
          <div className="footer-phones" hidden={onContact}>
            {PHONES.map((p) => (
              <a key={p.number} href={p.href}>
                <Phone size={15} /> {p.number} <small>{p.label}</small>
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} IMGAM · Tous droits réservés{' '}
        <span>Excellence · Engagement · Avenir</span>
      </div>
    </footer>
  );
}
function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}
function Hero({
  eyebrow,
  title,
  desc,
  image,
  button = 'Découvrir nos formations',
  to = '/formations',
}: {
  eyebrow: string;
  title: string;
  desc: string;
  image: string;
  button?: string;
  to?: string;
}) {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="lead">{desc}</p>
        <div className="actions">
          <Link className="button" to={to}>
            {button}
            <ArrowRight size={16} />
          </Link>
          <Link className="textlink" to="/institut">
            Découvrir l’IMGAM ↗
          </Link>
        </div>
      </div>
      <div className="hero-photo">
        <img src={A + image} />
        <div className="photo-caption">
          <span>IMGAM · Madagascar</span>
          <b>Construire votre avenir.</b>
        </div>
      </div>
    </section>
  );
}
function SectionTitle({ tag, title, desc }: { tag: string; title: string; desc?: string }) {
  return (
    <div className="section-title">
      <p className="eyebrow">{tag}</p>
      <h2>{title}</h2>
      {desc && <p>{desc}</p>}
    </div>
  );
}

const DOMAIN_ICONS: Record<string, any> = {
  Administration: Briefcase,
  'Finance et Comptabilité': Calculator,
  'Création d’entreprise': Rocket,
  'Marketing et Commercialisation': Megaphone,
  Banque: Landmark,
};

const PARTNERS_PER_VIEW = 4;
const PARTNERS_DELAY = 3000;

function PartnersSection() {
  const [partners, setPartners] = useState<any[]>([]);
  const [index, setIndex] = useState(0);
  const [jump, setJump] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const defaults = [
      { id: 1, name: 'IDEA', website: 'https://e-ideacore.com/', logo_url: A + 'partner-idea.png' },
      {
        id: 2,
        name: 'Soaranty',
        website: 'https://soaranty-srty.com/',
        logo_url: A + 'partner-soaranty.png',
      },
      { id: 3, name: 'Star Dust Event', website: '', logo_url: A + 'partner-stardust.png' },
      { id: 4, name: 'Programme TRAIKEFA', website: '', logo_url: A + 'partner-traikefa.png' },
      {
        id: 5,
        name: 'Plateforme Haricots du Vakinankaratra – SFMT',
        website: '',
        logo_url: A + 'partner-haricots.png',
      },
    ];
    // Les logos manquants en base sont complétés avec les logos par défaut du même nom.
    const byName = new Map(defaults.map((d) => [d.name.toLowerCase(), d]));
    api<any[]>('/public/partners')
      .then((rows) => {
        const list = rows
          .map((r) => ({
            ...r,
            logo_url: r.logo_url || byName.get(String(r.name).toLowerCase())?.logo_url,
          }))
          .filter((r) => r.logo_url);
        setPartners(list.length ? list : defaults);
      })
      .catch(() => setPartners(defaults));
  }, []);

  const total = partners.length;
  const slides = total > 1;

  // Défilement automatique : un logo toutes les 3 secondes.
  useEffect(() => {
    if (!slides || paused) return;
    const timer = window.setInterval(() => {
      setJump(false);
      setIndex((i) => i + 1);
    }, PARTNERS_DELAY);
    return () => window.clearInterval(timer);
  }, [slides, paused, total]);

  // Quand on arrive sur les copies de fin, on revient au début sans transition visible.
  useEffect(() => {
    if (!slides || index < total) return;
    const t = window.setTimeout(() => {
      setJump(true);
      setIndex(0);
    }, 750);
    return () => window.clearTimeout(t);
  }, [index, slides, total]);

  if (!total) return null;
  // Copies de fin pour une boucle continue, même avec peu de partenaires.
  const items = (() => {
    if (!slides) return partners;
    const out = [...partners];
    while (out.length < total + PARTNERS_PER_VIEW) out.push(partners[out.length % total]);
    return out;
  })();
  return (
    <section className="partners-section section-wrap">
      <div className="section-title">
        <p className="eyebrow">ILS NOUS ACCOMPAGNENT</p>
        <h2>Nos partenaires</h2>
      </div>
      <div
        className={'partners-carousel' + (slides ? '' : ' is-static')}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div
          className={'partners-track' + (jump ? ' no-anim' : '')}
          style={
            slides ? { transform: `translateX(calc(${index} * var(--step) * -1))` } : undefined
          }
        >
          {items.map((p, i) => {
            const logo = <img src={p.logo_url} alt={'Logo ' + p.name} draggable={false} />;
            return (
              <div className="partner-slide" key={i} aria-hidden={i >= total || undefined}>
                {p.website ? (
                  <a
                    className="partner-logo-tile"
                    href={p.website}
                    target="_blank"
                    rel="noreferrer"
                    title={p.name}
                  >
                    {logo}
                  </a>
                ) : (
                  <div className="partner-logo-tile" title={p.name}>
                    {logo}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Home() {
  return (
    <Layout>
      <section className="hero home-hero">
        <div className="hero-copy">
          <p className="eyebrow">Institut de Management des Arts et Métiers</p>
          <h1>
            Apprendre à entreprendre.
            <br />
            <em>Construire son avenir.</em>
          </h1>
          <p className="lead">
            Des formations en management ancrées dans les réalités professionnelles et ouvertes aux
            talents malagasy.
          </p>
          <div className="actions">
            <Link className="button" to="/formations">
              Découvrir les formations
            </Link>
            <Link className="textlink" to="/inscription">
              Formulaire inscription ↗
            </Link>
          </div>
        </div>
        <figure className="hero-art hero-art--photo">
          <img src={A + 'imgam-campus-exterieur.jpg'} alt="Bâtiment de l’IMGAM à Antananarivo" />
        </figure>
      </section>
      <div className="quickfacts">
        <span>Licence · Bac + 3</span>
        <span>Master · Bac + 5</span>
        <span>Depuis octobre 1993</span>
      </div>
      <section className="intro section-wrap">
        <div>
          <p className="eyebrow">L’esprit IMGAM</p>
          <h2>Faire grandir les compétences et les ambitions</h2>
          <p>
            Fondé en 1993, l’IMGAM dispense une formation professionnelle de qualité qui développe
            des compétences répondant aux besoins de l’économie nationale et s’adapte à l’évolution
            du contexte international. Sa réussite repose sur un savoir-faire et un savoir-être.
          </p>
          <div className="home-links">
            <Link className="textlink" to="/institut">
              Connaître l’institut ↗
            </Link>
            <Link className="textlink" to="/vie-etudiante">
              Découvrir la vie étudiante ↗
            </Link>
          </div>
        </div>
        <aside className="quote">
          <span className="quote-mark">“</span>
          <p>
            Malagasy Mahay
            <br />
            <strong>Mahavita</strong>
          </p>
        </aside>
      </section>
      <section className="soft section-wrap">
        <div className="section-title">
          <p className="eyebrow">Nos formations</p>
          <h2>Choisissez votre parcours</h2>
          <p>Explorez les domaines et les niveaux de diplôme qui correspondent à votre projet.</p>
        </div>
        <div className="cards two">
          <article className="feature-card">
            <span className="card-number">BAC + 3</span>
            <GraduationCap />
            <h3>Licence</h3>
            <p>Développer les fondamentaux du management et de la gestion.</p>
            <Link to="/formations">
              Voir la Licence <ArrowRight size={15} />
            </Link>
          </article>
          <article className="feature-card">
            <span className="card-number">BAC + 5</span>
            <GraduationCap />
            <h3>Master</h3>
            <p>Approfondir son expertise et prendre des responsabilités.</p>
            <Link to="/formations">
              Voir le Master <ArrowRight size={15} />
            </Link>
          </article>
        </div>
      </section>
      <section className="section-wrap domain-strip">
        <SectionTitle
          tag="Domaines d’apprentissage"
          title="Cinq domaines, un même objectif : réussir"
        />
        <ul>
          {DOMAINS.map((d) => (
            <li key={d.title}>
              <Link to="/formations">
                {(() => {
                  const Icon = DOMAIN_ICONS[d.title] || GraduationCap;
                  return <Icon size={17} strokeWidth={1.8} />;
                })()}
                {d.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="campus section-wrap">
        <img
          src={A + 'imgam-resultats-affichage.jpg'}
          alt="Étudiants consultant les listes de résultats"
        />
        <div>
          <p className="eyebrow">Votre prochaine étape</p>
          <h2>Préparez votre candidature</h2>
          <p>
            Découvrez les formations, les niveaux proposés et les démarches pour préparer votre
            dossier de candidature à l’IMGAM.
          </p>
          <Link className="button" to="/admissions">
            Voir les admissions
          </Link>
        </div>
      </section>
      <NewsPage />
      <PartnersSection />
      <section className="contact-band">
        <div>
          <p className="eyebrow">Une question sur votre orientation ?</p>
          <h2>Parlons de votre projet</h2>
          <p>L’équipe de l’IMGAM peut vous guider vers les informations utiles.</p>
        </div>
        <Link className="button light" to="/contact">
          Contacter l’IMGAM
        </Link>
      </section>
    </Layout>
  );
}
function StaticPage({ type }: { type: string }) {
  const content: any = {
    formations: [
      'NOS FORMATIONS',
      'Choisissez le parcours qui vous ressemble',
      'Des parcours structurés pour développer des compétences concrètes et préparer votre insertion professionnelle.',
      'imgam-vie-campus.png',
    ],
    admissions: [
      'ADMISSIONS',
      'Préparez votre entrée à l’IMGAM',
      'Retrouvez les étapes essentielles pour déposer votre candidature et rejoindre notre communauté.',
      'imgam-rencontre-campus.png',
    ],
    actualites: [
      'ACTUALITÉS',
      'Les nouvelles de l’IMGAM',
      'Suivez les annonces, les événements et les initiatives de notre établissement.',
      'imgam-sortie-promotion.jpg',
    ],
  };
  const c = content[type];
  if (type === 'institut')
    return (
      <Layout>
        <InstitutPage />
      </Layout>
    );
  if (type === 'vie')
    return (
      <Layout>
        <VieEtudiante />
      </Layout>
    );
  return (
    <Layout>
      <div className="page-banner">
        <div>
          <p className="eyebrow">{c[0]}</p>
          <h1>{c[1]}</h1>
          <p>{c[2]}</p>
        </div>
        <img src={A + c[3]} />
      </div>
      {type === 'formations' ? (
        <>
          <section className="section-wrap">
            <SectionTitle tag="Offre de formation" title="Nos domaines d’apprentissage" />
            <div className="domain-grid">
              {DOMAINS.map((d, i) => {
                const Icon = DOMAIN_ICONS[d.title] || GraduationCap;
                return (
                  <article className="domain-card" key={d.title}>
                    <div className="domain-top">
                      <span className="domain-icon">
                        <Icon size={26} strokeWidth={1.7} />
                      </span>
                      <span className="domain-num">0{i + 1}</span>
                    </div>
                    <h3>{d.title}</h3>
                    <p>{d.text}</p>
                    <ul className="domain-levels">
                      {d.levels.map((l) => (
                        <li className={l.key} key={l.key}>
                          <b>{l.name}</b>
                          <span>
                            {l.bac} · {l.years}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Link className="domain-link" to="/admissions">
                      Demander des informations <ArrowRight size={15} />
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
          <ProgramHeads />
        </>
      ) : type === 'admissions' ? (
        <>
          <AdmissionsHighlights />
          <section className="section-wrap">
            <SectionTitle tag="Comment candidater ?" title="Les étapes de votre admission" />
            <div className="steps">
              {[
                [
                  '01',
                  'Choisir sa formation',
                  'Consultez les parcours proposés et identifiez celui qui correspond à votre projet.',
                ],
                [
                  '02',
                  'Préparer son dossier',
                  'Rassemblez vos informations personnelles et vos pièces justificatives.',
                ],
                [
                  '03',
                  'Soumettre sa candidature',
                  'Contactez le service admission pour connaître les modalités de dépôt.',
                ],
                [
                  '04',
                  'Suivre son dossier',
                  'L’équipe administrative vous accompagne dans les prochaines étapes.',
                ],
              ].map((x) => (
                <div className="step" key={x[0]}>
                  <b>{x[0]}</b>
                  <div>
                    <h3>{x[1]}</h3>
                    <p>{x[2]}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="actions">
              <Link className="button" to="/inscription">
                Formulaire d’inscription
              </Link>
              <Link className="button secondary" to="/contact">
                Contacter les admissions
              </Link>
            </div>
            <div className="admission-contacts">
              <h3>Besoin d’aide pour votre dossier ?</h3>
              <PhoneList compact />
              <FacebookButton />
            </div>
          </section>
          <AdmissionsDetails />
        </>
      ) : type === 'actualites' ? (
        <NewsPage />
      ) : null}
    </Layout>
  );
}
function NewsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  useEffect(() => {
    api<any[]>('/public/news')
      .then(setItems)
      .catch(() => setItems([]));
    api<any[]>('/public/events')
      .then(setEvents)
      .catch(() => setEvents([]));
  }, []);
  return (
    <section className="section-wrap">
      <SectionTitle tag="Actualités" title="Les dernières nouvelles de l’IMGAM" />
      <div className="cards three">
        {items.length ? (
          items.map((n) => (
            <article className="news-card" key={n.id}>
              {n.image_url && <img src={n.image_url} alt={n.title} loading="lazy" />}
              <div>
                <span>{n.category || 'Actualité'}</span>
                <h3>{n.title}</h3>
                <p>{n.summary}</p>
              </div>
            </article>
          ))
        ) : (
          <p className="muted">Les prochaines actualités seront publiées ici.</p>
        )}
      </div>
      <div className="center">
        <FacebookButton />
      </div>
      <div style={{ marginTop: 48 }}>
        <SectionTitle tag="Agenda" title="Prochains événements" />
        <div className="cards three">
          {events.length ? (
            events.map((ev) => (
              <article className="news-card" key={ev.id}>
                {ev.image_url && <img src={ev.image_url} alt={ev.title} loading="lazy" />}
                <div>
                  <span>
                    {ev.event_date
                      ? new Date(ev.event_date).toLocaleDateString('fr-FR')
                      : 'Événement IMGAM'}
                  </span>
                  <h3>{ev.title}</h3>
                  <p>
                    {ev.description} {ev.location ? `· ${ev.location}` : ''}
                  </p>
                </div>
              </article>
            ))
          ) : (
            <p className="muted">
              Aucun événement à venir pour le moment. Suivez la page Facebook de l’IMGAM pour ne
              rien manquer.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
function Contact() {
  const [status, setStatus] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const r = await api('/contact', {
        method: 'POST',
        body: JSON.stringify(Object.fromEntries(f)),
      });
      setStatus((r as any).message);
      e.currentTarget.reset();
    } catch (err: any) {
      setStatus(err.message);
    }
  }
  return (
    <Layout>
      <div className="page-banner">
        <div>
          <p className="eyebrow">CONTACT</p>
          <h1>Parlons de votre projet.</h1>
          <p>
            Une question sur nos formations, les admissions ou la vie à l’IMGAM ? Notre équipe est à
            votre écoute.
          </p>
        </div>
        <img src={A + 'imgam-etudiants.png'} alt="Étudiants de l’IMGAM" />
      </div>
      <section className="section-wrap contact-layout">
        <ContactDetails />
        <form className="form-card" onSubmit={submit}>
          <label>
            Nom complet
            <input name="name" required />
          </label>
          <label>
            Email
            <input name="email" type="email" required />
          </label>
          <label>
            Objet
            <input name="subject" />
          </label>
          <label>
            Votre message
            <textarea name="message" rows={5} required />
          </label>
          <button className="button">
            Envoyer le message <ArrowRight size={16} />
          </button>
          {status && <p className="notice">{status}</p>}
        </form>
      </section>
      <LocationSection withContacts={false} />
    </Layout>
  );
}
function Login() {
  const [error, setError] = useState('');
  const nav = useNavigate();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const d = await api<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: String(f.get('matricule') || '').trim(),
          password: f.get('password'),
        }),
      });
      localStorage.setItem('imgam_token', d.token);
      localStorage.setItem('imgam_user', JSON.stringify(d.user));
      nav(d.user.role === 'admin' || d.user.role === 'staff' ? '/admin' : '/etudiant');
    } catch (e: any) {
      setError(e.message);
    }
  }
  return (
    <Layout>
      <section className="login-layout">
        <div className="login-intro">
          <p className="eyebrow">Espace étudiant</p>
          <h1>
            Votre parcours,
            <br />
            <em>au même endroit.</em>
          </h1>
          <p>
            Retrouvez les cours, les résultats et les services étudiants depuis un espace sécurisé.
          </p>
          <ul className="checklist">
            <li>Étudiants : connexion avec le numéro matricule</li>
            <li>Administration : connexion avec l’adresse email</li>
            <li>Accès aux cours et ressources</li>
            <li>Suivi du parcours et des opportunités</li>
          </ul>
        </div>
        <div className="form-panel login-panel">
          <div className="login-seal">IMGAM</div>
          <h2>Se connecter</h2>
          <p>
            Étudiant : matricule ou nom d’utilisateur. Administration : adresse email. Mot de passe
            requis.
          </p>
          <form onSubmit={submit}>
            <label>
              Matricule, nom d’utilisateur ou adresse email
              <input
                name="matricule"
                autoComplete="username"
                placeholder="00001 ou contact@imgam.ovh"
                required
              />
            </label>
            <label>
              Mot de passe
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <button className="button full">
              Connexion <ArrowRight size={16} />
            </button>
            {error && <p className="error">{error}</p>}
            <Link className="textlink" to="/creer-compte">
              Pas encore de compte ? Créer mon compte
            </Link>
            <Link className="textlink" to="/contact">
              Besoin d’aide pour vous connecter ?
            </Link>
          </form>
        </div>
      </section>
    </Layout>
  );
}
function Register() {
  return (
    <Layout>
      <StudentRegister />
    </Layout>
  );
}
function InscriptionFormPage() {
  return (
    <Layout>
      <FormulaireInscription />
    </Layout>
  );
}
const sections = [
  ['Vue générale', 'dashboard'],
  ['Étudiants', 'students'],
  ['Matricules autorisés', 'student_registry'],
  ['Personnel & comptes', 'users'],
  ['Formations', 'programs'],
  ['Cours', 'courses'],
  ['Inscriptions', 'enrollments'],
  ['Notes & résultats', 'grades'],
  ['Import PDF', 'bulletins'],
  ['Présences', 'attendance'],
  ['Cours & salles par jour', 'timetable'],
  ['Calendrier académique', 'academic_calendar'],
  ['Examens', 'exam_schedule'],
  ['Actualités', 'news'],
  ['Événements', 'events'],
  ['Partenaires', 'partners'],
  ['Vie étudiante', 'student_life'],
  ['Médiathèque', 'media'],
  ['Ressources', 'resources'],
  ['Pages du site', 'pages'],
  ['Messages', 'messages'],
  ['Notifications', 'notifications'],
  ['Affectations de cours', 'course_assignments'],
  ['Années académiques', 'academic_years'],
  ['Journal d’activité', 'audit_logs'],
];
const DAYS: [string, string][] = [
  ['1', 'Lundi'],
  ['2', 'Mardi'],
  ['3', 'Mercredi'],
  ['4', 'Jeudi'],
  ['5', 'Vendredi'],
  ['6', 'Samedi'],
  ['7', 'Dimanche'],
];
const LIFE_SECTIONS: [string, string][] = [
  ['sport', 'Sport'],
  ['musique', 'Musique'],
  ['ceremonie', 'Cérémonie / sortie de promotion'],
  ['galerie', 'Galerie du campus'],
];
const labels: Record<string, string> = {
  students: 'Étudiants',
  student_registry: 'Matricules autorisés',
  users: 'Comptes',
  programs: 'Formations',
  courses: 'Cours',
  enrollments: 'Inscriptions',
  grades: 'Notes',
  bulletins: 'Import PDF',
  attendance: 'Présences',
  timetable: 'Cours & salles par jour',
  academic_calendar: 'Calendrier académique',
  exam_schedule: 'Examens',
  news: 'Actualités',
  events: 'Événements',
  partners: 'Partenaires',
  student_life: 'Vie étudiante',
  media: 'Médiathèque',
  resources: 'Ressources',
  pages: 'Pages',
  messages: 'Messages',
  notifications: 'Notifications',
  course_assignments: 'Affectations des cours',
  academic_years: 'Années académiques',
  audit_logs: 'Journal d’activité',
};
const IMPORTABLE_RESOURCES = [
  'student_registry',
  'students',
  'programs',
  'courses',
  'enrollments',
  'grades',
  'attendance',
  'timetable',
  'academic_calendar',
  'exam_schedule',
  'news',
  'events',
  'partners',
  'student_life',
  'resources',
  'pages',
  'notifications',
  'academic_years',
  'course_assignments',
];
function Admin() {
  const nav = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [section, setSection] = useState('dashboard');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [refs, setRefs] = useState<Record<string, [string, string][]>>({});
  const [formSeed, setFormSeed] = useState<Record<string, string>>({});
  const [seedVersion, setSeedVersion] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  useEffect(() => {
    if (!token()) {
      nav('/connexion');
      return;
    }
    try {
      setUser(JSON.parse(localStorage.getItem('imgam_user') || 'null'));
    } catch {}
  }, []);
  useEffect(() => {
    if (section === 'dashboard' || section === 'bulletins') {
      setData([]);
      return;
    }
    setLoading(true);
    api<any[]>(`/admin/${section}`)
      .then(setData)
      .catch((e) => setNotice(e.message))
      .finally(() => setLoading(false));
  }, [section]);
  function signout() {
    logout();
    nav('/');
  }
  async function loadDemoSchedules() {
    setDemoLoading(true);
    try {
      const result = await api<{ message: string }>('/admin/demo-schedules', { method: 'POST' });
      setNotice(result.message);
      setData(await api<any[]>(`/admin/${section}`));
    } catch (error: any) {
      setNotice(error.message || 'Impossible de charger les exemples de démonstration.');
    } finally {
      setDemoLoading(false);
    }
  }
  async function clearActivityHistory() {
    if (!window.confirm('Supprimer tout l’historique d’activité ? Cette action est définitive.'))
      return;
    try {
      const result = await api<{ message: string }>('/admin/audit-logs', { method: 'DELETE' });
      setNotice(result.message);
      setData(await api<any[]>('/admin/audit_logs'));
    } catch (error: any) {
      setNotice(error.message || 'Impossible de supprimer l’historique.');
    }
  }
  const filtered = data.filter((x) =>
    JSON.stringify(x).toLowerCase().includes(query.toLowerCase())
  );
  const visibleColumns: [string, string][] =
    section === 'timetable'
      ? [
          ['course', 'Cours'],
          ['program', 'Formation'],
          ['day_of_week', 'Jour'],
          ['start_time', 'Début'],
          ['end_time', 'Fin'],
          ['room', 'Salle de cours'],
          ['teacher', 'Enseignant'],
        ]
      : section === 'exam_schedule'
        ? [
            ['course', 'Cours'],
            ['program', 'Formation'],
            ['exam_date', 'Date'],
            ['start_time', 'Début'],
            ['end_time', 'Fin'],
            ['room', 'Salle d’examen'],
            ['exam_type', 'Épreuve'],
            ['status', 'Publication'],
          ]
        : Object.keys(filtered[0] || { id: 'ID' })
            .slice(0, 7)
            .map((key) => [key, key.replaceAll('_', ' ')]);
  const adminCell = (row: any, key: string) => {
    if (key === 'day_of_week')
      return DAYS.find(([day]) => day === String(row[key]))?.[1] || row[key] || '—';
    if (['start_time', 'end_time'].includes(key)) return row[key]?.slice(0, 5) || '—';
    if (key === 'exam_date') return row[key]?.slice(0, 10) || '—';
    return String(row[key] ?? '—').slice(0, 90);
  };
  const fields: Record<string, [string, string][]> = {
    student_registry: [
      ['matricule', 'Matricule (5 chiffres, ex. 00001)'],
      ['full_name', 'Nom complet de l’étudiant'],
      ['program_id', 'Formation (facultatif)'],
      ['level', 'Niveau'],
      ['academic_year', 'Année académique'],
    ],
    users: [
      ['full_name', 'Nom complet'],
      ['email', 'Email'],
      ['password', 'Mot de passe initial (10 caractères minimum)'],
      ['role', 'Rôle (admin/staff/student)'],
      ['status', 'Statut (active/inactive/pending)'],
    ],
    messages: [['status', 'Statut (new/read/archived)']],
    students: [
      ['full_name', 'Nom complet'],
      ['email', 'Adresse email'],
      ['matricule', 'Matricule (laisser vide pour le générer)'],
      ['password', 'Mot de passe initial (10 caractères minimum)'],
      ['phone', 'Téléphone'],
      ['program_id', 'Formation (facultatif)'],
      ['level', 'Niveau'],
      ['academic_year', 'Année académique'],
    ],
    programs: [
      ['title', 'Titre'],
      ['degree', 'Diplôme'],
      ['duration', 'Durée'],
      ['description', 'Description'],
      ['image_url', 'Image de la formation'],
      ['status', 'Statut'],
    ],
    courses: [
      ['program_id', 'Formation'],
      ['title', 'Titre'],
      ['code', 'Code'],
      ['teacher', 'Enseignant'],
      ['semester', 'Niveau (L1, L2, L3, M1, M2)'],
      ['description', 'Description'],
    ],
    news: [
      ['title', 'Titre'],
      ['category', 'Catégorie'],
      ['summary', 'Résumé'],
      ['body', 'Contenu'],
      ['image_url', 'Image de l’actualité'],
      ['status', 'Statut'],
    ],
    events: [
      ['title', 'Titre'],
      ['description', 'Description'],
      ['event_date', 'Date (AAAA-MM-JJ HH:MM:SS)'],
      ['location', 'Lieu'],
      ['image_url', 'Image de l’événement'],
      ['status', 'Statut'],
    ],
    partners: [
      ['name', 'Nom du partenaire'],
      ['website', 'Site web (URL)'],
      ['logo_url', 'Logo du partenaire'],
      ['description', 'Description'],
      ['partner_type', 'Type de partenariat'],
      ['sort_order', 'Ordre d’affichage'],
      ['status', 'Statut (published/draft)'],
    ],
    student_life: [
      ['section', 'Rubrique'],
      ['title', 'Titre / légende'],
      ['description', 'Description'],
      ['image_url', 'Photo'],
      ['sort_order', 'Ordre d’affichage (1, 2, 3…)'],
      ['status', 'Statut'],
    ],
    resources: [
      ['title', 'Titre'],
      ['description', 'Description'],
      ['file_url', 'Fichier de la ressource'],
      ['resource_type', 'Type'],
      ['visibility', 'Visibilité'],
    ],
    pages: [
      ['page_key', 'Identifiant de page'],
      ['title', 'Titre'],
      ['content', 'Contenu'],
      ['hero_image', 'Image principale'],
      ['status', 'Statut'],
    ],
    grades: [
      ['student_id', 'Étudiant'],
      ['course_id', 'Cours'],
      ['score', 'Note'],
      ['coefficient', 'Coefficient'],
      ['term', 'Période'],
      ['comment', 'Commentaire'],
    ],
    attendance: [
      ['student_id', 'Étudiant'],
      ['course_id', 'Cours'],
      ['attendance_date', 'Date'],
      ['status', 'Statut'],
    ],
    timetable: [
      ['course_id', 'Cours'],
      ['program_id', 'Formation'],
      ['day_of_week', 'Jour de la semaine'],
      ['start_time', 'Heure de début'],
      ['end_time', 'Heure de fin'],
      ['room', 'Salle de cours'],
      ['teacher', 'Enseignant'],
    ],
    academic_calendar: [
      ['title', 'Intitulé'],
      ['academic_year', 'Année académique'],
      ['starts_on', 'Date de début'],
      ['ends_on', 'Date de fin (facultatif)'],
      ['description', 'Description'],
      ['status', 'Publication (published/draft)'],
    ],
    exam_schedule: [
      ['course_id', 'Cours'],
      ['program_id', 'Formation (facultatif)'],
      ['exam_date', 'Date de l’examen'],
      ['start_time', 'Heure de début'],
      ['end_time', 'Heure de fin'],
      ['room', 'Salle d’examen'],
      ['exam_type', 'Type d’examen'],
      ['status', 'Publication (published/draft)'],
    ],
    academic_years: [
      ['label', 'Année académique'],
      ['starts_on', 'Date de début'],
      ['ends_on', 'Date de fin'],
      ['is_current', 'Année en cours (1 oui, 0 non)'],
      ['status', 'Statut (planned/active/closed)'],
    ],
    course_assignments: [
      ['course_id', 'Cours'],
      ['student_id', 'Étudiant'],
      ['academic_year', 'Année académique'],
    ],
    notifications: [
      ['title', 'Titre'],
      ['message', 'Message'],
      ['kind', 'Type'],
    ],
    enrollments: [
      ['student_id', 'Étudiant'],
      ['program_id', 'Formation'],
      ['academic_year', 'Année académique'],
      ['status', 'Statut'],
    ],
  };
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const obj = Object.fromEntries(new FormData(e.currentTarget));
    try {
      let saved: any;
      if (editing) {
        delete obj.password;
        delete obj.matricule;
        if (section === 'students') {
          delete obj.full_name;
          delete obj.email;
        }
        saved = await api(`/admin/${section}/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(obj),
        });
      } else if (section === 'students' || section === 'users') {
        saved = await api(`/admin/${section}`, { method: 'POST', body: JSON.stringify(obj) });
      } else saved = await api(`/admin/${section}`, { method: 'POST', body: JSON.stringify(obj) });
      setModal(false);
      setEditing(null);
      setData(await api<any[]>(`/admin/${section}`));
      setNotice(
        saved?.matricule
          ? `Compte étudiant créé. Numéro matricule à transmettre à l’étudiant : ${saved.matricule}`
          : saved?.message || 'Enregistrement effectué.'
      );
    } catch (e: any) {
      setNotice(e.message);
    }
  }
  /** Charge les listes (formations, cours, étudiants) pour choisir par nom plutôt que par ID. */
  async function loadRefs() {
    const get = (path: string, label: (r: any) => string): Promise<[string, string][]> =>
      api<any[]>(path)
        .then((rows) => rows.map((r): [string, string] => [String(r.id), label(r)]))
        .catch(() => []);
    const [programs, courses, students] = await Promise.all([
      get('/admin/programs', (r) => r.title),
      get('/admin/courses', (r) => (r.code ? `${r.title} (${r.code})` : r.title)),
      get('/admin/students', (r) => `${r.full_name} — ${r.matricule}`),
    ]);
    setRefs({ program_id: programs, course_id: courses, student_id: students });
  }
  async function remove(id: number) {
    if (!confirm('Supprimer définitivement cet élément ?')) return;
    try {
      await api(`/admin/${section}/${id}`, { method: 'DELETE' });
      setData(data.filter((x) => x.id !== id));
      setNotice('Élément supprimé.');
    } catch (e: any) {
      setNotice(e.message);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    setUploading(true);
    try {
      await api('/media/upload', { method: 'POST', body: form });
      setData(await api<any[]>('/admin/media'));
      setNotice('Média importé avec succès.');
    } catch (e: any) {
      setNotice(e.message);
    } finally {
      setUploading(false);
    }
  }
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <img src={A + 'imgam-logo.png'} />
          <span>
            IMGAM<small>ADMINISTRATION</small>
          </span>
        </Link>
        <div className="admin-user">
          <div className="avatar">{user?.full_name?.[0] || 'A'}</div>
          <div>
            <b>{user?.full_name || 'Administrateur'}</b>
            <small>{user?.role === 'admin' ? 'Administrateur' : 'Personnel'}</small>
          </div>
        </div>
        <nav>
          {sections.map(([label, key]) => (
            <button
              key={key}
              className={section === key ? 'selected' : ''}
              onClick={() => setSection(key)}
            >
              {key === 'dashboard' ? (
                <LayoutDashboard />
              ) : key === 'students' || key === 'student_registry' ? (
                <Users />
              ) : key === 'media' ? (
                <Images />
              ) : key === 'news' ? (
                <Newspaper />
              ) : key === 'courses' ? (
                <BookOpen />
              ) : key === 'bulletins' ? (
                <Upload />
              ) : key === 'timetable' ? (
                <CalendarDays />
              ) : (
                <FileText />
              )}
              {label}
            </button>
          ))}
        </nav>
        <button className="logout" onClick={signout}>
          <LogOut /> Déconnexion
        </button>
      </aside>
      <main className="admin-main">
        <header className="admin-top">
          {section !== 'dashboard' && (
            <button
              type="button"
              className="admin-back"
              onClick={() => setSection('dashboard')}
              aria-label="Retour à la vue générale"
              title="Retour à la vue générale"
            >
              <ArrowLeft size={20} />
            </button>
          )}
          <div>
            <p className="eyebrow">ESPACE DE PILOTAGE</p>
            <h1>{section === 'dashboard' ? 'Vue générale' : labels[section]}</h1>
          </div>
          <Link to="/" className="textlink">
            Voir le site ↗
          </Link>
        </header>
        {notice && (
          <p className="notice" onClick={() => setNotice('')}>
            {notice}　×
          </p>
        )}
        {section === 'dashboard' ? (
          <Dashboard onSelect={setSection} />
        ) : section === 'bulletins' ? (
          <BulletinImport isAdmin={user?.role === 'admin'} />
        ) : (
          <>
            <div className="admin-toolbar">
              <div className="searchbox">
                <Search />
                <input
                  placeholder="Rechercher dans les données..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="toolbar-actions">
                {user?.role === 'admin' && section === 'audit_logs' && (
                  <button
                    className="button danger"
                    type="button"
                    onClick={clearActivityHistory}
                    title="Supprimer tout l’historique d’activité"
                  >
                    <Trash2 size={16} /> Supprimer l’historique
                  </button>
                )}
                {user?.role === 'admin' &&
                  [
                    'students',
                    'timetable',
                    'academic_calendar',
                    'exam_schedule',
                    'student_life',
                    'resources',
                  ].includes(section) && (
                    <button
                      className="button secondary"
                      type="button"
                      onClick={loadDemoSchedules}
                      disabled={demoLoading}
                    >
                      {demoLoading ? 'Chargement…' : 'Charger les données fictives de test'}
                    </button>
                  )}
                {section === 'media' && (
                  <label className="button upload-button">
                    <Upload size={16} />
                    {uploading ? 'Import...' : 'Importer un média'}
                    <input
                      type="file"
                      accept="image/*,video/*,application/pdf"
                      hidden
                      onChange={(e) => upload(e.target.files?.[0])}
                    />
                  </label>
                )}
                {fields[section] &&
                  section !== 'audit_logs' &&
                  (section !== 'users' || user?.role === 'admin') && (
                    <button
                      className="button"
                      onClick={() => {
                        setEditing(null);
                        setFormSeed({});
                        setImportOpen(false);
                        loadRefs();
                        setModal(true);
                      }}
                    >
                      <Plus size={16} /> Ajouter
                    </button>
                  )}
                {IMPORTABLE_RESOURCES.includes(section) && fields[section] && (
                  <button
                    className="button secondary"
                    onClick={() => {
                      setEditing(null);
                      setFormSeed({});
                      setSeedVersion((n) => n + 1);
                      setImportOpen(true);
                      loadRefs();
                      setModal(true);
                    }}
                  >
                    <FileText size={16} /> Ajouter depuis PDF / texte
                  </button>
                )}
              </div>
            </div>
            {section === 'timetable' && (
              <p className="schedule-admin-note">
                La salle est enregistrée pour chaque cours, jour et horaire. Ajouter la même plage
                remplace la salle précédente.
              </p>
            )}
            {section === 'exam_schedule' && (
              <p className="schedule-admin-note">
                La salle est enregistrée pour chaque examen, date et horaire. Ajouter la même plage
                remplace la salle précédente.
              </p>
            )}
            {loading ? (
              <p>Chargement…</p>
            ) : section === 'media' ? (
              <div className="media-grid">
                {filtered.map((m) => (
                  <article className="media-item" key={m.id}>
                    {m.media_type === 'image' ? (
                      <img src={m.url} />
                    ) : m.media_type === 'video' ? (
                      <video
                        className="media-preview-video"
                        src={m.url}
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <div className="video-placeholder">
                        <FileText size={38} />
                      </div>
                    )}
                    <div>
                      <b>{m.original_name}</b>
                      <small>
                        {m.media_type} · {(m.file_size / 1024 / 1024).toFixed(2)} Mo
                      </small>
                      <a href={m.url} target="_blank" rel="noreferrer">
                        Ouvrir le média ↗
                      </a>
                      <button
                        className="text-button"
                        type="button"
                        onClick={() =>
                          navigator.clipboard
                            ?.writeText(m.url)
                            .then(() => setNotice('URL du média copiée.'))
                            .catch(() => setNotice('Copie impossible.'))
                        }
                      >
                        Copier l’URL
                      </button>
                      <button className="media-delete" onClick={() => remove(m.id)}>
                        <Trash2 size={13} /> Supprimer
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      {visibleColumns.map(([key, label]) => (
                        <th key={key}>{label}</th>
                      ))}
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((row) => (
                      <tr key={row.id}>
                        {visibleColumns.map(([key]) => (
                          <td key={key}>{adminCell(row, key)}</td>
                        ))}
                        <td>
                          <div className="row-actions">
                            {fields[section] &&
                              !(section === 'users' && user?.role !== 'admin') && (
                                <button
                                  title="Modifier"
                                  onClick={() => {
                                    setEditing(row);
                                    setFormSeed({});
                                    setImportOpen(false);
                                    loadRefs();
                                    setModal(true);
                                  }}
                                >
                                  <Edit3 />
                                </button>
                              )}
                            {section === 'enrollments' && row.status === 'pending' && (
                              <>
                                <button
                                  title="Valider l’inscription"
                                  onClick={async () => {
                                    try {
                                      await api(`/admin/enrollments/${row.id}/review`, {
                                        method: 'PUT',
                                        body: JSON.stringify({ status: 'approved' }),
                                      });
                                      setData(await api<any[]>('/admin/enrollments'));
                                      setNotice(
                                        'Inscription validée. Le compte étudiant est activé et une notification a été envoyée.'
                                      );
                                    } catch (e: any) {
                                      setNotice(e.message);
                                    }
                                  }}
                                >
                                  <CheckCircle2 />
                                </button>
                                <button
                                  title="Refuser l’inscription"
                                  onClick={async () => {
                                    if (!confirm('Refuser cette inscription ?')) return;
                                    try {
                                      await api(`/admin/enrollments/${row.id}/review`, {
                                        method: 'PUT',
                                        body: JSON.stringify({ status: 'rejected' }),
                                      });
                                      setData(await api<any[]>('/admin/enrollments'));
                                      setNotice('Inscription refusée.');
                                    } catch (e: any) {
                                      setNotice(e.message);
                                    }
                                  }}
                                >
                                  <X />
                                </button>
                              </>
                            )}
                            {user?.role === 'admin' &&
                              !['audit_logs', 'users', 'students'].includes(section) && (
                                <button title="Supprimer" onClick={() => remove(row.id)}>
                                  <Trash2 />
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filtered.length && <p className="empty">Aucune donnée à afficher.</p>}
              </div>
            )}
          </>
        )}
        {modal && (
          <div className="modal-backdrop" onClick={() => setModal(false)}>
            <form
              key={seedVersion}
              className="modal"
              onClick={(e) => e.stopPropagation()}
              onSubmit={save}
            >
              <div className="modal-head">
                <h2>
                  {editing ? 'Modifier' : 'Ajouter'} · {labels[section]}
                </h2>
                <button type="button" onClick={() => setModal(false)}>
                  <X />
                </button>
              </div>
              {importOpen && !editing && (
                <ContentImportAssistant
                  resource={section}
                  fields={fields[section] || []}
                  refs={refs}
                  onApply={(values) => {
                    setFormSeed(values);
                    setSeedVersion((n) => n + 1);
                    setImportOpen(false);
                  }}
                />
              )}
              {(fields[section] || [])
                .filter(
                  ([key]) =>
                    !(
                      editing &&
                      (key === 'password' ||
                        (section === 'students' &&
                          ['full_name', 'email', 'matricule'].includes(key)) ||
                        (section === 'student_registry' && key === 'matricule'))
                    )
                )
                .map(([key, label]) =>
                  ['program_id', 'course_id', 'student_id'].includes(key) ||
                  key === 'day_of_week' ||
                  (key === 'section' && section === 'student_life') ? (
                    <label key={key}>
                      {label}
                      <select
                        name={key}
                        defaultValue={String(
                          formSeed[key] ?? editing?.[key] ?? (key === 'section' ? 'galerie' : '')
                        )}
                        required={
                          (key === 'course_id' || key === 'student_id' || key === 'day_of_week') &&
                          !(editing && ['grades', 'attendance', 'enrollments'].includes(section))
                        }
                        disabled={
                          !!editing && ['grades', 'attendance', 'enrollments'].includes(section)
                        }
                      >
                        {key !== 'section' && (
                          <option value="">
                            {key === 'program_id' ? '— Aucune —' : '— Choisir —'}
                          </option>
                        )}
                        {(key === 'day_of_week'
                          ? DAYS
                          : key === 'section'
                            ? LIFE_SECTIONS
                            : (refs[key] ?? [])
                        ).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : ['image_url', 'hero_image', 'file_url', 'logo_url'].includes(key) ? (
                    <ImageField
                      key={`${section}-${editing?.id ?? 'new'}-${key}`}
                      name={key}
                      label={label}
                      defaultValue={formSeed[key] ?? editing?.[key] ?? ''}
                      accept={key === 'file_url' ? 'image/*,video/*,application/pdf' : 'image/*'}
                    />
                  ) : (
                    <label key={key}>
                      {label}
                      {['description', 'summary', 'body', 'content', 'message', 'comment'].includes(
                        key
                      ) ? (
                        <textarea
                          name={key}
                          defaultValue={formSeed[key] ?? editing?.[key] ?? ''}
                          rows={key === 'body' || key === 'content' ? 6 : 3}
                        />
                      ) : (
                        <input
                          name={key}
                          type={
                            key === 'password'
                              ? 'password'
                              : key === 'email'
                                ? 'email'
                                : [
                                      'score',
                                      'coefficient',
                                      'student_id',
                                      'course_id',
                                      'program_id',
                                      'day_of_week',
                                      'is_current',
                                      'user_id',
                                      'sort_order',
                                    ].includes(key)
                                  ? 'number'
                                  : [
                                        'event_date',
                                        'published_at',
                                        'starts_on',
                                        'ends_on',
                                        'attendance_date',
                                        'exam_date',
                                      ].includes(key)
                                    ? 'date'
                                    : ['start_time', 'end_time'].includes(key)
                                      ? 'time'
                                      : 'text'
                          }
                          min={
                            key === 'score'
                              ? 0
                              : key === 'day_of_week'
                                ? 1
                                : key === 'coefficient'
                                  ? 0.01
                                  : undefined
                          }
                          max={key === 'score' ? 20 : key === 'day_of_week' ? 7 : undefined}
                          step={key === 'score' || key === 'coefficient' ? '0.01' : undefined}
                          minLength={key === 'password' ? 10 : undefined}
                          defaultValue={
                            key === 'password'
                              ? ''
                              : (formSeed[key] ??
                                editing?.[key] ??
                                (key === 'role'
                                  ? 'staff'
                                  : key === 'status'
                                    ? section === 'enrollments'
                                      ? 'pending'
                                      : section === 'attendance'
                                        ? 'present'
                                        : section === 'academic_years'
                                          ? 'planned'
                                          : section === 'news' ||
                                              section === 'student_life' ||
                                              section === 'events' ||
                                              section === 'academic_calendar' ||
                                              section === 'exam_schedule' ||
                                              section === 'programs' ||
                                              section === 'courses' ||
                                              section === 'pages'
                                            ? 'published'
                                            : section === 'messages'
                                              ? 'new'
                                              : 'active'
                                    : key === 'coefficient'
                                      ? '1'
                                      : key === 'is_current'
                                        ? '0'
                                        : key === 'academic_year'
                                          ? `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
                                          : ''))
                          }
                          required={
                            ([
                              'title',
                              'page_key',
                              'full_name',
                              'email',
                              'password',
                              'student_id',
                              'course_id',
                              'score',
                              'attendance_date',
                              'starts_on',
                              'exam_date',
                              'day_of_week',
                              'start_time',
                              'end_time',
                              'label',
                            ].includes(key) ||
                              (key === 'matricule' && section === 'student_registry') ||
                              (key === 'room' &&
                                ['timetable', 'exam_schedule'].includes(section))) &&
                            !(editing && key === 'password')
                          }
                        />
                      )}
                    </label>
                  )
                )}
              <div className="modal-actions">
                <button type="button" className="button secondary" onClick={() => setModal(false)}>
                  Annuler
                </button>
                <button className="button">Enregistrer</button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
function Dashboard({ onSelect }: { onSelect: (s: string) => void }) {
  const [stats, setStats] = useState<any[]>([]);
  useEffect(() => {
    Promise.all(
      [
        'students',
        'programs',
        'courses',
        'enrollments',
        'news',
        'events',
        'partners',
        'media',
        'messages',
      ].map((k) =>
        api<any[]>(`/admin/${k}`)
          .then((v) => ({ key: k, count: v.length }))
          .catch(() => ({ key: k, count: 0 }))
      )
    ).then(setStats);
  }, []);
  const names: Record<string, string> = {
    students: 'Étudiants inscrits',
    programs: 'Formations',
    courses: 'Cours',
    enrollments: 'Inscriptions',
    news: 'Actualités',
    events: 'Événements',
    partners: 'Partenaires',
    media: 'Médias',
    messages: 'Messages reçus',
  };
  return (
    <>
      <div className="welcome-panel">
        <div>
          <p className="eyebrow">TABLEAU DE BORD</p>
          <h2>Bienvenue dans votre espace de gestion.</h2>
          <p>
            Pilotez les activités pédagogiques, administratives et la présence numérique de l’IMGAM
            depuis un seul endroit.
          </p>
        </div>
        <ShieldCheck size={58} />
      </div>
      <div className="stats-grid">
        {stats.map((s) => (
          <button className="stat-card" key={s.key} onClick={() => onSelect(s.key)}>
            <span>{names[s.key]}</span>
            <b>{s.count}</b>
            <small>
              Consulter <ArrowRight size={13} />
            </small>
          </button>
        ))}
      </div>
      <div className="dashboard-columns">
        <div className="dash-panel">
          <h3>Gestion de l’établissement</h3>
          {[
            ['Étudiants', 'students'],
            ['Formations et cours', 'programs'],
            ['Inscriptions', 'enrollments'],
            ['Notes et présences', 'grades'],
            ['Import PDF', 'bulletins'],
            ['Cours & salles par jour', 'timetable'],
          ].map(([n, k]) => (
            <button onClick={() => onSelect(k)} key={k}>
              <span>
                <BookOpen />
                {n}
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
        <div className="dash-panel">
          <h3>Gestion du site web</h3>
          {[
            ['Actualités et événements', 'news'],
            ['Événements', 'events'],
            ['Partenaires', 'partners'],
            ['Médiathèque (photos & vidéos)', 'media'],
            ['Pages et contenus', 'pages'],
            ['Ressources pédagogiques', 'resources'],
            ['Messages de contact', 'messages'],
          ].map(([n, k]) => (
            <button onClick={() => onSelect(k)} key={k}>
              <span>
                <Globe />
                {n}
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
function Student() {
  const nav = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [dashboardError, setDashboardError] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [docNotice, setDocNotice] = useState('');
  const [deletingDoc, setDeletingDoc] = useState<number | null>(null);
  const [cards, setCards] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [profileItems, setProfileItems] = useState<any[]>([]);
  useEffect(() => {
    if (!token()) {
      nav('/connexion');
      return;
    }
    api('/student/me')
      .then(setUser)
      .catch(() => {});
    api('/student/profile')
      .then((value: any) => {
        setProfile(value.student);
        setProfileItems(Array.isArray(value.items) ? value.items : []);
      })
      .catch(() => {});
    api('/student/dashboard')
      .then((value) => {
        setData(value);
        setDashboardError('');
      })
      .catch((e: any) => setDashboardError(e.message || 'Le tableau de bord ne peut pas être chargé.'));
    const refreshSchedules = () => {
      api<{ schedule: any[]; exams: any[] }>('/student/schedules')
        .then((latest) =>
          setData((current: any) =>
            current ? { ...current, schedule: latest.schedule, exams: latest.exams } : current
          )
        )
        .catch((e: any) => setDashboardError(e.message || 'Les emplois du temps ne peuvent pas être chargés.'));
    };
    const scheduleRefresh = window.setInterval(refreshSchedules, 60_000);
    window.addEventListener('focus', refreshSchedules);
    api<any[]>('/student/notifications')
      .then(setNotifications)
      .catch(() => {});
    api('/student/report')
      .then(setReport)
      .catch(() => {});
    api<any[]>('/student/documents')
      .then(setDocuments)
      .catch(() => {});
    api<any[]>('/student/report-cards')
      .then(setCards)
      .catch(() => {});
    return () => {
      window.clearInterval(scheduleRefresh);
      window.removeEventListener('focus', refreshSchedules);
    };
  }, []);
  async function deleteStudentDocument(doc: any) {
    if (!confirm(`Supprimer « ${doc.title} » ? Cette action est définitive.`)) return;
    setDeletingDoc(doc.id);
    try {
      await api(`/student/documents/${doc.id}`, { method: 'DELETE' });
      setDocuments((list) => list.filter((d) => d.id !== doc.id));
      setDocNotice('Document supprimé.');
    } catch (e: any) {
      setDocNotice(e.message);
    } finally {
      setDeletingDoc(null);
    }
  }
  async function uploadStudentDocument(file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append('file', file);
    body.append('title', file.name);
    body.append('documentType', 'Pièce justificative');
    try {
      await api('/student/documents/upload', { method: 'POST', body });
      setDocuments(await api<any[]>('/student/documents'));
      setDocNotice('Document ajouté à vos documents.');
    } catch (e: any) {
      setDocNotice(e.message);
    }
  }
  function signout() {
    logout();
    nav('/');
  }
  return (
    <div className="student-shell">
      <header className="student-header">
        <Link to="/" className="brand">
          <img src={A + 'imgam-logo.png'} />
          <span>
            <b>IMGAM</b>
            <small>ESPACE ÉTUDIANT</small>
          </span>
        </Link>
        <div>
          <NotificationBell notifications={notifications} onChange={setNotifications} />
          <span className="header-user">
            {user?.photo_url ? (
              <img className="header-photo" src={user.photo_url} alt="" />
            ) : (
              <span className="header-photo empty">
                <UserRound size={18} />
              </span>
            )}
            {user?.full_name || 'Étudiant'}
          </span>
          <button onClick={signout}>
            <LogOut /> Quitter
          </button>
        </div>
      </header>
      <main className="student-main">
        {dashboardError && (
          <p className="notice error" role="alert">
            Les données académiques ne sont pas chargées : {dashboardError}. Contactez l’administration.
          </p>
        )}
        <div className="student-welcome">
          <div>
            <p className="eyebrow">ESPACE PERSONNEL</p>
            <h1>Bonjour, {user?.full_name?.split(' ')[0] || 'étudiant'}.</h1>
            <p>Retrouvez ici les informations utiles à votre parcours académique.</p>
          </div>
          <StudentAvatar
            photo={user?.photo_url}
            onChange={(url) => setUser((u: any) => ({ ...u, photo_url: url }))}
          />
        </div>
        <div className="student-print-actions">
          <button className="button secondary" onClick={() => window.print()}>
            Imprimer mon relevé <FileText size={15} />
          </button>
        </div>
        <div className="student-profile">
          <div>
            <small>MATRICULE</small>
            <b>{user?.matricule || 'En attente'}</b>
          </div>
          <div>
            <small>FORMATION</small>
            <b>{user?.program || 'Non renseignée'}</b>
          </div>
          <div>
            <small>NIVEAU</small>
            <b>{user?.level || 'À définir'}</b>
          </div>
          <div>
            <small>ANNÉE ACADÉMIQUE</small>
            <b>{user?.academic_year || '—'}</b>
          </div>
        </div>
        {profileItems.length > 0 && (
          <section className="dash-panel" aria-labelledby="student-profile-items-title">
            <h3 id="student-profile-items-title">Mon parcours et ma vie étudiante</h3>
            <p className="muted">{profile?.program || 'Parcours IMGAM'}</p>
            <div className="result-list">
              {profileItems.map((item: any) => (
                <article className="result-row" key={item.id}>
                  <span>
                    <b>{item.title}</b>
                    {item.details && <small>{item.details}</small>}
                  </span>
                  <small>{[item.category, item.academic_year].filter(Boolean).join(' · ')}</small>
                </article>
              ))}
            </div>
          </section>
        )}
        <div className="student-stats">
          {[
            ['Moyenne générale', data?.stats?.average ?? '—'],
            ['Notes publiées', data?.stats?.grades ?? 0],
            ['Absences', data?.stats?.absences ?? 0],
          ].map((x) => (
            <div className="student-stat" key={x[0]}>
              <span>{x[0]}</span>
              <b>{x[1]}</b>
            </div>
          ))}
        </div>
        <div className="dashboard-columns">
          <div className="dash-panel">
            <h3>
              <BookOpen /> Mes cours
            </h3>
            {data?.courses?.length ? (
              data.courses.map((c: any) => (
                <div className="result-row" key={c.id}>
                  <span>
                    {c.title} · {c.code || 'Cours'}
                  </span>
                  <b>{c.semester || ''}</b>
                </div>
              ))
            ) : (
              <p className="muted">Vos cours seront affichés ici dès leur affectation.</p>
            )}
          </div>
          <div className="dash-panel">
            <h3>
              <BarChart3 /> Mes derniers résultats
            </h3>
            {data?.grades?.length ? (
              data.grades.map((g: any) => (
                <div className="result-row" key={g.id}>
                  <span>{g.course}</span>
                  <b>{g.score}/20</b>
                </div>
              ))
            ) : (
              <p className="muted">Aucun résultat publié pour le moment.</p>
            )}
          </div>
          <div className="dash-panel">
            <h3>
              <CalendarDays /> Mon emploi du temps
            </h3>
            {data?.schedule?.length ? (
              data.schedule.map((s: any) => (
                <div className="result-row student-schedule-row" key={s.id}>
                  <span>
                    {
                      ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'][
                        Number(s.day_of_week) % 7
                      ]
                    }{' '}
                    · {s.course}
                    {s.course_code?.startsWith('DEMO-') && <small>Exemple fictif de test</small>}
                    <small>
                      <MapPin size={12} /> Salle de cours : {s.room || 'à confirmer'}
                    </small>
                  </span>
                  <b>
                    {s.start_time?.slice(0, 5)} – {s.end_time?.slice(0, 5)}
                  </b>
                </div>
              ))
            ) : (
              <p className="muted">Votre emploi du temps sera affiché ici dès sa publication.</p>
            )}
          </div>
        </div>
        <div className="dashboard-columns">
          <div className="dash-panel">
            <h3>
              <CalendarDays /> Calendrier académique
            </h3>
            {data?.academicCalendar?.length ? (
              data.academicCalendar.map((item: any) => (
                <div className="result-row" key={item.id}>
                  <span>
                    {item.title}
                    {item.description ? <small className="muted">{item.description}</small> : null}
                  </span>
                  <b>
                    {item.starts_on?.slice(0, 10)}
                    {item.ends_on ? ` – ${item.ends_on.slice(0, 10)}` : ''}
                  </b>
                </div>
              ))
            ) : (
              <p className="muted">Le calendrier académique sera affiché dès sa publication.</p>
            )}
          </div>
          <div className="dash-panel">
            <h3>
              <GraduationCap /> Emploi des examens
            </h3>
            {data?.exams?.length ? (
              data.exams.map((exam: any) => (
                <div className="result-row student-schedule-row" key={exam.id}>
                  <span>
                    {exam.course} · {exam.exam_type || 'Examen'}
                    {exam.course_code?.startsWith('DEMO-') && <small>Exemple fictif de test</small>}
                    <small>
                      <MapPin size={12} /> Salle d’examen : {exam.room || 'à confirmer'}
                    </small>
                  </span>
                  <b>
                    {exam.exam_date?.slice(0, 10)} · {exam.start_time?.slice(0, 5)}–
                    {exam.end_time?.slice(0, 5)}
                  </b>
                </div>
              ))
            ) : (
              <p className="muted">
                Les dates et salles d’examen seront affichées dès leur publication.
              </p>
            )}
          </div>
        </div>
        <div className="dash-panel grade-details">
          <h3>
            <BarChart3 /> Détail de mes notes
          </h3>
          {report?.terms && Object.keys(report.terms).length ? (
            Object.entries(report.terms).map(([term, grades]: any) => {
              const coef = (g: any) => Number(g.coefficient) || 1;
              const totalCoef = grades.reduce((n: number, g: any) => n + coef(g), 0);
              const totalPts = grades.reduce(
                (n: number, g: any) => n + Number(g.score) * coef(g),
                0
              );
              const card = cards.find(
                (c) => [c.semester, c.academic_year].filter(Boolean).join(' · ') === term
              );
              const average = Number(card?.average_score ?? (totalCoef ? totalPts / totalCoef : 0));
              const decision = card?.decision || (average >= 10 ? 'admis' : 'rattrapage');
              const decisionLabel =
                (
                  {
                    admis: 'ADMIS',
                    rattrapage: 'RATTRAPAGE',
                    redoublement: 'REDOUBLEMENT',
                  } as Record<string, string>
                )[decision] || String(decision).toUpperCase();
              const appreciation =
                average >= 16
                  ? 'Très bien'
                  : average >= 14
                    ? 'Bien'
                    : average >= 12
                      ? 'Assez bien'
                      : average >= 10
                        ? 'Passable'
                        : 'Insuffisant';
              return (
                <div className="grade-term" key={term}>
                  <h4>{term}</h4>
                  <div className="grade-table-wrap">
                    <table className="grade-table">
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Intitulé de la matière</th>
                          <th>Note /20</th>
                          <th>Coeff.</th>
                          <th>Points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grades.map((g: any, i: number) => (
                          <tr key={g.course + i}>
                            <td>{g.code || '—'}</td>
                            <td>{g.course}</td>
                            <td className={Number(g.score) < 10 ? 'low' : ''}>
                              {Number(g.score).toFixed(2).replace('.', ',')}
                            </td>
                            <td>{coef(g)}</td>
                            <td>{(Number(g.score) * coef(g)).toFixed(2).replace('.', ',')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="grade-summary">
                    <div className="grade-summary-cell grade-summary-label">
                      MOYENNE
                      <br />
                      GÉNÉRALE
                    </div>
                    <div className="grade-summary-cell grade-summary-value">
                      {average.toFixed(2).replace('.', ',')} / 20
                    </div>
                    <div className="grade-summary-cell grade-summary-label">TOTAL COEFFICIENTS</div>
                    <div className="grade-summary-cell grade-summary-value">{totalCoef}</div>
                    <div className="grade-summary-cell grade-summary-label">Décision</div>
                    <div className="grade-summary-cell grade-summary-value">{decisionLabel}</div>
                    <div className="grade-summary-cell grade-summary-label">Appréciation</div>
                    <div className="grade-summary-cell grade-summary-appreciation">
                      {appreciation}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="muted">
              Le détail de vos notes apparaîtra après publication de votre bulletin.
            </p>
          )}
        </div>
        <div className="dashboard-columns">
          <div className="dash-panel">
            <h3>
              <BarChart3 /> Relevé par période
            </h3>
            {cards.map((c) => (
              <div className="result-row" key={c.id}>
                <span>
                  {c.semester || 'Semestre'} · {c.academic_year || ''}
                </span>
                <b>
                  Moy. {c.average_score ?? '—'}/20
                  {c.rank_position ? ` · Rang ${c.rank_position}` : ''}
                  {c.decision
                    ? ` · ${({ admis: 'Admis', rattrapage: 'Rattrapage', redoublement: 'Redoublement' } as Record<string, string>)[c.decision] || c.decision}`
                    : ''}
                </b>
              </div>
            ))}
            {!report?.grades?.length && !cards.length && (
              <p className="muted">Votre relevé apparaîtra après publication des notes.</p>
            )}
          </div>
          <StudentProfile />
          <div className="dash-panel">
            <h3>
              <FileText /> Ressources pédagogiques
            </h3>
            {data?.resources?.length ? (
              data.resources.map((r: any) => (
                <a className="result-row" href={r.file_url} target="_blank" key={r.id}>
                  {r.title}
                  <Download size={16} />
                </a>
              ))
            ) : (
              <p className="muted">Aucune ressource disponible.</p>
            )}
          </div>
          <div className="dash-panel">
            <h3>
              <FileText /> Mes documents
            </h3>
            <p className="muted doc-hint">
              Vos documents restent privés : seul votre compte peut les voir.
            </p>
            <label className="button upload-button">
              Déposer un document
              <input
                type="file"
                accept="application/pdf,image/*"
                hidden
                onChange={(e) => uploadStudentDocument(e.target.files?.[0])}
              />
            </label>
            {docNotice && <p className="notice">{docNotice}</p>}
            {documents.map((d) => (
              <div className="result-row doc-row" key={d.id}>
                <a href={d.file_url} target="_blank" rel="noreferrer">
                  {d.title}
                  {d.document_type === 'Bulletin importé' && <small> · PDF</small>}
                </a>
                {d.created_at && (
                  <small className="doc-date">
                    {new Date(d.created_at).toLocaleDateString('fr-FR')}
                  </small>
                )}
                <button
                  type="button"
                  className="doc-delete"
                  title="Supprimer ce document"
                  aria-label={`Supprimer ${d.title}`}
                  disabled={deletingDoc === d.id}
                  onClick={() => deleteStudentDocument(d)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
export default function App() {
  const location = useLocation();

  // Révèle progressivement les éléments au défilement. Un MutationObserver prend aussi en
  // charge les blocs affichés plus tard (données chargées par l'API, changement de page).
  useLayoutEffect(() => {
    const SELECTOR = [
      '.hero-copy',
      '.hero-art',
      '.hero-photo',
      '.section-title',
      '.feature-card',
      '.program-card',
      '.domain-card',
      '.news-card',
      '.partners-carousel',
      '.quickfacts > *',
      '.campus',
      '.quote',
      '.contact-band > *',
      '.timeline',
      '.mission-card',
      '.person-card',
      '.president-card',
      '.step',
      '.intro > *',
      '.page-banner > *',
      '.adm-card',
      '.adm-highlights > *',
      '.adm-system > *',
      '.adm-grades > *',
      '.adm-calendar > *',
      '.life-block > *',
      '.life-gallery > *',
      '.life-ceremony > *',
      '.contact-layout > *',
      '.institute-location > *',
      '.mission-grid',
      '.people-subtitle',
      '.dash-panel',
      '.stat-card',
      '.student-stat',
      '.welcome-panel',
      '.reg-card',
      '.insc-section',
      '.insc-wrap > *',
      '.dashboard-columns > *',
      '.section-wrap.narrow > *',
      '.rounded-photo',
      '.admin-toolbar',
    ].join(',');
    const reduced = false; // les animations font partie du design du site
    const supported = typeof IntersectionObserver !== 'undefined';
    let counter = 0;
    const seen = new WeakSet<Element>();

    const observer = supported
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const el = entry.target as HTMLElement;
                el.classList.add('motion-visible');
                observer!.unobserve(el);
                // Le décalage ne sert qu'à l'apparition : on l'enlève ensuite (survol, etc.).
                window.setTimeout(() => el.style.removeProperty('--motion-delay'), 2600);
              }
            });
          },
          { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
        )
      : null;

    const register = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        if (seen.has(el) || el.closest('footer, header')) return;
        seen.add(el);
        if (reduced || !observer) {
          el.classList.add('motion-visible');
          return;
        }
        el.classList.add('motion-reveal');
        el.style.setProperty('--motion-delay', `${(counter++ % 4) * 140}ms`);
        observer.observe(el);
      });
    };

    // Nouvelle page : on repart en haut et on lance les animations avant le premier affichage.
    window.scrollTo(0, 0);
    register(document);
    // Le callback s'exécute avant le rendu : pas de « flash » d'un bloc visible puis masqué.
    const mutations = new MutationObserver(() => register(document));
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer?.disconnect();
      // Sécurité : rien ne doit rester masqué si l'effet est relancé (StrictMode, rechargement).
      document.querySelectorAll('.motion-reveal:not(.motion-visible)').forEach((el) => {
        el.classList.remove('motion-reveal');
      });
    };
  }, [location.pathname]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/institut" element={<StaticPage type="institut" />} />
      <Route path="/formations" element={<StaticPage type="formations" />} />
      <Route path="/admissions" element={<StaticPage type="admissions" />} />
      <Route path="/vie-etudiante" element={<StaticPage type="vie" />} />
      <Route path="/actualites" element={<StaticPage type="actualites" />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/connexion" element={<Login />} />
      <Route path="/inscription" element={<InscriptionFormPage />} />
      <Route path="/creer-compte" element={<Register />} />
      <Route path="/admin/*" element={<Admin />} />
      <Route path="/etudiant/*" element={<Student />} />
      <Route
        path="*"
        element={
          <Layout>
            <section className="section-wrap">
              <h1>Page introuvable</h1>
              <Link className="button" to="/">
                Retour à l’accueil
              </Link>
            </section>
          </Layout>
        }
      />
    </Routes>
  );
}
