import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { api } from '../lib/api';

/**
 * Champ d'image/fichier avec import direct depuis l'ordinateur.
 * Le fichier est envoyé dans la médiathèque (/media/upload) et son adresse est
 * enregistrée automatiquement dans le champ : plus besoin de copier/coller une URL.
 * Le champ reste un <input name=...> classique, donc il fonctionne avec FormData.
 */
export default function ImageField({
  name,
  label,
  defaultValue = '',
  accept = 'image/*',
}: {
  name: string;
  label: string;
  defaultValue?: string;
  accept?: string;
}) {
  const [value, setValue] = useState<string>(defaultValue || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const isImage =
    /\.(jpe?g|png|webp|gif|avif|svg)(\?.*)?$/i.test(value) || value.startsWith('/assets/');

  async function send(file?: File) {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const r = await api<{ url: string }>('/media/upload', { method: 'POST', body: form });
      setValue(r.url);
    } catch (e: any) {
      setError(e.message || 'Import impossible.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className="image-field">
      <span className="image-field-label">{label}</span>
      <div className="image-field-box">
        {value && isImage ? (
          <img src={value} alt="Aperçu" />
        ) : (
          <div className="image-field-empty">
            <ImagePlus size={26} />
            <small>{value ? 'Fichier importé' : 'Aucun fichier'}</small>
          </div>
        )}
        <div className="image-field-actions">
          <button
            type="button"
            className="button"
            onClick={() => input.current?.click()}
            disabled={busy}
          >
            <Upload size={15} />{' '}
            {busy ? 'Import en cours…' : value ? 'Remplacer' : 'Importer depuis l’ordinateur'}
          </button>
          {value && (
            <button type="button" className="button secondary" onClick={() => setValue('')}>
              <Trash2 size={15} /> Retirer
            </button>
          )}
          <input
            ref={input}
            type="file"
            accept={accept}
            hidden
            onChange={(e) => send(e.target.files?.[0])}
          />
        </div>
      </div>
      <input
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="…ou collez l’adresse (URL) d’une image"
        aria-label={`${label} (adresse)`}
      />
      {error && <small className="image-field-error">{error}</small>}
    </div>
  );
}
