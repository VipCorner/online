/* ==========================================================================
   VIP CORNER — main.js
   Shared behaviour: product card rendering, category filtering,
   mobile navigation, scroll reveal.
   ========================================================================== */

/* ---- Product card template ------------------------------------------------ */

function vipProductCard(p) {
  return `
    <article class="product-card reveal">
      <div class="product-media">
        <a href="${p.image}" aria-label="View ${p.name}" tabindex="-1">
          <img src="${p.image}" alt="${p.alt}" loading="lazy" width="760" height="1013">
        </a>
        ${p.isNew ? '<span class="badge-new">New</span>' : ''}
        <div class="product-overlay">
          <button type="button" class="btn btn--small" data-add-to-cart="${p.id}">Add to Bag</button>
        </div>
      </div>
      <div class="product-info">
        <p class="product-cat">${p.category}</p>
        <h3>${p.name}</h3>
        <p class="product-price">${vipFormatPrice(p.price)}</p>
        <button type="button" class="btn btn--ghost btn--small mobile-add" data-add-to-cart="${p.id}">Add to Bag</button>
      </div>
    </article>`;
}

function vipRenderGrid(container, products) {
  if (!container) return;
  container.innerHTML = products.length
    ? products.map(vipProductCard).join('')
    : '<p class="empty-state">No pieces in this category yet — new stock arrives regularly.</p>';
  observeReveals(container);
}

/* ---- Category filtering (collections page) -------------------------------- */

function vipInitFilters() {
  const grid = document.querySelector('[data-filter-grid]');
  const bar = document.querySelector('.filter-bar');
  if (!grid || !bar) return;

  const buttons = bar.querySelectorAll('.filter-btn');

  /* Allow collection cards on other pages to preselect a category: ?cat=Sarees */
  const requested = new URLSearchParams(window.location.search).get('cat');
  const initial = VIP_CATEGORIES.includes(requested) ? requested : 'All';

  function applyFilter(category) {
    const list = category === 'All'
      ? VIP_PRODUCTS
      : VIP_PRODUCTS.filter(p => p.category === category);
    vipRenderGrid(grid, list);
    buttons.forEach(b => {
      const active = b.dataset.filter === category;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  }

  buttons.forEach(btn =>
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter))
  );

  applyFilter(initial);
}

/* ---- Mobile navigation ------------------------------------------------------ */

function vipInitMobileNav() {
  const toggle = document.querySelector('.menu-toggle');
  const panel = document.querySelector('.nav-links');
  const overlay = document.querySelector('.nav-overlay');
  if (!toggle || !panel) return;

  function open() {
    panel.classList.add('is-open');
    overlay && overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    toggle.querySelector('.icon-menu').style.display = 'none';
    toggle.querySelector('.icon-close').style.display = 'block';
    toggle.setAttribute('aria-expanded', 'true');
  }

  function close() {
    panel.classList.remove('is-open');
    overlay && overlay.classList.remove('is-open');
    document.body.style.overflow = '';
    toggle.querySelector('.icon-menu').style.display = 'block';
    toggle.querySelector('.icon-close').style.display = 'none';
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', () =>
    panel.classList.contains('is-open') ? close() : open()
  );
  overlay && overlay.addEventListener('click', close);
  panel.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.addEventListener('resize', () => { if (window.innerWidth > 768) close(); });
}

/* ---- Scroll reveal ------------------------------------------------------------ */

let revealObserver = null;

function observeReveals(root) {
  const targets = (root || document).querySelectorAll('.reveal:not(.is-visible)');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(t => t.classList.add('is-visible'));
    return;
  }
  revealObserver = revealObserver || new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

  targets.forEach(t => revealObserver.observe(t));
}

/* ---- Footer year ----------------------------------------------------------------- */

function vipInitYear() {
  const el = document.querySelector('[data-year]');
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ---- Owner-uploaded products (backend merge) --------------------------------- */

/* Pull products uploaded by the shop owner from the backend API and merge
   them into the shared product list. Falls back silently to the built-in
   collection when the site runs without the server (e.g. opened as files). */
function vipLoadUploadedProducts(done) {
  if (window.location.protocol === 'file:') return done();
  fetch('/api/products')
    .then(r => (r.ok ? r.json() : Promise.reject(new Error('api unavailable'))))
    .then(data => {
      (data.products || []).forEach(p => {
        if (p && p.id && !VIP_PRODUCTS.some(x => x.id === p.id)) {
          VIP_PRODUCTS.push({
            id: String(p.id),
            name: String(p.name),
            category: String(p.category),
            price: Number(p.price) || 0,
            image: String(p.image),
            alt: String(p.alt || p.name),
            isNew: !!p.isNew
          });
        }
      });
      done();
    })
    .catch(() => done());
}

/* ---- Boot -------------------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  vipInitMobileNav();
  vipInitYear();

  /* Render product grids after owner uploads are merged in */
  vipLoadUploadedProducts(() => {
    vipInitFilters();

    /* Grids rendered from shared product data */
    document.querySelectorAll('[data-products]').forEach(grid => {
      const mode = grid.dataset.products;
      const limit = Number(grid.dataset.productsLimit) || Infinity;
      let list = VIP_PRODUCTS;
      if (mode === 'new') list = VIP_PRODUCTS.filter(p => p.isNew);
      vipRenderGrid(grid, list.slice(0, limit));
    });

    observeReveals(document);
  });
});
