/* Soccer Bar: il campo. Fisica, disegno, comandi e regole di una partita (primo a 3 gol) e della serie.
   Non sa niente di lobby, bot e rete: li collegano bot.js, online.js e lobby.js.

   La fisica è deterministica: passo fisso e solo + - * / e radice quadrata, che danno lo stesso numero su ogni
   browser. Così online si manda solo il tiro e l'altro telefono lo rivede identico. Dentro passo() e urto()
   non usare Math.random, sin, cos, hypot o pow per niente che sposti tappi e palla.

   Stato come testo: 'x,y;x,y;...(10 tappi, poi la palla)|turno|gol-gol|vinte-vinte'. Tiro: 'indice,vx,vy'.

   window.SoccerCampo:
     avvia({ tipo, serie, nomi, umani: [bool, bool], stato?, attendi?, moneta?, suTurno(turno), suTiro({ prima, tiro, dopo, vince }), suFine(chi), suUscita() })
       moneta: true = lancio di moneta prima del calcio d'inizio (senza stato decide lei chi batte, con lo stato mostra chi batte)
     simula(stato, tiro) → { dopo, gol (0, 1 o null), vince (0, 1 o null), palla, fallo? }
     mostraMira(indice, dx, dy), tira(indice, vx, vy), riproduci(prima, tiro, dopo), chiudi(chi), stato(), fase()
     ritratto(canvas, squadra, nome)   un tappo (o 'palla', 'bot-facile', ...) disegnato su un altro canvas   */
