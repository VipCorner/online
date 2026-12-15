/* ==========================================================================
   VIP CORNER — cart.js
   Lightweight demo cart: localStorage persistence + slide-in drawer.
   Frontend showcase only — no real checkout, payment or order submission.
   ========================================================================== */

const VIPCart = (() => {
  const STORAGE_KEY = 'vip-corner-cart-v1';

  let items = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(i => i && typeof i.id === 'string' && Number.isFinite(i.qty))
        .map(i => ({ id: i.id, qty: Math.max(1, Math.min(99, Math.floor(i.qty))) }));
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable (private mode) — cart still works for the session */
    }
  }

  function find(id) {
    return items.find(i => i.id === id);
  }

  function product(id) {
    return VIP_PRODUCTS.find(p => p.id === id);
  }

  function add(id) {
    const p = product(id);
    if (!p) return;
    const existing = find(id);
    if (existing) {
      existing.qty = Math.min(99, existing.qty + 1);
    } else {
      items.push({ id, qty: 1 });
    }
    save();
    update();
    renderItems();
    notify(`${p.name} added to your bag`);
    pulseBadge();
  }

  function setQty(id, qty) {
    const item = find(id);
    if (!item) return;
    if (qty <= 0) {
      remove(id);
      return;
    }
    item.qty = Math.min(99, qty);
    save();
    update();
    renderItems();
  }

  function remove(id) {
    const p = product(id);
    items = items.filter(i => i.id !== id);
    save();
    update();
    renderItems();
    if (p) notify(`${p.name} removed`);
  }

  function clear() {
    items = [];
    save();
    update();
    renderItems();
  }

  function count() {
    return items.reduce((sum, i) => sum + i.qty, 0);
  }

  function total() {
    return items.reduce((sum, i) => {
      const p = product(i.id);
      return p ? sum + p.price * i.qty : sum;
    }, 0);
  }

  /* ---- Badge + drawer --------------------------------------------------- */

  let badgeEl = null;

  function update() {
    badgeEl = badgeEl || document.querySelector('.cart-count');
    if (!badgeEl) return;
    const n = count();
    badgeEl.textContent = String(n);
    badgeEl.classList.toggle('is-visible', n > 0);
    badgeEl.setAttribute('aria-label', `${n} item${n === 1 ? '' : 's'} in bag`);
  }

  function pulseBadge() {
    if (!badgeEl) return;
    badgeEl.classList.remove('is-visible');
    /* force reflow so the scale animation replays */
    void badgeEl.offsetWidth;
    update();
  }

  function renderItems() {
    const body = document.querySelector('.cart-body');
    const foot = document.querySelector('.cart-foot');
    if (!body) return;

    if (items.length === 0) {
      body.innerHTML = `
        <div class="cart-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
            <path d="M6 8h12l1 12H5L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>
          </svg>
          <p>Your bag is empty.</p>
          <p class="cart-demo-msg">Beautiful things await — browse the collections to begin.</p>
        </div>`;
      if (foot) foot.hidden = true;
      return;
    }

    body.innerHTML = items.map(i => {
      const p = product(i.id);
      if (!p) return '';
      return `
        <div class="cart-item" data-id="${p.id}">
          <img src="${p.image}" alt="${p.alt}" loading="lazy" width="72" height="92">
          <div>
            <p class="cart-item-name">${p.name}</p>
            <p class="cart-item-cat">${p.category}</p>
            <div class="qty-stepper" aria-label="Quantity for ${p.name}">
              <button type="button" data-action="decrease" aria-label="Decrease quantity">&minus;</button>
              <span class="qty" aria-live="polite">${i.qty}</span>
              <button type="button" data-action="increase" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div>
            <button type="button" class="cart-item-remove" data-action="remove" aria-label="Remove ${p.name} from bag">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>
              </svg>
            </button>
            <p class="cart-item-price">${vipFormatPrice(p.price * i.qty)}</p>
          </div>
        </div>`;
    }).join('');

    if (foot) {
      foot.hidden = false;
      foot.querySelector('.cart-total-amount').textContent = vipFormatPrice(total());
    }
  }

  /* ---- Drawer open / close ---------------------------------------------- */

  let drawerEl = null;
  let overlayEl = null;

  function openDrawer() {
    drawerEl = drawerEl || document.querySelector('.cart-drawer');
    overlayEl = overlayEl || document.querySelector('.cart-overlay');
    if (!drawerEl) return;
    renderItems();
    drawerEl.classList.add('is-open');
    overlayEl && overlayEl.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    const closeBtn = drawerEl.querySelector('.cart-close');
    closeBtn && closeBtn.focus();
  }

  function closeDrawer() {
    drawerEl && drawerEl.classList.remove('is-open');
    overlayEl && overlayEl.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function checkout() {
    notify('This is a design showcase — checkout is not available yet.');
  }

  /* ---- Toast ------------------------------------------------------------- */

  let toastEl = null;
  let toastTimer = null;

  function notify(message) {
    toastEl = toastEl || document.querySelector('.toast');
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  /* ---- Wiring ------------------------------------------------------------ */

  function init() {
    drawerEl = document.querySelector('.cart-drawer');
    overlayEl = document.querySelector('.cart-overlay');
    update();
    renderItems();

    document.querySelectorAll('[data-cart-open]').forEach(btn =>
      btn.addEventListener('click', openDrawer)
    );
    document.querySelectorAll('[data-cart-close]').forEach(btn =>
      btn.addEventListener('click', closeDrawer)
    );
    overlayEl && overlayEl.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeDrawer();
    });

    /* Delegated events inside the drawer */
    drawerEl && drawerEl.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const row = e.target.closest('.cart-item');
      const action = btn.dataset.action;
      if (!row && action !== 'checkout') return;
      const id = row && row.dataset.id;

      if (action === 'increase') setQty(id, find(id).qty + 1);
      if (action === 'decrease') setQty(id, find(id).qty - 1);
      if (action === 'remove') remove(id);
      if (action === 'checkout') checkout();
    });

    /* Delegated add-to-cart anywhere on the page */
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-add-to-cart]');
      if (!btn) return;
      add(btn.dataset.addToCart);
    });

    /* Restore badge on cross-page navigation */
    window.addEventListener('pageshow', update);
  }

  document.addEventListener('DOMContentLoaded', init);

  return { add, remove, setQty, clear, count, total, openDrawer, closeDrawer };
})();
