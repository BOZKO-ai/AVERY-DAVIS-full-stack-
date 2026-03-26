const CART_API_URL = '/api/cart.php';

function getCsrfToken() {
  const el = document.querySelector('meta[name="csrf-token"]');
  return el ? el.getAttribute('content') : '';
}

function updateCartBadge(count) {
  const badge = document.getElementById('cartBadge');
  if (badge) badge.textContent = String(count ?? 0);
}

function formatMoney(n) {
  const num = Number(n ?? 0);
  return '$' + num.toFixed(2);
}

function safeImage(path) {
  if (path && String(path).trim() !== '') return path;
  return '/assets/img/products/placeholder.svg';
}

function renderCart(items, subtotal) {
  const emptyState = document.getElementById('cartEmptyState');
  const cartTable = document.getElementById('cartTable');
  const cartItemsEl = document.getElementById('cartItems');
  const checkoutStatus = document.getElementById('checkoutStatus');

  if (!cartItemsEl) return; // Only cart page uses full render.

  if (!items || items.length === 0) {
    if (emptyState) emptyState.style.display = '';
    if (cartTable) cartTable.style.display = 'none';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';
  if (cartTable) cartTable.style.display = '';

  cartItemsEl.innerHTML = '';

  for (const it of items) {
    const productId = it.product_id;
    const qty = it.quantity;
    const img = safeImage(it.image_path);
    const name = it.name;
    const unitPrice = it.price;
    const lineTotal = it.line_total;

    const row = document.createElement('div');
    row.className = 'card cartRow';
    row.setAttribute('data-product-row', '');
    row.setAttribute('data-product-id', String(productId));
    row.innerHTML = `
      <div class="thumb" style="border-radius:12px;">
        <img src="${img}" alt="${String(name).replace(/\"/g, '&quot;')}" loading="lazy" />
      </div>
      <div>
        <div style="font-weight:850;">${String(name)}</div>
        <div class="muted" style="font-size:13px;">Unit: ${formatMoney(unitPrice)}</div>
      </div>
      <div>
        <div class="qtyInput">
          <button class="iconButton" type="button" data-action="dec" data-product-id="${productId}" aria-label="Decrease quantity">-</button>
          <input type="number" min="1" value="${qty}" data-qty-input data-product-id="${productId}" />
          <button class="iconButton" type="button" data-action="inc" data-product-id="${productId}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:900;">${formatMoney(lineTotal)}</div>
        <div style="margin-top:8px;">
          <button class="btn btn--ghost" type="button" data-action="remove" data-product-id="${productId}">Remove</button>
        </div>
      </div>
    `;
    cartItemsEl.appendChild(row);
  }

  // Update subtotal display
  const subtotalCards = cartTable.querySelectorAll('.card');
  // We render a subtotal card just before checkout button, so update the first one containing "Subtotal".
  // Fallback: just update any element that matches our server markup.
  const subtotalText = cartTable.querySelector('div[style*="font-size:18px"]');
  if (subtotalText && subtotalText.textContent) {
    // If our layout changes, this could be wrong. Still a best-effort.
    subtotalCards.forEach(() => {});
  }

  const subtotalValueEl = cartTable.querySelector('#subtotalValue');
  if (subtotalValueEl) subtotalValueEl.textContent = formatMoney(subtotal);

  if (checkoutStatus) checkoutStatus.textContent = '';
}

async function postCart(action, payload = {}) {
  const form = new URLSearchParams();
  form.set('action', action);
  form.set('csrf_token', getCsrfToken());

  for (const [k, v] of Object.entries(payload)) {
    if (v === undefined || v === null) continue;
    form.set(k, String(v));
  }

  const resp = await fetch(CART_API_URL, {
    method: 'POST',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    body: form
  });

  const data = await resp.json().catch(() => null);
  if (!resp.ok || !data) {
    const msg = data?.error || 'Cart request failed.';
    throw new Error(msg);
  }
  if (!data.success) {
    throw new Error(data.error || 'Cart request failed.');
  }
  return data;
}

document.addEventListener('click', async (e) => {
  const btn = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
  if (!btn) return;
  const action = btn.getAttribute('data-action');
  const productId = btn.getAttribute('data-product-id');

  // Handle product-card add-to-cart
  if (action === 'add' && productId) {
    try {
      const data = await postCart('add', { product_id: productId, quantity: 1 });
      updateCartBadge(data.cart_count);
    } catch (err) {
      alert(err.message);
    }
    return;
  }

  // Cart page controls
  if ((action === 'remove' || action === 'inc' || action === 'dec') && productId) {
    const qtyInput = btn.closest('.cartRow')?.querySelector('[data-qty-input][data-product-id="' + productId + '"]');
    const currentQty = qtyInput ? Number(qtyInput.value || 0) : 0;
    try {
      if (action === 'remove') {
        const data = await postCart('remove', { product_id: productId });
        updateCartBadge(data.cart_count);
        renderCart(data.items, data.subtotal);
      } else if (action === 'inc') {
        const nextQty = Math.max(1, currentQty + 1);
        const data = await postCart('update', { product_id: productId, quantity: nextQty });
        updateCartBadge(data.cart_count);
        renderCart(data.items, data.subtotal);
      } else if (action === 'dec') {
        const nextQty = currentQty - 1;
        if (nextQty <= 0) {
          const data = await postCart('remove', { product_id: productId });
          updateCartBadge(data.cart_count);
          renderCart(data.items, data.subtotal);
        } else {
          const data = await postCart('update', { product_id: productId, quantity: nextQty });
          updateCartBadge(data.cart_count);
          renderCart(data.items, data.subtotal);
        }
      }
    } catch (err) {
      alert(err.message);
    }
  }
});

const checkoutBtn = document.getElementById('checkoutBtn');
if (checkoutBtn) {
  checkoutBtn.addEventListener('click', async () => {
    const status = document.getElementById('checkoutStatus');
    try {
      checkoutBtn.disabled = true;
      checkoutBtn.textContent = 'Processing...';
      const data = await postCart('checkout', {});
      if (status) status.textContent = data.message || 'Order placed successfully.';
      updateCartBadge(data.cart_count);
      renderCart(data.items, data.subtotal);
    } catch (err) {
      if (status) status.textContent = err.message;
    } finally {
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = 'Checkout';
    }
  });
}

// Optional: handle manual quantity edits on cart page
document.addEventListener('change', async (e) => {
  const input = e.target && e.target.matches ? e.target.matches('[data-qty-input]') : false;
  if (!input) return;
  const productId = e.target.getAttribute('data-product-id');
  const qty = Number(e.target.value || 1);
  if (!productId) return;
  if (qty < 1) e.target.value = '1';

  try {
    const data = await postCart('update', { product_id: productId, quantity: e.target.value });
    updateCartBadge(data.cart_count);
    renderCart(data.items, data.subtotal);
  } catch (err) {
    alert(err.message);
  }
});

