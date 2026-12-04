<div align="center">

# TAXEER

**Laat een AI-taxateur naar die tweedehands auto kijken.**

Plak een Marktplaats- of AutoScout24-link, of alleen een kenteken. Taxeer legt de advertentie naast het RDW-register en geeft je een eerlijk oordeel, de bekende risico's van deze motor en een biedadvies.

[**Probeer de demo**](https://yazan26.github.io/taxeer/demo/) · [Website](https://yazan26.github.io/taxeer/) · [Installeren](#installeren)

<img src="docs/img/garage.png" width="220" alt="Garage met vier auto's en hun scores">&nbsp;
<img src="docs/img/rapport-2.png" width="220" alt="Oordeel met score 5,5">&nbsp;
<img src="docs/img/risicos.png" width="220" alt="Bekende risico's van de motor">

</div>

---

## Wat het doet

- **RDW-check.** APK-datum en -gebreken, terugroepacties, tellerstand-oordeel, import en laatste eigenaarswissel, en of het klopt met de advertentie.
- **Oordeel.** Een score van 1 tot 10 met een korte, nuchtere samenvatting.
- **Risico's.** De bekende zwakke plekken van precies deze motor, generatie en versnellingsbak, met hoe je ze herkent en wat reparatie kost.
- **Biedadvies.** Een eerlijke prijsrange, een openingsbod en wanneer je beter wegloopt.
- **Bezichtiging.** Een checklist om af te vinken en vragen voor de verkoper.
- **Vraag het.** Stel vervolgvragen; Claude kent de advertentie, RDW-gegevens en foto's al.
- **Garage en vergelijken.** Houd je kandidaten bij met status, favorieten en notities, en zet ze naast elkaar.
- **Werkt als app.** Gemaakt voor je telefoon en te installeren op je beginscherm (PWA).

Andere sites, zoals Facebook Marketplace? Upload screenshots van de advertentie. Alleen een kenteken werkt ook.

<p align="center">
<img src="docs/img/rapport.png" width="200" alt="Rapport">&nbsp;
<img src="docs/img/vergelijk.png" width="200" alt="Vergelijken">&nbsp;
<img src="docs/img/nieuw.png" width="200" alt="Nieuwe auto toevoegen">
</p>

## Jij levert de link

Taxeer is geen scraper. Het opent **alleen de ene advertentie die jij plakt**, zoals je browser dat ook zou doen, en doorzoekt nooit zoekresultaten of hele sites. De marktwaarde schat Claude op basis van bouwjaar, kilometerstand en uitvoering, eventueel met een korte zoekopdracht op het web.

Alles blijft op je eigen computer: één SQLite-database en de foto's in `data/`. Er is geen server van ons, geen account en geen tracking.

## Installeren

### Wat je nodig hebt

- [Node.js](https://nodejs.org) **22.13 of nieuwer**. Er zijn geen npm-pakketten nodig.
- De [Claude Code CLI](https://code.claude.com/docs/en/setup), ingelogd met je eigen Claude-account.

### 1. Claude CLI installeren en inloggen

Sla over als je `claude` al gebruikt.

```bash
# macOS / Linux
curl -fsSL https://claude.ai/install.sh | bash
claude   # één keer inloggen
```

```powershell
# Windows (PowerShell)
irm https://claude.ai/install.ps1 | iex
claude   # één keer inloggen
```

### 2. Taxeer ophalen en starten

```bash
git clone https://github.com/Yazan26/taxeer.git
cd taxeer
npm start
```

Open **http://localhost:4321** en plak je eerste link.

### 3. Optioneel: een toegangscode

Zonder code kan iedereen die de app kan bereiken hem gebruiken. Zet zeker een code als je een tunnel gebruikt.

```bash
APP_CODE=kies-een-code npm start          # macOS / Linux
```

```powershell
$env:APP_CODE="kies-een-code"; npm start  # Windows
```

### 4. Optioneel: op je telefoon

De server luistert alleen op je eigen computer (`127.0.0.1`). Met [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) krijg je een tijdelijke https-link:

```bash
cloudflared tunnel --url http://localhost:4321
```

Open de link op je telefoon en kies **Zet op beginscherm** (iPhone: deelknop in Safari, Android: menu in Chrome). De app legt het ook zelf uit.

## Instellingen

Allemaal gewone omgevingsvariabelen; zie [`.env.example`](.env.example).

| Variabele | Standaard | Wat |
|---|---|---|
| `APP_CODE` | leeg | Code om in te loggen. Leeg = open. |
| `PORT` | `4321` | Poort van de webserver. |
| `DATA_DIR` | `./data` | Map voor database en foto's. |
| `CLAUDE_MODEL` | `claude-haiku-5-5` | Model voor de analyse. |
| `CLAUDE_EFFORT` | `medium` | Denkniveau van het model. |
| `CLAUDE_BIN` | automatisch | Pad naar `claude` als het niet op je PATH staat. |

## Kosten

Taxeer is gratis. De analyse loopt via jouw Claude-account, standaard met het zuinige Haiku-model en een limiet van $1 per rapport en $0,25 per vraag.

## Hoe het werkt

```
server.js        http-server, API en de keuringspipeline (advertentie → RDW → AI)
lib/scrape.js    leest de ene Marktplaats- of AutoScout24-advertentie die je plakt
lib/rdw.js       RDW open data (voertuig, brandstof, APK-gebreken)
lib/ai.js        prompts en het aanroepen van de Claude CLI
lib/db.js        SQLite via node:sqlite
public/          de app (vanilla JS, geen build-stap)
docs/            GitHub Pages: website en demo
```

## Disclaimer

Taxeer geeft een goede tweede mening, geen keuring. Laat bij twijfel altijd een onafhankelijke aankoopkeuring doen. Taxeer is niet verbonden aan Marktplaats, AutoScout24 of de RDW. Gebruik het voor je eigen zoektocht en respecteer de voorwaarden van de sites waarvan je links plakt.

## Licentie

[MIT](LICENSE) · gemaakt door [Yazan](https://github.com/Yazan26)
