/* ════════════════════════════════════════════════════════════════
   IL MENU DEL TITOLO (utente, 2026-12-03): dopo che la scena iniziale è stata vista una volta, sotto il titolo GIOCA
   (la scena iniziale e il prologo, come sempre) e LIVELLI: l'elenco dei livelli, dove si sceglie solo tra quelli già
   giocati (gli altri restano ??? e il cursore li salta). Un livello scelto riparte dal suo inizio con quel che Vito
   aveva arrivandoci (motore/partite.js). ↑ ↓ scelgono, salto / Invio / A confermano, Esc / B tornano indietro; col
   mouse e col dito si tocca la voce (e passandoci sopra col mouse si accende).
   creaMenu() → { attivo, aperto, scelto, su(), giu(), indietro(), conferma(), punta(x, y), tocca(x, y), aggiorna(dt),
                  disegna(ctx, vis), disegnaLista(ctx) }
     conferma() e tocca() rispondono 'gioca' (si parte come sempre), 'fuori' (un tocco lontano dalle voci) o null
════════════════════════════════════════════════════════════════ */
import { scrivi } from '../arte/scena.js';
import { L, A } from '../motore/schermo.js';
import { tr, tx } from '../motore/lingua.js';
import { ELENCO, giocati, menuLivelli } from '../motore/partite.js';

// il testo grande (2×) con l'ombra, come le voci del menu della pausa
function grande(ctx, t, cx, y, col, k = 2) {
  const c = document.createElement('canvas'); c.width = t.length * 4 + 1; c.height = 6;
  const x = c.getContext('2d'); scrivi(x, t, 1, 1, '#05030a'); scrivi(x, t, 0, 0, col);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, Math.round(cx - ((t.length * 4 - 1) * k) / 2), Math.round(y), c.width * k, c.height * k);
}
const VOCI = [() => tr('GIOCA', 'JUGAR'), () => tr('LIVELLI', 'NIVELES')];
const Y_VOCI = [116, 131];                                         // le voci del titolo (sopra la lingua, a A - 19)
const PAN = { w: 224, h: 124 };                                    // il pannello dei livelli

