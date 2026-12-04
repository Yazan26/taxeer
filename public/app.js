// Taxeer — client
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => (n == null || isNaN(n) ? '—' : '€ ' + Math.round(n).toLocaleString('nl-NL'));
const km = n => (n == null ? '— km' : Math.round(n).toLocaleString('nl-NL') + ' km');
const cleanTitle = t => String(t || '').split(/\s*[|•]\s*|\s+-\s+(?=[A-Z])/)[0].replace(/\s{2,}/g, ' ').trim();
const nlDate = d => (d ? new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const ago = t => {
  const s = (Date.now() - new Date(t)) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `${Math.round(s / 3600)} uur`;
  return `${Math.round(s / 86400)} dg`;
};

const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  bang: '<svg viewBox="0 0 24 24"><path d="M12 6v7M12 17.5v.5"/></svg>',
  dash: '<svg viewBox="0 0 24 24"><path d="M7 12h10"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  addsq: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  car: '<svg viewBox="0 0 24 24" width="28" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 15v-3l2-5h14l2 5v3M3 15h18v3h-3v-1H6v1H3zM6.5 12h11"/></svg>',
  plate: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 7v10"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
};

const VERDICT = {
  kopen: { cls: 'v-kopen', word: 'Kopen', short: 'Kopen' },
  onderhandelen: { cls: 'v-onderhandelen', word: 'Onderhandelen', short: 'Bieden' },
  twijfel: { cls: 'v-twijfel', word: 'Twijfel', short: 'Twijfel' },
  'niet kopen': { cls: 'v-niet', word: 'Niet kopen', short: 'Niet' },
};
const dec = n => (n == null ? '—' : (+n).toFixed(1).replace('.', ','));
const scoreCls = s => (s == null ? '' : s >= 7.5 ? 'v-kopen' : s >= 6 ? 'v-onderhandelen' : s >= 4.5 ? 'v-twijfel' : 'v-niet');
const scoreColor = s => (s >= 7.5 ? 'var(--go)' : s >= 6 ? 'var(--mid)' : s >= 4.5 ? 'var(--warn)' : 'var(--stop)');
const STAGES = [['nieuw', 'Nieuw'], ['interesse', 'Interesse'], ['bezichtiging', 'Bezichtiging'], ['gekocht', 'Gekocht'], ['afgevallen', 'Afgevallen']];
const SRC = { marktplaats: 'Marktplaats', autoscout24: 'AutoScout24', screenshot: 'Screenshot', kenteken: 'Kenteken' };

