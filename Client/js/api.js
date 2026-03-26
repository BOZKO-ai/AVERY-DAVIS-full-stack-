import { API_BASE } from './config.js';

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

export function getToken() {
  try {
    return localStorage.getItem('token');
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (!token) localStorage.removeItem('token');
    else localStorage.setItem('token', token);
  } catch {
    // ignore
  }
}

export function getUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUser(user) {
  try {
    if (!user) localStorage.removeItem('user');
    else localStorage.setItem('user', JSON.stringify(user));
  } catch {
    // ignore
  }
}

export async function apiFetch(path, { method = 'GET', body, auth = false, headers = {} } = {}) {
  const url = `${API_BASE}${path}`;
  const token = getToken();

  const resp = await fetch(url, {
    method,
    headers: {
      ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined
  });

  const data = await resp.json().catch(() => null);
  if (!resp.ok) {
    const msg = data?.error || `Request failed (${resp.status})`;
    throw new ApiError(msg, resp.status, data);
  }
  return data;
}

