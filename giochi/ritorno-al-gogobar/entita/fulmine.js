/* ════════════════════════════════════════════════════════════════
   IL FULMINE SULLA TORRE (livello 2, los techos): Vito arriva dai musicanti del tango sulla terraza (il punto di ripresa)
   e un fulmine cade sulla torre a traliccio bianca e rossa lì accanto (PELIGRO NO SUBIR). Non fa mai male a Vito, ovunque
   sia (anche in cima alla torre): non tocca la vita, non spinge, non ferma niente.
   Quando: arrivando dai musicanti (camminando: ripresi lì dopo una caduta no) si arma; cade appena la cima della torre è
   dentro lo schermo (fermi davanti ai musicanti la camera la lascia appena fuori: basta un passo verso destra), almeno
   mezzo secondo dopo. Una volta per visita: si riarma solo uscendo dalla stanza e tornando.
   Cosa: il lampo su tutto lo schermo (uno scatto, un attimo di buio, un secondo scatto, poi si spegne piano, come i lampi
   di motore/meteo.js); la saetta che entra dall'alto sulla punta dell'antenna e la scarica che corre giù per l'antenna e
   per le due gambe fino ai piedi sul tetto della casita, col suo alone azzurro; il tuono subito (vicinissimo: lo schiocco,
   poi il boato), la camera che trema; le scintille dai pannelli dell'antenna e dai piedi, il fumo che sale dai pannelli e
   che il vento della pioggia porta a sinistra; la luce rossa in cima si spegne, sfrigola e torna.
   fulmineTorre(def) → crea(g), un meccanismo di gioco.js (LIVELLO.meccanismi). def = { stanza, punta: { x, y }, pannelli:
   [{ x, y }], piattaforma: y, gambe: [{ x, piede: { x, y } }], luce: { x, y, w, h }, gambeY: [y0, y1] } (px nel mondo)
════════════════════════════════════════════════════════════════ */
import { L } from '../motore/schermo.js';

const DURATA = 0.62;                                     // il lampo, come in meteo.js
const SPENTA = 1.6, SFRIGOLA = 1.2;                      // la luce rossa: spenta, poi sfrigola, poi torna
const FUMO = 3.2;                                        // per quanto fumano i pannelli

