/* ════════════════════════════════════════════════════════════════
   GLI ACHIEVEMENT DI RESIDENT CREVIL (Leo, 29/12/2026)
   Quasi tutti si leggono dallo stato del gioco a ogni fotogramma (guarda), così il resto del codice non ne sa niente.
   Solo le roncolate passano di qui (colpo).

   segreto     nell'elenco non c'è finché non lo prendi
   dopo        è della storia: finché non lo prendi si vede solo "???"
   se          esiste solo se nella mappa c'è la cosa da trovare

   Si salvano nel browser, per account, e fra i trofei del portafogli del sito (GoGoldBar.medaglia, id "rcm_..."):
   lì non valgono GGB, servono solo a ritrovarli sugli altri dispositivi.
════════════════════════════════════════════════════════════════ */
export const TROFEI = [
  { id: 'prima', nome: 'Sorridi', desc: 'Prendi la prima Polaroid' },
  { id: 'roncola', nome: 'Te\', pija', desc: 'Fatti dare la roncola da Guerrino', dopo: true },
  { id: 'cinque', nome: 'Mezzo rullino', desc: 'Prendi 5 Polaroid' },
  { id: 'caro', nome: 'Fine del ballo', desc: 'Stendi Caro', dopo: true },
  { id: 'bimba', nome: 'Giù dal ramo', desc: 'Stendi Bimba', dopo: true },
  { id: 'dieci', nome: 'Album di famiglia', desc: 'Prendi tutte e 10 le Polaroid' },
  { id: 'casa', nome: 'Permesso?', desc: 'Entra nella casa di Papi', dopo: true },
  { id: 'papi', nome: 'L\'altra bestia', desc: 'Sconfiggi Papi', dopo: true },
  { id: 'fine', nome: 'Fuori dal bosco', desc: 'Finisci il gioco' },
  { id: 'difficile', nome: 'Capoccia dura', desc: 'Finisci il gioco in Difficile' },
  { id: 'incubo', nome: 'Nun ce dormo', desc: 'Finisci il gioco in Incubo' },
  { id: 'illeso', nome: 'Manco un graffio', desc: 'Finisci il gioco senza morire mai' },
  { id: 'furia', nome: 'Gambe in spalla', desc: 'Sopravvivi a Papi arrabbiato' },
  { id: 'parete', nome: 'A mani nude', desc: 'Scala la parete di roccia fino in cima' },
  { id: 'ripreso', nome: 'Pe\' un pelo', desc: 'Casca dalla parete e riprenditi al volo' },

  { id: 'albero', nome: 'Boscaiolo', desc: 'Dai 20 roncolate allo stesso albero', segreto: true },
  { id: 'pontos', nome: 'Sotto al Pontos', desc: 'Trova il gatto sotto al ponte', segreto: true, se: () => !!window.__crevil?.GRAFFITO },
  { id: 'guerrino', nome: 'Rispetta gli anziani', desc: 'Prova a prendere Guerrino a roncolate, 5 volte', segreto: true },
  { id: 'aria', nome: 'Zanzare', desc: 'Dai 20 roncolate all\'aria, una dietro l\'altra', segreto: true },
  { id: 'buio', nome: 'Abitudine', desc: 'Prendi una Polaroid a torcia spenta', segreto: true },
  { id: 'telefono', nome: 'Numero sconosciuto', desc: 'Lascia squillare il telefono fino alla fine', segreto: true },
  { id: 'cinghiale', nome: 'Precedenza a destra', desc: 'Fatti sfiorare dal cinghiale', segreto: true },
  { id: 'fissa', nome: 'Nun la guardà fissa', desc: 'Fissa Papi finché non si arrabbia', segreto: true },
  { id: 'nascosto', nome: 'Nascondarella', desc: 'Resta nascosto con Papi a meno di 5 metri', segreto: true },
  { id: 'compagnia', nome: 'Compagnia', desc: 'Resta due minuti a guardare Guerrino che mena l\'albero', segreto: true },
  { id: 'capre', nome: 'Come le capre', desc: 'Casca di sotto', segreto: true },
  { id: 'scarico', nome: 'Morto er telefono', desc: 'Resta col telefono scarico', segreto: true },
  { id: 'corndog', nome: 'Stomaco pieno', desc: 'Mangia due corndog', segreto: true },
  { id: 'cibo', nome: 'Pasto completo', desc: 'Muori 10 volte in una partita', segreto: true },
];
const SALVA = 'residentcrevil.trofei', ONLINE = 'rcm_';
const QUANTI = { albero: 20, aria: 20, guerrino: 5, compagnia: 120 };

