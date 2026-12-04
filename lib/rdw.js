// RDW open data (public government register) — kenteken check.
import { normPlate } from './scrape.js';

const BASE = 'https://opendata.rdw.nl/resource';
const get = async (ds, plate, extra = '') => {
  const r = await fetch(`${BASE}/${ds}.json?kenteken=${plate}${extra}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`RDW ${r.status}`);
  return r.json();
};
const d8 = s => (s && /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : null);

const TELLER = {
  Logisch: 'Logisch — kilometerstand klopt met de historie',
  Onlogisch: 'ONLOGISCH — de kilometerstand is mogelijk teruggedraaid',
  'Geen oordeel': 'Geen oordeel — te weinig registraties (vaak bij import)',
};

export async function rdwLookup(rawPlate) {
  const plate = normPlate(rawPlate);
  if (!plate || plate.length < 6) return null;
  const [base, fuel, defects] = await Promise.all([
    get('m9d7-ebf2', plate),
    get('8ys7-d773', plate).catch(() => []),
    get('a34c-vvps', plate, '&$limit=200').catch(() => []),
  ]);
  const v = base[0];
  if (!v) return { plate, found: false };

  // look up defect descriptions
  let defectList = [];
  if (defects.length) {
    const ids = [...new Set(defects.map(d => d.gebrek_identificatie))];
    const desc = await fetch(`${BASE}/hx2c-gt7k.json?$where=gebrek_identificatie in(${ids.map(i => `'${i}'`).join(',')})&$limit=500`, { signal: AbortSignal.timeout(15000) })
      .then(r => r.json()).catch(() => []);
    const byId = Object.fromEntries(desc.map(d => [d.gebrek_identificatie, d.gebrek_omschrijving]));
    defectList = defects.map(d => ({
      date: d8(d.meld_datum_door_keuringsinstantie), id: d.gebrek_identificatie,
      count: +d.aantal_gebreken_geconstateerd || 1, text: byId[d.gebrek_identificatie] || d.gebrek_identificatie,
    })).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }

  const firstAdmission = d8(v.datum_eerste_toelating);
  const firstNL = d8(v.datum_eerste_tenaamstelling_in_nederland);
  const imported = firstAdmission && firstNL && firstNL.slice(0, 7) !== firstAdmission.slice(0, 7);
  const f = fuel[0] || {};
  return {
    plate, found: true,
    make: v.merk, model: v.handelsbenaming, body: v.inrichting, color: v.eerste_kleur,
    firstAdmission, firstNL, imported,
    lastOwnerChange: d8(v.datum_tenaamstelling),
    apkUntil: d8(v.vervaldatum_apk),
    odometerVerdict: v.tellerstandoordeel || null,
    odometerText: TELLER[v.tellerstandoordeel] || v.tellerstandoordeel || null,
    odometerLastYear: v.jaar_laatste_registratie_tellerstand || null,
    openRecall: v.openstaande_terugroepactie_indicator === 'Ja',
    insured: v.wam_verzekerd === 'Ja',
    exported: v.export_indicator === 'Ja',
    taxi: v.taxi_indicator === 'Ja',
    catalogPrice: v.catalogusprijs ? +v.catalogusprijs : null,
    bpm: v.bruto_bpm ? +v.bruto_bpm : null,
    massEmpty: v.massa_ledig_voertuig ? +v.massa_ledig_voertuig : null,
    massReady: v.massa_rijklaar ? +v.massa_rijklaar : null,
    towBraked: v.maximum_trekken_massa_geremd ? +v.maximum_trekken_massa_geremd : null,
    cylinders: v.aantal_cilinders ? +v.aantal_cilinders : null,
    cc: v.cilinderinhoud ? +v.cilinderinhoud : null,
    seats: v.aantal_zitplaatsen ? +v.aantal_zitplaatsen : null,
    doors: v.aantal_deuren ? +v.aantal_deuren : null,
    canRegister: v.tenaamstellen_mogelijk === 'Ja',
    fuel: fuel.map(x => x.brandstof_omschrijving).join(' / ') || null,
    powerKw: f.nettomaximumvermogen ? Math.round(+f.nettomaximumvermogen) : null,
    co2: f.co2_uitstoot_gecombineerd ? +f.co2_uitstoot_gecombineerd : null,
    consumption: f.brandstofverbruik_gecombineerd ? +f.brandstofverbruik_gecombineerd : null,
    euro: f.uitlaatemissieniveau || (f.emissiecode_omschrijving ? `Euro ${f.emissiecode_omschrijving}` : null),
    defects: defectList,
  };
}