// ---------- api ----------
async function api(path, opts = {}) {
  const r = await fetch(path, {
    method: opts.method || 'GET', credentials: 'same-origin',
    headers: opts.body ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (r.status === 401) { renderLogin(); throw new Error('login'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Fout ${r.status}`);
  return data;
}

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
const haptic = (p = 8) => navigator.vibrate?.(p);

// ---------- router ----------
let pollTimer = null; let cleanup = null;
const state = { filter: 'alles', sort: 'nieuw', cars: [], compare: new Set(JSON.parse(localStorage.compare || '[]')), draft: { shots: [] } };

function route() {
  clearTimeout(pollTimer); cleanup?.(); cleanup = null; drawCar._last = null; $('#sheet-root').innerHTML = '';
  const h = location.hash.slice(1) || '/';
  const [path, qs] = h.split('?');
  const params = new URLSearchParams(qs || '');
  $('#tabbar').hidden = false;
  $$('#tabbar a').forEach(a => a.removeAttribute('aria-current'));
  window.scrollTo(0, 0);
  if (path.startsWith('/car/')) return viewCar(path.split('/')[2]);
  if (path === '/new') { $(params.get('mode') === 'plate' ? '[data-tab=plate]' : params.get('mode') === 'shots' ? '[data-tab=shots]' : '[data-tab=new]').setAttribute('aria-current', 'page'); return viewNew(params); }
  if (path === '/compare') { $('[data-tab=compare]').setAttribute('aria-current', 'page'); return viewCompare(); }
  $('[data-tab=garage]').setAttribute('aria-current', 'page');
  return viewGarage();
}
window.addEventListener('hashchange', route);

// ---------- login ----------
function renderLogin() {
  clearTimeout(pollTimer);
  $('#tabbar').hidden = true;
  app.innerHTML = `
  <form class="login fade-in" id="lf">
    <span class="eyebrow">Persoonlijke toegang</span>
    <h1 class="display">Taxeer</h1>
    <p>Stuur een auto-advertentie. Krijg binnen een minuut een eerlijk oordeel. Vul je toegangscode in.</p>
    <div class="plate-input"><div class="eu"><i></i><b>NL</b></div><input id="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="CODE" maxlength="16"></div>
    <button class="btn" type="submit">Binnenrijden</button>
  </form>`;
  $('#code').focus();
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try { await api('/api/login', { method: 'POST', body: { code: $('#code').value } }); route(); }
    catch (err) { if (err.message !== 'login') { toast(err.message); haptic([20, 40, 20]); } }
  };
}

// ---------- garage ----------
async function viewGarage() {
  if (!state.cars.length) app.innerHTML = garageShell(true);
  try { state.cars = await api('/api/cars'); } catch (e) { if (e.message === 'login') return; toast(e.message); }
  drawGarage();
}

function garageShell(loading) {
  return `
  <header class="topbar">
    <div class="wordmark"><b>Taxeer</b><span class="tag">NL</span></div>
    <span class="count">${loading ? '' : ''}</span>
  </header>
  <div class="list">${loading ? Array.from({ length: 3 }, () => `<div class="card"><div class="ph skeleton"></div><div class="body"><div class="skeleton" style="height:16px;width:80%"></div><div class="skeleton" style="height:12px;width:60%;margin-top:6px"></div></div></div>`).join('') : ''}</div>`;
}

function drawGarage() {
  const cars = state.cars;
  if (!cars.length) {
    app.innerHTML = `
    <header class="topbar"><div class="wordmark"><b>Taxeer</b><span class="tag">NL</span></div></header>
    ${installBanner()}
    <section class="empty-state fade-in">
      <span class="eyebrow">Je garage is nog leeg</span>
      <h2 class="display" style="margin-top:10px">Welke auto<br>wil je laten<br>keuren?</h2>
      <p>Taxeer leest de advertentie, checkt het kenteken bij de RDW, schat wat hij waard is en geeft een eerlijk cijfer.</p>
      <div class="ways">
        <a class="way" href="#/new"><span class="ic">${I.link}</span><div><b>Plak een link</b><span>Marktplaats of AutoScout24</span></div></a>
        <a class="way" href="#/new?mode=shots"><span class="ic">${I.img}</span><div><b>Stuur screenshots</b><span>Werkt met elke advertentie</span></div></a>
        <a class="way" href="#/new?mode=plate"><span class="ic">${I.plate}</span><div><b>Alleen een kenteken</b><span>Historie en RDW-check</span></div></a>
      </div>
    </section>`;
    wireInstall();
    return;
  }
  const counts = { alles: cars.length, star: cars.filter(c => c.starred).length };
  for (const [k] of STAGES) counts[k] = cars.filter(c => c.stage === k).length;
  let list = cars.filter(c => state.filter === 'alles' || (state.filter === 'star' ? c.starred : c.stage === state.filter));
  if (state.sort === 'score') list = [...list].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  if (state.sort === 'prijs') list = [...list].sort((a, b) => (a.price ?? 9e9) - (b.price ?? 9e9));
  const chips = [['alles', 'Alles'], ['star', '★ Favoriet'], ...STAGES.slice(1)].filter(([k]) => k === 'alles' || counts[k]);
  const sortLabel = { nieuw: 'Nieuwste', score: 'Hoogste cijfer', prijs: 'Laagste prijs' };
  app.innerHTML = `
  <header class="topbar">
    <div class="wordmark"><b>Taxeer</b><span class="tag">NL</span></div>
    <button class="count" id="sort">↕ ${sortLabel[state.sort]}</button>
  </header>
  ${installBanner()}
  <div class="chips">${chips.map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${state.filter === k}">${l}<span class="n">${counts[k]}</span></button>`).join('')}</div>
  <div class="list">${list.map(cardHtml).join('') || `<p class="muted" style="padding:20px">Niks in deze lijst.</p>`}</div>`;
  $$('.chip').forEach(b => (b.onclick = () => { state.filter = b.dataset.f; drawGarage(); }));
  wireInstall();
  $('#sort').onclick = () => { const o = ['nieuw', 'score', 'prijs']; state.sort = o[(o.indexOf(state.sort) + 1) % 3]; drawGarage(); };
  if (cars.some(c => c.status === 'running' || c.status === 'queued')) {
    pollTimer = setTimeout(async () => { if (location.hash.replace('#', '') in { '': 1, '/': 1 }) { state.cars = await api('/api/cars').catch(() => state.cars); drawGarage(); } }, 2500);
  }
}

function cardHtml(c) {
  const running = c.status === 'running' || c.status === 'queued';
  const v = VERDICT[c.verdict];
  const meta = [c.year, c.mileage != null ? km(c.mileage) : null, c.fuel?.split(/[ /]/)[0]].filter(Boolean).join(' · ');
  return `
  <a class="card fade-in ${running ? 'running' : ''}" href="#/car/${c.id}">
    <div class="ph ${c.photo ? '' : 'empty'}" style="${c.photo ? `background-image:url('${c.photo}')` : ''}">${c.photo ? '' : I.car}</div>
    ${c.starred ? `<span class="star">${I.star}</span>` : ''}
    <div class="body">
      <h3>${esc(cleanTitle(c.title))}</h3>
      <div class="meta">${esc(meta || (running ? 'Bezig…' : ''))}</div>
      ${running ? `
        <div class="step" style="margin-top:auto">${esc(c.step || 'In de wachtrij')}</div>
        <div class="progress"><i style="width:${Math.max(6, c.progress * 100)}%"></i></div>` : `
        <div class="bottom">
          <span class="price num">${c.price ? eur(c.price) : ''}</span>
          ${c.plate ? `<span class="plate"><span>${esc(c.plate)}</span></span>` : ''}
          ${c.stage !== 'nieuw' ? `<span class="stage-pill">${STAGES.find(s => s[0] === c.stage)?.[1]}</span>` : ''}
        </div>`}
    </div>
    ${c.status === 'done' && c.score != null ? `<div class="badge-score ${v?.cls || scoreCls(c.score)}"><div>${dec(c.score)}<small>${v ? v.short : ''}</small></div></div>` : ''}
    ${c.status === 'error' ? `<div class="badge-score v-niet" style="font-size:20px">!</div>` : ''}
  </a>`;
}

// ---------- new ----------
function viewNew(params) {
  const mode = params.get('mode');
  app.innerHTML = `
  <header class="page-head">
    <span class="eyebrow">Nieuwe check</span>
    <h1 class="display">Wat gaan<br>we keuren?</h1>
  </header>
  <div class="page fade-in">
    <section class="block" id="b-link">
      <div class="block-label"><span class="eyebrow">Link van advertentie</span></div>
      <div class="field">
        <textarea id="url" rows="2" placeholder="Plak hier een Marktplaats- of AutoScout24-link" inputmode="url" autocomplete="off" spellcheck="false"></textarea>
        <div class="paste-row">
          <button class="btn sm ghost" id="paste" type="button">${I.copy} Plakken</button>
          <button class="btn sm plate-btn" id="go-url" type="button" style="margin-left:auto" disabled>Taxeer deze auto</button>
        </div>
      </div>
    </section>
    <div class="or">of</div>
    <section class="block" id="b-shots">
      <div class="block-label"><span class="eyebrow">Screenshots</span><span class="eyebrow" id="shotcount"></span></div>
      <label class="drop" for="file">
        ${I.img}
        <b>Kies screenshots van de advertentie</b>
        <span>Meerdere tegelijk mag — prijs, foto’s, tekst</span>
      </label>
      <input type="file" id="file" accept="image/*" multiple hidden>
      <div class="shots" id="shots"></div>
      <button class="btn plate-btn" id="go-shots" type="button" style="margin-top:12px" hidden>Taxeer met screenshots</button>
    </section>
    <div class="or">of</div>
    <section class="block" id="b-plate">
      <div class="block-label"><span class="eyebrow">Alleen kenteken</span></div>
      <div class="plate-input"><div class="eu"><i></i><b>NL</b></div><input id="plate" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="AB-123-C"></div>
      <button class="btn" id="go-plate" type="button" style="margin-top:12px" disabled>Check kenteken</button>
    </section>
    <div class="tip">${I.info}<div><b>Snelste manier:</b> zet Taxeer op je beginscherm. Dan kun je in de Marktplaats-app op <i>Delen</i> drukken en direct Taxeer kiezen.</div></div>
  </div>`;

  const url = $('#url'), go = $('#go-url');
  const valid = v => /https?:\/\/\S*(marktplaats|autoscout24|2dehands)\S*/i.test(v);
  url.oninput = () => (go.disabled = !valid(url.value));
  $('#paste').onclick = async () => {
    try { const t = await navigator.clipboard.readText(); url.value = t.trim(); url.oninput(); if (valid(t)) submit({ url: t }); else toast('Geen geldige link op je klembord'); }
    catch { url.focus(); toast('Houd het veld ingedrukt om te plakken'); }
  };
  go.onclick = () => submit({ url: url.value });

  // shots
  const draw = () => {
    $('#shots').innerHTML = state.draft.shots.map((s, i) => `<div class="s" style="background-image:url('${s}')"><button data-i="${i}" aria-label="Verwijder">✕</button></div>`).join('');
    $$('#shots button').forEach(b => (b.onclick = () => { state.draft.shots.splice(+b.dataset.i, 1); draw(); }));
    $('#go-shots').hidden = !state.draft.shots.length;
    $('#shotcount').textContent = state.draft.shots.length ? `${state.draft.shots.length}/8` : '';
  };
  $('#file').onchange = async e => { await addFiles([...e.target.files]); draw(); e.target.value = ''; };
  $('#go-shots').onclick = () => submit({ images: state.draft.shots });
  draw();

  // plate
  const plate = $('#plate'), gp = $('#go-plate');
  plate.oninput = () => {
    const raw = plate.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    plate.value = raw; gp.disabled = raw.replace(/-/g, '').length < 6;
  };
  plate.onblur = () => { const f = fmtPlate(plate.value); if (f) plate.value = f; };
  plate.onkeydown = e => { if (e.key === 'Enter' && !gp.disabled) gp.click(); };
  gp.onclick = () => submit({ plate: plate.value });

  // incoming share
  if (params.get('shared')) consumeShare(draw, url);
  if (params.get('url')) { url.value = params.get('url'); url.oninput(); }
  if (mode === 'plate') setTimeout(() => plate.focus(), 250);
  if (mode === 'shots') setTimeout(() => $('#file').click(), 250);
}

function fmtPlate(p) {
  const s = (p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length !== 6) return s;
  const parts = s.match(/[A-Z]+|\d+/g) || [s];
  if (parts.length === 2) { const l = parts[0].length === 4 ? 0 : parts[1].length === 4 ? 1 : -1; if (l >= 0) parts.splice(l, 1, parts[l].slice(0, 2), parts[l].slice(2)); }
  return parts.join('-');
}

async function addFiles(files) {
  for (const f of files.slice(0, 8 - state.draft.shots.length)) {
    try { state.draft.shots.push(await compress(f)); } catch { toast('Kon afbeelding niet lezen'); }
  }
}

async function compress(file) {
  const bmp = await createImageBitmap(file);
  const maxW = 1170, maxH = 2800;
  const scale = Math.min(1, maxW / bmp.width, maxH / bmp.height);
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.84);
}

async function consumeShare(draw, urlEl) {
  try {
    const cache = await caches.open('share-inbox');
    const meta = await cache.match('/inbox/meta');
    const info = meta ? await meta.json() : {};
    const files = [];
    for (let i = 0; i < (info.files || 0); i++) {
      const r = await cache.match(`/inbox/${i}`); if (r) files.push(new File([await r.blob()], `s${i}.jpg`, { type: r.headers.get('content-type') || 'image/jpeg' }));
    }
    await caches.delete('share-inbox');
    const text = [info.url, info.text, info.title].filter(Boolean).join(' ');
    if (files.length) { await addFiles(files); draw(); toast(`${files.length} screenshot${files.length > 1 ? 's' : ''} ontvangen`); }
    else if (/https?:\/\//.test(text)) { urlEl.value = text.match(/https?:\/\/\S+/)[0]; urlEl.oninput(); submit({ url: urlEl.value }); }
  } catch {}
}

async function submit(body) {
  haptic(12);
  $$('.btn').forEach(b => (b.disabled = true));
  try {
    const { id, existing } = await api('/api/cars', { method: 'POST', body });
    state.draft.shots = [];
    if (existing) toast('Deze advertentie had je al — hier is ’ie');
    location.hash = `#/car/${id}`;
  } catch (e) {
    if (e.message !== 'login') toast(e.message, 4000);
    $$('.btn').forEach(b => (b.disabled = false));
  }
}

// ---------- detail ----------
async function viewCar(id) {
  let car;
  try { car = await api(`/api/cars/${id}`); } catch (e) { if (e.message !== 'login') { toast(e.message); location.hash = '#/'; } return; }
  drawCar(car);
}

function drawCar(car) {
  const L = car.listing || {}; const A = car.analysis; const R = car.rdw; const M = car.market;
  const running = car.status === 'running' || car.status === 'queued';
  const photos = (car.photos?.length ? car.photos : car.shots || []).map(p => `/media/${car.id}/${p}`);
  const shotsMode = !car.photos?.length && car.shots?.length;
  const facts = [L.year, L.mileage != null && km(L.mileage), L.fuel, L.transmission?.replace(/ \d+ versnellingen/, ''), L.powerHp && `${L.powerHp} pk`].filter(Boolean);
  const keepScroll = drawCar._last === car.id ? window.scrollY : 0;
  drawCar._last = car.id;

  const sections = [];
  if (A) sections.push(['oordeel', 'Oordeel'], ['prijs', 'Prijs']);
  else if (M?.count) sections.push(['prijs', 'Markt']);
  if (R?.found) sections.push(['rdw', 'RDW']);
  if (A) sections.push(['vlaggen', 'Risico’s'], ['problemen', 'Bekende problemen'], ['bezichtiging', 'Bezichtiging'], ['vragen', 'Vragen'], ['kosten', 'Kosten']);
  if (L.description || L.specs?.length) sections.push(['advertentie', 'Advertentie']);
  sections.push(['notities', 'Notities']);
  let n = 0; const no = () => String(++n).padStart(2, '0');

  app.innerHTML = `
  <div class="gallery">
    ${photos.length ? `<div class="track ${shotsMode ? 'shots-mode' : ''}" id="track">${photos.map((p, i) => `<img src="${p}" alt="" ${i > 1 ? 'loading="lazy"' : ''}>`).join('')}</div>
      <span class="counter" id="ctr">1 / ${photos.length}</span>` : `<div class="nophoto">${I.car}</div>`}
    <div class="overlay">
      <a class="iconbtn" href="#/" aria-label="Terug">${I.back}</a>
      <div class="right">
        ${navigator.share ? `<button class="iconbtn" id="share" aria-label="Delen">${I.share}</button>` : ''}
        <button class="iconbtn ${car.starred ? 'on' : ''}" id="star" aria-label="Favoriet">${I.star}</button>
      </div>
    </div>
  </div>

  <section class="hero">
    <div class="src">
      ${L.plate ? `<span class="plate"><span>${esc(L.plate)}</span></span>` : ''}
      <span class="eyebrow">${esc(SRC[L.source] || '')}${L.seller?.city ? ' · ' + esc(L.seller.city) : ''}${L.stats?.since ? ' · ' + ago(L.stats.since) + ' online' : ''}</span>
    </div>
    <h1 class="display">${esc(cleanTitle(L.title) || (running ? 'Even kijken…' : 'Onbekende auto'))}</h1>
    <div class="facts">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>
    ${L.price ? `<div class="pricebar"><span class="p num">${eur(L.price)}</span><span class="l">${esc(L.priceLabel || '')}</span></div>` : ''}
  </section>

  <div class="stagebar">${STAGES.map(([k, l]) => `<button data-stage="${k}" aria-pressed="${car.stage === k}">${l}</button>`).join('')}</div>

  ${running || car.status === 'error' ? `<section class="sec" id="voortgang"><div class="panel receipt">
      ${car.status === 'error' ? `<div class="errbox">${esc(car.error || 'Er ging iets mis')}</div>` : `<span class="eyebrow">Keuring loopt · ±2–3 minuten</span>`}
      ${!car.steps?.length && running ? `<p class="wait-note" style="margin-top:12px">In de wachtrij — er worden nog andere auto’s gekeurd. Hij begint zo.</p>` : ''}<ol class="steps">${(car.steps || []).map(s => `<li class="${s.state}"><span class="ic">${s.state === 'done' ? I.check : s.state === 'error' ? I.x : s.state === 'skip' ? I.dash : ''}</span><div><b>${esc(s.label)}</b>${s.detail ? `<span>${esc(s.detail)}</span>` : ''}</div></li>`).join('')}</ol>
      ${running ? `<p class="wait-note">Je kunt de app gerust sluiten — de keuring gaat door en staat straks in je garage.</p>` : `<button class="btn" id="retry2">${I.redo} Opnieuw proberen</button>`}
    </div></section>` : ''}

  ${sections.length > 2 ? `<nav class="secnav" id="secnav">${sections.map(([k, l]) => `<a href="#${k}" data-s="${k}">${l}</a>`).join('')}</nav>` : ''}

  ${A ? verdictHtml(A, no()) : ''}
  ${A || M?.count ? priceHtml(car, no()) : ''}
  ${R?.found ? rdwHtml(R, L, no()) : ''}
  ${A ? risksHtml(A, no()) : ''}
  ${A?.known_issues?.length ? issuesHtml(A, no()) : ''}
  ${A ? checklistHtml(A, car, no()) : ''}
  ${A ? questionsHtml(A, no()) : ''}
  ${A ? costsHtml(A, no()) : ''}
  ${L.description || L.specs?.length ? adHtml(L, no()) : ''}

  <section class="sec" id="notities">
    <div class="sec-h"><span class="no">${no()}</span><h2 class="display">Notities</h2></div>
    <div class="panel note"><textarea id="note" placeholder="Eigen aantekeningen, afspraak, wat de verkoper zei…">${esc(car.note)}</textarea></div>
  </section>

  <div class="actions">
    ${car.input && car.kind === 'url' ? `<a class="btn ghost" href="${esc(L.url || car.input)}" target="_blank" rel="noopener">${I.ext} Open advertentie</a>` : ''}
    <div class="row">
      <button class="btn ghost" id="retry" ${running ? 'disabled' : ''}>${I.redo} Opnieuw</button>
      <button class="btn ghost danger" id="del">${I.trash} Verwijder</button>
    </div>
    ${A ? `<p class="muted mono" style="font-size:11px;text-align:center;margin:8px 0 0">Gekeurd ${nlDate(A.at)} · ${esc(A.model || '')}</p>` : ''}
  </div>
  ${A ? `<button class="fab" id="ask">${I.chat} Vraag het</button>` : ''}`;

  window.scrollTo(0, keepScroll);
  wireCar(car, photos);
  if (running) pollTimer = setTimeout(async () => {
    if (!location.hash.includes(car.id)) return;
    try { const fresh = await api(`/api/cars/${car.id}`); if (JSON.stringify(fresh.steps) !== JSON.stringify(car.steps) || fresh.status !== car.status) { if (fresh.status === 'done') haptic([10, 60, 10]); drawCar(fresh); } else drawCar._poll(car); } catch {}
  }, 2000);
  drawCar._poll = c => { pollTimer = setTimeout(async () => { if (!location.hash.includes(c.id)) return; const f = await api(`/api/cars/${c.id}`).catch(() => c); if (JSON.stringify(f.steps) !== JSON.stringify(c.steps) || f.status !== c.status) drawCar(f); else drawCar._poll(c); }, 2000); };
}

function verdictHtml(A, no) {
  const v = VERDICT[A.verdict] || VERDICT.twijfel; const col = scoreColor(A.score);
  const full = Math.floor(A.score); const part = A.score - full;
  const subs = [['prijs', 'Prijs'], ['staat', 'Staat'], ['betrouwbaarheid', 'Betrouwbaar'], ['kosten', 'Kosten'], ['verkoper', 'Verkoper']];
  return `
  <section class="sec" id="oordeel">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Oordeel</h2></div>
    <div class="panel verdict">
      <div class="row">
        <div class="score num" style="color:${col}">${A.score.toFixed(1).replace('.', ',')}<small>/10</small></div>
        <span class="word ${v.cls}">${v.word}</span>
      </div>
      <div class="ticks" style="color:${col}">${Array.from({ length: 10 }, (_, i) => `<i><b style="transform:scaleX(${i < full ? 1 : i === full ? part : 0})"></b></i>`).join('')}</div>
      <p class="headline">${esc(A.headline)}</p>
      <p>${esc(A.summary)}</p>
    </div>
    <div class="panel subs">
      ${subs.map(([k, l]) => { const s = A.subscores?.[k]; if (!s) return ''; const c = scoreColor(s.score); return `
        <details class="sub"><summary><span class="lbl">${l}</span><span class="minibar" style="color:${c}">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(s.score) ? 'f' : ''}"></i>`).join('')}</span><span class="val" style="color:${c}">${(+s.score).toFixed(1).replace('.', ',')}</span></summary><p>${esc(s.note)}</p></details>`; }).join('')}
    </div>
    ${A.pros?.length || A.cons?.length ? `<div class="panel pc">
      <div class="pro"><h3>Sterk</h3><ul>${(A.pros || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="con"><h3>Zwak</h3><ul>${(A.cons || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>` : ''}
  </section>`;
}

function priceHtml(car, no) {
  const A = car.analysis, M = car.market, L = car.listing || {};
  const P = A?.price;
  return `
  <section class="sec" id="prijs">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Prijs &amp; markt</h2></div>
    <div class="panel">
      ${P ? `<div class="fair">
        <div class="kv wide"><div class="k">Eerlijke prijs voor deze auto</div><div class="v num">${eur(P.fair_low)} – ${eur(P.fair_high)}</div></div>
        <div class="kv accent"><div class="k">Openingsbod</div><div class="v num">${eur(P.opening_bid)}</div></div>
        <div class="kv"><div class="k">Maximaal betalen</div><div class="v num">${eur(P.walk_away)}</div></div>
      </div>
      <p style="margin:14px 0 0;font-size:15px;color:var(--ink-2)">${esc(P.verdict_text)}</p>` : ''}
      ${M?.count ? stripSvg(M, L.price, P) : ''}
      ${M?.count ? `<p class="muted mono" style="font-size:11px;margin:10px 0 0">${M.count} vergelijkbare auto’s nu te koop${M.query?.year ? ` · bouwjaar ${M.query.year - 1}–${M.query.year + 1}` : ''}${M.query?.narrowings?.length ? ' · ' + M.query.narrowings.join(' · ') : ''}${M.percentile != null && L.price ? ` · ${M.percentile}% is goedkoper` : ''}</p>` : ''}
    </div>
    ${M?.items?.length ? `<div class="comps">${M.items.slice(0, 14).map(c => `
      <a class="comp" href="${esc(c.url)}" target="_blank" rel="noopener">
        <div class="im" style="${c.photo ? `background-image:url('${esc(c.photo)}')` : ''}"></div>
        <div class="t"><b class="num">${eur(c.price)}</b><span>${c.year ?? ''} · ${km(c.mileage)}</span><span>${esc(SRC[c.source])}${c.city ? ' · ' + esc(c.city.toLowerCase().replace(/(^|\s)\S/g, s => s.toUpperCase())) : ''}</span></div>
      </a>`).join('')}</div>` : ''}
    ${A?.negotiation?.length ? `<div class="panel" style="margin-top:12px"><span class="eyebrow" style="display:block;margin-bottom:10px">Zo krijg je de prijs omlaag</span><ol class="numlist">${A.negotiation.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol></div>` : ''}
  </section>`;
}

function stripSvg(M, price, P) {
  const vals = M.items.map(c => c.price).concat(price ? [price] : []).concat(P ? [P.fair_low, P.fair_high] : []);
  const lo = Math.min(...vals) * 0.97, hi = Math.max(...vals) * 1.02;
  const W = 330, top = 26, mid = 66, bot = 106, pad = 6;
  const x = v => pad + ((v - lo) / (hi - lo)) * (W - pad * 2);
  // beeswarm: place each dot at the free spot closest to the centre line
  const r = 4.6, placed = [];
  const dots = [...M.items].sort((a, b) => a.price - b.price).map(c => {
    const cx = x(c.price); let cy = mid;
    for (let k = 0; k < 40; k++) {
      cy = mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (r * 2 + 1);
      if (!placed.some(p => (p[0] - cx) ** 2 + (p[1] - cy) ** 2 < (r * 2 + 1) ** 2)) break;
    }
    cy = Math.max(top + r, Math.min(bot - r, cy)); placed.push([cx, cy]);
    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="var(--mute)" fill-opacity=".55"/>`;
  }).join('');
  const lbl = (v, y, anchor, fill, weight = 500) => `<text x="${Math.max(pad, Math.min(W - pad, x(v)))}" y="${y}" text-anchor="${anchor}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="${weight}" fill="${fill}">`;
  const side = v => (x(v) < 60 ? 'start' : x(v) > W - 60 ? 'end' : 'middle');
  const near = price && Math.abs(x(price) - x(M.median)) < 70;
  return `<div class="strip"><svg viewBox="0 0 ${W} ${bot + 22}" role="img" aria-label="Prijsverdeling van ${M.count} vergelijkbare auto's">
    ${P ? `<rect x="${x(P.fair_low)}" y="${top - 4}" width="${Math.max(4, x(P.fair_high) - x(P.fair_low))}" height="${bot - top + 8}" rx="5" fill="var(--go)" fill-opacity=".16"/>` : ''}
    <line x1="${x(M.median)}" x2="${x(M.median)}" y1="${top - 6}" y2="${bot + 4}" stroke="var(--ink)" stroke-opacity=".6" stroke-width="1.2" stroke-dasharray="2 3"/>
    ${lbl(M.median, near ? bot + 18 : 12, side(M.median), 'var(--ink-2)')}mediaan ${eur(M.median)}</text>
    ${dots}
    ${price ? `<line x1="${x(price)}" x2="${x(price)}" y1="${top - 6}" y2="${bot + 4}" stroke="var(--ink)" stroke-width="2"/><circle cx="${x(price)}" cy="${mid}" r="8.5" fill="var(--plate)" stroke="var(--ink)" stroke-width="2"/>
      ${lbl(price, 12, side(price), 'var(--ink)', 700)}deze ${eur(price)}</text>` : ''}
    ${near ? '' : `${lbl(lo, bot + 18, 'start', 'var(--mute)')}${eur(Math.round(lo / 100) * 100)}</text>${lbl(hi, bot + 18, 'end', 'var(--mute)')}${eur(Math.round(hi / 100) * 100)}</text>`}
  </svg>
  <div class="legend">${price ? `<span><i style="background:var(--plate);box-shadow:0 0 0 1.5px var(--ink)"></i>Deze auto</span>` : ''}<span><i style="background:var(--mute);opacity:.55"></i>Nu te koop</span>${P ? `<span><i style="background:color-mix(in srgb,var(--go) 30%,transparent);border-radius:2px"></i>Eerlijke prijs</span>` : ''}</div></div>`;
}

function rdwHtml(R, L, no) {
  const today = new Date();
  const apkDays = R.apkUntil ? Math.round((new Date(R.apkUntil) - today) / 864e5) : null;
  const ownMonths = R.lastOwnerChange ? Math.round((today - new Date(R.lastOwnerChange)) / (864e5 * 30.4)) : null;
  const age = R.firstAdmission ? ((today - new Date(R.firstAdmission)) / (864e5 * 365.25)) : null;
  const kmYear = L.mileage && age ? Math.round(L.mileage / age) : null;
  const odo = R.odometerVerdict;
  const f = (cls, k, v, wide) => `<div class="fact ${cls} ${wide ? 'wide' : ''}"><span class="k">${k}</span>${cls ? `<span class="dot">${cls === 'ok' ? I.check : cls === 'bad' ? I.x : I.bang}</span>` : ''}<span class="v">${v}</span></div>`;
  return `
  <section class="sec" id="rdw">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Kenteken&shy;register</h2></div>
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px"><span class="plate lg"><span>${esc(L.plate || R.plate)}</span></span><span class="muted" style="font-size:13px;line-height:1.3">Officiële gegevens<br>RDW open data</span></div>
    <div class="facts-grid">
      ${f(odo === 'Logisch' ? 'ok' : odo === 'Onlogisch' ? 'bad' : 'meh', 'Tellerstand (NAP)', esc(R.odometerText || '—'), true)}
      ${f(apkDays == null ? 'meh' : apkDays < 60 ? 'bad' : apkDays < 180 ? 'meh' : 'ok', 'APK geldig tot', `${nlDate(R.apkUntil)}${apkDays != null ? `<br><small class="muted">${apkDays < 0 ? 'verlopen' : `nog ${Math.round(apkDays / 30.4)} mnd`}</small>` : ''}`)}
      ${f(R.openRecall ? 'bad' : 'ok', 'Terugroepactie', R.openRecall ? 'Staat open!' : 'Geen open actie')}
      ${f(R.imported ? 'meh' : 'ok', 'Herkomst', R.imported ? `Import — in NL sinds ${nlDate(R.firstNL)}` : 'Nederlands geleverd')}
      ${f(ownMonths != null && ownMonths < 6 ? 'meh' : '', 'Huidige eigenaar sinds', `${nlDate(R.lastOwnerChange)}${ownMonths != null ? `<br><small class="muted">${ownMonths < 1 ? 'minder dan een maand' : ownMonths < 24 ? ownMonths + ' maanden' : Math.round(ownMonths / 12) + ' jaar'}</small>` : ''}`)}
      ${f('', 'Eerste toelating', nlDate(R.firstAdmission))}
      ${f(kmYear ? (kmYear > 30000 ? 'meh' : 'ok') : '', 'Km per jaar', kmYear ? `${kmYear.toLocaleString('nl-NL')} km` : '—')}
      ${f('', 'Nieuwprijs', eur(R.catalogPrice))}
      ${f('', 'Motor', [R.cc && `${R.cc} cc`, R.cylinders && `${R.cylinders} cil.`, R.powerKw && `${R.powerKw} kW (${Math.round(R.powerKw * 1.36)} pk)`].filter(Boolean).join(' · ') || '—', true)}
      ${f('', 'Brandstof / Euro', esc([R.fuel, R.euro].filter(Boolean).join(' · ') || '—'))}
      ${f('', 'Gewicht / trekken', `${R.massReady ? R.massReady + ' kg' : '—'} / ${R.towBraked ? R.towBraked + ' kg' : '—'}`)}
      ${R.taxi || R.exported ? f('bad', 'Let op', [R.taxi && 'Ex-taxi', R.exported && 'Geëxporteerd — mag zo niet op de weg'].filter(Boolean).join(' · '), true) : ''}
      ${R.insured === false && !R.exported ? f('meh', 'Verzekering', `Nu niet verzekerd<br><small class="muted">${/bedrijf|dealer|b\.?v/i.test(L.seller?.type + ' ' + L.seller?.name) ? 'Normaal voor een auto bij een handelaar' : 'Vraag waarom — bij een particulier opvallend'}</small>`, true) : ''}
    </div>
    ${R.defects?.length ? `<div class="panel" style="margin-top:10px"><span class="eyebrow">Gebreken bij APK-keuringen</span><ul class="defects">${R.defects.slice(0, 12).map(d => `<li><span>${d.date ? nlDate(d.date) : ''}</span><span>${esc(d.text)}${d.count > 1 ? ` <small class="muted">×${d.count}</small>` : ''}</span></li>`).join('')}</ul></div>` : ''}
  </section>`;
}

function risksHtml(A, no) {
  const order = { hoog: 0, middel: 1, laag: 2 };
  const flags = [...(A.red_flags || [])].sort((a, b) => order[a.severity] - order[b.severity]);
  return `
  <section class="sec" id="vlaggen">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Risico’s</h2></div>
    <div class="flags">${flags.length ? flags.map(f => `<div class="flag sev-${f.severity}"><div><span class="sev">${f.severity === 'hoog' ? 'Groot risico' : f.severity === 'middel' ? 'Let op' : 'Klein punt'}</span><b>${esc(f.title)}</b><p>${esc(f.detail)}</p></div></div>`).join('') : `<div class="panel">Geen rode vlaggen gevonden.</div>`}</div>
    ${A.photo_findings?.length ? `<div class="panel" style="margin-top:10px"><span class="eyebrow" style="display:block;margin-bottom:10px">Gezien op de foto’s</span><ol class="numlist">${A.photo_findings.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol></div>` : ''}
  </section>`;
}

function issuesHtml(A, no) {
  return `
  <section class="sec" id="problemen">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Bekende problemen</h2></div>
    ${A.known_issues.map((k, i) => `
      <details class="issue" ${i === 0 ? 'open' : ''}><summary>${esc(k.title)}${I.chev}</summary>
        <div class="in"><p>${esc(k.detail)}</p>${k.check ? `<div class="check"><span class="eyebrow">Zo check je het</span>${esc(k.check)}</div>` : ''}${k.cost ? `<div class="cost">Reparatie: ${esc(k.cost)}</div>` : ''}</div>
      </details>`).join('')}
  </section>`;
}

function checklistHtml(A, car, no) {
  const items = A.checklist || []; const done = items.filter((_, i) => car.checks?.[i]).length;
  return `
  <section class="sec" id="bezichtiging">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Bezichtiging</h2></div>
    <div class="panel">
      <div class="checkhead"><span class="eyebrow">Afvinken tijdens de proefrit</span><span class="mono muted" id="chk-count" style="font-size:12px">${done}/${items.length}</span></div>
      <ul class="checks">${items.map((t, i) => `<li><label><input type="checkbox" data-c="${i}" ${car.checks?.[i] ? 'checked' : ''}><span>${esc(t)}</span></label></li>`).join('')}</ul>
    </div>
  </section>`;
}

function questionsHtml(A, no) {
  return `
  <section class="sec" id="vragen">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Vraag de verkoper</h2></div>
    <div class="panel">
      <ol class="numlist">${(A.questions || []).map(q => `<li><span>${esc(q)}</span></li>`).join('')}</ol>
      <button class="btn sm ghost" id="copyq" style="margin-top:12px;width:100%">${I.copy} Kopieer als bericht</button>
    </div>
  </section>`;
}

function costsHtml(A, no) {
  const C = A.costs; if (!C) return '';
  const rows = [['c1', 'Wegenbelasting', C.road_tax_month], ['c2', 'Verzekering (WA+)', C.insurance_month], ['c3', 'Brandstof · 1.250 km', C.fuel_month], ['c4', 'Onderhoud & reparatie', C.maintenance_year / 12]];
  const total = rows.reduce((s, r) => s + (+r[2] || 0), 0);
  return `
  <section class="sec" id="kosten">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Wat kost ’ie?</h2></div>
    <div class="panel">
      <div style="display:flex;align-items:baseline;justify-content:space-between"><span class="eyebrow">Per maand, geschat</span><span style="font-size:30px;font-weight:800;font-stretch:78%" class="num">${eur(total)}</span></div>
      <div class="costbar">${rows.map(r => `<i class="${r[0]}" style="flex:${Math.max(0.01, +r[2] || 0)}"></i>`).join('')}</div>
      <div class="costrows">${rows.map(r => `<div><i class="${r[0]}"></i><span>${r[1]}</span><span class="num">${eur(r[2])}</span></div>`).join('')}</div>
      ${C.note ? `<p class="muted" style="font-size:13px;margin:12px 0 0">${esc(C.note)}</p>` : ''}
    </div>
  </section>`;
}

function adHtml(L, no) {
  const s = L.seller || {};
  return `
  <section class="sec" id="advertentie">
    <div class="sec-h"><span class="no">${no}</span><h2 class="display">Advertentie</h2></div>
    ${s.name ? `<div class="panel"><div class="seller"><span class="av">${esc((s.name || '?').trim()[0].toUpperCase())}</span><div><b>${esc(s.name)}</b><span>${esc([s.type, s.since, s.city].filter(Boolean).join(' · '))}</span></div></div>
      ${L.stats?.views != null ? `<div class="stats3"><div class="kv"><div class="k">Bekeken</div><div class="v num">${(+L.stats.views).toLocaleString('nl-NL')}</div></div><div class="kv"><div class="k">Bewaard</div><div class="v num">${L.stats.favorites ?? '—'}</div></div><div class="kv"><div class="k">Online</div><div class="v">${L.stats.since ? ago(L.stats.since) : '—'}</div></div></div>` : ''}
    </div>` : ''}
    ${L.badges?.length ? `<div class="panel"><div class="tags">${L.badges.map(b => `<span>${esc(b)}</span>`).join('')}</div></div>` : ''}
    ${L.description ? `<div class="panel"><div class="desc" id="desc">${esc(L.description)}</div><button class="morebtn" id="more">Lees alles</button></div>` : ''}
    ${L.specs?.length ? `<div class="panel"><table class="specs">${L.specs.map(x => `<tr><td>${esc(x.label)}</td><td>${esc(x.value)}</td></tr>`).join('')}</table></div>` : ''}
    ${L.equipment?.length ? `<div class="panel"><span class="eyebrow" style="display:block;margin-bottom:10px">Uitrusting · ${L.equipment.length}</span><div class="tags">${L.equipment.map(e => `<span>${esc(e)}</span>`).join('')}</div></div>` : ''}
  </section>`;
}

function wireCar(car, photos) {
  const id = car.id;
  const patch = body => api(`/api/cars/${id}`, { method: 'PATCH', body }).catch(e => toast(e.message));
  const track = $('#track');
  if (track) track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); $('#ctr').textContent = `${i + 1} / ${photos.length}`; }, { passive: true });
  $('#star').onclick = () => { car.starred = !car.starred; $('#star').classList.toggle('on', car.starred); haptic(); patch({ starred: car.starred }); toast(car.starred ? 'Bewaard als favoriet' : 'Uit favorieten'); };
  $('#share') && ($('#share').onclick = () => {
    const A = car.analysis, L = car.listing || {};
    navigator.share({ title: L.title, text: `${L.title}${A ? ` — Taxeer geeft een ${dec(A.score)}: ${A.headline}` : ''}`, url: L.url || car.input || location.href }).catch(() => {});
  });
  $$('.stagebar button').forEach(b => (b.onclick = () => {
    $$('.stagebar button').forEach(x => x.setAttribute('aria-pressed', x === b)); haptic(); patch({ stage: b.dataset.stage }); car.stage = b.dataset.stage;
  }));
  let nt; $('#note').oninput = e => { clearTimeout(nt); nt = setTimeout(() => patch({ note: e.target.value }), 600); };
  $$('[data-c]').forEach(cb => (cb.onchange = () => {
    car.checks = { ...(car.checks || {}), [cb.dataset.c]: cb.checked }; haptic(6);
    $('#chk-count').textContent = `${Object.values(car.checks).filter(Boolean).length}/${car.analysis.checklist.length}`;
    patch({ checks: car.checks });
  }));
  $('#more') && ($('#more').onclick = () => { $('#desc').classList.toggle('open'); $('#more').textContent = $('#desc').classList.contains('open') ? 'Minder' : 'Lees alles'; });
  $('#copyq') && ($('#copyq').onclick = async () => {
    const txt = `Hoi! Ik heb interesse in de ${car.listing?.title || 'auto'}. Een paar vragen:\n\n${car.analysis.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}\n\nAlvast bedankt!`;
    try { await navigator.clipboard.writeText(txt); toast('Gekopieerd — plak het in je bericht'); } catch { toast('Kopiëren lukte niet'); }
  });
  const retry = async () => { await api(`/api/cars/${id}/retry`, { method: 'POST' }); toast('Opnieuw gestart'); viewCar(id); };
  $('#retry').onclick = retry; $('#retry2') && ($('#retry2').onclick = retry);
  $('#del').onclick = async () => { if (!confirm('Deze auto uit je garage verwijderen?')) return; await api(`/api/cars/${id}`, { method: 'DELETE' }); state.cars = state.cars.filter(c => c.id !== id); toast('Verwijderd'); location.hash = '#/'; };
  $('#ask') && ($('#ask').onclick = () => openAsk(car));

  // section nav: smooth scroll + scrollspy
  const nav = $('#secnav');
  if (nav) {
    $$('a', nav).forEach(a => (a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.s)?.scrollIntoView({ behavior: 'smooth' }); }));
    const secs = $$('a', nav).map(a => document.getElementById(a.dataset.s)).filter(Boolean);
    const onScroll = () => {
      nav.classList.toggle('stuck', nav.getBoundingClientRect().top <= 1);
      let cur = secs[0]; for (const s of secs) if (s.getBoundingClientRect().top < 140) cur = s;
      $$('a', nav).forEach(a => { const on = a.dataset.s === cur?.id; if (on && !a.classList.contains('on')) a.scrollIntoView({ inline: 'center', block: 'nearest' }); a.classList.toggle('on', on); });
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    cleanup = () => window.removeEventListener('scroll', onScroll);
  }
}

