/* Il tempo di Medellín: sereno blu intenso → cumuli enormi → acquazzone → di nuovo sereno.
   Ogni stato ha dei valori (quanto cielo di quel tipo, nuvole grandi, nuvole scure, pioggia, buio);
   tra uno stato e l'altro si sfuma. Durate in secondi. */
const STATI = {
  sereno:   { grandi: 0.15, scure: 0, pioggia: 0, buio: 0 },
  nuvoloso: { grandi: 1,    scure: 0.15, pioggia: 0, buio: 0.06 },
  pioggia:  { grandi: 0.7,  scure: 1, pioggia: 1, buio: 0.3 },
};
export const CICLO = [['sereno', 45], ['nuvoloso', 25], ['pioggia', 30]];
const PASSAGGIO = 10;           // secondi per sfumare da uno stato al successivo

export function creaMeteo(inizio = 0) {
  const durataGiro = CICLO.reduce((s, [, d]) => s + d + PASSAGGIO, 0);
  const m = { t: inizio, da: 'sereno', a: 'sereno', f: 0, grandi: 0, scure: 0, pioggia: 0, buio: 0, lampo: 0, prossimoLampo: 8, tuono: false };
  m.aggiorna = (dt) => {
    m.t = (m.t + dt) % durataGiro;
    let t = m.t;
    for (let i = 0; i < CICLO.length; i++) {
      const [nome, d] = CICLO[i], dopo = CICLO[(i + 1) % CICLO.length][0];
      if (t < d) { m.da = m.a = nome; m.f = 0; break; }
      t -= d;
      if (t < PASSAGGIO) { m.da = nome; m.a = dopo; m.f = t / PASSAGGIO; break; }
      t -= PASSAGGIO;
    }
    const A = STATI[m.da], B = STATI[m.a], f = m.f * m.f * (3 - 2 * m.f);
    for (const k of ['grandi', 'scure', 'pioggia', 'buio']) m[k] = A[k] + (B[k] - A[k]) * f;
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
    for (const [n, d] of CICLO) { if (n === nome) { m.t = t + 1; return; } t += d + PASSAGGIO; }
  };
  return m;
}
