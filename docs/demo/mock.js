// GitHub Pages demo: answers the app's /api calls from fixtures.js, in memory only.
// Nothing is sent anywhere; a reload resets the demo.
(() => {
  localStorage.installSnooze = String(Date.now() + 9e12);
  const D = window.DEMO;
  const REPO = 'github.com/Yazan26/taxeer';
  const json = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const realFetch = window.fetch.bind(window);

  window.fetch = async (input, opts = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    if (!url.startsWith('/api/')) return realFetch(input, opts);
    const method = (opts.method || 'GET').toUpperCase();
    const body = opts.body ? JSON.parse(opts.body) : {};
    await wait(120);

    if (url === '/api/me') return json({ authed: true });
    if (url === '/api/login') return json({ ok: true });
    if (url === '/api/cars' && method === 'GET') return json(D.cars);
    if (url === '/api/cars' && method === 'POST')
      return json({ error: `Dit is een demo: keuren gebeurt op je eigen computer met Claude. Installeer Taxeer via ${REPO}` }, 400);

    const m = url.match(/^\/api\/cars\/([\w-]+)(\/\w+)?$/);
    if (m) {
      const [, id, action] = m;
      const car = D.detail[id], sum = D.cars.find(c => c.id === id);
      if (!car) return json({ error: 'Niet gevonden' }, 404);
      if (!action && method === 'GET') return json(car);
      if (!action && method === 'PATCH') {
        for (const k of ['note', 'stage', 'starred', 'checks']) if (k in body) { car[k] = body[k]; if (sum) sum[k] = body[k]; }
        return json(sum || {});
      }
      if (!action && method === 'DELETE') {
        delete D.detail[id]; D.cars = D.cars.filter(c => c.id !== id);
        return json({ ok: true });
      }
      if (action === '/ask') {
        await wait(900);
        const text = `In de demo kan ik geen nieuwe vragen beantwoorden. Draai Taxeer zelf (${REPO}) en ik beantwoord vragen over deze ${car.listing?.make || 'auto'} met de advertentie, RDW-gegevens en foto's erbij.`;
        car.chat = [...(car.chat || []), { role: 'user', text: body.q, at: Date.now() }, { role: 'ai', text, at: Date.now() }];
        return json({ chat: car.chat });
      }
      if (action === '/retry') return json({ error: 'Niet beschikbaar in de demo' }, 400);
    }
    return json({ error: 'Onbekend' }, 404);
  };
})();
