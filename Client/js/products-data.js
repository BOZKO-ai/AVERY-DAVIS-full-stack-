import { apiFetch } from './api.js';

const FALLBACK_BASE = 'https://fakestoreapi.com';

function mapFakeProduct(p) {
  return {
    id: Number(p.id),
    name: String(p.title || ''),
    description: String(p.description || ''),
    price: Number(p.price || 0),
    image_url: String(p.image || ''),
    category: String(p.category || 'General'),
    avg_rating: Number(p.rating?.rate || 0),
    review_count: Number(p.rating?.count || 0),
    __source: 'fake'
  };
}

export async function listProducts({ search = '', category = '', limit = 24, offset = 0 } = {}) {
  try {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (category) qs.set('category', category);
    qs.set('limit', String(limit));
    qs.set('offset', String(offset));
    const data = await apiFetch(`/products?${qs.toString()}`);
    return {
      source: 'api',
      total: Number(data.total || 0),
      items: (data.items || []).map((p) => ({ ...p, __source: 'api' }))
    };
  } catch {
    // Fallback to internet sample products
    const resp = await fetch(`${FALLBACK_BASE}/products`);
    const raw = await resp.json();
    let items = Array.isArray(raw) ? raw.map(mapFakeProduct) : [];
    if (category) items = items.filter((p) => p.category === category);
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    const total = items.length;
    items = items.slice(offset, offset + limit);
    return { source: 'fake', total, items };
  }
}

export async function getProduct({ id, source }) {
  if (source === 'fake') {
    const resp = await fetch(`${FALLBACK_BASE}/products/${encodeURIComponent(id)}`);
    const raw = await resp.json();
    return mapFakeProduct(raw);
  }
  const p = await apiFetch(`/products/${encodeURIComponent(id)}`);
  return { ...p, __source: 'api' };
}

