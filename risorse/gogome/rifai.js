/* Rifà le miniature dei pezzi del Marketplace (risorse/gogome/<categoria>.webp, 8 per riga nell'ordine di avatar.js) e i due gogome neutri di FOMO.
   Da lanciare quando si aggiunge o cambia un pezzo:  node risorse/gogome/rifai.js [categoria ...]   (serve Playwright con Chromium)
   Poi si alza '.webp?v=' in avatar.js. */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const RADICE = path.join(__dirname, '../..'), LATO = 200, COL = 8;
const VISTE = { corpo: 'intero', vestito: 'corpo', capelli: 'busto', testa: 'busto', collo: 'collo', mano: 'mano', spalla: 'compagnia', effetto: 'intero', sfondo: 'intero' };
const TIPI = { js: 'text/javascript', html: 'text/html', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
(async () => {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/vuota') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><body style="margin:0"><script src="/risorse/js/avatar.js"></script>'); }
    try { r.setHeader('content-type', TIPI[u.split('.').pop()] || 'application/octet-stream'); r.end(fs.readFileSync(path.join(RADICE, path.normalize(u)))); } catch (e) { r.statusCode = 404; r.end(); }
  }).listen(0, '127.0.0.1');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pagina = async () => { const p = await b.newPage({ viewport: { width: LATO * COL, height: 1200 } }); p.on('pageerror', e => console.error(e.message)); await p.goto('http://127.0.0.1:' + s.address().port + '/vuota'); await p.evaluate(async () => { window.M = await import('/risorse/js/gogome3d.js?v=2'); await M.pronto; }); return p; };
  const salva = async (p, nome, png, q) => { const u = await p.evaluate(async ([d, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png.toString('base64'), q]); fs.writeFileSync(path.join(__dirname, nome + '.webp'), Buffer.from(u, 'base64')); console.log(nome, Math.round(u.length * .75 / 1024) + ' KB'); };
  let p = await pagina();
  const tutte = await p.evaluate(() => GoGoAvatar.CATEGORIE.map(c => c.id)), quali = process.argv.slice(2).length ? process.argv.slice(2) : ['neutro', ...tutte];
  const coda = quali.slice().sort((a, c) => (c === 'capelli') - (a === 'capelli'));
  await Promise.all([p, pagina(), pagina()].map(async p => {
    p = await p;
    for (let cat; cat = coda.shift();) {
      if (cat === 'neutro') {
        for (const v of ['intero', 'busto']) { const d = await p.evaluate(async v => (await M.foto(GoGoAvatar.base(), { vista: v, lato: 480 })).toDataURL('image/png').split(',')[1], v); await salva(p, 'neutro-' + v, Buffer.from(d, 'base64'), .88); }
        continue;
      }
      await p.evaluate(async ([cat, vista, L, COL]) => {
        document.body.innerHTML = '<div id="t" style="display:grid;grid-template-columns:repeat(' + COL + ',' + L + 'px)"></div>';
        for (const i of GoGoAvatar.ordine(cat)) {
          const av = { ...GoGoAvatar.base(), [cat]: i }, x = document.createElement('div'); x.style.cssText = 'position:relative;overflow:hidden;width:' + L + 'px;height:' + L + 'px';
          x.innerHTML = GoGoAvatar.fondale(av); const f = await M.foto(av, { vista, lato: L }), c = document.createElement('canvas'); c.width = c.height = L; c.getContext('2d').drawImage(f, 0, 0); c.style.cssText = 'position:absolute;inset:0'; x.append(c); t.append(x);
        }
        await new Promise(r => setTimeout(r, 1200));
      }, [cat, VISTE[cat] || 'faccia', LATO, COL]);
      await salva(p, cat, await p.locator('#t').screenshot(), .82);
    }
  }));
  await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
