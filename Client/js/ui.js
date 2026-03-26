export function formatMoney(n) {
  const num = Number(n || 0);
  return `$${num.toFixed(2)}`;
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function starsHtml(avg) {
  const v = Math.max(0, Math.min(5, Number(avg || 0)));
  const full = Math.round(v * 2) / 2;
  const out = [];
  for (let i = 1; i <= 5; i++) {
    const filled = i <= full;
    out.push(
      `<span class="star ${filled ? 'star--filled' : 'star--empty'}" aria-hidden="true">★</span>`
    );
  }
  return `<span class="starRow" aria-label="Rating ${v.toFixed(1)} out of 5">${out.join('')}</span>`;
}

export function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = 'card';
  el.style.cssText =
    'position:fixed;right:16px;top:82px;z-index:9999;max-width:360px;padding:12px 14px;display:flex;gap:10px;align-items:flex-start;animation: fadeUp .18s ease-out;';

  const color =
    type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--primary)';

  el.innerHTML = `<div style="width:10px;height:10px;border-radius:999px;background:${color};margin-top:6px;"></div>
  <div style="font-weight:700;">${escapeHtml(message)}</div>`;

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

