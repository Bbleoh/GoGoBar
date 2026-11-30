/* Il mondo a tile da 8 px (come Celeste), scritto come righe di caratteri.
   Legenda di base (ogni livello può aggiungere i suoi oggetti):
     #  pieno          =  piattaforma (ci si sale da sotto, si scende con giù+salto)
     t  telone di una bancarella: una piattaforma, disegnata a strisce (il tuffo ci rimbalza)
     k  chioma di un guayacán (piattaforma morbida: il tuffo ci rimbalza; il tronco scende fino a terra)
     r  balcone con la reja (la grata di ferro): piattaforma rigida
     h  tetto della taquilla del Metro (la biglietteria): piattaforma rigida, la cabina sotto fino a terra
     %  muro finto: sembra pieno ma ci si passa dentro (i segreti, come in Hollow Knight)
     G  una GoGoldBar dentro un muro finto (il muro resta chiuso intorno: non si vede da fuori)
     &  pieno, ma disegnato dal fondale della sua stanza (il pavimento del vagone, la banchina): niente mattoni
     ^  spine          .  vuoto
   Livello 2 (la Vía de la Moda):
     n  banner teso tra due pali: piattaforma morbida (il tuffo ci rimbalza)
     l  il piano di legno di un tavolo da taglio: piattaforma rigida
     m  il mini trampolino della palestra: piattaforma morbida (col tuffo si rimbalza)
     q  la botola nascosta (sembra marciapiede): da sotto si passa, da sopra ci si sta (non ci si lascia cadere)
     x  grata di un negozio: piena, ma l'ombra (Vito nel dash) ci passa attraverso
     w W  tapis roulant (pieni): portano a sinistra (w) o a destra (W) chi ci sta sopra
     S A B C  pieni disegnati dal livello: S marciapiede, A asfalto, B mattone a vista, C cemento del sotterraneo
   Livello 4 (Las Palmas, la montagna):
     T  terra della montagna (l'erba, la terra rossa)   K  roccia   (pieni disegnati dal livello)
     P  muro liscio (l'intonaco dipinto delle terrazze): pieno, ma non ci si aggrappa (lì serve il doppio salto)
     R  roccia che si sbriciola: piena finché ci si sta sopra troppo (la disegna e la toglie entita/sbriciola.js)
     j  legno: le travi delle serre, le tavole, i rami degli alberi (piattaforma rigida, la disegna il livello)
     e  ferro: il guard-rail, i cartelli, le ringhiere (piattaforma rigida, la disegna il livello)
     i  la plastica tesa delle serre: piattaforma morbida (il tuffo ci rimbalza), la disegna il livello
     H  muro di casa intonacato, dipinto dalla stanza (come &): pieno, ma liscio come P (non ci si aggrappa; il mattone a vista sì)
     v  i vetri rotti nel cemento in cima ai muri del barrio: spine (come ^), disegnati da arte/tile.js
   I piani mobili (m.piani: i tetti dei veicoli, li aggiorna entita/corsa.js): { x0, x1, y, vx, elastico }, piattaforme
   attraversabili da sotto; chi ci atterra se lo segna in e.piano.
   Le entità hanno x al centro, y ai piedi, larghezza w e altezza h. */
export const T = 8;

