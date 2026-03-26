const REVIEWS_API_URL = '/api/reviews.php';

function getCsrfToken() {
  const el = document.querySelector('meta[name="csrf-token"]');
  return el ? el.getAttribute('content') : '';
}

function getReviewListEl() {
  return document.getElementById('reviewsList');
}

function setStatus(el, text) {
  if (!el) return;
  el.textContent = text;
}

async function fetchJson(url, options = {}) {
  const resp = await fetch(url, {
    ...options,
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      ...(options.headers || {})
    }
  });

  const data = await resp.json().catch(() => null);
  if (!resp.ok || !data) throw new Error(data?.error || 'Request failed.');
  if (data.success === false) throw new Error(data.error || 'Request failed.');
  return data;
}

document.addEventListener('DOMContentLoaded', () => {
  // Star picker for submission
  const starPicker = document.getElementById('starPicker');
  const starsInput = document.getElementById('reviewStars');
  if (starPicker && starsInput) {
    const buttons = Array.from(starPicker.querySelectorAll('button[data-star]'));

    function renderPicker(value) {
      buttons.forEach((b) => {
        const star = Number(b.getAttribute('data-star'));
        const active = star <= value;
        if (active) {
          b.style.background = 'var(--primary)';
          b.style.color = 'white';
        } else {
          b.style.background = 'transparent';
          b.style.color = 'var(--text)';
        }
      });
    }

    const initValue = Number(starsInput.value || 5);
    renderPicker(initValue);

    buttons.forEach((b) => {
      b.addEventListener('click', () => {
        const v = Number(b.getAttribute('data-star'));
        starsInput.value = String(v);
        renderPicker(v);
      });
    });
  }

  // Load more reviews
  const loadMoreBtn = document.getElementById('loadMoreReviews');
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', async () => {
      const listEl = getReviewListEl();
      if (!listEl) return;
      const offset = Number(listEl.dataset.offset || 0);
      const limit = Number(listEl.dataset.limit || 6);

      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = 'Loading...';

      try {
        const url = `${REVIEWS_API_URL}?action=list&offset=${encodeURIComponent(offset)}&limit=${encodeURIComponent(limit)}`;
        const data = await fetchJson(url, { method: 'GET' });

        const items = data.reviews || [];
        if (items.length === 0) {
          loadMoreBtn.style.display = 'none';
          return;
        }

        for (const r of items) {
          const wrapper = document.createElement('div');
          wrapper.className = 'card reviewCard';
          wrapper.setAttribute('data-review-id', String(r.id));

          const imgHtml = r.image_path
            ? `<div style="margin-top:12px;">
                <div class="thumb">
                  <img src="${r.image_path}" alt="Review image" loading="lazy" />
                </div>
              </div>`
            : '';

          wrapper.innerHTML = `
            <div class="reviewHeader">
              <div>
                <div class="reviewName">${r.reviewer_name ?? ''}</div>
                <div class="muted" style="font-size:13px;">${r.product_name ?? ''} • ${r.created_at ?? ''}</div>
              </div>
              <div>${r.stars_html ?? ''}</div>
            </div>
            <p style="margin:10px 0 0;">${r.comment ?? ''}</p>
            ${imgHtml}
          `;
          listEl.appendChild(wrapper);
        }

        const newOffset = offset + items.length;
        listEl.dataset.offset = String(newOffset);

        const total = Number(listEl.dataset.total || 0);
        if (newOffset >= total) {
          loadMoreBtn.style.display = 'none';
        }
      } catch (err) {
        alert(err.message);
      } finally {
        loadMoreBtn.disabled = false;
        loadMoreBtn.textContent = 'Load more';
      }
    });
  }

  // Submit review
  const reviewForm = document.getElementById('reviewForm');
  if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById('reviewFormStatus');

      try {
        setStatus(statusEl, 'Submitting...');
        const formData = new FormData(reviewForm);
        formData.set('action', 'submit');

        const data = await fetchJson(REVIEWS_API_URL, { method: 'POST', body: formData });
        setStatus(statusEl, data.message || 'Submitted! Thanks.');

        // Clear comment, keep product selection
        const commentEl = document.getElementById('reviewComment');
        if (commentEl) commentEl.value = '';
      } catch (err) {
        setStatus(statusEl, err.message);
      }
    });
  }
});