// ---------- ask sheet ----------
function openAsk(car) {
  const root = $('#sheet-root');
  const sugg = ['Is de vraagprijs reëel?', 'Wat moet ik zeker checken bij de proefrit?', 'Wat kost de grote beurt ongeveer?', 'Is dit een goede eerste auto?', 'Welk alternatief is betrouwbaarder?'];
  root.innerHTML = `
  <div class="scrim" id="scrim"></div>
  <div class="sheet" role="dialog" aria-label="Vraag de taxateur">
    <div class="grab"></div>
    <header><h2 class="display">Vraag het</h2><button class="iconbtn" id="closeask" aria-label="Sluiten">${I.x}</button></header>
    <div class="chat" id="chat"></div>
    <div class="suggest">${sugg.map(s => `<button>${s}</button>`).join('')}</div>
    <form class="composer" id="cf"><input id="q" placeholder="Stel een vraag over deze auto…" autocomplete="off" enterkeyhint="send"><button aria-label="Verstuur">${I.send}</button></form>
  </div>`;
  const chat = $('#chat');
  const drawChat = (msgs, typing) => {
    chat.innerHTML = (msgs.length ? '' : `<div class="msg ai">Ik ken deze ${esc(car.listing?.make || 'auto')} inmiddels door en door. Wat wil je weten?</div>`) +
      msgs.map(m => `<div class="msg ${m.role}">${esc(m.text)}</div>`).join('') + (typing ? `<div class="msg ai typing"><i></i><i></i><i></i></div>` : '');
    chat.scrollTop = chat.scrollHeight;
  };
  drawChat(car.chat || []);
  const close = () => (root.innerHTML = '');
  $('#scrim').onclick = close; $('#closeask').onclick = close;
  const send = async q => {
    if (!q.trim()) return;
    $('#q').value = '';
    const msgs = [...(car.chat || []), { role: 'user', text: q }];
    drawChat(msgs, true);
    try { const r = await api(`/api/cars/${car.id}/ask`, { method: 'POST', body: { q } }); car.chat = r.chat; drawChat(car.chat); haptic(); }
    catch (e) { drawChat(car.chat || []); toast(e.message); }
  };
  $('#cf').onsubmit = e => { e.preventDefault(); send($('#q').value); };
  $$('.suggest button').forEach(b => (b.onclick = () => send(b.textContent)));
}

