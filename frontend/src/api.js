const base = (import.meta.env.VITE_API_URL || 'http://localhost:31429/api/v1').replace(/\/$/, '');

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, { method, headers, body: JSON.stringify(body), signal });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.errors?.join(' ') || data.message || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}
