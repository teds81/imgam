import nodemailer from 'nodemailer';

/** Adresse qui reçoit les messages envoyés depuis la page Contact. */
export const CONTACT_TO = process.env.CONTACT_TO || 'contact@imgam.ovh';

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  );

let transport: nodemailer.Transporter | null = null;
function getTransport() {
  if (transport) return transport;
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  transport = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
      : undefined,
  });
  return transport;
}

/**
 * Transmet un message du formulaire Contact à CONTACT_TO.
 * Ne bloque jamais l'envoi du formulaire : le message est déjà enregistré en base.
 */
export async function sendContactMail(m: {
  name: string;
  email: string;
  subject?: string;
  message: string;
}) {
  const t = getTransport();
  if (!t) {
    console.warn(
      `Courriel non envoyé : SMTP_HOST n'est pas configuré (le message reste dans l'administration, destinataire prévu : ${CONTACT_TO}).`
    );
    return;
  }
  try {
    await t.sendMail({
      from: process.env.SMTP_FROM || `"Site IMGAM" <${CONTACT_TO}>`,
      to: CONTACT_TO,
      replyTo: `"${m.name.replace(/"/g, '')}" <${m.email}>`,
      subject: `[Site IMGAM] ${m.subject || 'Nouveau message'}`,
      text: `De : ${m.name} <${m.email}>\nObjet : ${m.subject || '—'}\n\n${m.message}`,
      html: `<p><b>De :</b> ${esc(m.name)} &lt;${esc(m.email)}&gt;<br><b>Objet :</b> ${esc(m.subject || '—')}</p><p style="white-space:pre-wrap">${esc(m.message)}</p>`,
    });
  } catch (err) {
    console.error('Envoi du courriel impossible', err);
  }
}
