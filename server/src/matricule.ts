/**
 * Numéro matricule IMGAM : 5 chiffres, de 00001 à 50117 (dernier attribué au moment de la mise à jour),
 * puis 50118, 50119… Les anciens formats (ex. « IMG-2026-00001 ») sont ramenés à leurs 5 chiffres.
 */
export const LAST_KNOWN_MATRICULE = 50117;

export function normalizeMatricule(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const legacy = raw.match(/^IMG-\d{4}-(\d{1,5})$/i);
  const digits = legacy ? legacy[1] : /^\d{1,5}$/.test(raw) ? raw : '';
  if (!digits || Number(digits) < 1) return '';
  return digits.padStart(5, '0');
}

export function isValidMatricule(value: string): boolean {
  return /^\d{5}$/.test(value) && Number(value) >= 1;
}
