// Claude Code CLI (Haiku 5.5, medium effort) as the reasoning engine.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

// Claude CLI: CLAUDE_BIN, else the default install location, else whatever `claude` is on PATH.
const LOCAL = path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'claude.exe' : 'claude');
const CLAUDE = process.env.CLAUDE_BIN || (fs.existsSync(LOCAL) ? LOCAL : 'claude');
const MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';
const EFFORT = process.env.CLAUDE_EFFORT || 'medium';

const SYSTEM = `Je bent "Taxeer", een onafhankelijke Nederlandse autotaxateur met 25 jaar ervaring als APK-keurmeester en inkoper bij een autobedrijf.
Je bent eerlijk, concreet en nuchter. Je schrijft in helder Nederlands, kort en zonder wollige taal of standaardadvies.
Elke uitspraak moet over DEZE auto gaan: noem motorcodes, generaties, bouwjaren, bedragen in euro's en kilometers.
Gebruik nooit emoji. Geen marketingtaal.`;

function runClaude({ prompt, cwd, schema, tools = [], timeout = 240000, budget = 0.6 }) {
  return new Promise((resolve, reject) => {
    const args = [
      '-p', '--model', MODEL, '--effort', EFFORT,
      '--output-format', 'json', '--no-session-persistence',
      '--setting-sources', '', '--strict-mcp-config',
      '--system-prompt', SYSTEM,
      '--tools', tools.join(','),
      '--max-budget-usd', String(budget),
    ];
    if (tools.length) args.push('--allowedTools', ...tools);
    if (schema) args.push('--json-schema', JSON.stringify(schema));
    const child = spawn(CLAUDE, args, { cwd, env: { ...process.env, PATH: path.isAbsolute(CLAUDE) ? `${path.dirname(CLAUDE)}${path.delimiter}${process.env.PATH}` : process.env.PATH } });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill('SIGTERM'); reject(new Error('AI deed er te lang over')); }, timeout);
    child.stdout.on('data', d => (out += d));
    child.stderr.on('data', d => (err += d));
    child.on('error', e => { clearTimeout(timer); reject(e); });
    child.on('close', code => {
      clearTimeout(timer);
      try {
        const res = JSON.parse(out);
        if (res.is_error) return reject(new Error(res.result || 'AI-fout'));
        if (schema) {
          const so = res.structured_output ?? JSON.parse(res.result);
          return resolve({ data: so, cost: res.total_cost_usd });
        }
        resolve({ data: res.result, cost: res.total_cost_usd });
      } catch {
        reject(new Error(`AI gaf geen geldig antwoord (exit ${code}) ${err.slice(0, 300)}`));
      }
    });
    child.stdin.end(prompt);
  });
}

// ---------- Screenshot → listing ----------
const LISTING_SCHEMA = {
  type: 'object',
  properties: {
    is_car_ad: { type: 'boolean' },
    platform: { type: 'string', description: 'marktplaats, autoscout24, facebook, anders' },
    title: { type: 'string' }, make: { type: 'string' }, model: { type: 'string' }, variant: { type: 'string' },
    year: { type: ['integer', 'null'] }, mileage: { type: ['integer', 'null'] }, price: { type: ['number', 'null'] },
    price_label: { type: 'string' }, fuel: { type: 'string' }, transmission: { type: 'string' }, body: { type: 'string' },
    power_hp: { type: ['integer', 'null'] }, color: { type: 'string' },
    plate: { type: 'string', description: 'Nederlands kenteken als zichtbaar (ook op foto van de auto), anders leeg' },
    seller_name: { type: 'string' }, seller_type: { type: 'string', description: 'Particulier of Bedrijf' }, city: { type: 'string' },
    description: { type: 'string', description: 'Volledige advertentietekst letterlijk overgenomen' },
    options: { type: 'array', items: { type: 'string' } },
    other_specs: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, value: { type: 'string' } }, required: ['label', 'value'] } },
  },
  required: ['is_car_ad', 'make', 'model', 'plate', 'description'],
};

export async function extractFromScreenshots(cwd, files) {
  const prompt = `Hier zijn ${files.length} screenshot(s) van één auto-advertentie: ${files.map(f => './' + f).join(', ')}.
Lees ELKE afbeelding met de Read tool. Neem alle gegevens exact over (prijs, kilometerstand, bouwjaar, uitvoering, opties, verkoper, advertentietekst).
Kijk extra goed naar het kenteken: dat staat soms in de tekst en soms op de nummerplaat in een foto (gele plaat, formaat zoals AB-123-C of 12-ABC-3).
Verzin niets: laat velden leeg of null als ze niet zichtbaar zijn.`;
  const { data } = await runClaude({ prompt, cwd, schema: LISTING_SCHEMA, tools: ['Read'], timeout: 150000, budget: 0.3 });
  return data;
}

