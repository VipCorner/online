/* ==========================================================================
   VIP CORNER — server.js
   Zero-dependency Node.js backend for the owner's collection manager.
   Serves the static website + REST API for uploading new dresses.

   Environment:
     PORT            — HTTP port (default 3000)
     ADMIN_PASSWORD  — owner panel password (default: vipcorner2026)
     DATA_DIR        — where uploads + products.json live (default ./data)
   ========================================================================== */

'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'vipcorner2026';
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

const CATEGORIES = ['Three Piece', 'Kurtis', 'Sarees', 'Unstitched'];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; /* 8 MB */
const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif'
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/* ---- Tiny JSON file store ------------------------------------------------- */

function readProducts() {
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeProducts(list) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(list, null, 2));
}

/* ---- Admin sessions --------------------------------------------------------- */

const sessions = new Map(); /* token -> expiry ms */
const SESSION_TTL = 12 * 60 * 60 * 1000; /* 12 hours */

function createToken() {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, Date.now() + SESSION_TTL);
  return token;
}

function validToken(token) {
  if (!token || !sessions.has(token)) return false;
  if (Date.now() > sessions.get(token)) {
    sessions.delete(token);
    return false;
  }
  return true;
}

setInterval(() => {
  const now = Date.now();
  for (const [t, exp] of sessions) if (now > exp) sessions.delete(t);
}, 60 * 60 * 1000).unref();

/* ---- HTTP helpers ------------------------------------------------------------ */

function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function bearerToken(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

/* ---- Multipart/form-data parser (buffer based, no dependencies) -------------- */

function parseMultipart(buf, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  if (!m) return null;
  const boundary = Buffer.from('--' + (m[1] || m[2]));

  const fields = {};
  const files = [];
  let pos = buf.indexOf(boundary);

  while (pos !== -1) {
    const lineEnd = pos + boundary.length;
    /* '--' right after boundary means final boundary */
    if (buf[lineEnd] === 0x2d && buf[lineEnd + 1] === 0x2d) break;

    const headStart = lineEnd + 2; /* skip CRLF */
    const headEnd = buf.indexOf('\r\n\r\n', headStart);
    if (headEnd === -1) break;
    const head = buf.slice(headStart, headEnd).toString('utf8');
    const bodyStart = headEnd + 4;
    const nextBoundary = buf.indexOf(boundary, bodyStart);
    if (nextBoundary === -1) break;
    const body = buf.slice(bodyStart, nextBoundary - 2); /* strip trailing CRLF */

    const disp = /content-disposition:\s*form-data;([^\r\n]*)/i.exec(head);
    const nameM = /name="([^"]*)"/i.exec(disp ? disp[1] : '');
    const fileM = /filename="([^"]*)"/i.exec(disp ? disp[1] : '');
    const typeM = /content-type:\s*([^\r\n]+)/i.exec(head);

    if (nameM) {
      if (fileM && fileM[1]) {
        files.push({
          field: nameM[1],
          filename: fileM[1],
          contentType: typeM ? typeM[1].trim().toLowerCase() : '',
          data: body
        });
      } else {
        fields[nameM[1]] = body.toString('utf8');
      }
    }
    pos = nextBoundary;
  }
  return { fields, files };
}

function safeExt(filename, mime) {
  const extFromName = path.extname(filename || '').toLowerCase();
  if (/^\.(jpe?g|png|webp|gif|avif)$/.test(extFromName)) return extFromName;
  return ALLOWED_IMAGE_TYPES[mime] || '.jpg';
}

/* ---- API handlers -------------------------------------------------------------- */

