/* ════════════════════════════════════════════════════════════════
   LA GARRUCHA (livello 4, stanza 6): il carrello a cavo dei contadini che attraversa il burrone. Un cavo d'acciaio teso
   tra due torrette di legno, la carrucola che ci scorre sopra, e appeso a due corde il cesto di tavole (con le ringhiere
   basse e i bultos di fiori legati agli angoli). Va e viene da una sponda all'altra: si ferma un attimo a ogni sponda
   (all'altezza della piattaforma della torretta), parte piano, va, rallenta. Il pavimento del cesto è un piano mobile
   (m.piani, come i tetti dei veicoli del livello 2): ci si atterra sopra, si va con lui, si salta via quando conviene.
   Le ringhiere basse alle due testate del cesto sono piene e vanno col cesto: da dentro non si cade, da fuori ci si salta
   sopra (un saltello: sono alte 9 px).
   Il cavo e le torrette li dipinge la stanza (arte/laspalmas.js); qui la carrucola, le corde e il cesto, che si muovono.
     def = { x0, x1: dove si ferma il centro del cesto (px), y: il piano del cesto (px), cavo: la y del cavo (px),
             largo: quanto è largo il cesto (px), vel: px/s, sosta: s, fase: s (da dove parte) }
   Si usa come meccanismo del livello (gioco.js: LIVELLO.meccanismi): creaGarrucha(def) → (g) → { aggiorna, disegna }
════════════════════════════════════════════════════════════════ */
const CONTORNO = '#1b1426';

