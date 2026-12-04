// Reads the one Marktplaats / AutoScout24 ad the user pasted (HTML only, no APIs).
// Taxeer never crawls search results: it only opens the link you give it.
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const HEADERS = { 'User-Agent': UA, 'Accept-Language': 'nl-NL,nl;q=0.9', Accept: 'text/html,application/xhtml+xml' };

export async function fetchHtml(url, { timeout = 20000 } = {}) {
  const res = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(timeout) });
  const html = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} bij ${new URL(url).hostname}`);
  return { html, finalUrl: res.url };
}

export function extractUrl(text = '') {
  const m = String(text).match(/https?:\/\/[^\s"'<>]+/i);
  return m ? m[0].replace(/[).,]+$/, '') : null;
}

export function detectSource(url) {
  const h = new URL(url).hostname;
  if (/marktplaats\.(nl|com)$/.test(h) || h.endsWith('2dehands.be')) return 'marktplaats';
  if (/autoscout24\./.test(h)) return 'autoscout24';
  return null;
}

const decode = s => String(s ?? '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&euro;/g, '€')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/\n{3,}/g, '\n\n').trim();

export const num = v => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return v;
  const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};

function jsonAfter(html, marker) {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  let s = html.indexOf('{', i + marker.length);
  // bracket matcher that respects strings
  let depth = 0, inStr = false, esc = false;
  for (let j = s; j < html.length; j++) {
    const c = html[j];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return JSON.parse(html.slice(s, j + 1)); }
  }
  return null;
}

export function nextData(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]) : null;
}

export const normPlate = p => (p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function fmtPlate(p) {
  const s = normPlate(p);
  if (!s) return null;
  // group letters/digits: split at transitions, plus sidecode 6/7/8 style
  const parts = s.match(/[A-Z]+|\d+/g) || [s];
  if (parts.length === 2 && s.length === 6) {
    const long = parts[0].length === 4 ? 0 : parts[1].length === 4 ? 1 : -1;
    if (long >= 0) { const p = parts[long]; parts.splice(long, 1, p.slice(0, 2), p.slice(2)); }
  }
  return parts.join('-');
}

// ---------- Marktplaats ----------
function scrapeMarktplaats(html, url) {
  const cfg = jsonAfter(html, 'window.__CONFIG__ =');
  const L = cfg?.listing;
  if (!L) throw new Error('Kon Marktplaats-advertentie niet lezen (verlopen of verwijderd?)');
  const attrs = {}; const specs = [];
  for (const g of L.carAttributes?.groupedWithIcons || []) {
    for (const a of g.attributes || []) {
      if (!attrs[a.key]) {
        attrs[a.key] = a;
        specs.push({ group: g.key, label: a.label, value: `${a.value}${a.unit ? ' ' + a.unit : ''}` });
      }
    }
  }
  const v = k => attrs[k]?.value;
  const descM = html.match(/data-collapsable="description">([\s\S]*?)<\/div>/);
  const brandModel = String(v('brand') || '');
  const [mk, ...rest] = (cfg.listing.carDetails?.brand ? [cfg.listing.carDetails.brand] : brandModel.split(' '));
  const price = L.priceInfo?.priceCents ? L.priceInfo.priceCents / 100 : null;
  const priceTypes = { FIXED: 'Vraagprijs', MIN_BID: 'Bieden vanaf', FAST_BID: 'Bieden', SEE_DESCRIPTION: 'Zie omschrijving', NOTK: 'N.o.t.k.', ON_REQUEST: 'Op aanvraag', EXCHANGE: 'Ruilen', RESERVED: 'Gereserveerd' };
  return {
    source: 'marktplaats', url,
    title: L.title,
    make: L.carDetails?.brand || mk,
    model: L.carDetails?.model || rest.join(' '),
    variant: v('trim') || null,
    year: num(v('constructionYear')),
    mileage: num(v('mileage')),
    price,
    priceLabel: priceTypes[L.priceInfo?.priceType] || L.priceInfo?.priceType || null,
    bids: (L.bidsInfo?.bids || []).map(b => ({ amount: (b.value ?? b.amount ?? 0) / 100, date: b.date })),
    fuel: v('fuel') || null,
    transmission: v('transmission') || null,
    body: v('vehicleType') || null,
    powerHp: num(v('powerInHorsePower')),
    engine: v('cylinderCapacity') ? `${v('cylinderCapacity')} l` : null,
    color: v('color') || null,
    plate: fmtPlate(L.licensePlate || L.carDetails?.licensePlate || v('licensePlate')),
    owners: num(v('totalNumberOfOwners')),
    imported: v('isImported') === 'Ja' ? true : v('isImported') === 'Nee' ? false : null,
    description: descM ? decode(descM[1]) : null,
    seller: {
      name: L.seller?.name, type: L.seller?.sellerType === 'CONSUMER' ? 'Particulier' : 'Bedrijf',
      since: L.seller?.activeSinceDiff ? `${L.seller.activeSinceDiff} op Marktplaats` : null,
      city: L.seller?.location?.cityName || null,
    },
    stats: { views: L.stats?.viewCount, favorites: L.stats?.favoritedCount, since: L.stats?.since },
    badges: (L.automotiveTrustIndicators?.qualityMarks || []).map(q => q.name),
    specs,
    photos: (L.gallery?.imageUrls || []).map(u => (u.startsWith('//') ? 'https:' + u : u).replace(/\$_\d+|\$_#/, '$_85').replace(/#.*$/, '')),
  };
}

// ---------- AutoScout24 ----------
function scrapeAutoscout(html, url) {
  const d = nextData(html);
  const L = d?.props?.pageProps?.listingDetails;
  if (!L) throw new Error('Kon AutoScout24-advertentie niet lezen (verlopen of verwijderd?)');
  const V = L.vehicle || {};
  const equip = Object.values(V.equipment || {}).flat().map(e => e.id).filter(Boolean);
  const specs = [
    ['Uitvoering', V.modelVersionInput], ['Motor', V.motorTypeName], ['Eerste toelating', V.firstRegistrationDate],
    ['Kilometerstand', V.mileageInKm], ['Vermogen', V.powerInKw && `${V.powerInKw} (${V.powerInHp})`],
    ['Transmissie', V.transmissionType && `${V.transmissionType}${V.gears ? `, ${V.gears} versnellingen` : ''}`],
    ['Aandrijving', V.driveTrain], ['Motorinhoud', V.displacementInCCM], ['Cilinders', V.cylinders],
    ['Brandstof', V.fuelCategory?.formatted], ['Carrosserie', V.bodyType], ['Kleur', V.bodyColorOriginal || V.bodyColor],
    ['Bekleding', [V.upholstery, V.upholsteryColor].filter(Boolean).join(', ')], ['Gewicht', V.weight],
    ['Emissieklasse', V.environmentEuDirective?.formatted], ['CO₂', V.wltp?.co2EmissionsCombinedWithFallback?.formatted],
    ['Onderhoudshistorie', V.hasFullServiceHistory ? 'Volledig' : null], ['Vorige eigenaren', V.noOfPreviousOwners],
    ['Ongeval gehad', V.hadAccident == null ? null : V.hadAccident ? 'Ja' : 'Nee'], ['Garantie', L.warrantyExists ? (L.warranty?.months ? `${L.warranty.months} maanden` : 'Ja') : null],
  ].filter(([, val]) => val != null && val !== '').map(([label, value]) => ({ label, value: String(value) }));
  const s = L.seller || {};
  return {
    source: 'autoscout24', url,
    title: [V.make, V.model, V.modelVersionInput].filter(Boolean).join(' '),
    make: V.make, model: V.model, variant: V.modelVersionInput || V.motorTypeName || null,
    year: V.firstRegistrationDateRaw ? +V.firstRegistrationDateRaw.slice(0, 4) : null,
    firstReg: V.firstRegistrationDateRaw || null,
    mileage: V.mileageInKmRaw ?? num(V.mileageInKm),
    price: L.prices?.public?.priceRaw ?? null,
    priceLabel: 'Vraagprijs',
    priceRating: L.trackingParams?.classified_price_label || null,
    fuel: V.fuelCategory?.formatted || null,
    transmission: V.transmissionType || null,
    body: V.bodyType || null,
    powerHp: V.rawPowerInHp ?? null,
    engine: V.rawDisplacementInCCM ? `${V.rawDisplacementInCCM} cc` : null,
    color: V.bodyColorOriginal || V.bodyColor || null,
    plate: fmtPlate(V.licensePlate),
    owners: V.noOfPreviousOwners ?? null,
    description: decode(L.description),
    seller: {
      name: s.companyName || s.contactName, type: s.isDealer ? 'Dealer' : 'Particulier',
      city: L.location?.city ? L.location.city.replace(/\b\w+/g, w => w[0] + w.slice(1).toLowerCase()) : null,
      rating: L.ratings?.ratingsStars ?? null,
    },
    stats: { views: L.dpvStatistics?.interaction, favorites: L.dpvStatistics?.favorites, since: L.createdTimestampWithOffset },
    badges: [...(L.seals || []).map(x => x.name), ...(V.hasFullServiceHistory ? ['Volledige onderhoudshistorie'] : [])],
    equipment: equip,
    specs,
    photos: (L.images || []).map(u => u.replace(/\/\d+x\d+\.webp$/, '/800x600.jpg')),
  };
}

export async function scrapeListing(inputUrl) {
  let { html, finalUrl } = await fetchHtml(inputUrl);
  let source = detectSource(finalUrl);
  // share short-links (link.marktplaats.nl etc.) may land on an interstitial — find canonical
  if (source === 'marktplaats' && !/\/v\/|\/a\//.test(new URL(finalUrl).pathname)) {
    const can = html.match(/https?:\/\/www\.marktplaats\.nl\/v\/[^"'\s<>]+/);
    if (can) ({ html, finalUrl } = await fetchHtml(can[0]));
  }
  source = detectSource(finalUrl);
  if (source === 'marktplaats') return scrapeMarktplaats(html, finalUrl.split('?')[0]);
  if (source === 'autoscout24') return scrapeAutoscout(html, finalUrl.split('?')[0]);
  throw new Error('Alleen Marktplaats- en AutoScout24-links worden ondersteund');
}

// ---------- Market comparables ----------
export const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