function handleApi(req, res, pathname) {
  /* Login */
  if (pathname === '/api/login' && req.method === 'POST') {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 10_000) req.destroy(); });
    req.on('end', () => {
      try {
        const { password } = JSON.parse(raw || '{}');
        if (password === ADMIN_PASSWORD) {
          return sendJSON(res, 200, { ok: true, token: createToken() });
        }
        sendJSON(res, 401, { ok: false, error: 'Wrong password' });
      } catch {
        sendJSON(res, 400, { ok: false, error: 'Bad request' });
      }
    });
    return;
  }

  /* Public: uploaded products */
  if (pathname === '/api/products' && req.method === 'GET') {
    const list = readProducts().map(p => ({
      id: p.id, name: p.name, category: p.category,
      price: p.price, image: p.image, alt: p.alt,
      isNew: !!p.isNew, createdAt: p.createdAt
    }));
    return sendJSON(res, 200, { ok: true, products: list });
  }

  /* Owner: upload a new product */
  if (pathname === '/api/products' && req.method === 'POST') {
    if (!validToken(bearerToken(req))) {
      return sendJSON(res, 401, { ok: false, error: 'Please log in first' });
    }
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > MAX_IMAGE_BYTES + 1_000_000) req.destroy();
      chunks.push(c);
    });
    req.on('end', () => {
      const parsed = parseMultipart(Buffer.concat(chunks), req.headers['content-type'] || '');
      if (!parsed) return sendJSON(res, 400, { ok: false, error: 'Invalid form data' });

      const { fields, files } = parsed;
      const image = files.find(f => f.field === 'image');
      const name = (fields.name || '').trim().slice(0, 100);
      const price = Number(fields.price);
      const category = CATEGORIES.includes(fields.category) ? fields.category : '';
      const isNew = fields.isNew === 'on' || fields.isNew === 'true';

      if (!name) return sendJSON(res, 400, { ok: false, error: 'Dress name is required' });
      if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
        return sendJSON(res, 400, { ok: false, error: 'Price must be a positive number' });
      }
      if (!category) return sendJSON(res, 400, { ok: false, error: 'Please choose a category' });
      if (!image) return sendJSON(res, 400, { ok: false, error: 'Please choose a dress photo' });
      if (image.data.length === 0 || image.data.length > MAX_IMAGE_BYTES) {
        return sendJSON(res, 400, { ok: false, error: 'Photo must be under 8 MB' });
      }
      if (!ALLOWED_IMAGE_TYPES[image.contentType]) {
        return sendJSON(res, 400, { ok: false, error: 'Photo must be JPG, PNG, WebP, GIF or AVIF' });
      }

      const id = 'up-' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
      const filename = id + safeExt(image.filename, image.contentType);
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), image.data);

      const product = {
        id,
        name,
        category,
        price: Math.round(price),
        image: '/uploads/' + filename,
        alt: name,
        isNew,
        createdAt: new Date().toISOString()
      };
      const list = readProducts();
      list.unshift(product);
      writeProducts(list);
      sendJSON(res, 200, { ok: true, product });
    });
    return;
  }

  /* Owner: delete an uploaded product */
  const delMatch = /^\/api\/products\/([a-z0-9-]+)$/i.exec(pathname);
  if (delMatch && req.method === 'DELETE') {
    if (!validToken(bearerToken(req))) {
      return sendJSON(res, 401, { ok: false, error: 'Please log in first' });
    }
    const id = delMatch[1];
    const list = readProducts();
    const idx = list.findIndex(p => p.id === id);
    if (idx === -1) return sendJSON(res, 404, { ok: false, error: 'Product not found' });

    const [removed] = list.splice(idx, 1);
    writeProducts(list);
    /* Best effort: remove the image file too */
    if (removed.image && removed.image.startsWith('/uploads/')) {
      const imgPath = path.join(UPLOAD_DIR, path.basename(removed.image));
      if (imgPath.startsWith(UPLOAD_DIR)) fs.unlink(imgPath, () => {});
    }
    return sendJSON(res, 200, { ok: true });
  }

  sendJSON(res, 404, { ok: false, error: 'Not found' });
}

/* ---- Static file serving ---------------------------------------------------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function serveStatic(req, res, pathname) {
  let filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  if (pathname === '/' || pathname === '') filePath = path.join(ROOT, 'index.html');

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 — Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function serveUpload(req, res, pathname) {
  const filePath = path.normalize(path.join(UPLOAD_DIR, pathname.slice('/uploads/'.length)));
  if (!filePath.startsWith(UPLOAD_DIR)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 — Not Found');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'public, max-age=3600'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---- Server ------------------------------------------------------------------------ */

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent((req.url || '/').split('?')[0]);

  if (pathname.startsWith('/api/')) return handleApi(req, res, pathname);
  if (pathname.startsWith('/uploads/')) return serveUpload(req, res, pathname);
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405); return res.end('Method Not Allowed');
  }
  serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`VIP CORNER server running at http://${HOST}:${PORT}`);
  console.log(`Owner panel: http://${HOST}:${PORT}/admin.html  (data: ${DATA_DIR})`);
});
