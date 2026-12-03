const API = '/api';
export function setToken(token) { if (token) localStorage.setItem('token', token); else localStorage.removeItem('token'); }
export async function api(path, options = {}) {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}
