/* Il tempo di Medellín: sereno blu intenso → cumuli enormi → acquazzone → si rasserena piano → sereno.
   Ogni stato ha dei valori (quanto cielo di quel tipo, nuvole grandi, nuvole scure, pioggia, buio);
   tra uno stato e l'altro si sfuma. Dopo la pioggia non torna subito il sole: prima smette di piovere
   e restano le nuvole, poi si apre. Durate in secondi.
   Non ogni pioggia è un temporale: uno ogni 2-4 piogge ha i fulmini (m.fulmine: dove cade e da quanto),
   e il tuono arriva dopo, tanto più tardi e piano quanto più il fulmine è lontano. */
const STATI = {
  sereno:   { grandi: 0.15, scure: 0, pioggia: 0, buio: 0 },
  nuvoloso: { grandi: 1,    scure: 0.15, pioggia: 0, buio: 0.06 },
  pioggia:  { grandi: 0.7,  scure: 1, pioggia: 1, buio: 0.3 },
};
/* [stato, quanto dura, quanto ci mette a sfumare nel successivo] */
export const CICLO = [['sereno', 45, 12], ['nuvoloso', 25, 14], ['pioggia', 30, 16], ['nuvoloso', 14, 16]];

export function creaMeteo(inizio = 0) {
  const durataGiro = CICLO.reduce((s, [, d, p]) => s + d + p, 0);
  const m = { t: inizio, da: 'sereno', a: 'sereno', f: 0, grandi: 0, scure: 0, pioggia: 0, buio: 0, lampo: 0, prossimoLampo: 8, tuono: false,
             orologio: 0, raffica: 1, vento: 0,
             temporale: false, pioveva: false, pioggeSenza: 1, fulmine: null, tuonoTra: 0, tuonoForza: 0 };
  m.aggiorna = (dt) => {
    m.t = (m.t + dt) % durataGiro;
    let t = m.t;
    for (let i = 0; i < CICLO.length; i++) {
      const [nome, d, p] = CICLO[i], dopo = CICLO[(i + 1) % CICLO.length][0];
      if (t < d) { m.da = m.a = nome; m.f = 0; break; }
      t -= d;
      if (t < p) { m.da = nome; m.a = dopo; m.f = t / p; break; }
      t -= p;
    }
    let A = STATI[m.da], B = STATI[m.a], f = m.f * m.f * (3 - 2 * m.f);
    if (m.fisso) {                                                     // il tempo fissato dal livello
      const fs = m.fisso; fs.t += dt; const u = Math.min(1, fs.t / fs.durata);
      m.da = fs.da; m.a = fs.a; m.f = u >= 1 ? 0 : u; if (u >= 1) m.da = fs.a;
      A = fs.ora; B = STATI[fs.a]; f = u * u * (3 - 2 * u);
      m.temporale = false;
    }
    for (const k of ['grandi', 'scure', 'pioggia', 'buio']) m[k] = A[k] + (B[k] - A[k]) * f;
    // il vento soffia verso sinistra (come vanno le nuvole): brezza col sereno, forte e a raffiche quando piove.
    // m.vento è in px/s: la pioggia lo usa così com'è, le piante si piegano e tremano in proporzione.
    m.orologio += dt;
    m.raffica = 1 + 0.6 * Math.max(0, Math.sin(m.orologio * 0.37) * Math.sin(m.orologio * 0.11 + 1));
    m.vento = -(10 + m.grandi * 15 + m.pioggia * 80) * m.raffica;
    // a ogni nuova pioggia si decide se è un temporale: dopo almeno una pioggia tranquilla, a volte; dopo tre, di sicuro
    const piove = m.da === 'pioggia' || m.a === 'pioggia';
    if (piove && !m.pioveva) {
      m.temporale = m.pioggeSenza >= 1 && (m.pioggeSenza >= 3 || Math.random() < 0.3);
      m.pioggeSenza = m.temporale ? 0 : m.pioggeSenza + 1;
      m.prossimoLampo = 3 + Math.random() * 4;
    }
    m.pioveva = piove;
    // i fulmini, solo nei temporali e quando piove forte
    if (m.temporale && m.pioggia > 0.6 && !m.fulmine) {
      m.prossimoLampo -= dt;
      if (m.prossimoLampo <= 0) {
        const lontano = Math.random();                                  // 0 vicino, 1 dietro le montagne lontane
        m.fulmine = { t: 0, x: 40 + Math.random() * 240, seme: Math.floor(Math.random() * 1e6), lontano };
        m.tuonoTra = 2 + lontano; m.tuonoForza = 0.75 - lontano * 0.4;   // il tuono arriva dopo 2-3 s, come nella realtà
        m.prossimoLampo = 4 + Math.random() * 9;
      }
    }
    // la luce del lampo: uno scatto, un attimo di buio, un secondo scatto, poi si spegne piano
    m.lampo = 0;
    if (m.fulmine) {
      const t = (m.fulmine.t += dt), k = 1 - m.fulmine.lontano * 0.45;
      m.lampo = k * (t < 0.05 ? 1 : t < 0.09 ? 0.2 : t < 0.15 ? 0.85 : Math.max(0, 0.85 * (1 - (t - 0.15) / 0.45)));
      if (t > 0.6) m.fulmine = null;
    }
    m.tuono = false;
    if (m.tuonoTra > 0 && (m.tuonoTra -= dt) <= 0) m.tuono = true;
  };
  /* un livello può fissare il tempo stanza per stanza: da quello di adesso a "nome" in "durata" secondi, poi resta lì
     (niente più ciclo). nome: sereno, nuvoloso, pioggia */
  m.fisso = null;
  m.fissa = (nome, durata = 6) => {
    if (m.fisso && m.fisso.a === nome) return;
    const ora = { grandi: m.grandi, scure: m.scure, pioggia: m.pioggia, buio: m.buio };
    m.fisso = { da: m.fisso ? m.fisso.a : m.a, a: nome, t: 0, durata, ora };
  };
  /* per provarlo: salta a uno stato (sereno, nuvoloso, pioggia; 'temporale' = pioggia coi fulmini) */
  m.vai = (nome) => {
    const temporale = nome === 'temporale';
    if (temporale) nome = 'pioggia';
    let t = 0;
    for (const [n, d, p] of CICLO) {
      if (n === nome) {
        m.t = t + 1;
        if (nome === 'pioggia') { m.pioveva = true; m.temporale = temporale; m.prossimoLampo = 1.5; }
        return;
      }
      t += d + p;
    }
  };
  return m;
}
