import { apiFetch, setToken, setUser, getUser } from './api.js';

export function isAuthed() {
  return !!getUser();
}

export async function register({ name, email, password }) {
  const data = await apiFetch('/auth/register', { method: 'POST', body: { name, email, password } });
  setToken(data.token);
  setUser(data.user);
  return data.user;
}

export async function login({ email, password }) {
  const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
  setToken(data.token);
  setUser(data.user);
  return data.user;
}

export function logout() {
  setToken(null);
  setUser(null);
}

