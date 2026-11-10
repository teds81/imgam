import { Facebook, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { FACEBOOK_LINK, MAP_EMBED, MAP_LINK, PHONES, SITE } from '../siteInfo';

/** Liste des numéros officiels de l'IMGAM. */
export function PhoneList({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={compact ? 'phone-list compact' : 'phone-list'}>
      {PHONES.map((p) => (
        <li key={p.number}>
          <a href={p.href} target={p.whatsapp ? '_blank' : undefined} rel="noreferrer">
            <span className={p.whatsapp ? 'phone-icon whatsapp' : 'phone-icon'}>
              {p.whatsapp ? <MessageCircle size={16} /> : <Phone size={16} />}
            </span>
            <span>
              <b>{p.number}</b>
              <small>{p.label}</small>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function FacebookButton() {
  return (
    <a className="fb-button" href={FACEBOOK_LINK} target="_blank" rel="noreferrer">
      <Facebook size={16} /> Suivre l’IMGAM sur Facebook
    </a>
  );
}

export function MiniMap({ height = 240 }: { height?: number }) {
  return (
    <div className="mini-map">
      <iframe
        title="Localisation de l’IMGAM à Ivandry"
        src={MAP_EMBED}
        style={{ height }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <a className="textlink" href={MAP_LINK} target="_blank" rel="noreferrer">
        Ouvrir l’itinéraire dans Google Maps ↗
      </a>
    </div>
  );
}

/** Section « Nous trouver » : strictement la même carte sur Institut et Contact. */
export function LocationSection({ withContacts = true }: { withContacts?: boolean }) {
  if (!withContacts)
    return (
      <section className="section-wrap location-only">
        <div className="section-title">
          <p className="eyebrow">NOUS TROUVER</p>
          <h2>IMGAM – Ivandry</h2>
          <p>
            <MapPin size={17} /> {SITE.address}
          </p>
        </div>
        <MiniMap height={380} />
      </section>
    );
  return (
    <section className="section-wrap institute-location">
      <div>
        <p className="eyebrow">NOUS TROUVER</p>
        <h2>IMGAM – Ivandry</h2>
        <p>
          <MapPin size={17} /> {SITE.address}
        </p>
        <PhoneList compact />
        <FacebookButton />
      </div>
      <MiniMap height={340} />
    </section>
  );
}

/** Coordonnées de la page Contact (la carte est affichée par LocationSection). */
export function ContactDetails() {
  return (
    <div className="contact-details">
      <h2>Restons en contact.</h2>
      <p>
        <MapPin /> {SITE.address}
      </p>
      <p>
        <Mail /> {SITE.email}
      </p>
      <PhoneList />
      <FacebookButton />
    </div>
  );
}