// ---------- Full analysis ----------
const sub = { type: 'object', properties: { score: { type: 'number' }, note: { type: 'string' } }, required: ['score', 'note'] };
const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    score: { type: 'number', description: 'Totaalcijfer 1.0-10.0, één decimaal. 8+ = echt een goede koop, 6-7 = prima met onderhandelen, <5 = laten staan' },
    verdict: { type: 'string', enum: ['kopen', 'onderhandelen', 'twijfel', 'niet kopen'] },
    headline: { type: 'string', description: 'Eén scherpe zin (max 90 tekens) die het oordeel samenvat' },
    summary: { type: 'string', description: '3-4 zinnen: waarom dit cijfer' },
    subscores: {
      type: 'object',
      properties: { prijs: sub, staat: sub, betrouwbaarheid: sub, kosten: sub, verkoper: sub },
      required: ['prijs', 'staat', 'betrouwbaarheid', 'kosten', 'verkoper'],
    },
    price: {
      type: 'object',
      properties: {
        fair_low: { type: 'number' }, fair_high: { type: 'number' },
        opening_bid: { type: 'number' }, walk_away: { type: 'number', description: 'Maximaal te betalen bedrag' },
        verdict_text: { type: 'string' },
      },
      required: ['fair_low', 'fair_high', 'opening_bid', 'walk_away', 'verdict_text'],
    },
    pros: { type: 'array', items: { type: 'string' } },
    cons: { type: 'array', items: { type: 'string' } },
    red_flags: {
      type: 'array',
      items: { type: 'object', properties: { severity: { type: 'string', enum: ['hoog', 'middel', 'laag'] }, title: { type: 'string' }, detail: { type: 'string' } }, required: ['severity', 'title', 'detail'] },
    },
    known_issues: {
      type: 'array', description: 'Bekende problemen van deze specifieke motor/generatie/versnellingsbak',
      items: { type: 'object', properties: { title: { type: 'string' }, detail: { type: 'string' }, check: { type: 'string', description: 'Hoe je dit bij bezichtiging controleert' }, cost: { type: 'string', description: 'Indicatie reparatiekosten' } }, required: ['title', 'detail', 'check'] },
    },
    photo_findings: { type: 'array', items: { type: 'string' }, description: 'Wat je op de foto’s ziet: schade, slijtage, kleurverschil, bandenprofiel, interieur' },
    questions: { type: 'array', items: { type: 'string' }, description: 'Vragen om aan de verkoper te stellen, specifiek' },
    checklist: { type: 'array', items: { type: 'string' }, description: 'Bezichtiging- en proefrit-checklist voor deze auto, 8-14 punten' },
    negotiation: { type: 'array', items: { type: 'string' }, description: 'Concrete argumenten om de prijs omlaag te krijgen' },
    costs: {
      type: 'object',
      properties: {
        road_tax_month: { type: 'number' }, insurance_month: { type: 'number' }, fuel_month: { type: 'number', description: 'bij 1250 km/maand' },
        maintenance_year: { type: 'number' }, note: { type: 'string' },
      },
      required: ['road_tax_month', 'insurance_month', 'fuel_month', 'maintenance_year', 'note'],
    },
  },
  required: ['score', 'verdict', 'headline', 'summary', 'subscores', 'price', 'pros', 'cons', 'red_flags', 'known_issues', 'photo_findings', 'questions', 'checklist', 'negotiation', 'costs'],
};

export function compactContext(car) {
  const l = car.listing || {};
  return {
    advertentie: { ...l, photos: undefined, specs: l.specs?.slice(0, 60) },
    rdw_kentekenregister: car.rdw,
    vandaag: new Date().toISOString().slice(0, 10),
  };
}

