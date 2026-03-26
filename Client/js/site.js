import { getUser, getToken } from './api.js';
import { cartCount } from './cart-store.js';

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('theme', theme);
  } catch {
    // ignore
  }
}

function initTheme() {
  const saved = (() => {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null;
    }
  })();

  if (saved === 'dark' || saved === 'light') {
    setTheme(saved);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark ? 'dark' : 'light');
  }

  const btn = document.getElementById('themeToggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      setTheme(current === 'dark' ? 'light' : 'dark');
    });
  }
}

function initNav() {
  const navToggle = document.getElementById('navToggle');
  const nav = document.getElementById('nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      document.body.classList.toggle('nav--open');
      const expanded = document.body.classList.contains('nav--open');
      navToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });

    nav.addEventListener('click', (e) => {
      const a = e.target?.closest?.('a');
      if (a) document.body.classList.remove('nav--open');
    });
  }

  // Active link highlight
  try {
    const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const links = Array.from(document.querySelectorAll('#nav a.navLink'));
    for (const a of links) {
      const href = (a.getAttribute('href') || '').split('?')[0].toLowerCase();
      if (!href) continue;
      if (href === current) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  } catch {
    // ignore
  }
}

function renderAuthUi() {
  const user = getUser();
  const token = getToken();
  const userNameEl = document.getElementById('userName');
  const authLinksEl = document.getElementById('authLinks');
  const logoutBtn = document.getElementById('logoutBtn');

  if (userNameEl) userNameEl.textContent = user?.name ? `Hi, ${user.name}` : '';
  if (authLinksEl) authLinksEl.style.display = user && token ? 'none' : '';
  if (logoutBtn) logoutBtn.style.display = user && token ? '' : 'none';
}

function renderCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (badge) badge.textContent = String(cartCount());
}

function initLogout() {
  const btn = document.getElementById('logoutBtn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const mod = await import('./auth-client.js');
    mod.logout();
    renderAuthUi();
    window.location.href = 'index.html';
  });
}

document.addEventListener('cart:changed', renderCartBadge);

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  renderAuthUi();
  initLogout();
  renderCartBadge();
});

