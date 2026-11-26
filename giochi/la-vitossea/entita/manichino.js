/* Manichino da vetrina del Centro de la Moda: il bersaglio per provare le mosse.
   Non si rompe e non si fa male: oscilla quando ci rimbalzi sopra o lo colpisce un'arepa,
   resta stordito dal flash del telefono. */
export function creaManichino(x, y) {
  return { tipo: 'manichino', x, y, w: 20, h: 60, inclina: 0, velInclina: 0, lampo: 0, storditoT: 0 };
}

export function aggiornaManichino(m, dt) {
  // molla: l'inclinazione torna a zero oscillando
  m.velInclina += (-m.inclina * 180 - m.velInclina * 9) * dt;
  m.inclina += m.velInclina * dt;
  m.lampo -= dt; m.storditoT -= dt;
}

export const corpoManichino = (m) => ({ x0: m.x - m.w / 2, x1: m.x + m.w / 2, y0: m.y - m.h, y1: m.y });
export const testaManichino = (m) => ({ x0: m.x - 9, x1: m.x + 9, y0: m.y - m.h - 6, y1: m.y - m.h + 10 });

/* una spinta (rimbalzo, arepa): oscilla */
export function spingiManichino(m, forza, dir) {
  m.lampo = 0.07;
  m.velInclina += dir * 170 * forza;
}
