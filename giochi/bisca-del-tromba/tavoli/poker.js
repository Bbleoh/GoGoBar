/* ════════════════════════════════════════════════════════════════
   POKER (Texas Hold'em) — dal poker.html di Leo (03/12/2026).
   Il gioco vero sta in tavoli/poker.html e gira in un iframe dentro
   #poker; qui c'è il ponte con la Bisca (window.BiscaPoker):
   - il "portafoglio" del poker è lo stack della run (balance);
   - ci si siede con 1, 2, 5 o 10 volte il buy-in del tavolo della run
     (Mani o Torneo), le fiches escono dallo stack e tornano quando
     ti alzi, incassi o prendi un premio;
   - ogni mano finita conta come una giocata (cash-out dopo 20);
   - finché sei seduto il tavolo è occupato (niente lobby né cash-out);
   - pagina ricaricata seduto in modalità Mani: ti ridà le fiches che
     avevi davanti (quelle già nel piatto sono perse). Nel torneo si
     riprende: poker.html manda una fotografia tra una mano e l'altra
     (torneoSalva), salvata con l'account in stats.runPkTorneo.
   Dopo che ti alzi fineRun(true): bancarotta o salto di tavolo come
   slot e giochi del Tromba. Statistiche pk*.
════════════════════════════════════════════════════════════════ */
const PK_MULTIPLI = [1, 2, 5, 10];
const PK = { seduto: false, modo: '', fiches: 0, frame: null, torneo: null };
// torneo salvato all'apertura della pagina (applicaAccount in bisca.js): sei ancora seduto
function pkRipristina(f) {
  if (f) { PK.seduto = true; PK.modo = 'torneo'; PK.fiches = 0; PK.torneo = f; }
  else if (PK.torneo && !PK.frame) { PK.seduto = false; PK.modo = ''; PK.torneo = null; }
}


function pkConta(k, n) { stats[k] = (stats[k] || 0) + (n === undefined ? 1 : n); }
function pkDopo() {   // ti sei alzato: HUD, salvataggio, bancarotta o salto di tavolo
  andSegna('poker', 0, true);
  memScrivi();
  fineRun(true);
  updateHUD();
}

window.BiscaPoker = {
  get() { return run ? Math.max(0, Math.floor(balance)) : 0; },
  tavoli() { return run ? PK_MULTIPLI.map(x => x * run.tavolo) : []; },
  sfxOff() { return typeof sfxOff !== 'undefined' && !!sfxOff; },
  spend(n) {
    n = Math.floor(n);
    if (!run || PK.seduto || !(n > 0) || balance < n) return false;
    startMusic();
    balance -= n;
    PK.seduto = true; PK.fiches = n; PK.modo = '';
    pkConta('pkTavoli');
    memScrivi(); updateHUD();
    return true;
  },
  credit(n) {
    n = Math.max(0, Math.floor(n) || 0);
    if (!run) return;
    balance += n;
    PK.seduto = false; PK.fiches = 0; PK.torneo = null;
    pkDopo();
  },
  // fiches davanti a te (fuori dal piatto): servono solo se la pagina si ricarica
  fiches(s, modo) {
    if (!PK.seduto) return;
    PK.fiches = Math.max(0, Math.floor(s) || 0); PK.modo = modo;
    memScrivi(); aggiornaTavoliBtn();
  },
  mano(net, s, modo) {
    if (!PK.seduto) return;
    contaGiocata();
    pkConta('pkMani');
    if (net > 0) { pkConta('pkVinte'); stats.pkVincitaMax = Math.max(stats.pkVincitaMax || 0, Math.floor(net)); }
    PK.fiches = Math.max(0, Math.floor(s) || 0); PK.modo = modo;
    if (modo === 'cash') andSegna('poker', PK.fiches);   // il torneo si conta alla fine
    memScrivi(); updateHUD();
  },
  torneoSalva(f) { if (!PK.seduto) return; PK.torneo = f || null; memScrivi(); },
  torneoSalvato() { return PK.seduto && PK.modo === 'torneo' ? PK.torneo : null; },
  torneo(posto) { pkConta('pkTornei'); if (posto === 1) pkConta('pkTorneiVinti'); },
  // finito senza incassare (fuori dal tavolo o dal torneo)
  fine() {
    if (!PK.seduto) return;
    PK.seduto = false; PK.fiches = 0; PK.torneo = null;
    pkDopo();
  },
};

ogRegistra({
  id: 'poker', titolo: "Texas Hold'em", icona: '🃏', pref: 'pk',
  occupato() { return PK.seduto; },
  entra() {
    const sez = document.getElementById('poker');
    if (!PK.frame) {
      sez.innerHTML = '<iframe class="pk-frame" src="tavoli/poker.html?v=5" title="Poker Texas Hold\'em"></iframe>';
      PK.frame = sez.querySelector('iframe');
    }
    this.aggiorna();
  },
  aggiorna() {
    try { if (PK.frame && PK.frame.contentWindow.GoGoPoker) PK.frame.contentWindow.GoGoPoker.aggiorna(); } catch (e) {}
    aggiornaTavoliBtn();
  },
  reset() { if (!run) { PK.seduto = false; PK.fiches = 0; PK.torneo = null; } this.aggiorna(); },
  salto() {},
  stato() { return run && PK.seduto && PK.modo === 'cash' && PK.fiches > 0 ? { g: 'poker', puntata: PK.fiches, molt: 1 } : null; },
  tasti() {},
  righeStats(s) {
    return [['Tavoli', s.pkTavoli || 0], ['Mani giocate', s.pkMani || 0], ['Mani vinte', s.pkVinte || 0],
      ['Vincita più alta in una mano', ggb(s.pkVincitaMax || 0)], ['Tornei giocati', s.pkTornei || 0], ['Tornei vinti', s.pkTorneiVinti || 0]];
  },
});

pkRipristina(window.pkTorneoSalvato);
