import { useEffect, useRef, useState } from 'react';
import { Camera, Eye, Loader2, Trash2, Upload, UserRound, X } from 'lucide-react';
import { api } from '../lib/api';

const VIEW = 280; // taille (px) du cercle de recadrage
const OUT = 512; // taille (px) de la photo enregistrée

type Crop = { img: HTMLImageElement; url: string };

/**
 * Icône utilisateur de l'espace étudiant, comme une photo de profil de réseau social :
 * clic → menu (voir, importer/changer, supprimer) ; après le choix d'un fichier, recadrage
 * circulaire (déplacer + zoom) puis enregistrement.
 */
export default function StudentAvatar({
  photo,
  onChange,
}: {
  photo?: string | null;
  onChange: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  // Ferme le menu au clic extérieur ou avec Échap.
  useEffect(() => {
    if (!menu) return;
    const out = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setMenu(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', out);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', out);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);

  const baseScale = crop ? VIEW / Math.min(crop.img.naturalWidth, crop.img.naturalHeight) : 1;
  const scale = baseScale * zoom;
  const clamp = (x: number, y: number, s = scale) =>
    crop
      ? {
          x: Math.min(0, Math.max(VIEW - crop.img.naturalWidth * s, x)),
          y: Math.min(0, Math.max(VIEW - crop.img.naturalHeight * s, y)),
        }
      : { x, y };

  function pick(file?: File) {
    if (!file) return;
    setError('');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError('Utilisez une image JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Image trop lourde (15 Mo maximum).');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = VIEW / Math.min(img.naturalWidth, img.naturalHeight);
      setZoom(1);
      setPos({
        x: (VIEW - img.naturalWidth * s) / 2,
        y: (VIEW - img.naturalHeight * s) / 2,
      });
      setCrop({ img, url });
    };
    img.onerror = () => setError('Image illisible.');
    img.src = url;
    if (input.current) input.current.value = '';
  }

  function closeCrop() {
    if (crop) URL.revokeObjectURL(crop.url);
    setCrop(null);
  }

  function changeZoom(z: number) {
    if (!crop) return;
    // Zoom autour du centre du cercle.
    const ratio = (baseScale * z) / scale;
    const cx = VIEW / 2;
    setZoom(z);
    setPos(clamp(cx - (cx - pos.x) * ratio, cx - (cx - pos.y) * ratio, baseScale * z));
  }

  async function save() {
    if (!crop) return;
    setBusy(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = OUT;
      const side = VIEW / scale;
      canvas
        .getContext('2d')!
        .drawImage(crop.img, -pos.x / scale, -pos.y / scale, side, side, 0, 0, OUT, OUT);
      const blob: Blob | null = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.9));
      if (!blob) throw new Error('Traitement de la photo impossible.');
      const body = new FormData();
      body.append('photo', new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
      const r = await api<{ photo_url: string }>('/student/photo', { method: 'POST', body });
      onChange(r.photo_url);
      closeCrop();
    } catch (e: any) {
      setError(e.message || 'Import impossible.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setMenu(false);
    if (!confirm('Supprimer votre photo de profil ?')) return;
    setBusy(true);
    try {
      await api('/student/photo', { method: 'DELETE' });
      onChange(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="avatar-edit" ref={box}>
      <button
        type="button"
        className="student-avatar big"
        onClick={() => setMenu(!menu)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-label="Photo de profil"
      >
        {photo ? <img src={photo} alt="Ma photo de profil" /> : <UserRound size={34} />}
        <span className="avatar-camera">
          {busy ? <Loader2 size={14} className="spin" /> : <Camera size={14} />}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => pick(e.target.files?.[0])}
      />

      {menu && (
        <div className="avatar-menu" role="menu">
          {photo && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false);
                setViewing(true);
              }}
            >
              <Eye size={16} /> Voir la photo
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false);
              input.current?.click();
            }}
          >
            <Upload size={16} /> {photo ? 'Changer la photo' : 'Importer une photo'}
          </button>
          {photo && (
            <button type="button" role="menuitem" className="danger" onClick={remove}>
              <Trash2 size={16} /> Supprimer la photo
            </button>
          )}
        </div>
      )}
      {error && !crop && <small className="avatar-error">{error}</small>}

      {viewing && photo && (
        <div className="avatar-modal" onClick={() => setViewing(false)}>
          <button className="avatar-modal-close" aria-label="Fermer">
            <X size={22} />
          </button>
          <img className="avatar-full" src={photo} alt="Ma photo de profil" />
        </div>
      )}

      {crop && (
        <div className="avatar-modal" role="dialog" aria-label="Recadrer la photo">
          <div className="crop-card">
            <div className="crop-head">
              <b>Photo de profil</b>
              <button type="button" onClick={closeCrop} aria-label="Fermer">
                <X size={18} />
              </button>
            </div>
            <p className="crop-hint">Faites glisser pour cadrer, puis ajustez le zoom.</p>
            <div
              className="crop-view"
              style={{ width: VIEW, height: VIEW }}
              onPointerDown={(e) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (d) setPos(clamp(d.x + e.clientX - d.px, d.y + e.clientY - d.py));
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
            >
              <img
                src={crop.url}
                alt=""
                draggable={false}
                style={{
                  width: crop.img.naturalWidth * scale,
                  height: crop.img.naturalHeight * scale,
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                }}
              />
            </div>
            <input
              className="crop-zoom"
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => changeZoom(Number(e.target.value))}
              aria-label="Zoom"
            />
            {error && <small className="avatar-error">{error}</small>}
            <div className="crop-actions">
              <button type="button" className="button secondary" onClick={closeCrop}>
                Annuler
              </button>
              <button type="button" className="button" onClick={save} disabled={busy}>
                {busy ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