/* opz.quotaMuri: y (px) sopra la quale non ci si aggrappa ai muri (i bordi del livello sono pieni fino in cielo) */
export function creaMondo(righe, oggettiLegenda = {}, opz = {}) {
  const a = righe.length, l = Math.max(...righe.map((r) => r.length));
  const tipi = new Uint8Array(l * a);           // 0 vuoto, 1 pieno, 2 piattaforma, 3 spine, 4 grata (piena tranne che per l'ombra)
  const finto = new Uint8Array(l * a);          // 1 dove c'è un muro finto (per il gioco è vuoto)
  const oggetti = [];
  const CODICI = { '#': 1, '&': 1, '=': 2, 't': 2, 'k': 2, 'r': 2, 'h': 2, 'n': 2, 'l': 2, 'm': 2, 'q': 2, '^': 3, 'x': 4, 'w': 1, 'W': 1, 'S': 1, 'A': 1, 'B': 1, 'C': 1, 'T': 1, 'K': 1, 'R': 1, 'P': 1, 'H': 1, 'j': 2, 'e': 2, 'i': 2, 'v': 3 };
  righe.forEach((r, y) => {
    for (let x = 0; x < l; x++) {
      const c = r[x] || '.';
      if (CODICI[c]) tipi[y * l + x] = CODICI[c];
      else if (c === '%') finto[y * l + x] = 1;
      else if (c === 'G') { finto[y * l + x] = 1; oggetti.push({ tipo: 'gogoldbar', x: x * T + T / 2, y: (y + 1) * T }); }
      else if (oggettiLegenda[c]) oggetti.push({ tipo: oggettiLegenda[c], x: x * T + T / 2, y: (y + 1) * T });
    }
  });
  // fuori dalla mappa: muri ai lati, vuoto sopra e sotto (sotto si cade)
  const ombra = { attiva: false };              // Vito nel dash è un'ombra: le grate (4) per lui sono vuote
  const grezzo = (cx, cy) => (cx < 0 || cx >= l ? 1 : cy < 0 || cy >= a ? 0 : tipi[cy * l + cx]);
  const tipo = (cx, cy) => { const t = grezzo(cx, cy); return t === 4 ? (ombra.attiva ? 0 : 1) : t; };
  const eFinto = (cx, cy) => cx >= 0 && cy >= 0 && cx < l && cy < a && finto[cy * l + cx] === 1;
  // le piattaforme morbide (teloni, chiome): il tuffo ci rimbalza; quelle rigide (balconi, tetti, grate) no
  const elastico = (cx, cy) => cy >= 0 && cy < a && 'tknmi'.includes(righe[cy][cx] || '.');
  // i pieni che non dipinge muri.js (li dipinge il fondale della stanza o il livello): &, S, A, B, C, le grate, i tapis
  const eProprio = (cx, cy) => cy >= 0 && cy < a && '&SABCxwWTKRPH'.includes(righe[cy][cx] || '.');
  // i muri lisci (P, e H: le case intonacate): non ci si aggrappa
  const liscio = (cx, cy) => cy >= 0 && cy < a && (righe[cy][cx] === 'P' || righe[cy][cx] === 'H');
  const nastro = (cx, cy) => (cy >= 0 && cy < a ? (righe[cy][cx] === 'w' ? -1 : righe[cy][cx] === 'W' ? 1 : 0) : 0);
  const codice = (cx, cy) => (cy >= 0 && cy < a ? righe[cy][cx] || '.' : '.');
  // cambiare un tile mentre si gioca (le saracinesche che si chiudono: 4, o si aprono: 0)
  const imposta = (cx, cy, t) => { if (cx >= 0 && cy >= 0 && cx < l && cy < a) tipi[cy * l + cx] = t; };
  return { l, a, larghezza: l * T, altezza: a * T, tipi, tipo, grezzo, ombra, eFinto, elastico, eProprio, liscio, nastro, codice, imposta, oggetti, righe, quotaMuri: opz.quotaMuri ?? -Infinity, fintiDipinti: !!opz.fintiDipinti, teloniElastici: !!opz.teloniElastici, piani: [] };
}

/* Muove un'entità di (dx, dy) a piccoli passi, fermandola contro i tile.
   Imposta e.aTerra, e.muro (-1/0/1) e e.soffitto. */
