/* ==========================================================================
   VIP CORNER — admin.js
   Owner panel logic: login, upload (multipart), list + delete uploads.
   ========================================================================== */

(() => {
  'use strict';

  const TOKEN_KEY = 'vip-corner-admin-token';

  const $ = sel => document.querySelector(sel);

  const loginView = $('#login-view');
  const dashboardView = $('#dashboard-view');
  const loginForm = $('#login-form');
  const loginError = $('#login-error');

  const uploadForm = $('#upload-form');
  const imageInput = $('#image-input');
  const imagePreview = $('#image-preview');
  const dropzone = $('#dropzone');
  const dropzoneText = $('#dropzone-text');
  const uploadBtn = $('#upload-btn');
  const uploadStatus = $('#upload-status');
  const uploadError = $('#upload-error');
  const uploadList = $('#upload-list');
  const logoutBtn = $('#logout-btn');

  let selectedFile = null;

  const token = () => sessionStorage.getItem(TOKEN_KEY) || '';

  /* ---- Session handling ------------------------------------------------------------ */

  function showDashboard() {
    loginView.hidden = true;
    dashboardView.hidden = false;
    logoutBtn.hidden = false;
    refreshList();
  }

  function showLogin() {
    dashboardView.hidden = true;
    loginView.hidden = false;
    logoutBtn.hidden = true;
    sessionStorage.removeItem(TOKEN_KEY);
  }

  logoutBtn.addEventListener('click', showLogin);

  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    loginError.hidden = true;
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: $('#password').value })
      });
      const data = await res.json();
      if (!res.ok || !data.token) throw new Error(data.error || 'Login failed');
      sessionStorage.setItem(TOKEN_KEY, data.token);
      showDashboard();
    } catch (err) {
      loginError.textContent = err.message;
      loginError.hidden = false;
    }
  });

  /* ---- Photo picker ------------------------------------------------------------------ */

  function setFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    selectedFile = file;
    imagePreview.src = URL.createObjectURL(file);
    imagePreview.hidden = false;
    dropzoneText.hidden = true;
  }

  imageInput.addEventListener('change', () => setFile(imageInput.files[0]));

  ['dragover', 'dragenter'].forEach(ev =>
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('is-drag'); })
  );
  ['dragleave', 'drop'].forEach(ev =>
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('is-drag'); })
  );
  dropzone.addEventListener('drop', e => setFile(e.dataTransfer.files[0]));

  /* ---- Upload ------------------------------------------------------------------------ */

  function flash(el, message, ms = 4000) {
    el.textContent = message;
    el.hidden = false;
    setTimeout(() => { el.hidden = true; }, ms);
  }

  uploadForm.addEventListener('submit', async e => {
    e.preventDefault();
    uploadError.hidden = true;
    uploadStatus.hidden = true;

    if (!selectedFile) {
      flash(uploadError, 'Please choose a dress photo first.');
      return;
    }

    const fd = new FormData();
    fd.append('image', selectedFile);
    fd.append('name', $('#name').value.trim());
    fd.append('price', $('#price').value);
    fd.append('category', $('#category').value);
    fd.append('isNew', $('#isNew').checked ? 'true' : 'false');

    uploadBtn.disabled = true;
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token() },
        body: fd
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Upload failed');

      uploadForm.reset();
      selectedFile = null;
      imagePreview.hidden = true;
      imagePreview.removeAttribute('src');
      dropzoneText.hidden = false;
      flash(uploadStatus, 'Uploaded! "' + data.product.name + '" is now live on the website.');
      refreshList();
    } catch (err) {
      flash(uploadError, err.message);
    } finally {
      uploadBtn.disabled = false;
    }
  });

  /* ---- List + delete ------------------------------------------------------------------- */

  async function refreshList() {
    uploadList.innerHTML = '<p class="list-loading">Loading…</p>';
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      const items = data.products || [];

      if (!items.length) {
        uploadList.innerHTML = '<p class="list-empty">No uploads yet. Your first uploaded dress will appear here.</p>';
        return;
      }

      uploadList.innerHTML = '';
      items.forEach(p => {
        const row = document.createElement('div');
        row.className = 'upload-item';
        row.innerHTML = `
          <img src="${p.image}" alt="${p.name}">
          <div>
            <p class="item-name">${p.name}${p.isNew ? ' <span class="badge-new">New</span>' : ''}</p>
            <p class="item-meta">${p.category} · Tk ${Number(p.price).toLocaleString('en-IN')}</p>
          </div>
          <button type="button" class="item-del">Remove</button>`;
        row.querySelector('.item-del').addEventListener('click', async () => {
          if (!confirm('Remove "' + p.name + '" from the website?')) return;
          const r = await fetch('/api/products/' + p.id, {
            method: 'DELETE',
            headers: { Authorization: 'Bearer ' + token() }
          });
          if (r.ok) refreshList();
        });
        uploadList.appendChild(row);
      });
    } catch {
      uploadList.innerHTML = '<p class="list-empty">Could not load the list. Is the server running?</p>';
    }
  }

  /* ---- Boot -------------------------------------------------------------------------- */

  document.querySelector('[data-year]').textContent = String(new Date().getFullYear());
  if (token()) {
    /* Verify the saved token before opening the dashboard */
    fetch('/api/products').then(() => showDashboard()).catch(showLogin);
  } else {
    showLogin();
  }
})();