export function fulmineTorre(def) {
  return (g) => {
    const s = { colpi: 0, armato: false, attesa: 0, visto: false, t: -1, forma: null, fumo: [], dentro: false, prima: null, tuonoTra: 0 };
    const stanzaQui = () => g.STANZE[g.stanza] && g.STANZE[g.stanza].nome === def.stanza;
    let banda = null;                                     // i musicanti del tango (dal mondo: quelli dentro la stanza)
    const trovaBanda = () => {
      const r = g.STANZE.find((q) => q.nome === def.stanza);
      return r && g.mondo.oggetti.find((o) => o.tipo === 'musicanti' && o.x >= r.x0 && o.x < r.x1 && o.y > r.y0 && o.y <= r.y1);
    };
    const lampo = () => {                                 // la luce del lampo: uno scatto, buio, un secondo scatto, poi si spegne
      const t = s.t; if (t < 0 || t > DURATA) return 0;
      return t < 0.05 ? 1 : t < 0.09 ? 0.2 : t < 0.15 ? 0.85 : Math.max(0, 0.85 * (1 - (t - 0.15) / 0.45));
    };
    function colpisci() {
      s.colpi++; s.t = 0; s.armato = false; s.forma = saetta(def, s.colpi * 7919 + 13);
      g.audio.suona('tuono', 1, 1.35); s.tuonoTra = 0.2;  // vicinissimo: lo schiocco subito, poi il boato
      g.cam.trema(2.5, 0.35);
      for (const p of def.pannelli) g.scintille(p.x, p.y, 14, 0, ['#ffffff', '#dfe8ff', '#ffe27a']);
      for (const gb of def.gambe) g.scintille(gb.piede.x, gb.piede.y, 10, 0, ['#ffffff', '#bcd0ff', '#ffd678']);
    }
    return {
      get stato() { return s; },
      aggiorna(dt) {
        const v = g.vito;
        if (!stanzaQui()) { s.visto = false; s.armato = false; s.dentro = false; s.prima = null; }
        else {
          banda = banda || trovaBanda();
          // arrivando dai musicanti (lo stesso tocco di gioco.js che li accende)
          const dentro = !!banda && v.x + 3 > banda.x - 24 && v.x - 3 < banda.x + 24 && v.y > banda.y - 26 && v.y - v.h < banda.y + 1;
          const salto = s.prima && Math.hypot(v.x - s.prima.x, v.y - s.prima.y) > 40;      // ripreso lì dopo una caduta: niente fulmine
          if (dentro && !s.dentro && !s.visto) { s.visto = true; if (!salto && s.prima) { s.armato = true; s.attesa = 0; } }
          s.dentro = dentro; s.prima = { x: v.x, y: v.y };
          if (s.armato) {
            s.attesa += dt;
            const sx = def.punta.x - g.cam.x;
            if (s.attesa > 0.5 && sx > 24 && sx < L - 16) colpisci();
          }
        }
        if (s.t >= 0) s.t += dt;
        if (s.tuonoTra > 0 && (s.tuonoTra -= dt) <= 0) g.audio.suona('tuono', 0.85, 0.78);
        // il fumo dai pannelli dell'antenna, che il vento della pioggia porta a sinistra (sale poco: la torre è in cima allo schermo)
        if (s.t >= 0 && s.t < FUMO && Math.random() < dt * 14 * (1 - s.t / FUMO)) {
          const p = def.pannelli[Math.floor(Math.random() * def.pannelli.length)];
          s.fumo.push({ x: p.x + (Math.random() - 0.5) * 3, y: p.y + (Math.random() - 0.5) * 4, vx: -14 - Math.random() * 16, vy: -2 - Math.random() * 5, t: 0, vita: 1.6 + Math.random() * 1.2, r: 2 });
        }
        for (const f of s.fumo) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r = 2 + f.t * 2.2; }
        s.fumo = s.fumo.filter((f) => f.t < f.vita);
        // ancora qualche scintilla che cade dai pannelli, mentre la luce sfrigola
        if (s.t > SPENTA && s.t < SPENTA + SFRIGOLA && Math.random() < dt * 6) { const p = def.pannelli[0]; g.scintille(p.x + 4, p.y + 4, 2, 0, ['#ffe27a', '#ffffff']); }
      },
      // dopo il livello: la luce rossa in cima (spenta, che sfrigola) e le gambe ancora calde della scarica
      disegna(ctx, v) {
        if (s.t < 0) return;
        const lu = def.luce, spenta = s.t < SPENTA || (s.t < SPENTA + SFRIGOLA && Math.random() < 0.55);
        if (spenta) { ctx.fillStyle = '#3a1418'; ctx.fillRect(Math.round(lu.x - v.x), Math.round(lu.y - v.y), lu.w, lu.h); }
        const k = s.t < 0.15 ? 1 : Math.max(0, 1 - (s.t - 0.15) / 0.5);
        if (k > 0 && s.forma) {
          ctx.globalAlpha = 0.35 * k; ctx.fillStyle = '#bcd0ff';
          for (const r of s.forma.gambe) traccia(ctx, r, v, 1);
          ctx.globalAlpha = 1;
        }
      },
      // dopo Vito: il fumo
      disegnaSopra(ctx, v) {
        for (const f of s.fumo) {                                             // sbuffi tondi: scuri appena usciti, poi grigi che si allargano
          const u = f.t / f.vita, d = Math.round(f.r), x = Math.round(f.x - d / 2 - v.x), y = Math.round(f.y - d / 2 - v.y);
          ctx.globalAlpha = 0.6 * (1 - u) * Math.min(1, f.t * 5); ctx.fillStyle = u < 0.25 ? '#3a3840' : u < 0.6 ? '#6a6870' : '#9a98a0';
          ctx.fillRect(x + 1, y, Math.max(1, d - 2), d); ctx.fillRect(x, y + 1, d, Math.max(1, d - 2));
        }
        ctx.globalAlpha = 1;
      },
      // sopra il buio della pioggia: il lampo su tutto lo schermo, la saetta e la scarica
      disegnaLuce(ctx, v) {
        if (s.t > 0.3 && s.t < SPENTA + SFRIGOLA && Math.random() < 0.3) {   // la scarica che resta: archetti azzurri tra i pannelli e l'antenna
          const a = def.pannelli[Math.floor(Math.random() * def.pannelli.length)], b = def.punta;
          ctx.fillStyle = Math.random() < 0.5 ? '#ffffff' : '#9ab4ff';
          traccia(ctx, [[a.x, a.y], [(a.x + b.x) / 2 + (Math.random() - 0.5) * 4, (a.y + b.y + 8) / 2 + (Math.random() - 0.5) * 4], [b.x, b.y + 6 + Math.random() * 6]], v, 1);
        }
        const lu = lampo(); if (lu <= 0) return;
        ctx.fillStyle = `rgba(228,236,255,${(lu * 0.38).toFixed(3)})`; ctx.fillRect(0, 0, L, 200);
        const px = Math.round(def.punta.x - v.x), py = Math.round(def.punta.y - v.y);
        const gr = ctx.createRadialGradient(px, py + 40, 4, px, py + 40, 140);
        gr.addColorStop(0, `rgba(210,222,255,${(lu * 0.45).toFixed(3)})`); gr.addColorStop(1, 'rgba(210,222,255,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(0, 0, L, 200); ctx.globalCompositeOperation = 'source-over';
        if (!s.forma || (s.t > 0.05 && s.t < 0.09) || s.t > 0.2) return;       // la saetta si vede negli scatti
        // la saetta: l'anima bianca col bordo blu elettrico (sul lampo bianco si legge solo così), più grossa dal cielo alla punta
        // (nel primo scatto scende: in tre fotogrammi dalla punta ai piedi)
        const vivo = s.t < 0.05 ? 1 : 0.9, fino = s.t < 0.05 ? def.punta.y + (Math.min(1, (s.t + 0.017) / 0.05)) * (def.gambe[0].piede.y - def.punta.y) : Infinity;
        for (const [r, w] of [[s.forma.cielo, 2], ...s.forma.rami.map((q) => [q, 1]), ...s.forma.gambe.map((q) => [q, 1])]) {
          ctx.globalAlpha = 0.9 * vivo; ctx.fillStyle = '#4a5cf0'; traccia(ctx, r, v, 1, -1, fino); traccia(ctx, r, v, 1, w, fino);
          ctx.globalAlpha = vivo; ctx.fillStyle = '#ffffff'; traccia(ctx, r, v, w, 0, fino);
        }
        ctx.globalAlpha = 1;
      },
    };
  };
}

