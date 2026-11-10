import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Handshake, Music2, Trophy } from 'lucide-react';
import { FacebookButton } from './ContactInfo';
import { api } from '../lib/api';

const A = '/assets/';

const PILLARS = [
  { icon: Trophy, title: 'Sport', text: 'Matchs, entraînements et esprit d’équipe.' },
  { icon: Music2, title: 'Musique', text: 'Chorale, saxophone et scène ouverte aux talents.' },
  {
    icon: GraduationCap,
    title: 'Cérémonies',
    text: 'Des moments forts, jusqu’à la sortie de promotion.',
  },
  {
    icon: Handshake,
    title: 'Rencontres',
    text: 'Un campus où l’on apprend, échange et crée des liens.',
  },
];

type Life = { id: number; section: string; title: string; image_url: string };

/** Contenu affiché si la base n'est pas joignable (même contenu que le jeu de données initial). */
const DEFAULT_LIFE: Life[] = [
  ['sport', 'L’équipe de basket de l’IMGAM', 'imgam-equipe-basket.png'],
  ['sport', 'Un temps mort pendant un match', 'imgam-sport-match.jpg'],
  ['musique', 'Saxophonistes en répétition', 'imgam-musique-saxophone.jpg'],
  ['musique', 'La chorale sur scène', 'imgam-musique-choeur.jpg'],
  ['ceremonie', 'Cérémonie de sortie de promotion de l’IMGAM', 'imgam-sortie-promotion.jpg'],
  ['galerie', 'Étudiants en salle de cours', 'imgam-salle-de-classe.jpg'],
  ['galerie', 'Étudiants qui se retrouvent entre deux cours', 'imgam-campus-banc.jpg'],
  ['galerie', 'Interview sur le campus', 'imgam-interview-campus.jpg'],
  ['galerie', 'La cour du campus d’Ivandry', 'imgam-cour-campus.jpg'],
  ['galerie', 'Le bâtiment de l’IMGAM', 'imgam-facade-campus.jpg'],
].map(([section, title, f], i) => ({ id: -i - 1, section, title, image_url: A + f }));

/** Photos de la rubrique « vie étudiante », lues dans la base (table student_life). */
function useLife() {
  const [rows, setRows] = useState<Life[] | null>(null);
  useEffect(() => {
    api<Life[]>('/public/student-life')
      .then(setRows)
      .catch(() => setRows(DEFAULT_LIFE));
  }, []);
  const list = rows ?? DEFAULT_LIFE;
  const by = (section: string) => list.filter((r) => r.section === section);
  const one = (section: string, i = 0): Life | undefined => by(section)[i];
  return { by, one };
}

/** Page « Vie étudiante » : sport, musique, cérémonies et rencontres. */
export default function VieEtudiante() {
  const { by, one } = useLife();
  const sport = [one('sport', 0), one('sport', 1)];
  const music = [one('musique', 0), one('musique', 1)];
  const promo = one('ceremonie');
  return (
    <>
      <section className="life-hero">
        <div className="life-hero-copy">
          <p className="eyebrow">VIE ÉTUDIANTE</p>
          <h1>
            Apprendre, partager <em>et s’épanouir.</em>
          </h1>
          <p className="lead">
            La vie à l’IMGAM se construit aussi à travers les rencontres, les activités et les
            projets collectifs : le sport, la musique et les grands moments de l’année.
          </p>
          <div className="actions">
            <Link className="button" to="/actualites">
              Voir les actualités <ArrowRight size={16} />
            </Link>
            <FacebookButton />
          </div>
        </div>
        <div className="life-mosaic">
          {[sport[0], music[1], music[0]].map(
            (r, i) =>
              r && <img key={r.id} className={`m${i + 1}`} src={r.image_url} alt={r.title} />
          )}
        </div>
      </section>

      <section className="life-pillars">
        {PILLARS.map(({ icon: Icon, title, text }) => (
          <article key={title}>
            <span>
              <Icon size={22} />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <section className="section-wrap life-block">
        {sport[0] && (
          <figure className="life-photo">
            <img src={sport[0].image_url} alt={sport[0].title} loading="lazy" />
            <figcaption>{sport[0].title}</figcaption>
          </figure>
        )}
        <div>
          <p className="eyebrow">Sport</p>
          <h2>Le sport, école de l’esprit d’équipe</h2>
          <p>
            Sur le terrain, les étudiants de l’IMGAM apprennent la discipline, la solidarité et le
            fair-play : des qualités qui comptent autant dans le monde professionnel.
          </p>
          {sport[1] && (
            <figure className="life-inline">
              <img src={sport[1].image_url} alt={sport[1].title} loading="lazy" />
              <figcaption>{sport[1].title}</figcaption>
            </figure>
          )}
        </div>
      </section>

      <section className="life-music">
        <div className="life-music-inner">
          <div className="life-music-copy">
            <p className="eyebrow">Musique</p>
            <h2>La musique, une autre façon de s’exprimer</h2>
            <p>
              Choristes, chanteurs, saxophonistes et musiciens : les talents de l’IMGAM se
              retrouvent sur scène lors des cérémonies et des temps forts de l’institut.
            </p>
          </div>
          {music[0] && (
            <figure className="life-music-main">
              <img src={music[0].image_url} alt={music[0].title} loading="lazy" />
              <figcaption>{music[0].title}</figcaption>
            </figure>
          )}
          {music[1] && (
            <figure className="life-music-side">
              <img src={music[1].image_url} alt={music[1].title} loading="lazy" />
              <figcaption>{music[1].title}</figcaption>
            </figure>
          )}
        </div>
      </section>

      <section className="section-wrap life-ceremony">
        <div className="section-title">
          <p className="eyebrow">Sortie de promotion</p>
          <h2>Des diplômés prêts à entrer dans la vie professionnelle</h2>
          <p>
            Chaque année, la sortie de promotion rassemble étudiants, familles et équipes de
            l’institut pour célébrer la réussite.
          </p>
        </div>
        {promo && (
          <img className="life-wide" src={promo.image_url} alt={promo.title} loading="lazy" />
        )}
      </section>

      <section className="section-wrap life-gallery">
        <div className="section-title">
          <p className="eyebrow">Au quotidien</p>
          <h2>Un campus vivant</h2>
          <p>
            À l’IMGAM, nous encourageons la curiosité, le sens des responsabilités et
            l’apprentissage par l’expérience.
          </p>
        </div>
        <div className="gallery-grid">
          {by('galerie').map((r) => (
            <img key={r.id} src={r.image_url} alt={r.title} loading="lazy" />
          ))}
        </div>
        <div className="center">
          <Link className="button" to="/contact">
            Nous contacter
          </Link>
        </div>
      </section>
    </>
  );
}
