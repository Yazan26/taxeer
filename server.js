import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createCar, getCar, listCars, updateCar, deleteCar, pendingCars, DATA_DIR } from './lib/db.js';
import { scrapeListing, extractUrl, fmtPlate, normPlate } from './lib/scrape.js';
import { rdwLookup } from './lib/rdw.js';
import { extractFromScreenshots, analyze, ask, findPlate } from './lib/ai.js';

const PORT = +process.env.PORT || 4321;
const CODE = (process.env.APP_CODE || '').trim();
const PUBLIC = path.resolve('public');
const MEDIA = path.join(DATA_DIR, 'media');
const TOKEN = CODE ? crypto.createHash('sha256').update('taxeer:' + CODE).digest('hex').slice(0, 32) : null;

// ---------------- job queue ----------------
const MAX_PARALLEL = 2;
const queue = []; let running = 0;
function enqueue(id) { if (!queue.includes(id)) queue.push(id); pump(); }
function pump() {
  while (running < MAX_PARALLEL && queue.length) {
    const id = queue.shift(); running++;
    processCar(id).catch(e => console.error('job', id, e)).finally(() => { running--; pump(); });
  }
}

const STEP_DEFS = {
  url: [['fetch', 'Advertentie ophalen'], ['photos', "Foto's binnenhalen"], ['rdw', 'Kenteken checken bij RDW'], ['ai', 'Taxateur aan het werk']],
  screenshot: [['fetch', 'Screenshots lezen'], ['rdw', 'Kenteken checken bij RDW'], ['ai', 'Taxateur aan het werk']],
  plate: [['rdw', 'Kenteken checken bij RDW'], ['ai', 'Taxateur aan het werk']],
};

async function processCar(id) {
  let car = getCar(id); if (!car) return;
  const dir = path.join(MEDIA, id); fs.mkdirSync(dir, { recursive: true });
  const steps = STEP_DEFS[car.kind].map(([key, label]) => ({ key, label, state: 'pending', detail: '' }));
  const set = (key, state, detail = '') => {
    const s = steps.find(x => x.key === key); if (!s) return;
    s.state = state; s.detail = detail; car = updateCar(id, { steps });
  };
  updateCar(id, { status: 'running', steps, error: null });

  try {
    let listing = car.listing;
    // 1. listing
    if (car.kind === 'url') {
      set('fetch', 'active');
      listing = await scrapeListing(car.input);
      updateCar(id, { listing });
      set('fetch', 'done', `${listing.source === 'marktplaats' ? 'Marktplaats' : 'AutoScout24'} · ${listing.specs?.length || 0} kenmerken`);

      set('photos', 'active');
      const photos = await downloadPhotos(listing.photos.slice(0, 24), dir);
      updateCar(id, { photos });
      set('photos', 'done', `${photos.length} foto's`);
    } else if (car.kind === 'screenshot') {
      set('fetch', 'active');
      const x = await extractFromScreenshots(dir, car.shots);
      if (x.is_car_ad === false) throw new Error('Dit lijkt geen auto-advertentie te zijn');
      listing = {
        source: 'screenshot', platform: x.platform, title: x.title || [x.make, x.model, x.variant].filter(Boolean).join(' '),
        make: x.make, model: x.model, variant: x.variant, year: x.year, mileage: x.mileage, price: x.price,
        priceLabel: x.price_label || 'Vraagprijs', fuel: x.fuel, transmission: x.transmission, body: x.body,
        powerHp: x.power_hp, color: x.color, plate: fmtPlate(x.plate), description: x.description,
        seller: { name: x.seller_name, type: x.seller_type, city: x.city },
        equipment: x.options || [], specs: (x.other_specs || []), badges: [], photos: [],
      };
      updateCar(id, { listing });
      set('fetch', 'done', listing.plate ? `Kenteken ${listing.plate} gevonden` : 'Geen kenteken zichtbaar');
    } else {
      listing = { source: 'kenteken', plate: fmtPlate(car.input), photos: [], specs: [], badges: [], seller: {} };
    }

    // 2. RDW (find the plate first when the ad does not list it)
    let rdw = null;
    if (!listing.plate && car.kind !== 'plate') {
      set('rdw', 'active', 'Kenteken zoeken in tekst en foto’s');
      const cands = new Set();
      const text = [listing.title, listing.description, ...(listing.specs || []).map(x => x.value)].join(' ').toUpperCase();
      for (const m of text.matchAll(/(?<![A-Z0-9-])([A-Z0-9]{1,3})-([A-Z0-9]{2,3})-([A-Z0-9]{1,3})(?![A-Z0-9-])/g)) {
        const p = m[1] + m[2] + m[3];
        if (p.length === 6 && /[A-Z]/.test(p) && /\d/.test(p)) cands.add(p);
      }
      const files = car.kind === 'url' ? getCar(id).photos : [];
      if (!cands.size && files.length) {
        const plate = await findPlate(dir, pickSpread(files, 6)).catch(() => '');
        if (plate.length === 6) cands.add(plate);
      }
      for (const p of cands) {
        const r = await rdwLookup(p).catch(() => null);
        const mk = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
        if (r?.found && (!listing.make || mk(r.make) === mk(listing.make))) { listing.plate = fmtPlate(p); listing.plateFound = true; break; }
      }
    }
    if (listing.plate) {
      set('rdw', 'active');
      rdw = await rdwLookup(listing.plate).catch(e => ({ error: e.message }));
      if (rdw?.found) {
        // fill gaps from register
        listing.make ||= cap(rdw.make); listing.model ||= cap(rdw.model);
        listing.year ||= rdw.firstAdmission ? +rdw.firstAdmission.slice(0, 4) : null;
        listing.color ||= cap(rdw.color); listing.fuel ||= rdw.fuel;
        if (car.kind === 'plate') listing.title = `${cap(rdw.make)} ${cap(rdw.model)}`;
        updateCar(id, { rdw, listing });
        set('rdw', 'done', [listing.plateFound && `${listing.plate} gevonden op foto's`, rdw.odometerVerdict && `Tellerstand: ${rdw.odometerVerdict}`, rdw.imported && 'import', rdw.openRecall && 'terugroepactie!'].filter(Boolean).join(' · ') || 'Geregistreerd');
      } else {
        if (car.kind === 'plate') throw new Error('Kenteken niet gevonden in het RDW-register');
        set('rdw', 'skip', rdw?.error || 'Niet gevonden');
      }
    } else set('rdw', 'skip', 'Geen kenteken te vinden in advertentie of foto’s');

    // 3. AI
    set('ai', 'active', 'Foto’s, historie en bekende problemen nalopen');
    car = getCar(id);
    const pics = pickSpread(car.photos.length ? car.photos : car.shots, 8);
    const analysis = await analyze(car, dir, pics);
    updateCar(id, { analysis, status: 'done' });
    set('ai', 'done', `Cijfer ${analysis.score.toFixed(1)}`);
  } catch (e) {
    console.error(e);
    const s = steps.find(x => x.state === 'active'); if (s) { s.state = 'error'; s.detail = e.message; }
    updateCar(id, { status: 'error', error: e.message, steps });
  }
}