(function () {
  'use strict';
  function ip(a, b) { return Math.sqrt(a * a + b * b); }
  // Misure in unità di gioco. Il campo è sempre orizzontale; su un telefono in verticale si disegna girato.
  var L = 1120, A = 560, BX = 118, BY = 88, TOTX = L + BX * 2, TOTY = A + BY + 36;
  var PORTA = 236, FONDO = 88, R = 37, RP = 19, TIRO_MAX = 150, V_MAX = 2150, PASSO = 1 / 240, GOL_VITTORIA = 3;
  var COLORI = [['#e4b33c', '#8d6613', '#ffe08a'], ['#d8323a', '#6d1216', '#ff8a8a']];
  var SQUADRE = [['marf', 'tromba', 'leo', 'cele', 'vito'], ['crivo', 'gian', 'flavio', 'marco', 'gianni']];
  var POSTI = [[90, 280], [270, 140], [270, 420], [440, 215], [440, 345]];
  var tela = document.getElementById('c'), x = tela.getContext('2d');
  var scala = 1, ox = 0, oy = 0, girato = false, dpr = 1, W = 0, H = 0;
  var tappi, palla, turno, gol, mira = null, fase = 'mira', attesa = 0, polvere = [], tempo = 0, chi = 0, tavolo, foto = {};
  var DURATA_GOL = 2.6, DURATA_FALLO = 1.7, DURATA_MONETA = 3, VOLO = 1.35, RIENTRO = .4, tocco = [null, null], marcatore = null, scossa = 0, rientri = [], battuta = false, tiratore = null;
  var reti = [{ y: 280, a: 0, v: 0 }, { y: 280, a: 0, v: 0 }], cifre = [{ da: 0, a: 0, t: 1 }, { da: 0, a: 0, t: 1 }], accesa = [1, 0];
  var calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function schiera() {
    tappi = [];
    [0, 1].forEach(function (s) {
      POSTI.forEach(function (p, i) {
        tappi.push({ s: s, n: SQUADRE[s][i], x: s ? L - p[0] : p[0], y: p[1], vx: 0, vy: 0, r: R, m: 3, a: 0, va: 0 });
      });
    });
    palla = { x: L / 2, y: A / 2, vx: 0, vy: 0, r: RP, m: 1, palla: true, rot: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  }
  var P = { tipo: 'demo', serie: 1, nomi: ['', ''], umani: [false, false] }, vinte = [0, 0], muto = false, atteso = null, ultima = false;
  function servono() { return (P.serie + 1) / 2; }
  function tondo(v) { return Math.round(v * 100) / 100; }
  function scrivi() {
    return tappi.concat(palla).map(function (o) { return tondo(o.x) + ',' + tondo(o.y); }).join(';') + '|' + turno + '|' + gol.join('-') + '|' + vinte.join('-');
  }
  function leggi(t) {
    var q = t.split('|');
    schiera();
    q[0].split(';').forEach(function (c, i) { var v = c.split(','), o = i < 10 ? tappi[i] : palla; o.x = +v[0]; o.y = +v[1]; });
    turno = +q[1]; gol = q[2].split('-').map(Number); vinte = q[3].split('-').map(Number); segna(0); segna(1);
  }
  var INIZIO = null;
  function formazione() { if (!INIZIO) { schiera(); INIZIO = scrivi().split('|')[0]; } return INIZIO; }
  // com'è la partita dopo il gol di chi: serve a chi manda il tiro, prima che finisca l'animazione
  function dopoGol() {
    var g = gol.slice(), v = vinte.slice(), vince = null;
    if (g[chi] >= GOL_VITTORIA) { v[chi]++; if (v[chi] >= servono()) vince = chi; else g = [0, 0]; }
    return { dopo: formazione() + '|' + (1 - chi) + '|' + g.join('-') + '|' + v.join('-'), gol: chi, vince: vince, palla: [palla.x, palla.y] };
  }
  function simula(stato, tiro) {
    var salva = [tappi, palla, turno, gol, vinte, fase, attesa, rientri, tocco, marcatore, chi, scossa, battuta, tiratore], q = tiro.split(',').map(Number), n = 0, e;
    muto = true; leggi(stato); lancia(q[0], q[1], q[2]);
    while (fase === 'corsa' && n++ < 4800) passo();
    if (fase === 'gol') e = dopoGol();
    else if (fase === 'fallo') e = { dopo: formazione() + '|' + turno + '|' + gol.join('-') + '|' + vinte.join('-'), gol: null, vince: null, palla: [palla.x, palla.y], fallo: true };
    else { rientri.forEach(function (k) { k.o.x = k.ax; k.o.y = k.ay; }); e = { dopo: scrivi(), gol: null, vince: null, palla: [palla.x, palla.y] }; }
    muto = false;
    tappi = salva[0]; palla = salva[1]; turno = salva[2]; gol = salva[3]; vinte = salva[4]; fase = salva[5]; attesa = salva[6]; rientri = salva[7]; tocco = salva[8]; marcatore = salva[9]; chi = salva[10]; scossa = salva[11]; battuta = salva[12]; tiratore = salva[13];
    return e;
  }
  function entraMira() {
    if (atteso) { leggi(atteso); atteso = null; } else leggi(scrivi());
    fase = 'mira'; mira = null;
    if (P.suTurno) P.suTurno(turno);
  }
  function tira(i, vx, vy) {
    if (fase !== 'mira') return;
    vx = tondo(vx); vy = tondo(vy); mira = null;
    var prima = scrivi(), tiro = i + ',' + vx + ',' + vy;
    if (P.suTiro) { var e = simula(prima, tiro); atteso = e.vince === null ? e.dopo : null; P.suTiro({ prima: prima, tiro: tiro, dopo: e.dopo, vince: e.vince }); }
    lancia(i, vx, vy);
  }
  function riproduci(prima, tiro, dopo) { leggi(prima); var q = tiro.split(',').map(Number); atteso = dopo; mira = null; lancia(q[0], q[1], q[2]); }

  function segna(s) { if (muto) return; var c = cifre[s]; if (c.a !== gol[s]) { c.da = c.a; c.a = gol[s]; c.t = 0; } }

  // ---- fisica
  function urto(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, d = ip(dx, dy), min = a.r + b.r;
    if (d >= min || d === 0) return;
    if (b.palla) tocco[a.s] = a;
    var nx = dx / d, ny = dy / d, tot = a.m + b.m, fuori = min - d;
    a.x -= nx * fuori * b.m / tot; a.y -= ny * fuori * b.m / tot;
    b.x += nx * fuori * a.m / tot; b.y += ny * fuori * a.m / tot;
    var v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (v > 0) return;
    var j = -1.95 * v / (1 / a.m + 1 / b.m);
    a.vx -= j / a.m * nx; a.vy -= j / a.m * ny; b.vx += j / b.m * nx; b.vy += j / b.m * ny;
    var t = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
    if (a.va !== undefined) a.va += t * .004;
    if (b.va !== undefined) b.va += t * .004;
    if (!muto && -v > 160) sbuffo(a.x + nx * a.r, a.y + ny * a.r, Math.min(10, -v / 120));
  }
  function palo(o, px, py) {
    var dx = o.x - px, dy = o.y - py, d = ip(dx, dy);
    if (d >= o.r + 5 || d === 0) return;
    var nx = dx / d, ny = dy / d, v = o.vx * nx + o.vy * ny;
    o.x = px + nx * (o.r + 5); o.y = py + ny * (o.r + 5);
    if (v < 0) { o.vx -= 1.8 * v * nx; o.vy -= 1.8 * v * ny; }
  }
  function sponde(o) {
    var su = A / 2 - PORTA / 2, giu = A / 2 + PORTA / 2, k = .8;
    var dentro = (o.x < 0 || o.x > L || (o.y > su && o.y < giu));
    if (dentro) {
      [0, L].forEach(function (px) { palo(o, px, su); palo(o, px, giu); });
      if (o.x < 0 || o.x > L) {
        if (o.y < su + o.r) { o.y = su + o.r; o.vy = Math.abs(o.vy) * .4; }
        if (o.y > giu - o.r) { o.y = giu - o.r; o.vy = -Math.abs(o.vy) * .4; }
      }
      if (o.x < -FONDO + o.r) { gonfia(0, o); o.x = -FONDO + o.r; o.vx = Math.abs(o.vx) * .2; }
      if (o.x > L + FONDO - o.r) { gonfia(1, o); o.x = L + FONDO - o.r; o.vx = -Math.abs(o.vx) * .2; }
    } else {
      if (o.x < o.r) { o.x = o.r; if (o.vx < 0) o.vx *= -k; }
      if (o.x > L - o.r) { o.x = L - o.r; if (o.vx > 0) o.vx *= -k; }
    }
    if (o.y < o.r) { o.y = o.r; if (o.vy < 0) o.vy *= -k; }
    if (o.y > A - o.r) { o.y = A - o.r; if (o.vy > 0) o.vy *= -k; }
  }
  function gonfia(s, o) { if (muto) return; var n = reti[s], v = Math.abs(o.vx); if (v > 40) { n.y = o.y; n.v = Math.max(n.v, Math.min(420, v * .45)); } }
  // un tappo finito in porta torna sulla linea: nessuno resta parcheggiato davanti alla rete
  function prepara() {
    tappi.concat(palla).forEach(function (o) { o.vx = o.vy = 0; o.va = 0; });
    rientri = [];
    tappi.forEach(function (t) {
      if (t.x >= R && t.x <= L - R) return;
      var ax = t.x < R ? R + 4 : L - R - 4, ay = t.y, i;
      function libero(y) { return y > R && y < A - R && tappi.concat(palla).every(function (o) {
        if (o === t) return true; var q = rientri.filter(function (k) { return k.o === o; })[0], ox2 = q ? q.ax : o.x, oy2 = q ? q.ay : o.y;
        return ip(ox2 - ax, oy2 - y) >= o.r + R + 1; }); }
      for (i = 0; i < 90; i++) { if (libero(t.y + i * 6)) { ay = t.y + i * 6; break; } if (libero(t.y - i * 6)) { ay = t.y - i * 6; break; } }
      rientri.push({ o: t, x: t.x, y: t.y, ax: ax, ay: ay });
    });
    fase = 'rientro'; attesa = rientri.length ? RIENTRO : 0;
  }
  function passo() {
    var tutti = tappi.concat(palla), i, j, fermi = true;
    tutti.forEach(function (o) {
      o.x += o.vx * PASSO; o.y += o.vy * PASSO;
      if (o.palla) { if (!muto) rotola(o, o.vx * PASSO / o.r, o.vy * PASSO / o.r); } else { o.a += o.va * PASSO; o.va *= .992; }
      var v = ip(o.vx, o.vy);
      if (v > 0) {
        var n = Math.max(0, v - ((o.palla ? 120 : 190) + v * (o.palla ? .75 : 1.1)) * PASSO);
        o.vx *= n / v; o.vy *= n / v; if (n > 0) fermi = false;
      }
    });
    for (i = 0; i < tutti.length; i++) for (j = i + 1; j < tutti.length; j++) urto(tutti[i], tutti[j]);
    tutti.forEach(sponde);
    if (fase === 'corsa') {
      if ((palla.x < -RP || palla.x > L + RP) && battuta) { turno = 1 - turno; chi = turno; fase = 'fallo'; attesa = DURATA_FALLO; }
      else if (palla.x < -RP || palla.x > L + RP) {
        var s = palla.x < 0 ? 1 : 0; gol[s]++; segna(s); chi = s; turno = 1 - s; fase = 'gol'; attesa = DURATA_GOL; marcatore = tocco[s] || tocco[1 - s]; scossa = calmo ? 0 : 1;
        coriandoli(palla.x < 0 ? 0 : L, A / 2, palla.x < 0 ? 1 : -1, s, 90);
      } else if (fermi) { turno = 1 - turno; prepara(); }
    }
  }
  function rotola(o, dx, dy) {
    var an = ip(dx, dy); if (an < 1e-6) return;
    var ux = -dy / an, uy = dx / an, c = Math.cos(an), s = Math.sin(an), t = 1 - c, m = o.rot, n = [], i;
    var q = [t * ux * ux + c, t * ux * uy, s * uy, t * ux * uy, t * uy * uy + c, -s * ux, -s * uy, s * ux, c];
    for (i = 0; i < 9; i++) { var r = (i / 3 | 0) * 3, k = i % 3; n[i] = q[r] * m[k] + q[r + 1] * m[k + 3] + q[r + 2] * m[k + 6]; }
    o.rot = n;
  }
  function coriandoli(px, py, verso, s, quanti) {
    if (muto) return;
    for (var i = 0; i < quanti; i++) polvere.push({ x: px, y: py + (Math.random() - .5) * PORTA, vx: verso * (150 + Math.random() * 1100), vy: (Math.random() - .5) * 900, t: 1.5 + Math.random(), r: 5 + Math.random() * 7,
      c: [COLORI[s][0], COLORI[s][2], '#fff'][i % 3], g: Math.random() * 6, vg: (Math.random() - .5) * 16 });
  }
  function sbuffo(px, py, quanti, colore) {
    if (muto) return;
    for (var i = 0; i < quanti; i++) {
      var a = Math.random() * 6.283, v = 30 + Math.random() * (colore ? 420 : 130);
      polvere.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1, r: 2 + Math.random() * (colore ? 6 : 3), c: colore || '#eaf5e4' });
    }
  }

  // ---- disegno
  function corona(g, r) {
    g.beginPath();
    for (var i = 0; i <= 168; i++) { var a = i / 168 * 6.28318, q = r * .95 + Math.cos(a * 21) * r * .05; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    g.closePath();
  }
  function disegnaTavolo() {
    tavolo = document.createElement('canvas');
    var k = scala * dpr; tavolo.width = Math.ceil(TOTX * k); tavolo.height = Math.ceil(TOTY * k);
    var g = tavolo.getContext('2d'), i; g.scale(k, k);
    var bordo = g.createLinearGradient(0, 0, 0, TOTY); bordo.addColorStop(0, '#0f6b34'); bordo.addColorStop(1, '#074020');
    g.fillStyle = bordo; g.beginPath(); g.roundRect(0, 0, TOTX, TOTY, 34); g.fill();
    g.strokeStyle = 'rgba(190,255,190,.25)'; g.lineWidth = 3; g.beginPath(); g.roundRect(2, 2, TOTX - 4, TOTY - 4, 32); g.stroke();
    g.translate(BX, BY);
    g.fillStyle = '#04200f'; g.shadowColor = '#000'; g.shadowBlur = 16 * k; g.fillRect(-6, -6, L + 12, A + 12); g.shadowBlur = 0;
    for (i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#1c9a45' : '#23ab4f'; g.fillRect(i * L / 10, 0, L / 10 + 1, A); }
    // grana del panno
    for (i = 0; i < 26000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,30,0,.06)'; g.fillRect(Math.random() * L, Math.random() * A, 2.5, 1.3); }
    var luce = g.createRadialGradient(L / 2, A / 2, 80, L / 2, A / 2, L * .62);
    luce.addColorStop(0, 'rgba(225,255,190,.2)'); luce.addColorStop(.5, 'rgba(0,0,0,0)'); luce.addColorStop(1, 'rgba(0,25,8,.55)');
    g.fillStyle = luce; g.fillRect(0, 0, L, A);
    g.strokeStyle = 'rgba(245,255,240,.85)'; g.lineWidth = 4; g.strokeRect(2, 2, L - 4, A - 4);
    g.beginPath(); g.moveTo(L / 2, 0); g.lineTo(L / 2, A); g.stroke();
    g.beginPath(); g.arc(L / 2, A / 2, 84, 0, 6.284); g.stroke();
    g.fillStyle = 'rgba(245,255,240,.85)'; g.beginPath(); g.arc(L / 2, A / 2, 6, 0, 6.284); g.fill();
    [0, 1].forEach(function (s) {
      g.save(); if (s) { g.translate(L, 0); g.scale(-1, 1); }
      g.strokeRect(2, A / 2 - 185, 158, 370);
      g.beginPath(); g.arc(112, A / 2, 84, -.96, .96); g.stroke();
      var buio = g.createLinearGradient(-FONDO, 0, 4, 0); buio.addColorStop(0, '#02110a'); buio.addColorStop(1, '#11652f');
      g.fillStyle = buio; g.fillRect(-FONDO, A / 2 - PORTA / 2, FONDO + 4, PORTA);
      g.restore();
    });
  }
  function disegnaRete(s) {
    var n = reti[s], su = A / 2 - PORTA / 2, giu = A / 2 + PORTA / 2, i, j;
    function v(u, y) { var e = Math.exp(-Math.pow((y - n.y) / 46, 2)); return -u - n.a * e * u / FONDO; }
    x.save(); if (s) { x.translate(L, 0); x.scale(-1, 1); }
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.5; x.beginPath();
    for (i = 11; i <= FONDO; i += 11) for (j = su; j <= giu; j += 8) x[j === su ? 'moveTo' : 'lineTo'](v(i, j), j);
    for (j = su; j <= giu; j += 11.8) { x.moveTo(0, j); x.lineTo(v(FONDO, j), j); }
    x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, su); x.lineTo(-FONDO, su);
    for (j = su; j <= giu; j += 8) x.lineTo(v(FONDO, j), j);
    x.lineTo(-FONDO, giu); x.lineTo(0, giu); x.stroke();
    [su, giu].forEach(function (py) { x.fillStyle = '#fff'; x.beginPath(); x.arc(0, py, 8, 0, 6.284); x.fill(); x.fillStyle = '#c9d4cc'; x.beginPath(); x.arc(1, py + 1, 4, 0, 6.284); x.fill(); });
    x.restore();
  }
  // ---- tabellone a palette
  function carta(v, cx, cy, w, h, s, parte, sy) {
    x.save(); x.translate(cx, cy); x.scale(1, sy); x.beginPath(); x.rect(-w / 2 - 2, parte < 0 ? -h / 2 - 2 : 0, w + 4, h / 2 + 2); x.clip();
    var g = x.createLinearGradient(0, -h / 2, 0, h / 2);
    if (s) { g.addColorStop(0, '#f04a52'); g.addColorStop(.5, '#d8323a'); g.addColorStop(.5, '#b8242c'); g.addColorStop(1, '#cf2f37'); }
    else { g.addColorStop(0, '#ffdc78'); g.addColorStop(.5, '#edbd44'); g.addColorStop(.5, '#cf9d29'); g.addColorStop(1, '#e4b33c'); }
    x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
    x.font = '700 ' + h * .86 + 'px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s ? '#fff' : '#2a1a03'; x.fillText(v, 0, h * .05);
    if (Math.abs(sy) < 1) { x.fillStyle = 'rgba(0,0,0,' + (.5 * (1 - Math.abs(sy))) + ')'; x.fillRect(-w / 2, -h / 2, w, h); }
    x.restore();
  }
  function cifra(s, cx, cy, w, h) {
    var c = cifre[s], t = Math.min(1, c.t), k = Math.cos(t * Math.PI);
    x.fillStyle = '#03140a'; x.fillRect(cx - w / 2 - 4, cy - h / 2 - 4, w + 8, h + 8);
    carta(c.a, cx, cy, w, h, s, -1, 1); carta(t < 1 ? c.da : c.a, cx, cy, w, h, s, 1, 1);
    if (t < .5) carta(c.da, cx, cy, w, h, s, -1, k); else if (t < 1) carta(c.a, cx, cy, w, h, s, 1, -k);
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(cx - w / 2, cy - 1.2, w, 2.4);
  }
  function tabellone() {
    var cx = TOTX / 2, cy = 42, h = 62, w = 58;
    [0, 1].forEach(function (s) {
      var d = s ? 1 : -1, l = accesa[s], i, a = 72, b = 272;
      x.save(); x.translate(cx, cy); x.scale(d, 1);
      x.beginPath(); x.moveTo(a, -h / 2); x.lineTo(b, -h / 2); x.lineTo(b - 26, h / 2); x.lineTo(a, h / 2); x.closePath();
      x.fillStyle = '#05230f'; x.fill(); x.save(); x.clip();
      var g = x.createLinearGradient(a, 0, b, 0); g.addColorStop(0, COLORI[s][0]); g.addColorStop(1, COLORI[s][1]);
      x.globalAlpha = .16 + l * .84; x.fillStyle = g; x.fillRect(a, -h / 2, (b - a), h);
      if (l > .05 && !calmo) { x.globalAlpha = l * .4; x.fillStyle = '#fff'; var q = a - 60 + (tempo * 150 % 330); x.beginPath(); x.moveTo(q, -h / 2); x.lineTo(q + 26, -h / 2); x.lineTo(q, h / 2); x.lineTo(q - 26, h / 2); x.fill(); }
      x.restore(); x.globalAlpha = 1;
      for (i = 0; i < GOL_VITTORIA; i++) {
        var pieno = i < gol[s], z = pieno && i === gol[s] - 1 ? 1 + .9 * Math.max(0, 1 - cifre[s].t * .7) : 1;
        x.save(); x.translate(a + 38 + i * 46, 0); x.scale(z, z); x.rotate(Math.PI / 4);
        x.fillStyle = pieno ? '#fff' : 'rgba(0,20,8,.5)'; x.fillRect(-10, -10, 20, 20); x.strokeStyle = 'rgba(0,20,8,.75)'; x.lineWidth = 3; x.strokeRect(-10, -10, 20, 20); x.restore();
      }
      x.restore(); cifra(s, cx + d * 35, cy, w, h);
      if (P.serie > 1) for (i = 0; i < servono(); i++) {
        x.beginPath(); x.arc(cx + d * (296 + i * 32), cy, 11, 0, 6.284); x.fillStyle = i < vinte[s] ? COLORI[s][0] : 'rgba(0,20,8,.5)'; x.fill(); x.lineWidth = 3; x.strokeStyle = i < vinte[s] ? '#fff' : 'rgba(255,255,255,.3)'; x.stroke();
      }
      if (P.nomi[s]) {
        var dove = 296 + (P.serie > 1 ? servono() * 32 : 0), posto = TOTX / 2 - dove - 24, corpo = 30;
        x.font = '600 30px Fredoka, sans-serif'; var lungo = x.measureText(P.nomi[s]).width; if (lungo > posto) corpo = 30 * posto / lungo;
        x.font = '600 ' + corpo + 'px Fredoka, sans-serif'; x.textAlign = s ? 'left' : 'right'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.globalAlpha = .55 + .45 * l; x.fillText(P.nomi[s], cx + d * dove, cy + 2); x.globalAlpha = 1;
      }
    });
  }
  // ---- gol e fine partita
  function molla(t) { return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5); }
  function lettere(t, px, py, corpo, colore, eta) {
    x.font = '700 ' + corpo + 'px Fredoka, sans-serif'; var tot = x.measureText(t).width, a = px - tot / 2;
    t.split('').forEach(function (c, i) {
      var l = x.measureText(c).width, m = molla((eta - .12 - i * .08) / .7), salto = calmo ? 0 : Math.sin(eta * 7 - i * .8) * 7;
      if (m) { x.save(); x.translate(a + l / 2, py + salto); x.scale(m, m); x.rotate((1 - m) * -.7); scritta(c, 0, 0, corpo, colore); x.restore(); }
      a += l;
    });
  }
  function tappone(t, px, py, r, giro) { var vx = t.x, vy = t.y, vr = t.r, va = t.a; t.x = px; t.y = py; t.r = r; t.a = giro; ombra(t); disegnaTappo(t); t.x = vx; t.y = vy; t.r = vr; t.a = va; }
  function festa() {
    var eta = DURATA_GOL - attesa, entra = Math.min(1, eta / .35), esce = Math.max(0, 1 - attesa / .35), c = COLORI[chi], d = chi ? -1 : 1, m;
    entra = 1 - Math.pow(1 - entra, 3); esce = esce * esce;
    x.save(); x.beginPath(); x.rect(0, 0, L, A); x.clip();
    x.translate(d * (-(1 - entra) + esce) * (L + 260), 0);
    x.fillStyle = 'rgba(2,20,9,.55)'; x.fillRect(-300, A / 2 - 122, L + 600, 262);
    x.transform(1, 0, -.12, 1, A / 2 * .12, 0);
    x.fillStyle = c[1]; x.fillRect(-300, A / 2 - 126, L + 600, 252); x.fillStyle = c[0]; x.fillRect(-300, A / 2 - 112, L + 600, 224);
    x.globalAlpha = .16; x.fillStyle = '#fff'; for (m = -6; m < 24; m++) x.fillRect(m * 80 + (calmo ? 0 : tempo * 130 * d % 80), A / 2 - 112, 34, 224);
    x.globalAlpha = 1; x.transform(1, 0, .12, 1, -A / 2 * .12, 0);
    lettere('GOL!', L / 2 + (marcatore ? 130 : 0), A / 2 + 6, 190, '#fff', eta);
    if (marcatore) { m = molla((eta - .05) / .8); if (m > .15) tappone(marcatore, L / 2 - 270, A / 2, 128 * m, (1 - Math.min(1, eta / .8)) * -7); }
    x.restore();
  }
  function fischio() {
    var eta = DURATA_FALLO - attesa, p = Math.min(1, eta / .2, attesa / .25), m;
    x.save(); x.beginPath(); x.rect(0, 0, L, A); x.clip();
    x.fillStyle = 'rgba(10,14,12,.86)'; x.fillRect(0, A / 2 - 84 * p, L, 168 * p); x.fillStyle = COLORI[tiratore.s][0]; x.fillRect(0, A / 2 - 84 * p, L, 7); x.fillRect(0, A / 2 + 84 * p - 7, L, 7);
    x.globalAlpha = Math.max(0, p);
    lettere('FALLO!', L / 2 + 90, A / 2 + 4, 126, '#fff', eta + .1);
    m = molla((eta - .05) / .7); if (m > .15) tappone(tiratore, L / 2 - 270, A / 2, 88 * m, 0);
    x.restore();
  }
  // ---- moneta: oro col gatto = gialli, rossa col pallone = rossi
  function faccia(s, r) {
    var c = COLORI[s], g = x.createLinearGradient(-r, -r, r, r), i; g.addColorStop(0, c[2]); g.addColorStop(.5, c[0]); g.addColorStop(1, c[1]);
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 6.284); x.fill();
    x.fillStyle = c[1]; for (i = 0; i < 40; i++) { var a = i / 40 * 6.2832; x.beginPath(); x.arc(Math.cos(a) * r * .92, Math.sin(a) * r * .92, r * .025, 0, 6.284); x.fill(); }
    x.beginPath(); x.arc(0, 0, r * .83, 0, 6.284); x.fillStyle = s ? '#a51f27' : '#c8932a'; x.fill(); x.lineWidth = r * .035; x.strokeStyle = c[2]; x.stroke();
    if (s) disegnaPalla({ x: 0, y: 0, r: r * .5, rot: [1, 0, 0, 0, 1, 0, 0, 0, 1] });
    else if (foto.neko.width) { var h = r * 1.4, w = h * foto.neko.width / foto.neko.height; x.drawImage(foto.neko, -w / 2, -h / 2, w, h); }
  }
  function moneta() {
    var eta = (calmo ? 1.6 : DURATA_MONETA) - attesa, p = calmo ? 1 : Math.min(1, eta / VOLO), dopo = eta - (calmo ? 0 : VOLO), c = COLORI[turno], velo = Math.min(1, eta / .25, attesa / .3), m;
    var alto = 4 * p * (1 - p), giri = (12 + turno) * Math.PI * (1 - Math.pow(1 - p, 1.6)), k = Math.cos(giri), sy = Math.max(.03, Math.abs(k)), r = 92 + alto * 66, cy = A / 2 - 34 - alto * 70;
    if (dopo > 0) sy = 1 - (calmo ? 0 : Math.sin(Math.min(1, dopo / .45) * 9.42) * .16 * Math.max(0, 1 - dopo / .45));
    x.fillStyle = 'rgba(2,20,9,' + .74 * velo + ')'; x.fillRect(0, 0, L, A);
    x.save(); x.globalAlpha = Math.max(0, velo);
    if (dopo > 0) {
      x.save(); x.translate(L / 2, cy); x.globalAlpha = .13 * velo * Math.min(1, dopo / .2); x.fillStyle = '#fff'; x.beginPath(); x.rect(-L / 2, -cy, L, A); x.clip();
      for (var i = 0; i < 14; i++) { var g = i / 14 * 6.2832 + (calmo ? 0 : tempo * .3); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(g) * 900, Math.sin(g) * 900); x.lineTo(Math.cos(g + .22) * 900, Math.sin(g + .22) * 900); x.fill(); }
      x.restore();
    }
    x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(L / 2, A / 2 + 74, 84 * (1 - alto * .45), 15 * (1 - alto * .45), 0, 0, 6.284); x.fill();
    x.save(); x.translate(L / 2, cy); if (girato) x.rotate(-Math.PI / 2);
    x.save(); x.translate(0, 13 * (1 - sy) + 5); x.scale(1, sy); x.fillStyle = COLORI[k >= 0 ? 0 : 1][1]; x.beginPath(); x.arc(0, 0, r, 0, 6.284); x.fill(); x.restore();
    x.scale(1, sy); faccia(k >= 0 ? 0 : 1, r);
    x.restore();
    if (dopo > 0) {
      if (P.nomi[turno]) lettere(P.nomi[turno], L / 2, A / 2 + 142, 84, c[2], dopo + .12);
      else tappi.filter(function (t) { return t.s === turno; }).forEach(function (t, q) { m = molla((dopo - q * .06) / .7); if (m > .2) tappone(t, L / 2 + (q - 2) * 118, A / 2 + 152 - (calmo ? 0 : Math.abs(Math.sin(dopo * 5 - q * .7)) * 14), 48 * m, 0); });
    }
    x.restore();
  }
  function finale() {
    var eta = -attesa, c = COLORI[chi], i, m;
    x.fillStyle = 'rgba(2,20,9,' + Math.min(.72, eta * 2) + ')'; x.fillRect(0, 0, L, A);
    x.save(); x.translate(L / 2, A / 2); x.globalAlpha = .13 * Math.min(1, eta); x.fillStyle = c[0]; x.beginPath(); x.rect(-L / 2, -A / 2, L, A); x.clip();
    for (i = 0; i < 14; i++) { var g = i / 14 * 6.2832 + (calmo ? 0 : tempo * .25); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(g) * 900, Math.sin(g) * 900); x.lineTo(Math.cos(g + .22) * 900, Math.sin(g + .22) * 900); x.fill(); }
    x.restore();
    tappi.filter(function (t) { return t.s === chi; }).forEach(function (t, k) {
      m = molla((eta - .1 - k * .09) / .8); if (m > .2) tappone(t, L / 2 + (k - 2) * 158, 142 - (calmo ? 0 : Math.abs(Math.sin(eta * 4 - k * .7)) * 26), 64 * m, 0);
    });
    m = molla((eta - .35) / .8); if (m > 0) { x.save(); x.translate(L / 2, A / 2 + 36); x.scale(m, m); cifra(0, -74, 0, 130, 140); cifra(1, 74, 0, 130, 140); x.restore(); }
  }
  function ombra(o) { x.fillStyle = 'rgba(0,20,5,.38)'; x.beginPath(); x.ellipse(o.x + 5, o.y + 8, o.r * 1.02, o.r * .98, 0, 0, 6.284); x.fill(); }
  function disegnaTappo(o) {
    var c = COLORI[o.s], r = o.r;
    if (fase === 'mira' && P.umani[turno] && o.s === turno && !mira && !o.ritratto) {
      x.strokeStyle = c[2]; x.globalAlpha = .45 + .35 * Math.sin(tempo * 4.5); x.lineWidth = 4;
      x.beginPath(); x.arc(o.x, o.y, r + 7, 0, 6.284); x.stroke(); x.globalAlpha = 1;
    }
    x.save(); x.translate(o.x, o.y);
    x.save(); x.rotate(o.a);
    corona(x, r); var g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, c[2]); g.addColorStop(.45, c[0]); g.addColorStop(1, c[1]);
    x.fillStyle = g; x.fill(); x.lineWidth = 1.5; x.strokeStyle = c[1]; x.stroke();
    x.restore();
    x.save(); x.beginPath(); x.arc(0, 0, r - 8, 0, 6.284); x.fillStyle = c[1]; x.fill(); x.clip();
    if (girato) x.rotate(-Math.PI / 2);
    x.rotate(o.a); var f = foto[o.n]; if (f && f.width) x.drawImage(f, -r + 8, -r + 8, r * 2 - 16, r * 2 - 16);
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, r - 5, 3.5, 4.6); x.stroke();
    x.restore();
  }
  var ico = []; (function () { var f = 1.618, n = ip(1, f); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { ico.push([0, a / n, b * f / n], [a / n, b * f / n, 0], [b * f / n, 0, a / n]); }); }); })();
  function disegnaPalla(o) {
    var m = o.rot, r = o.r; x.save(); x.translate(o.x, o.y); x.beginPath(); x.arc(0, 0, r, 0, 6.284);
    var g = x.createRadialGradient(-6, -7, 2, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(.7, '#eef0ea'); g.addColorStop(1, '#a9b3a6');
    x.fillStyle = g; x.fill(); x.clip(); x.fillStyle = '#1b1d1b';
    ico.forEach(function (p) {
      var a = m[0] * p[0] + m[1] * p[1] + m[2] * p[2], b = m[3] * p[0] + m[4] * p[1] + m[5] * p[2], c = m[6] * p[0] + m[7] * p[1] + m[8] * p[2];
      if (c < .05) return; x.beginPath(); x.ellipse(a * r, b * r, r * .33 * c, r * .33, Math.atan2(b, a), 0, 6.284); x.fill();
    });
    x.restore();
  }
  function disegnaMira() {
    var o = mira.o, d = ip(mira.dx, mira.dy), p = Math.min(1, d / TIRO_MAX); if (d < 12) return;
    var nx = -mira.dx / d, ny = -mira.dy / d, px = -ny, py = nx, da = o.r + 8, lung = 40 + p * 190, a = o.x + nx * da, b = o.y + ny * da, c = COLORI[o.s];
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; x.setLineDash([3, 10]); x.lineCap = 'round';
    x.beginPath(); x.moveTo(o.x - nx * da, o.y - ny * da); x.lineTo(o.x - nx * p * TIRO_MAX, o.y - ny * p * TIRO_MAX); x.stroke(); x.setLineDash([]);
    x.beginPath(); x.arc(o.x - nx * p * TIRO_MAX, o.y - ny * p * TIRO_MAX, 13, 0, 6.284); x.fillStyle = 'rgba(255,255,255,.3)'; x.fill(); x.stroke();
    var w = 7 + p * 8, ex = a + nx * lung, ey = b + ny * lung;
    x.beginPath(); x.moveTo(a + px * w * .4, b + py * w * .4); x.lineTo(ex + px * w, ey + py * w); x.lineTo(ex + px * w * 2.1, ey + py * w * 2.1);
    x.lineTo(ex + nx * w * 3, ey + ny * w * 3); x.lineTo(ex - px * w * 2.1, ey - py * w * 2.1); x.lineTo(ex - px * w, ey - py * w); x.lineTo(a - px * w * .4, b - py * w * .4); x.closePath();
    x.fillStyle = c[0]; x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineJoin = 'round'; x.fill(); x.stroke();
    x.beginPath(); x.arc(o.x, o.y, o.r + 7, 0, 6.284); x.lineWidth = 4; x.stroke();
  }
  function scritta(t, px, py, corpo, colore) {
    x.font = '700 ' + corpo + 'px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = corpo * .16; x.strokeStyle = 'rgba(3,25,12,.9)'; x.strokeText(t, px, py); x.fillStyle = colore; x.fillText(t, px, py);
  }
  function disegna() {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, tela.width, tela.height);
    var k = scala * dpr;
    if (girato) x.setTransform(0, k, -k, 0, (W - ox) * dpr, oy * dpr); else x.setTransform(k, 0, 0, k, ox * dpr, oy * dpr);
    x.drawImage(tavolo, 0, 0, TOTX, TOTY);
    tabellone();
    x.translate(BX, BY);
    if (scossa > 0) x.translate(Math.sin(tempo * 71) * 11 * scossa, Math.cos(tempo * 83) * 8 * scossa);
    tappi.forEach(ombra); ombra(palla);
    tappi.forEach(disegnaTappo); disegnaPalla(palla); disegnaRete(0); disegnaRete(1);
    if (mira) disegnaMira();
    if (fase === 'moneta') moneta();
    if (fase === 'gol') festa();
    if (fase === 'fallo') fischio();
    if (fase === 'fine') finale();
    polvere.forEach(function (p) {
      x.globalAlpha = Math.min(1, p.t) * (p.g === undefined ? .8 : 1); x.fillStyle = p.c;
      if (p.g === undefined) { x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.284); x.fill(); }
      else { x.save(); x.translate(p.x, p.y); x.rotate(p.g); x.scale(1, Math.cos(p.g * 1.7)); x.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); x.restore(); }
    }); x.globalAlpha = 1;
    if (fase === 'fine' && ultima && P.tipo !== 'demo' && -attesa > .7) {
      x.fillStyle = '#b3262b'; x.fillRect(L / 2 - 112, A / 2 + 160, 236, 76); x.fillStyle = '#f2c230'; x.fillRect(L / 2 - 118, A / 2 + 154, 236, 76);
      x.font = '700 38px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1a1206'; x.fillText(P.tipo === 'online' ? 'Lobby' : 'Rivincita', L / 2, A / 2 + 194);
    }
  }

  // ---- comandi
  function punto(e) {
    var a = girato ? (e.clientY - oy) / scala : (e.clientX - ox) / scala, b = girato ? (W - ox - e.clientX) / scala : (e.clientY - oy) / scala;
    return { x: a - BX, y: b - BY };
  }
  tela.addEventListener('pointerdown', function (e) {
    var p = punto(e);
    if (fase === 'fine') { if (Math.abs(p.x - L / 2) < 125 && Math.abs(p.y - A / 2 - 194) < 46 && ultima && P.tipo !== 'demo' && -attesa > .7) { if (P.tipo === 'online') { if (P.suUscita) P.suUscita(); } else avvia(P, 1 - chi); } return; }
    if (fase !== 'mira' || mira || !P.umani[turno]) return;
    var meglio = null, d0 = 62;
    tappi.forEach(function (t) { var d = ip(t.x - p.x, t.y - p.y); if (t.s === turno && d < d0) { d0 = d; meglio = t; } });
    if (!meglio) return;
    mira = { o: meglio, x: p.x, y: p.y, dx: 0, dy: 0, id: e.pointerId };
    try { tela.setPointerCapture(e.pointerId); } catch (_) {}
  });
  tela.addEventListener('pointermove', function (e) { if (mira && e.pointerId === mira.id) { var p = punto(e); mira.dx = p.x - mira.x; mira.dy = p.y - mira.y; } });
  // dal calcio d'inizio (tutti ancora in formazione) non si segna: è fallo e la palla va all'altro
  function lancia(i, vx, vy) {
    battuta = scrivi().split('|')[0] === formazione();
    var o = tiratore = tappi[i]; o.vx = vx; o.vy = vy; fase = 'corsa'; tocco = [null, null];
  }
  function velocita(dx, dy) { var d = ip(dx, dy), v = Math.min(1, d / TIRO_MAX) * V_MAX; return [-dx / d * v, -dy / d * v]; }
  tela.addEventListener('pointerup', function (e) {
    if (!mira || e.pointerId !== mira.id) return;
    var m = mira; mira = null; if (ip(m.dx, m.dy) < 12) return;
    var v = velocita(m.dx, m.dy); tira(tappi.indexOf(m.o), v[0], v[1]);
  });
  tela.addEventListener('pointercancel', function (e) { if (mira && e.pointerId === mira.id) mira = null; });

  function misura() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.5); girato = H > W;
    var a = girato ? H : W, b = girato ? W : H, m = 6;
    scala = Math.min((a - m * 2) / TOTX, (b - m * 2) / TOTY);
    ox = (W - (girato ? TOTY : TOTX) * scala) / 2; oy = (H - (girato ? TOTX : TOTY) * scala) / 2;
    tela.width = W * dpr; tela.height = H * dpr; disegnaTavolo();
  }
  addEventListener('resize', misura);
  SQUADRE[0].concat(SQUADRE[1]).forEach(function (n) { var i = new Image(); i.src = window.SOCCER_FOTO ? SOCCER_FOTO[n] : '../../risorse/img/membri/' + n + '.webp'; foto[n] = i; });

  foto.neko = new Image(); foto.neko.src = window.SOCCER_FOTO ? SOCCER_FOTO.neko : '../../risorse/img/maneki-neko.webp';
  // la faccia del bot, una per livello
  ['facile', 'normale', 'difficile'].forEach(function (l, i) {
    var t = foto['bot-' + l] = document.createElement('canvas'), g = t.getContext('2d'), luce = ['#7dffa0', '#8fe3ff', '#ff5a4d'][i];
    t.width = t.height = 200; g.fillStyle = '#26343a'; g.fillRect(0, 0, 200, 200); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#aebcc2'; g.lineWidth = 7; g.beginPath(); g.moveTo(100, 60); g.lineTo(100, 34); g.stroke(); g.fillStyle = luce; g.beginPath(); g.arc(100, 29, 10, 0, 6.284); g.fill();
    g.fillStyle = '#8b9ba2'; g.fillRect(26, 92, 148, 34); g.fillStyle = '#d5dfe3'; g.beginPath(); g.roundRect(42, 56, 116, 104, 16); g.fill();
    g.fillStyle = '#11191c'; g.beginPath(); g.roundRect(54, 70, 92, 76, 9); g.fill();
    g.strokeStyle = g.fillStyle = luce; g.lineWidth = 8;
    [78, 122].forEach(function (a, k) {
      var d = k ? 1 : -1; g.beginPath();
      if (i === 0) { g.arc(a, 100, 9, 3.3, 6.12); g.stroke(); } else if (i === 1) { g.arc(a, 96, 9, 0, 6.284); g.fill(); }
      else { g.moveTo(a + d * 13, 84); g.lineTo(a - d * 11, 94); g.stroke(); g.beginPath(); g.arc(a, 103, 7, 0, 6.284); g.fill(); }
    });
    g.beginPath(); if (i === 0) g.arc(100, 114, 16, .3, 2.84); else if (i === 1) { g.moveTo(86, 126); g.lineTo(114, 126); } else { g.moveTo(80, 132); [90, 100, 110, 120].forEach(function (a, k) { g.lineTo(a, k % 2 ? 132 : 122); }); } g.stroke();
  });
  function ritratto(su, s, nome) {
    var f = foto[nome], mio = x, storto = girato, r = su.width / 2 - 3;
    function fai() {
      mio = x; storto = girato; x = su.getContext('2d'); girato = false;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, su.width, su.height); x.translate(su.width / 2, su.height / 2);
      if (nome === 'palla') disegnaPalla({ x: 0, y: 0, r: r, rot: [.8, 0, .6, 0, 1, 0, -.6, 0, .8] });
      else { x.scale(r / R, r / R); disegnaTappo({ x: 0, y: 0, r: R, s: s, n: nome, a: 0, ritratto: true }); }
      x = mio; girato = storto;
    }
    if (f && f.complete === false) f.addEventListener('load', fai); fai();
  }
  function termina() {
    fase = 'fine'; attesa = 0; ultima = vinte[chi] >= servono(); atteso = ultima ? null : atteso;
    coriandoli(0, A / 2, 1, chi, 90); coriandoli(L, A / 2, -1, chi, 90);
    if (ultima && P.suFine) P.suFine(chi);
  }
  function avvia(opzioni, inizia) {
    P = opzioni; atteso = null; mira = null; ultima = false; polvere = []; scossa = 0; resto = 0;
    if (P.stato) leggi(P.stato); else { gol = [0, 0]; vinte = [0, 0]; segna(0); segna(1); turno = P.moneta ? (Math.random() < .5 ? 0 : 1) : inizia || 0; schiera(); }
    chi = 1 - turno;
    if (P.attendi) fase = 'attendi'; else if (P.moneta) { fase = 'moneta'; attesa = calmo ? 1.6 : DURATA_MONETA; } else entraMira();
  }

  var prima = 0, resto = 0;
  function giro(ora) {
    var dt = Math.min(.05, (ora - prima) / 1000 || 0); prima = ora; tempo += dt;
    if (fase === 'corsa' || fase === 'gol' || fase === 'fallo') { resto += fase === 'gol' && DURATA_GOL - attesa < .5 && !calmo ? dt * .35 : dt; while (resto >= PASSO) { passo(); resto -= PASSO; } }
    if (fase === 'gol' && (attesa -= dt) <= 0) { if (gol[chi] >= GOL_VITTORIA) { vinte[chi]++; termina(); } else { schiera(); entraMira(); } }
    else if (fase === 'moneta') { if ((attesa -= dt) <= 0) entraMira(); }
    else if (fase === 'fallo') { if ((attesa -= dt) <= 0) { schiera(); entraMira(); } }
    else if (fase === 'fine') {
      attesa -= dt;
      if (!ultima && -attesa > 3.6) { gol = [0, 0]; segna(0); segna(1); schiera(); entraMira(); }
      else if (ultima && P.tipo === 'demo' && -attesa > 4) avvia(P, 1 - chi);
    }
    else if (fase === 'rientro') {
      attesa -= dt; var e = Math.min(1, 1 - attesa / RIENTRO); e = e * e * (3 - 2 * e);
      rientri.forEach(function (q) { q.o.x = q.x + (q.ax - q.x) * e; q.o.y = q.y + (q.ay - q.y) * e; });
      if (attesa <= 0) entraMira();
    }
    scossa = Math.max(0, scossa - dt * 2.4);
    cifre.forEach(function (c) { c.t += dt / .55; });
    [0, 1].forEach(function (s) {
      var n = reti[s]; n.v += (-n.a * 320 - n.v * 9) * dt; n.a = Math.max(-10, Math.min(24, n.a + n.v * dt));
      var acc = fase === 'moneta' ? attesa < DURATA_MONETA - VOLO && turno === s : fase === 'gol' || fase === 'fine' ? chi === s : turno === s; accesa[s] += ((acc ? 1 : 0) - accesa[s]) * Math.min(1, dt * 7);
    });
    polvere = polvere.filter(function (p) { p.t -= dt * 1.8; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .94; p.vy *= .94; if (p.g !== undefined) { p.g += p.vg * dt; p.y += 45 * dt; } return p.t > 0; });
    disegna(); requestAnimationFrame(giro);
  }
  avvia(P, 0); misura(); requestAnimationFrame(giro);
  if (document.fonts && document.fonts.load) document.fonts.load('700 40px Fredoka');
  window.SoccerCampo = {
    L: L, A: A, R: R, RP: RP, V_MAX: V_MAX, TIRO_MAX: TIRO_MAX, INIZIO: formazione() + '|0|0-0|0-0',
    avvia: avvia, simula: simula, tira: tira, riproduci: riproduci, ritratto: ritratto, SQUADRE: SQUADRE, stato: scrivi,
    fase: function () { return fase; }, serie: function () { return P.serie; }, partita: function () { return P; },
    mostraMira: function (i, dx, dy) { if (fase === 'mira') mira = { o: tappi[i], dx: dx, dy: dy, id: 'mostra' }; },
    // partita chiusa senza un tiro: abbandono o tempo scaduto
    chiudi: function (vince) { chi = vince; mira = null; vinte[chi] = servono(); termina(); },
    geometria: function () { return { scala: scala, ox: ox, oy: oy, girato: girato, BX: BX, BY: BY, W: W }; }
  };
})();
