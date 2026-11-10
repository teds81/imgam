import { useEffect, useRef, useState } from 'react';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import { api } from '../lib/api';

export type Notice = {
  id: number;
  title: string;
  message?: string;
  is_read?: number | boolean;
  created_at?: string;
};

/** Cloche de notifications placée en haut de l'espace étudiant (badge = non lues). */
export default function NotificationBell({
  notifications,
  onChange,
}: {
  notifications: Notice[];
  onChange: (n: Notice[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const unread = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  async function readAll() {
    try {
      await api('/student/notifications/read-all', { method: 'PUT' });
      onChange(notifications.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      /* ignoré : la liste reste inchangée */
    }
  }

  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className={unread ? 'bell-button has-unread' : 'bell-button'}
        onClick={() => setOpen(!open)}
        aria-label={`Notifications${unread ? `, ${unread} non lue(s)` : ''}`}
        aria-expanded={open}
      >
        {unread ? <BellRing size={20} /> : <Bell size={20} />}
        {unread > 0 && <span className="bell-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <b>Notifications</b>
            {unread > 0 && (
              <button type="button" onClick={readAll}>
                <CheckCheck size={14} /> Tout marquer comme lu
              </button>
            )}
          </div>
          <div className="bell-list">
            {notifications.length ? (
              notifications.slice(0, 8).map((n) => (
                <div className={n.is_read ? 'bell-item' : 'bell-item unread'} key={n.id}>
                  <b>{n.title}</b>
                  {n.message && <p>{n.message}</p>}
                  {n.created_at && (
                    <small>{new Date(n.created_at).toLocaleDateString('fr-FR')}</small>
                  )}
                </div>
              ))
            ) : (
              <p className="bell-empty">Vous êtes à jour. Aucune notification.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
