import { toast } from './ui.js';

const KEY = 'cart_v1';

export function getCart() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setCart(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  document.dispatchEvent(new CustomEvent('cart:changed'));
}

export function cartCount() {
  return getCart().reduce((sum, it) => sum + Number(it.quantity || 0), 0);
}

export function addToCart(product, quantity = 1) {
  const items = getCart();
  const q = Math.max(1, Number(quantity || 1));
  const existing = items.find((it) => it.product_id === product.id);
  if (existing) existing.quantity += q;
  else
    items.push({
      product_id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      quantity: q,
      source: product.__source || 'api'
    });
  setCart(items);
  toast('Added to cart', 'success');
}

export function updateQty(productId, quantity) {
  const items = getCart();
  const q = Math.max(1, Number(quantity || 1));
  const it = items.find((x) => x.product_id === Number(productId));
  if (!it) return;
  it.quantity = q;
  setCart(items);
}

export function removeFromCart(productId) {
  const items = getCart().filter((x) => x.product_id !== Number(productId));
  setCart(items);
}

export function clearCart() {
  setCart([]);
}