export function creaMenu() {
  // (letti sempre di nuovo, non una volta sola: con l'account i progressi arrivano dal database un attimo dopo il titolo,
  // e il menu deve comparire allora, senza ricaricare; motore/partite.js li tiene in memoria finché non cambiano)
  const m = { voce: 0, lista: null, scelto: null, t: 0 };
  // le righe dell'elenco: i livelli (giocati o no) e INDIETRO
  const righe = () => { const fatti = giocati(); return [...ELENCO.map((l) => ({ l, ok: !!fatti[l.id] })), { indietro: true, ok: true }]; };
  const prossima = (da, verso) => {
    const r = righe(); let i = da;
    for (let n = 0; n < r.length; n++) { i = (i + verso + r.length) % r.length; if (r[i].ok) return i; }
    return da;
  };
  // si apre sull'ultimo livello giocato (il più avanti)
  function apri() { let i = 0; righe().forEach((r, k) => { if (r.l && r.ok) i = k; }); m.lista = { voce: i, t: 0 }; }
  function scegli(i) {
    const r = righe()[i];
    if (!r || !r.ok) return null;
    if (r.indietro) { m.lista = null; return null; }
    m.lista.voce = i; m.scelto = r.l.id; return null;
  }
  // dove stanno le voci (per il mouse e il dito), in pixel del gioco
  const y0 = Math.round(A / 2 - PAN.h / 2), x0 = Math.round(L / 2 - PAN.w / 2);
  const rigaY = (i) => y0 + 27 + i * 15;
  function sotto(x, y) {
    if (m.lista) {
      if (x < x0 || x >= x0 + PAN.w || y < y0 || y >= y0 + PAN.h) return { fuori: true };
      const i = righe().findIndex((_, k) => y >= rigaY(k) - 3 && y < rigaY(k) + 12);
      return { riga: i };
    }
    const i = Y_VOCI.findIndex((yy) => Math.abs(x - L / 2) < 64 && y >= yy - 4 && y < yy + 13);
    return { voce: i };
  }

  return {
    get attivo() { return menuLivelli(); },
    get aperto() { return !!m.lista; },
    get scelto() { return m.scelto; },
    su() { if (m.scelto) return; if (m.lista) m.lista.voce = prossima(m.lista.voce, -1); else m.voce = (m.voce + VOCI.length - 1) % VOCI.length; },
    giu() { if (m.scelto) return; if (m.lista) m.lista.voce = prossima(m.lista.voce, 1); else m.voce = (m.voce + 1) % VOCI.length; },
    indietro() { if (m.lista && !m.scelto) { m.lista = null; return true; } return false; },
    conferma() {
      if (m.scelto) return null;
      if (m.lista) return scegli(m.lista.voce);
      if (m.voce === 0) return 'gioca';
      apri(); return null;
    },
    /* il mouse sopra una voce: si accende */
    punta(x, y) {
      if (m.scelto) return;
      const s = sotto(x, y);
      if (m.lista) { if (s.riga >= 0 && righe()[s.riga].ok) m.lista.voce = s.riga; } else if (s.voce >= 0) m.voce = s.voce;
    },
    /* un tocco (o un clic) */
    tocca(x, y) {
      if (m.scelto) return null;
      const s = sotto(x, y);
      if (m.lista) {
        if (s.fuori) { m.lista = null; return null; }               // fuori dal pannello: si chiude
        return s.riga >= 0 ? scegli(s.riga) : null;
      }
      if (s.voce < 0) return 'fuori';
      m.voce = s.voce;
      if (m.voce === 0) return 'gioca';
      apri(); return null;
    },
    aggiorna(dt) { m.t += dt; if (m.lista) m.lista.t += dt; },
    /* sotto il titolo: GIOCA e LIVELLI, quella scelta gialla con le frecce che battono */
    disegna(ctx, vis) {
      ctx.globalAlpha = vis * 0.45; ctx.fillStyle = '#05030a'; ctx.fillRect(L / 2 - 58, Y_VOCI[0] - 5, 116, Y_VOCI[1] - Y_VOCI[0] + 20); ctx.globalAlpha = vis;
      VOCI.forEach((v, i) => {
        const t = v(), su = i === m.voce && !m.lista;
        grande(ctx, t, L / 2, Y_VOCI[i], su ? '#ffe066' : '#b9b2cc');
        if (su && Math.floor(m.t * 3) % 2 === 0) { grande(ctx, '>', L / 2 - t.length * 4 - 9, Y_VOCI[i], '#ffe066'); grande(ctx, '<', L / 2 + t.length * 4 + 8, Y_VOCI[i], '#ffe066'); }
      });
    },
    /* l'elenco dei livelli: il velo, il pannello (come la pausa), i livelli giocati chiari, gli altri ??? spenti */
    disegnaLista(ctx) {
      if (!m.lista) return;
      const k = Math.min(1, m.lista.t / 0.18), e = k * k * (3 - 2 * k), dy = Math.round((1 - e) * 8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(5,3,10,${(0.72 * e).toFixed(2)})`; ctx.fillRect(0, 0, L, A);
      ctx.globalAlpha = e;
      ctx.fillStyle = '#1b1426'; ctx.fillRect(x0 - 2, y0 - 2 + dy, PAN.w + 4, PAN.h + 4);
      ctx.fillStyle = '#2e2840'; ctx.fillRect(x0, y0 + dy, PAN.w, PAN.h); ctx.fillStyle = '#4a4262'; ctx.fillRect(x0, y0 + dy, PAN.w, 1); ctx.fillRect(x0, y0 + dy, 1, PAN.h);
      grande(ctx, tr('LIVELLI', 'NIVELES'), L / 2, y0 + 6 + dy, '#e4b33c');
      ctx.fillStyle = '#e4b33c'; ctx.fillRect(x0 + 4, y0 + 20 + dy, PAN.w - 8, 1);
      righe().forEach((r, i) => {
        const y = rigaY(i) + dy, su = i === m.lista.voce;
        const t = r.indietro ? tr('INDIETRO', 'ATRAS') : `${tx(r.l.num)}  ${r.ok ? tx(r.l.nome) : '? ? ?'}`;
        if (su) { ctx.fillStyle = '#3e3656'; ctx.fillRect(x0 + 6, y - 3, PAN.w - 12, 15); ctx.fillStyle = '#ffe066'; ctx.fillRect(x0 + 6, y - 3, 2, 15); }
        grande(ctx, t, L / 2, y, !r.ok ? '#5a5270' : su ? '#ffe066' : r.indietro ? '#8a82a2' : '#d8d0e8');
        if (su && !m.scelto && Math.floor(m.t * 3) % 2 === 0) { grande(ctx, '>', L / 2 - t.length * 4 - 9, y, '#ffe066'); grande(ctx, '<', L / 2 + t.length * 4 + 8, y, '#ffe066'); }
      });
      ctx.globalAlpha = 1;
    },
  };
}