/* leggi() → lo stato del gioco (vedi gioco.js); demo = non salvare e non avvisare; suona() quando ne prendi uno */
export function creaTrofei({ leggi, demo, suona }) {
  const $ = id => document.getElementById(id);
  const esiste = t => !t.se || t.se();
  let tutti = {};
  try { tutti = JSON.parse(localStorage.getItem(SALVA) || '{}') || {}; } catch (e) {}
  const conto = () => window.GoGoAccount?.stato?.().account?.id || 'ospite';
  const miei = () => { const c = conto(); return tutti[c] || (tutti[c] = {}); };
  const salva = () => { try { localStorage.setItem(SALVA, JSON.stringify(tutti)); } catch (e) {} };
  const online = () => window.GoGoldBar?.stato?.().trofei || {};
  const ha = id => !!(miei()[id] || online()[ONLINE + id]);

  // quello preso prima di avere l'account passa all'account; quello preso senza rete parte appena il portafogli c'è
  function allinea() {
    if (demo || conto() === 'ospite' || window.GoGoldBar?.stato?.().saldo == null) return;
    if (tutti.ospite) { Object.assign(miei(), { ...tutti.ospite, ...miei() }); delete tutti.ospite; salva(); }
    const su = online();
    for (const id in miei()) if (!su[ONLINE + id]) window.GoGoldBar.medaglia?.(ONLINE + id);
  }
  window.GoGoldBar?.pronto?.then(() => { allinea(); conta(); });
  let ultimo = '';
  window.GoGoldBar?.suCambio?.(() => { const c = conto(); if (c !== ultimo) { ultimo = c; allinea(); } conta(); });

  /* ── l'avviso: solo il nome ── */
  const coda = []; let occupato = false;
  function avvisa() {
    const t = coda.shift(); if (!t) { occupato = false; return; }
    occupato = true;
    const el = $('trofeo'); el.textContent = t.nome; el.classList.remove('nascosto'); void el.offsetWidth; el.classList.add('su'); suona();
    setTimeout(() => { el.classList.remove('su'); setTimeout(() => { el.classList.add('nascosto'); avvisa(); }, 500); }, 3600);
  }
  function sblocca(id) {
    if (demo || ha(id)) return;
    const t = TROFEI.find(x => x.id === id); if (!t || !esiste(t)) return;
    miei()[id] = Date.now(); salva(); allinea(); conta();
    coda.push(t); if (!occupato) avvisa();
  }

  /* ── l'elenco nel menu e in pausa ── */
  function conta() {
    const l = TROFEI.filter(esiste), n = `${l.filter(t => ha(t.id)).length}/${l.length}`;
    for (const e of document.querySelectorAll('.conto-trofei')) e.textContent = n;
  }
  function disegna() {
    conta();
    const box = $('p-achievement'); box.textContent = '';
    const el = (tag, cl, testo) => { const e = document.createElement(tag); if (cl) e.className = cl; if (testo) e.textContent = testo; return e; };
    const griglia = lista => { const g = el('div', 'trofei'); for (const [nome, desc, preso] of lista) { const d = el('div', 'trofeo' + (preso ? ' preso' : '')); d.append(el('b', '', nome)); if (desc) d.append(el('small', '', desc)); g.append(d); } return g; };
    const visibile = t => ha(t.id) || !(t.segreto || t.dopo) ? [t.nome, t.desc, ha(t.id)] : ['???', '', false];
    const base = TROFEI.filter(t => esiste(t) && !t.segreto), segreti = TROFEI.filter(t => esiste(t) && t.segreto).sort((a, b) => ha(b.id) - ha(a.id));
    box.append(griglia(base.map(visibile)), el('h3', '', 'Segreti'), griglia(segreti.map(visibile)));
  }

  /* ── cosa succede nel gioco ── */
  const alberi = new Map(); let aria = 0, guerrino = 0;
  // una roncolata: tr = il tronco che la lama ha preso (o null), cosa = cosa dice il gioco, suGuerrino = era davanti a te
  function colpo(cosa, tr, suGuerrino) {
    if (cosa === 'legno' && tr) { const n = (alberi.get(tr) || 0) + 1; alberi.set(tr, n); if (n >= QUANTI.albero) sblocca('albero'); }
    if (cosa) aria = 0;
    else if (suGuerrino) { aria = 0; if (++guerrino >= QUANTI.guerrino) sblocca('guerrino'); }
    else if (++aria >= QUANTI.aria) sblocca('aria');
  }

  const P = { tFoglio: undefined, su: false, y0: 0, furia: false, morti: 0, caduta: '', squillo: 0, compagnia: 0 };
  function guarda(dt) {
    if (demo) return;
    const s = leggi();
    if (s.fase === 'vinto') {
      sblocca('fine'); if (s.modo === 'difficile' || s.modo === 'incubo') sblocca(s.modo);
      if (!s.morti) sblocca('illeso');
      return;
    }
    if (s.caduta === 'morto') sblocca('capre');
    if (s.morti >= 10) sblocca('cibo');
    if (s.fase !== 'gioco') return;
    if (s.fogli >= 1) sblocca('prima');
    if (s.fogli >= 5) sblocca('cinque');
    if (s.fogli >= 10) sblocca('dieci');
    if (s.roncola) sblocca('roncola');
    if (s.caro) sblocca('caro');
    if (s.bimba) sblocca('bimba');
    if (s.storia === 'casa') { sblocca('casa'); if (s.boss === 'morto') sblocca('papi'); }
    if (P.caduta === 'vuoto' && (s.caduta === 'presa' || s.caduta === 'scivola')) sblocca('ripreso');
    P.caduta = s.caduta;
    if (s.batteria <= 0) sblocca('scarico');
    if (s.corndog >= 2) sblocca('corndog');
    if (s.cinghiale < 3) sblocca('cinghiale');
    if (s.nascosto && s.papi < 5) sblocca('nascosto');
    // una Polaroid appena presa, al buio
    if (s.tFoglio !== P.tFoglio) { P.tFoglio = s.tFoglio; if (s.tFoglio !== undefined && !s.torcia) sblocca('buio'); }
    // la parete: da dove ti attacchi a dove ti rialzi
    if (s.parete !== P.su) { if (s.parete) P.y0 = s.y; else if (!s.caduta && s.y - P.y0 > 6) sblocca('parete'); P.su = s.parete; }
    // Papi arrabbiato: farlo arrabbiare, e uscirne vivo
    if (s.furia && !P.furia) { P.morti = s.morti; sblocca('fissa'); }
    if (!s.furia && P.furia && s.morti === P.morti) sblocca('furia');
    P.furia = s.furia;
    // il telefono che squilla: se apri la mappa (o si scarica) smette prima
    if (s.squilla) P.squillo += dt; else { if (P.squillo > 11.5) sblocca('telefono'); P.squillo = 0; }
    P.compagnia = s.guerrino < 6 ? P.compagnia + dt : 0; if (P.compagnia > QUANTI.compagnia) sblocca('compagnia');
    if (s.graffito) sblocca('pontos');
  }
  conta();
  return { colpo, guarda, disegna, conta, sblocca, ha, P };
}