// ---------- install tutorial (PWA) ----------
let installEvt = null;
const onGarage = () => ['', '/'].includes(location.hash.replace('#', ''));
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (onGarage() && !$('#sheet-root').innerHTML) drawGarage(); });
window.addEventListener('appinstalled', () => { installEvt = null; $('#sheet-root').innerHTML = ''; toast('Taxeer staat op je beginscherm'); if (onGarage()) drawGarage(); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function devicePlatform() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(ua) ? 'android' : 'desktop';
}
function installBanner() {
  if (isStandalone() || devicePlatform() === 'desktop' || Date.now() < +(localStorage.installSnooze || 0)) return '';
  return `<div class="install fade-in">
    <button class="install-main" id="install-open"><img src="/icons/icon-192.png" alt="">
      <span><b>Zet Taxeer op je beginscherm</b><span>Dan werkt het als een echte app · 20 sec.</span></span>
      <span class="go">Hoe?</span></button>
    <button class="install-x" id="install-x" aria-label="Verbergen">${I.x}</button>
  </div>`;
}
function wireInstall() {
  const o = $('#install-open'); if (!o) return;
  o.onclick = () => (installEvt ? nativeInstall() : openInstall());
  $('#install-x').onclick = () => { localStorage.installSnooze = Date.now() + 5 * 864e5; $('.install').style.display = 'none'; toast('Over een paar dagen zie je hem weer'); };
}
async function nativeInstall() {
  const e = installEvt; installEvt = null;
  e.prompt();
  const { outcome } = await e.userChoice.catch(() => ({}));
  if (outcome !== 'accepted') openInstall();
}
function openInstall(plat = devicePlatform() === 'android' ? 'android' : 'ios', still) {
  const root = $('#sheet-root');
  const crios = /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  const key = (ic, t) => `<span class="key">${ic || ''}${t ? `<span>${t}</span>` : ''}</span>`;
  const ios = `
    <ol class="isteps">
      ${crios
        ? `<li><div>Tik bovenin naast de adresbalk op ${key(I.share)}<small>Of open deze pagina in Safari, dat werkt ook.</small></div></li>`
        : `<li><div>Tik rechtsonder op ${key(I.more)}<small>Zie je onderin direct ${key(I.share)}? Tik daar dan op en sla stap 2 over.</small></div></li>
           <li><div>Tik op ${key(I.share, 'Deel')}</div></li>`}
      <li><div>Scroll een stukje omlaag en tik op ${key(I.addsq, 'Zet op beginscherm')}</div></li>
      <li><div>Laat <b>Open als webapp</b> aan staan en tik rechtsboven op <b>Voeg toe</b></div></li>
      <li><div>Klaar. Open Taxeer voortaan via het gele icoon op je beginscherm.</div></li>
    </ol>
    <div class="tip" style="margin-top:12px">${I.img}<div>Delen vanuit de Marktplaats-app kan op iPhone niet. Kopieer de link en plak hem in Taxeer, of maak een screenshot en kies <b>Stuur screenshots</b>.</div></div>
    <p class="inst-note">Kom je hier vanuit WhatsApp of Instagram? Kies dan eerst <b>Open in Safari</b> ${key(I.ext)}.</p>`;
  const android = `
    ${installEvt ? `<button class="btn" id="inst-native" style="margin-bottom:10px">${I.addsq} Installeer Taxeer</button><p class="inst-note" style="margin:0 2px 12px">Werkt de knop niet? Volg dan deze stappen:</p>` : ''}
    <ol class="isteps">
      <li><div>Tik rechtsboven op ${key(I.dots)}<small>Bij Samsung Internet: tik op ☰ rechtsonder.</small></div></li>
      <li><div>Kies ${key(I.addsq, 'App installeren')}<small>Heet soms <b>Toevoegen aan startscherm</b>.</small></div></li>
      <li><div>Tik op <b>Installeren</b>. Taxeer staat nu tussen je apps.</div></li>
    </ol>
    <div class="tip" style="margin-top:12px">${I.share}<div><b>Daarna:</b> in de Marktplaats-app op <b>Delen</b> tikken en <b>Taxeer</b> kiezen. Screenshots kun je ook direct naar Taxeer delen.</div></div>
    <p class="inst-note">Kom je hier vanuit WhatsApp? Tik eerst op ${key(I.dots)} en kies <b>Openen in Chrome</b>.</p>`;
  root.innerHTML = `
  <div class="scrim" id="scrim"${still ? ' style="animation:none"' : ''}></div>
  <div class="sheet" role="dialog" aria-label="Op je beginscherm zetten"${still ? ' style="animation:none"' : ''}>
    <div class="grab"></div>
    <header><h2 class="display">Op je beginscherm</h2><button class="iconbtn" id="closeinst" aria-label="Sluiten">${I.x}</button></header>
    <div class="inst">
      <div class="seg"><button data-p="ios" aria-pressed="${plat === 'ios'}">iPhone</button><button data-p="android" aria-pressed="${plat === 'android'}">Android</button></div>
      ${plat === 'ios' ? ios : android}
    </div>
  </div>`;
  const close = () => (root.innerHTML = '');
  $('#scrim').onclick = close; $('#closeinst').onclick = close;
  $$('.seg button').forEach(b => (b.onclick = () => { haptic(); openInstall(b.dataset.p, true); }));
  const n = $('#inst-native'); if (n) n.onclick = () => { close(); nativeInstall(); };
}

// ---------- compare ----------
async function viewCompare() {
  try { state.cars = await api('/api/cars'); } catch (e) { return; }
  const done = state.cars.filter(c => c.status === 'done');
  for (const id of state.compare) if (!done.find(c => c.id === id)) state.compare.delete(id);
  const save = () => (localStorage.compare = JSON.stringify([...state.compare]));
  app.innerHTML = `
  <header class="page-head"><span class="eyebrow">Naast elkaar</span><h1 class="display">Vergelijk</h1></header>
  ${done.length < 2 ? `<div class="page"><div class="tip">${I.info}<div>Keur minstens twee auto’s om ze hier naast elkaar te zetten.</div></div></div>` : `
  <div class="cmp-pick">${done.map(c => `<label><input type="checkbox" data-id="${c.id}" ${state.compare.has(c.id) ? 'checked' : ''}><span class="im" style="${c.photo ? `background-image:url('${c.photo}')` : ''}"></span><span class="t">${esc(cleanTitle(c.title))}</span><span class="badge-score ${scoreCls(c.score)}" style="position:static;width:40px;height:36px;font-size:17px;border-radius:9px">${dec(c.score)}</span></label>`).join('')}</div>
  <div id="cmpout"></div>`}`;
  const draw = async () => {
    const ids = [...state.compare].slice(0, 3);
    const out = $('#cmpout'); if (!out) return;
    if (ids.length < 2) { out.innerHTML = `<p class="muted" style="padding:16px 20px;font-size:14px">Kies 2 of 3 auto’s.</p>`; return; }
    const cars = await Promise.all(ids.map(id => api(`/api/cars/${id}`)));
    const rows = [
      ['Cijfer', c => c.analysis?.score, dec, 'max'],
      ['Vraagprijs', c => c.listing?.price, eur, 'min'],
      ['Eerlijke prijs', c => c.analysis?.price?.fair_high, (v, c) => c.analysis ? `${eur(c.analysis.price.fair_low)}–${eur(c.analysis.price.fair_high).replace('€ ', '')}` : '—'],
      ['Ruimte', c => c.analysis && c.listing?.price ? c.analysis.price.fair_high - c.listing.price : null, v => v == null ? '—' : (v >= 0 ? '+' : '') + eur(v).replace('€ ', '€'), 'max'],
      ['Bouwjaar', c => c.listing?.year, v => v ?? '—', 'max'],
      ['Km-stand', c => c.listing?.mileage, v => (v == null ? '—' : km(v)), 'min'],
      ['Vermogen', c => c.listing?.powerHp || (c.rdw?.powerKw && Math.round(c.rdw.powerKw * 1.36)), v => (v ? v + ' pk' : '—'), 'max'],
      ['Brandstof', c => c.listing?.fuel, v => esc(v || '—')],
      ['Tellerstand', c => c.rdw?.odometerVerdict, v => esc(v || '—')],
      ['Import', c => c.rdw?.imported, v => (v == null ? '—' : v ? 'Ja' : 'Nee')],
      ['APK tot', c => c.rdw?.apkUntil, v => (v ? nlDate(v) : '—'), 'maxd'],
      ['Kosten p/m', c => c.analysis?.costs ? c.analysis.costs.road_tax_month + c.analysis.costs.insurance_month + c.analysis.costs.fuel_month + c.analysis.costs.maintenance_year / 12 : null, eur, 'min'],
      ['Risico’s hoog', c => c.analysis?.red_flags?.filter(f => f.severity === 'hoog').length, v => v ?? '—', 'min'],
      ['Betrouwbaar', c => c.analysis?.subscores?.betrouwbaarheid?.score, dec, 'max'],
    ];
    out.innerHTML = `<div class="cmp-table-wrap"><table class="cmp">
      <thead><tr><th scope="row"></th>${cars.map(c => `<th class="hd"><a href="#/car/${c.id}"><div class="im" style="${(c.photos?.[0] || c.shots?.[0]) ? `background-image:url('/media/${c.id}/${c.photos?.[0] || c.shots[0]}')` : ''}"></div><b>${esc(cleanTitle(c.listing?.title))}</b></a></th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, get, fmt, best]) => {
        const vals = cars.map(get); const nums = vals.filter(v => v != null && v !== '').map(v => (best === 'maxd' ? +new Date(v) : +v));
        const target = best && nums.length > 1 ? (best === 'min' ? Math.min(...nums) : Math.max(...nums)) : null;
        return `<tr><th scope="row">${label}</th>${vals.map((v, i) => `<td class="num ${target != null && v != null && (best === 'maxd' ? +new Date(v) : +v) === target ? 'best' : ''}">${fmt(v, cars[i])}</td>`).join('')}</tr>`;
      }).join('')}</tbody></table></div>`;
  };
  $$('.cmp-pick input').forEach(cb => (cb.onchange = () => {
    if (cb.checked) { if (state.compare.size >= 3) { cb.checked = false; return toast('Maximaal 3 tegelijk'); } state.compare.add(cb.dataset.id); }
    else state.compare.delete(cb.dataset.id);
    save(); draw();
  }));
  draw();
}

// ---------- boot ----------
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
(async () => {
  const qs = new URLSearchParams(location.search);
  const sharedText = [qs.get('url'), qs.get('text'), qs.get('title')].filter(Boolean).join(' ');
  if (sharedText) { history.replaceState(null, '', '/' + (/https?:\/\//.test(sharedText) ? `#/new?url=${encodeURIComponent(sharedText.match(/https?:\/\/\S+/)[0])}` : '#/new')); }
  const me = await fetch('/api/me').then(r => r.json()).catch(() => ({ authed: true }));
  if (!me.authed) return renderLogin();
  route();
})();
