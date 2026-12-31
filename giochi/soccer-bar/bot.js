/* Soccer Bar: il bot. Prova un po' di tiri con la stessa fisica del campo (SoccerCampo.simula) e tiene il migliore.
   I livelli cambiano quanti tiri prova e quanto gli trema la mano. */
(function () {
  'use strict';
  var C = window.SoccerCampo, L = C.L, A = C.A;
  var LIVELLI = { facile: { prove: 10, trema: .1 }, normale: { prove: 36, trema: .035 }, difficile: { prove: 110, trema: .006 } };
  var giro = 0;

  function punti(stato) { return stato.split('|')[0].split(';').map(function (c) { return c.split(',').map(Number); }); }
  function angolo(a, b) { var d = Math.abs(a - b) % 6.28318; return d > Math.PI ? 6.28318 - d : d; }

  // un tiro sensato: il tappo va a colpire la palla nel punto che la manda verso la porta, diritta o di sponda
  function idea(p, s) {
    var palla = p[10], i = s * 5 + (Math.random() * 5 | 0), t = p[i], gx = s ? -40 : L + 40, gy = A / 2 + (Math.random() - .5) * 150, sponda = Math.random();
    if (sponda < .15) gy = -gy; else if (sponda < .3) gy = 2 * A - gy;
    var a = Math.atan2(gy - palla[1], gx - palla[0]), px = palla[0] - Math.cos(a) * (C.R + C.RP - 4), py = palla[1] - Math.sin(a) * (C.R + C.RP - 4);
    var b = Math.atan2(py - t[1], px - t[0]);
    if (angolo(a, b) > 1.45) b = Math.atan2(palla[1] - t[1], palla[0] - t[0]) + (Math.random() - .5) * .3;
    return { i: i, a: b, v: C.V_MAX * (.5 + Math.random() * .5) };
  }
  function scritto(t, trema) {
    var a = t.a + (Math.random() + Math.random() - 1) * trema;
    return [t.i, (Math.cos(a) * t.v).toFixed(2), (Math.sin(a) * t.v).toFixed(2)].join(',');
  }
  function voto(e, s) {
    if (e.fallo) return -500;
    if (e.gol !== null) return e.gol === s ? 1000 : -1000;
    var p = punti(e.dopo), palla = p[10], d = s ? -1 : 1, n = d * (palla[0] - L / 2) * .35;
    p.slice(0, 10).forEach(function (t, i) {
      var suo = i / 5 | 0, gx = suo ? 0 : L, k = angolo(Math.atan2(palla[1] - t[1], palla[0] - t[0]), Math.atan2(A / 2 - palla[1], gx - palla[0]));
      if (k < .4) n += (suo === s ? 60 : -170) * (1 - k / .4);
    });
    return n;
  }

  // pensa un po' per fotogramma, mostra la mira e tira
  function gioca(livello) {
    var io = ++giro, l = LIVELLI[livello], stato = C.stato(), s = +stato.split('|')[1], p = punti(stato), meglio = null, fatte = 0, da = performance.now();
    function vivo() { return io === giro && C.fase() === 'mira' && C.stato() === stato; }
    function pensa() {
      if (!vivo()) return;
      var t0 = performance.now();
      while (fatte < l.prove && performance.now() - t0 < 7) {
        var t = idea(p, s), v = voto(C.simula(stato, scritto(t, 0)), s); fatte++;
        if (!meglio || v > meglio.v) meglio = { t: t, v: v };
        if (v === 1000 && fatte > l.prove * .4) fatte = l.prove;
      }
      if (fatte < l.prove || performance.now() - da < 500) requestAnimationFrame(pensa); else punta(performance.now());
    }
    function punta(da) {
      if (!vivo()) return;
      var q = scritto(meglio.t, l.trema).split(',').map(Number), k = C.TIRO_MAX / C.V_MAX;
      (function passo() {
        if (!vivo()) return;
        var e = Math.min(1, (performance.now() - da) / 550), f = 1 - Math.pow(1 - e, 3);
        if (performance.now() - da > 750) return C.tira(q[0], q[1], q[2]);
        C.mostraMira(q[0], -q[1] * k * f, -q[2] * k * f);
        requestAnimationFrame(passo);
      })();
    }
    pensa();
  }
  window.SoccerBot = { gioca: gioca, ferma: function () { giro++; } };
})();
