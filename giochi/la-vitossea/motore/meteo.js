/* Il tempo di Medellín: sereno blu intenso → cumuli enormi → acquazzone → si rasserena piano → sereno.
   Ogni stato ha dei valori (quanto cielo di quel tipo, nuvole grandi, nuvole scure, pioggia, buio);
   tra uno stato e l'altro si sfuma. Dopo la pioggia non torna subito il sole: prima smette di piovere
   e restano le nuvole, poi si apre. Durate in secondi. */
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
             orologio: 0, raffica: 1, vento: 0 };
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
    const A = STATI[m.da], B = STATI[m.a], f = m.f * m.f * (3 - 2 * m.f);
    for (const k of ['grandi', 'scure', 'pioggia', 'buio']) m[k] = A[k] + (B[k] - A[k]) * f;
    // il vento soffia verso sinistra (come vanno le nuvole): brezza col sereno, forte e a raffiche quando piove.
    // m.vento è in px/s: la pioggia lo usa così com'è, le piante si piegano e tremano in proporzione.
    m.orologio += dt;
    m.raffica = 1 + 0.6 * Math.max(0, Math.sin(m.orologio * 0.37) * Math.sin(m.orologio * 0.11 + 1));
    m.vento = -(10 + m.grandi * 15 + m.pioggia * 80) * m.raffica;
    // lampi solo quando piove forte
    m.lampo = Math.max(0, m.lampo - dt * 5);
    m.tuono = false;
    if (m.pioggia > 0.8) {
      m.prossimoLampo -= dt;
      if (m.prossimoLampo <= 0) { m.lampo = 1; m.tuono = true; m.prossimoLampo = 6 + Math.random() * 10; }
    }
  };
  /* per provarlo: salta a uno stato (sereno, nuvoloso, pioggia) */
  m.vai = (nome) => {
    let t = 0;
    for (const [n, d, p] of CICLO) { if (n === nome) { m.t = t + 1; return; } t += d + p; }
  };
  return m;
}