export function muovi(m, e, dx, dy) {
  e.muro = 0; e.soffitto = false;
  const passi = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4) || 1;
  const sx = dx / passi, sy = dy / passi;
  let aTerra = false;
  for (let i = 0; i < passi; i++) {
    // orizzontale
    if (sx) {
      const nx = e.x + sx, bordo = sx > 0 ? nx + e.w / 2 : nx - e.w / 2;
      const cx = Math.floor(bordo / T);
      const y0 = Math.floor((e.y - e.h) / T), y1 = Math.floor((e.y - 0.01) / T);
      let colpito = false;
      for (let cy = y0; cy <= y1; cy++) if (m.tipo(cx, cy) === 1) { colpito = true; break; }
      if (colpito) {
        e.x = sx > 0 ? cx * T - e.w / 2 - 0.001 : (cx + 1) * T + e.w / 2 + 0.001;
        e.vx = 0; e.muro = Math.sign(sx);
      } else e.x = nx;
    }
    // verticale
    if (sy) {
      const ny = e.y + sy;
      const x0 = Math.floor((e.x - e.w / 2 + 0.01) / T), x1 = Math.floor((e.x + e.w / 2 - 0.01) / T);
      if (sy > 0) {
        const cy = Math.floor(ny / T);
        let colpito = false;
        for (let cx = x0; cx <= x1; cx++) {
          const t = m.tipo(cx, cy);
          if (t === 1 || (t === 2 && e.attraversa !== cy && e.y <= cy * T + 0.01)) { colpito = true; break; }
        }
        let piano = null;                                   // un tetto che passa, più in alto della terra che si toccherebbe
        if (m.piani) for (const p of m.piani) if (e.x + e.w / 2 > p.x0 && e.x - e.w / 2 < p.x1 && e.y <= p.y + 0.01 && ny >= p.y && (!colpito || p.y < cy * T) && (!piano || p.y < piano.y)) piano = p;
        if (piano) { e.y = piano.y; e.vy = 0; aTerra = true; e.piano = piano; }
        else if (colpito) { e.y = cy * T; e.vy = 0; aTerra = true; e.piano = null; } else { e.y = ny; e.piano = null; }
      } else {
        const cy = Math.floor((ny - e.h) / T);
        let colpito = false; e.piano = null;                // salendo non si sta più su niente
        for (let cx = x0; cx <= x1; cx++) if (m.tipo(cx, cy) === 1) { colpito = true; break; }
        if (colpito) { e.y = (cy + 1) * T + e.h + 0.001; e.vy = 0; e.soffitto = true; } else e.y = ny;
      }
    }
  }
  e.aTerra = aTerra || (dy === 0 && suTerra(m, e));
  if (dy === 0 && !aTerra) e.piano = e.aTerra ? pianoSotto(m, e) : null;
  return e;
}

/* C'è qualcosa sotto i piedi? (pieno o piattaforma) */
const pianoSotto = (m, e) => (m.piani || []).find((p) => Math.abs(e.y - p.y) < 0.6 && e.x + e.w / 2 > p.x0 && e.x - e.w / 2 < p.x1) || null;
export function suTerra(m, e) {
  if (pianoSotto(m, e)) return true;
  const cy = Math.floor((e.y + 0.5) / T);
  if (Math.abs(e.y - cy * T) > 0.6) return false;
  const x0 = Math.floor((e.x - e.w / 2 + 0.01) / T), x1 = Math.floor((e.x + e.w / 2 - 0.01) / T);
  for (let cx = x0; cx <= x1; cx++) {
    const t = m.tipo(cx, cy);
    if (t === 1 || (t === 2 && e.attraversa !== cy)) return true;
  }
  return false;
}

/* Un muro pieno subito accanto, dal lato dir, all'altezza del busto? */
export function muroAccanto(m, e, dir) {
  const cx = Math.floor((e.x + dir * (e.w / 2 + 1)) / T);
  const y0 = Math.floor((e.y - e.h * 0.85) / T), y1 = Math.floor((e.y - e.h * 0.3) / T);
  for (let cy = y0; cy <= y1; cy++) if (m.tipo(cx, cy) !== 1 || (m.liscio && m.liscio(cx, cy))) return false;
  return true;
}

/* Tocca delle spine? Restituisce true se un tile di spine si sovrappone al rettangolo. */
export function toccaTipo(m, x0, y0, x1, y1, tipo) {
  for (let cy = Math.floor(y0 / T); cy <= Math.floor((y1 - 0.01) / T); cy++)
    for (let cx = Math.floor(x0 / T); cx <= Math.floor((x1 - 0.01) / T); cx++)
      if (m.tipo(cx, cy) === tipo) return true;
  return false;
}

export const sovrapposti = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
