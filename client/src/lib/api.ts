const API = '/api';
export function token() {
  return localStorage.getItem('imgam_token') || '';
}
export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token()) headers.set('Authorization', `Bearer ${token()}`);
  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({ message: 'Réponse serveur invalide.' }));
  if (!res.ok) throw new Error(data.message || 'Une erreur est survenue.');
  return data as T;
}
export function logout() {
  localStorage.removeItem('imgam_token');
  localStorage.removeItem('imgam_user');
}