/* la forma del fulmine (fissa per ogni colpo): il canale dal cielo alla punta (entra dal bordo di sopra, un po' di sbieco),
   un paio di rami corti, la scarica giù per l'antenna fino alla piattaforma e poi per le due gambe fino ai piedi */
function saetta(def, seme) {
  let r = seme;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const p = def.punta, cielo = [];
  let x = p.x - 22 - rnd() * 10, y = p.y - 30;
  while (y < p.y) { cielo.push([x, y]); y += 2 + rnd() * 3; x += (p.x - x) * 0.35 + (rnd() - 0.5) * 5; }
  cielo.push([p.x, p.y]);
  const rami = [];
  for (let k = 0; k < 2; k++) {                                       // due rami che si staccano e si spengono presto
    const da = cielo[Math.max(0, cielo.length - 3 - k * 2)], verso = k ? 1 : -1, ramo = [da];
    let bx = da[0], by = da[1];
    for (let n = 0; n < 4; n++) { bx += verso * (3 + rnd() * 4); by += 1 + rnd() * 3; ramo.push([bx, by]); }
    rami.push(ramo);
  }
  const giu = (a, b, passo = 4, scarto = 2.5) => {                     // un tratto frastagliato da a a b
    const t = [a], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo));
    for (let i = 1; i < n; i++) { const u = i / n; t.push([a[0] + (b[0] - a[0]) * u + (rnd() - 0.5) * 2 * scarto, a[1] + (b[1] - a[1]) * u]); }
    t.push(b); return t;
  };
  const antenna = giu([p.x, p.y], [p.x, def.piattaforma], 3, 1);
  const gambe = def.gambe.map((gb) => [...antenna, ...giu([gb.x, def.piattaforma + 2], [gb.x, def.gambeY[1]]).slice(0), ...giu([gb.x, def.gambeY[1]], [gb.piede.x, gb.piede.y], 4, 1.5).slice(1)]);
  return { cielo, rami, gambe };
}
/* una spezzata di pixel (larga w, spostata di dx), come le saette dello sfondo; fino: non sotto quella y (la saetta che scende) */
function traccia(ctx, punti, v, w = 1, dx = 0, fino = Infinity) {
  for (let i = 1; i < punti.length; i++) {
    const a = punti[i - 1], b = punti[i], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) | 0;
    for (let j = 0; j <= n; j++) {
      const u = n ? j / n : 0, y = a[1] + (b[1] - a[1]) * u; if (y > fino) continue;
      ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * u - v.x) + dx, Math.round(y - v.y), w, 1);
    }
  }
}