export async function analyze(car, cwd, photoFiles) {
  const prompt = `Beoordeel of deze auto het kopen waard is. Alle gegevens die we automatisch hebben verzameld (de advertentie en het officiële RDW-kentekenregister):

<data>
${JSON.stringify(compactContext(car), null, 1)}
</data>

${photoFiles.length ? `Foto's van de auto (bekijk ze allemaal met Read): ${photoFiles.map(f => './' + f).join(', ')}` : 'Er zijn geen foto’s beschikbaar.'}

Werkwijze:
1. Bekijk de foto's: let op schade, roest, kleurverschil tussen panelen, panelen die niet goed aansluiten, banden, interieurslijtage versus kilometerstand, dashboardlampjes.
2. Gebruik WebSearch maximaal 3 keer om de bekende problemen van precies deze motor/generatie/versnellingsbak op te zoeken (bv. "${[car.listing?.make, car.listing?.model, car.listing?.variant, car.listing?.year].filter(Boolean).join(' ')} bekende problemen").
3. Schat de marktwaarde van deze auto (bouwjaar, km-stand, uitvoering, brandstof) en vergelijk de vraagprijs daarmee; gebruik zo nodig een WebSearch naar de gangbare prijs. Een auto die veel goedkoper is dan de markt kan juist verdacht zijn.
4. Weeg RDW-data zwaar: tellerstandoordeel "Onlogisch", openstaande terugroepactie, import (eerste toelating ≠ eerste registratie NL), korte bezitsduur van de huidige eigenaar, APK die bijna verloopt, gebreken bij de laatste APK.
5. Lees de advertentietekst kritisch: vage of juist opvallend korte teksten, "export", "geen garantie", "handelsprijs", lampjes, "moet weg", geen kenteken genoemd.
${car.kind === 'plate' ? `
LET OP: de gebruiker heeft alleen een kenteken ingevoerd — er is géén advertentie, prijs of kilometerstand. Straf dat niet af. Beoordeel het kenteken en het model: RDW-historie, betrouwbaarheid van deze generatie/motor, typische marktwaarde (geef een eerlijke prijsrange en baseer opening_bid/walk_away daarop). Geef de subscore "verkoper" 5 met als toelichting dat er geen verkoper bekend is, en de subscore "staat" op basis van RDW-gegevens (APK-gebreken, tellerstand). Vragen en checklist zijn voor als hij straks gaat kijken.
` : ''}
Geef een eerlijk cijfer. Wees streng: een 8+ is uitzonderlijk.`;
  const { data, cost } = await runClaude({ prompt, cwd, schema: ANALYSIS_SCHEMA, tools: ['Read', 'WebSearch'], timeout: 300000, budget: 1 });
  data.score = Math.max(1, Math.min(10, Math.round(Number(data.score) * 10) / 10));
  return { ...data, model: MODEL, cost, at: Date.now() };
}

// ---------- Follow-up question ----------
export async function ask(car, question, cwd) {
  const history = (car.chat || []).slice(-8).map(m => `${m.role === 'user' ? 'Vraag' : 'Antwoord'}: ${m.text}`).join('\n');
  const prompt = `Context over de auto waar het over gaat:
<data>
${JSON.stringify({ ...compactContext(car), eerdere_beoordeling: car.analysis && { score: car.analysis.score, verdict: car.analysis.verdict, summary: car.analysis.summary, red_flags: car.analysis.red_flags, known_issues: car.analysis.known_issues?.map(k => k.title) } }, null, 1)}
</data>
${history ? `\nEerder gesprek:\n${history}\n` : ''}
Nieuwe vraag van de koper: ${question}

Antwoord direct en praktisch, maximaal ~150 woorden, platte tekst (mag korte opsommingen met "- "). Gebruik WebSearch alleen als het echt nodig is.`;
  const { data } = await runClaude({ prompt, cwd, tools: ['WebSearch'], timeout: 120000, budget: 0.25 });
  return String(data).trim();
}

// ---------- Plate from photos ----------
export async function findPlate(cwd, files) {
  const prompt = `Dit zijn foto's van een te koop staande auto: ${files.map(f => './' + f).join(', ')}.
Lees de foto's met de Read tool en zoek een leesbaar Nederlands kenteken op de nummerplaat (gele plaat; vormen zoals AB-123-C, 12-ABC-3, ABC-12-D). Stop zodra je er een zeker hebt gelezen.
Geef alleen een kenteken als je elk teken zeker kunt lezen. Afgeplakt, wazig, buitenlands of niet zichtbaar: geef een lege string.`;
  const schema = { type: 'object', properties: { plate: { type: 'string' } }, required: ['plate'] };
  const { data } = await runClaude({ prompt, cwd, schema, tools: ['Read'], timeout: 120000, budget: 0.3 });
  return (data.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