const cap = s => (s ? String(s).toLowerCase().replace(/(^|[\s-])\p{L}/gu, m => m.toUpperCase()) : s);
const eur = n => (n == null ? '—' : '€ ' + Math.round(n).toLocaleString('nl-NL'));
function pickSpread(arr, n) {
  if (arr.length <= n) return arr;
  return Array.from({ length: n }, (_, i) => arr[Math.round((i * (arr.length - 1)) / (n - 1))]);
}

async function downloadPhotos(urls, dir) {
  const out = [];
  let i = 0;
  async function worker() {
    while (i < urls.length) {
      const idx = i++; const url = urls[idx];
      try {
        const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: new URL(url).origin }, signal: AbortSignal.timeout(15000) });
        if (!r.ok) continue;
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 2000) continue;
        const name = `p${String(idx).padStart(2, '0')}.jpg`;
        fs.writeFileSync(path.join(dir, name), buf);
        out.push(name);
      } catch {}
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return out.sort();
}

// ---------------- http helpers ----------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2' };
const send = (res, code, body, headers = {}) => {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(code, { 'Content-Type': isObj ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8', ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
};
const readBody = req => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > 40e6) { reject(new Error('Te groot')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks)) : {}); } catch (e) { reject(e); } });
  req.on('error', reject);
});
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]));
const authed = req => !TOKEN || cookies(req).tx === TOKEN;
// Secure only over https (e.g. a tunnel); Safari drops Secure cookies on plain http://localhost.
const authCookie = req => `tx=${TOKEN}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;

function serveFile(res, file, cache = 'no-cache') {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': cache });
    fs.createReadStream(file).pipe(res);
  });
}

function summary(c) {
  const a = c.analysis;
  return {
    id: c.id, created_at: c.created_at, kind: c.kind, status: c.status, stage: c.stage, starred: c.starred, error: c.error,
    title: c.listing?.title || (c.kind === 'plate' ? fmtPlate(c.input) : 'Nieuwe check'),
    make: c.listing?.make, model: c.listing?.model, year: c.listing?.year, mileage: c.listing?.mileage, price: c.listing?.price,
    plate: c.listing?.plate, source: c.listing?.source, fuel: c.listing?.fuel, city: c.listing?.seller?.city,
    photo: c.photos?.[0] ? `/media/${c.id}/${c.photos[0]}` : c.shots?.[0] ? `/media/${c.id}/${c.shots[0]}` : null,
    score: a?.score ?? null, verdict: a?.verdict ?? null, headline: a?.headline ?? null,
    step: c.steps?.find(s => s.state === 'active')?.label || null,
    progress: c.steps?.length ? c.steps.filter(s => s.state === 'done' || s.state === 'skip').length / c.steps.length : 0,
  };
}

// ---------------- routes ----------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    // magic link login: /?c=CODE
    if (CODE && url.searchParams.get('c') === CODE) {
      url.searchParams.delete('c');
      return send(res, 302, '', { Location: url.pathname + (url.search || ''), 'Set-Cookie': authCookie(req) });
    }
    if (p === '/api/login' && req.method === 'POST') {
      const { code } = await readBody(req);
      if (!CODE || String(code || '').trim().toLowerCase() === CODE.toLowerCase()) return send(res, 200, { ok: true }, { 'Set-Cookie': authCookie(req) });
      return send(res, 401, { error: 'Onjuiste code' });
    }
    if (p === '/api/me') return send(res, 200, { authed: authed(req) });
    if (p === '/share' && req.method === 'POST') { req.resume(); return send(res, 303, '', { Location: '/#/new' }); }

    if (p === '/manifest.webmanifest') {
      const m = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'manifest.webmanifest'), 'utf8'));
      if (CODE && authed(req)) m.start_url = `/?c=${encodeURIComponent(CODE)}`;
      return send(res, 200, JSON.stringify(m), { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'no-cache' });
    }

    if (p.startsWith('/api/') || p.startsWith('/media/')) {
      if (!authed(req)) return send(res, 401, { error: 'login' });
    }

    if (p.startsWith('/media/')) {
      const [, , id, file] = p.split('/');
      if (!/^[\w-]+$/.test(id) || !/^[\w.-]+$/.test(file)) return send(res, 400, 'bad');
      return serveFile(res, path.join(MEDIA, id, file), 'public, max-age=31536000, immutable');
    }

    if (p === '/api/cars' && req.method === 'GET') return send(res, 200, listCars().map(summary));

    if (p === '/api/cars' && req.method === 'POST') {
      const body = await readBody(req);
      const id = crypto.randomBytes(6).toString('base64url');
      if (body.images?.length) {
        const dir = path.join(MEDIA, id); fs.mkdirSync(dir, { recursive: true });
        const shots = body.images.slice(0, 8).map((b64, i) => {
          const name = `s${i}.jpg`;
          fs.writeFileSync(path.join(dir, name), Buffer.from(String(b64).replace(/^data:[^,]+,/, ''), 'base64'));
          return name;
        });
        createCar({ id, kind: 'screenshot', input: null });
        updateCar(id, { shots });
      } else if (body.plate && normPlate(body.plate).length >= 6) {
        createCar({ id, kind: 'plate', input: normPlate(body.plate) });
      } else {
        const link = extractUrl(body.url || body.text);
        if (!link) return send(res, 400, { error: 'Geen link gevonden. Plak een Marktplaats- of AutoScout24-link.' });
        const host = new URL(link).hostname;
        if (!/marktplaats|autoscout24|2dehands/.test(host)) return send(res, 400, { error: 'Alleen Marktplaats- en AutoScout24-links werken (of stuur een screenshot).' });
        const dupe = listCars().find(c => c.input === link && c.status !== 'error');
        if (dupe) return send(res, 200, { id: dupe.id, existing: true });
        createCar({ id, kind: 'url', input: link });
      }
      enqueue(id);
      return send(res, 201, { id });
    }

    const m = p.match(/^\/api\/cars\/([\w-]+)(\/\w+)?$/);
    if (m) {
      const [, id, action] = m;
      const car = getCar(id);
      if (!car) return send(res, 404, { error: 'Niet gevonden' });
      if (!action && req.method === 'GET') return send(res, 200, { ...car, ...{ summary: summary(car) } });
      if (!action && req.method === 'PATCH') {
        const b = await readBody(req); const patch = {};
        for (const k of ['note', 'stage', 'starred', 'checks']) if (k in b) patch[k] = b[k];
        return send(res, 200, summary(updateCar(id, patch)));
      }
      if (!action && req.method === 'DELETE') { deleteCar(id); return send(res, 200, { ok: true }); }
      if (action === '/retry' && req.method === 'POST') { updateCar(id, { status: 'queued', error: null, analysis: null }); enqueue(id); return send(res, 200, { ok: true }); }
      if (action === '/ask' && req.method === 'POST') {
        const { q } = await readBody(req);
        if (!q?.trim()) return send(res, 400, { error: 'Lege vraag' });
        const answer = await ask(car, q.trim(), path.join(MEDIA, id));
        const chat = [...(car.chat || []), { role: 'user', text: q.trim(), at: Date.now() }, { role: 'ai', text: answer, at: Date.now() }];
        updateCar(id, { chat });
        return send(res, 200, { chat });
      }
    }

    if (p.startsWith('/api/')) return send(res, 404, { error: 'Onbekend' });

    // static
    const file = path.join(PUBLIC, path.normalize(p).replace(/^([/\\])+/, ''));
    if (file.startsWith(PUBLIC) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const long = /\/(icons|fonts)\//.test(p);
      return serveFile(res, file, long ? 'public, max-age=604800' : 'no-cache');
    }
    return serveFile(res, path.join(PUBLIC, 'index.html'));
  } catch (e) {
    console.error(e);
    send(res, 500, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Taxeer draait op http://127.0.0.1:${PORT}`);
  for (const id of pendingCars()) enqueue(id); // resume after restart
});
