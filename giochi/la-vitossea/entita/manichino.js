/* Bersaglio d'allenamento: incassa 3 punti, oscilla, si rompe e dopo un po' ritorna. */
export function creaManichino(x, y) {
  return { tipo: 'manichino', x, y, w: 16, h: 44, vita: 3, vitaMax: 3, inclina: 0, velInclina: 0, lampo: 0, rotto: 0 };
}

export function aggiornaManichino(m, dt) {
  // molla: l'inclinazione torna a zero oscillando
  m.velInclina += (-m.inclina * 180 - m.velInclina * 9) * dt;
  m.inclina += m.velInclina * dt;
  m.lampo -= dt;
  if (m.rotto > 0) { m.rotto -= dt; if (m.rotto <= 0) { m.vita = m.vitaMax; m.inclina = 0; m.velInclina = 0; } }
}

export const corpoManichino = (m) => (m.rotto > 0 ? null : { x0: m.x - m.w / 2, x1: m.x + m.w / 2, y0: m.y - m.h, y1: m.y });

/* restituisce true se con questo colpo si è rotto */
export function colpisciManichino(m, danno, dir) {
  if (m.rotto > 0) return false;
  m.vita -= danno; m.lampo = 0.07;
  m.velInclina += dir * (danno > 1 ? 260 : 170);
  if (m.vita <= 0) { m.rotto = 2.2; return true; }
  return false;
}