export function creaGarrucha(def) {
  return (g) => {
    const largo = def.largo || 32, vel = def.vel || 42, sosta = def.sosta ?? 1.2;
    const piano = { x0: 0, x1: 0, y: def.y, vx: 0, elastico: false, garrucha: true };
    const st = { x: def.x0, dir: 1, ferma: sosta * 0.5, cigola: 0 };
    // la fase: quanti secondi di viaggio sono già passati (per sfasarla dal momento in cui si entra)
    for (let t = 0; t < (def.fase || 0); t += 1 / 60) passo(1 / 60);
    g.mondo.piani.push(piano);
    metti();
    function metti() { piano.x0 = st.x - largo / 2; piano.x1 = st.x + largo / 2; }
    /* le testate: Vito (i piedi sotto il corrimano, il corpo dentro l'altezza della ringhiera) resta dalla sua parte del
       montante; prima di Vito a ogni tick (gioco.js), quindi in un tick ci entra al più di un passo, e la volta dopo torna fuori */
    const RINGHIERA = 9;
    function ringhiere(v) {
      if (!(v.y > def.y - RINGHIERA + 1 && v.y - v.h < def.y + 1)) return;
      for (const rx of [piano.x0 + 0.5, piano.x1 - 0.5]) {
        const d = v.x - rx, lim = v.w / 2 + 1.5;
        if (Math.abs(d) >= lim) continue;
        v.x = rx + (d >= 0 ? lim : -lim);
        if ((d >= 0 && v.vx < 0) || (d < 0 && v.vx > 0)) v.vx = 0;
      }
    }
    function passo(dt) {
      if (st.ferma > 0) { st.ferma -= dt; piano.vx = 0; return; }
      const verso = st.dir > 0 ? def.x1 - st.x : st.x - def.x0;                 // quanto manca alla sponda
      const fatto = st.dir > 0 ? st.x - def.x0 : def.x1 - st.x;                  // quanto ha fatto
      const v = vel * Math.max(0.22, Math.min(1, verso / 40, (fatto + 6) / 30));  // parte piano, rallenta arrivando
      let nx = st.x + st.dir * v * dt;
      if ((st.dir > 0 && nx >= def.x1) || (st.dir < 0 && nx <= def.x0)) { nx = st.dir > 0 ? def.x1 : def.x0; st.dir = -st.dir; st.ferma = sosta; }
      piano.vx = (nx - st.x) / dt; st.x = nx;
    }
    return {
      piano, stato: st, ringhiera: RINGHIERA,
      aggiorna(dt) {
        const fermaPrima = st.ferma > 0;
        passo(dt); metti(); ringhiere(g.vito);
        if (fermaPrima && st.ferma <= 0 && g.audio) g.audio.suona('rimbalzo', 0.18, 0.6);   // il colpo della partenza
        st.cigola -= dt;
        if (Math.abs(piano.vx) > 8 && st.cigola <= 0 && g.audio) {                // la carrucola che cigola sul cavo, ogni tanto
          const vicino = Math.abs(g.vito.x - st.x) < 200 && Math.abs(g.vito.y - def.y) < 140;
          if (vicino) g.audio.suona('vuoto', 0.06, 2.6 + Math.random() * 0.3);
          st.cigola = 0.9 + Math.random() * 0.6;
        }
        return false;
      },
      disegna(ctx, v, tempo) {
        const x = Math.round(st.x - v.x), cy = Math.round(def.cavo - v.y), py = Math.round(def.y - v.y), w = largo;
        if (x < -w || x > 340 + w || py < -40 || cy > 200) return;
        const dondola = Math.round(Math.sin(tempo * 2.2) * (Math.abs(piano.vx) > 5 ? 0.6 : 0.2));
        // la carrucola sul cavo: due rotelle e la staffa
        ctx.fillStyle = CONTORNO; ctx.fillRect(x - 6, cy - 3, 12, 6);
        ctx.fillStyle = '#6a6a72'; ctx.fillRect(x - 5, cy - 2, 10, 4);
        ctx.fillStyle = '#a0a0a8'; ctx.fillRect(x - 5, cy - 2, 10, 1);
        for (const dx of [-3, 3]) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(x + dx - 1, cy - 1, 3, 3); ctx.fillStyle = '#c8c8d0'; ctx.fillRect(x + dx, cy, 1, 1); }
        // le due corde fino agli angoli del cesto
        const corda = (x0, y0, x1, y1) => {
          const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
          for (let i = 0; i <= n; i++) { const u = i / n; ctx.fillStyle = i % 3 ? '#8a6a3a' : '#6a4e2a'; ctx.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u), 1, 1); }
        };
        const xs = x - w / 2 + 2 + dondola, xd = x + w / 2 - 3 + dondola, top = py - 9;
        corda(x - 2, cy + 3, xs, top); corda(x + 2, cy + 3, xd, top);
        // il cesto: la ringhiera bassa di listelli, il pavimento di tavole spesse (il piano su cui si sta), i bultos
        const bx = x - w / 2 + dondola;
        ctx.fillStyle = CONTORNO; ctx.fillRect(bx - 1, top - 1, w + 2, 3); ctx.fillRect(bx - 1, py - 1, w + 2, 6);
        ctx.fillRect(bx - 1, top, 3, py - top); ctx.fillRect(bx + w - 2, top, 3, py - top);
        ctx.fillStyle = '#b07a3e'; ctx.fillRect(bx, top, w, 1);                                         // il corrimano
        ctx.fillStyle = '#8a5a2a'; ctx.fillRect(bx, top + 1, w, 1);
        for (let k = 0; k < w; k += 5) { ctx.fillStyle = '#7a4e26'; ctx.fillRect(bx + k, top, 1, py - top); }   // i listelli
        ctx.fillStyle = '#9a6a34'; ctx.fillRect(bx, py, w, 4);                                          // le tavole del pavimento
        ctx.fillStyle = '#c8935a'; ctx.fillRect(bx, py, w, 1);
        ctx.fillStyle = '#6a4220'; for (let k = 6; k < w; k += 7) ctx.fillRect(bx + k, py + 1, 1, 3);
        ctx.fillStyle = '#5a3818'; ctx.fillRect(bx, py + 3, w, 1);
        // un bulto di fiori legato all'angolo (crisantemi gialli e bianchi nel sacco di fique)
        ctx.fillStyle = CONTORNO; ctx.fillRect(bx + w - 9, py - 7, 7, 7);
        ctx.fillStyle = '#c8a060'; ctx.fillRect(bx + w - 8, py - 5, 5, 5);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k % 2 ? '#ffe04a' : '#ffffff'; ctx.fillRect(bx + w - 8 + k, py - 7 + (k % 2), 1, 2); }
      },
    };
  };
}
