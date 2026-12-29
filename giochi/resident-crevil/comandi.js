/* ════════════════════════════════════════════════════════════════
   LA SCHERMATA DEI COMANDI (Leo, 29/12/2026)
   Compare a ogni nuovo gioco, a linee bianche sopra alla mappa vista dall'alto (la camera si avvicina, LOBBY.vicino). A sinistra la mano col telefono (il contorno è
   ricalcato da modelli/mano-telefono.glb), a destra quello che hai in mano tu: controller, tastiera o dita.
   Le tre versioni ci sono sempre tutte: quale si vede lo decide il body (in-pad, in-tastiera, in-tocco), come nel
   pannello Controlli. Se cambi un tasto in gioco.js (TASTI, leggiPad), cambialo anche qui.
════════════════════════════════════════════════════════════════ */

// una curva morbida che passa per tutti i punti
function curva(p, chiusa = false) {
  const n = p.length, q = i => chiusa ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))], c = v => v.toFixed(1);
  let d = `M${p[0]}`;
  for (let i = 0; i < (chiusa ? n : n - 1); i++) {
    const [a, b, e, f] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    d += `C${c(b[0] + (e[0] - a[0]) / 6)} ${c(b[1] + (e[1] - a[1]) / 6)} ${c(e[0] - (f[0] - b[0]) / 6)} ${c(e[1] - (f[1] - b[1]) / 6)} ${e}`;
  }
  return d + (chiusa ? 'Z' : '');
}
const linea = (d, cl = '') => `<path d="${d}"${cl ? ` class="${cl}"` : ''}/>`;
const testo = (x, y, t, a = 'start') => `<text x="${x}" y="${y + 7}" text-anchor="${a}">${t}</text>`;
const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="4" class="pieno"/>`;
// dal pezzo del disegno alla scritta: un pallino e una linea spezzata
const richiamo = (...p) => punto(...p[0]) + linea('M' + p.join('L'), 'fine');

// un tasto: tondo (A B X Y e i pulsanti sullo schermo), dorsale (LB RB) o di tastiera. x, y = il centro
const TONDO = (x, y, t, r = 21) => `<circle cx="${x}" cy="${y}" r="${r}" class="nero"/><text class="t" x="${x}" y="${y + 1}"${t.length > 2 ? ' style="font-size:15px"' : ''}>${t}</text>`;
const DORSALE = (x, y, t) => linea(`M${x - 30} ${y + 16}V${y - 4}Q${x - 28} ${y - 17} ${x - 14} ${y - 17}H${x + 20}Q${x + 30} ${y - 17} ${x + 30} ${y - 6}V${y + 16}Z`, 'nero') + `<text class="t" x="${x}" y="${y + 1}">${t}</text>`;
const TASTO = (x, y, t, l = 46, h = 46) => `<rect x="${x - l / 2}" y="${y - h / 2}" width="${l}" height="${h}" rx="6" class="nero"/><rect x="${x - l / 2 + 5}" y="${y - h / 2 + 3}" width="${l - 10}" height="${h - 11}" rx="4" class="fine"/><text class="t" x="${x}" y="${y - 2}">${t}</text>`;
// una torcetta che punta in alto a destra
const pila = (x, y) => `M${x - 11} ${y + 7}l4 4l9 -9l-4 -4zM${x - 2} ${y - 2}l1 -5l8 8l-5 1M${x + 5} ${y - 8}l2 -4M${x + 8} ${y - 5}l5 -5M${x + 11} ${y - 2}l4 -2`;
const PILA = (x, y, r = 21) => TONDO(x, y, '', r) + linea(pila(x, y));

/* ── la mano col telefono ── */
const DITA = [
  [[349, 104], [356, 89], [378, 83], [407, 85], [426, 95], [434, 116], [428, 136], [410, 147], [385, 149], [362, 143], [350, 124]],
  [[352, 187], [372, 178], [400, 171], [428, 180], [439, 205], [432, 231], [414, 245], [390, 249], [362, 243], [348, 228], [344, 206]],
  [[333, 314], [348, 304], [372, 292], [396, 272], [420, 268], [441, 290], [443, 322], [425, 346], [395, 360], [365, 366], [341, 354], [330, 333]],
  [[344, 396], [360, 387], [380, 372], [402, 352], [424, 350], [438, 368], [441, 390], [432, 415], [410, 435], [380, 444], [354, 440], [341, 422]],
];
const UNGHIE = [
  [[352, 101], [368, 98], [377, 108], [376, 123], [366, 132], [353, 128]],
  [[348, 196], [364, 193], [374, 204], [373, 221], [363, 230], [349, 225]],
  [[336, 319], [352, 313], [363, 322], [363, 340], [353, 350], [338, 347]],
  [[346, 401], [361, 396], [371, 405], [371, 420], [361, 429], [346, 425]],
];
const PUNTA = [[100, 142], [122, 146], [136, 158], [140, 174], [135, 204], [127, 232], [118, 256]];
function mano() {
  const otto = (x0, y0, x1, y1, s) => `M${x0 + s} ${y0}H${x1 - s}L${x1} ${y0 + s}V${y1 - s}L${x1 - s} ${y1}H${x0 + s}L${x0} ${y1 - s}V${y0 + s}Z`;
  return `<g transform="translate(135 92)">`
    // il polso e la manica
    + linea(curva([[126, 500], [122, 540], [113, 580], [108, 612]])) + linea(curva([[282, 500], [268, 540], [262, 580], [262, 612]]))
    + `<rect x="92" y="606" width="186" height="26" rx="9" class="nero"/>` + linea('M112 608V630M134 608V630M156 608V630M178 608V630M200 608V630M222 608V630M244 608V630M262 608V630', 'fine') + linea('M98 632L88 668M272 632L284 668') + linea('M88 668H284', 'tratto')
    // il pollice, dietro al bordo
    + linea(curva([[126, 404], [104, 376], [80, 342], [61, 292], [53, 238], [53, 192], [61, 160], [77, 146], [100, 142], [122, 146], [136, 158], [140, 174], [135, 204], [127, 232], [118, 256]]))
    + linea(otto(118, 11, 373, 522, 22), 'nero') + linea(otto(127, 20, 364, 513, 17), 'fine')
    // il pezzo di pollice che passa sopra al bordo, con l'unghia
    + `<path d="${curva(PUNTA)}L112 256L112 145Z" fill="#050607" stroke="none"/>` + linea(curva(PUNTA))
    + linea(curva([[96, 153], [113, 151], [126, 159], [130, 175], [122, 190], [106, 191], [95, 179], [92, 164]], true), 'fine') + linea(curva([[66, 224], [80, 230], [97, 229]]), 'fine')
    // altoparlante, sensori, tasti
    + '<rect x="215" y="47" width="60" height="13" rx="6.5"/><circle cx="187" cy="53" r="6"/><circle cx="304" cy="53" r="7"/><rect x="225" y="463" width="40" height="36" rx="7"/><rect x="160" y="479" width="34" height="10" rx="5"/><rect x="297" y="479" width="34" height="10" rx="5"/>'
    // lo schermo: la mappa
    + '<rect x="142" y="91" width="206" height="358" rx="3"/>'
    + `<g clip-path="url(#c-schermo)">`
    + [[[120, 170], [175, 150], [220, 175], [275, 140], [370, 160]], [[120, 205], [180, 188], [222, 214], [285, 178], [370, 196]], [[120, 246], [178, 232], [226, 262], [292, 224], [370, 238]], [[120, 380], [170, 352], [228, 372], [280, 344], [370, 372]], [[120, 418], [172, 392], [230, 412], [284, 384], [370, 408]]].map(c => linea(curva(c), 'fine')).join('')
    + linea(curva([[196, 108], [206, 116], [224, 112], [230, 124], [214, 134], [198, 128]], true), 'fine')
    + linea(curva([[168, 460], [186, 410], [230, 372], [244, 306], [214, 250], [236, 190], [300, 152], [318, 80]]), 'tratto')
    + linea('M244 306L214 252A62 62 0 0 1 274 252Z', 'fine') + '<circle cx="244" cy="306" r="8" class="pieno"/><circle cx="244" cy="306" r="15"/>'
    + '<g transform="rotate(-8 176 292)"><rect x="164" y="277" width="24" height="30" class="nero"/><rect x="167" y="280" width="18" height="18" class="fine"/></g></g>'
    // le dita sopra al bordo
    + DITA.map(d => linea(curva(d, true), 'nero')).join('') + UNGHIE.map(u => linea(curva(u, true), 'fine')).join('')
    // il fascio della torcia, dal retro
    + linea('M222 2L176 -78M268 2L314 -78') + linea('M233 -2L212 -80M245 -2V-82M257 -2L278 -80', 'tratto')
    + '</g>';
}
function tavolaTelefono() {
  // [classe, torcia, mappa, zoom, 5G]
  const modi = [
    ['per-pad', DORSALE(38, 62, 'LB'), TONDO(38, 214, 'Y'), DORSALE(626, 150, 'RB'), TONDO(38, 560, 'X')],
    ['per-tastiera', TASTO(38, 62, 'F'), TASTO(38, 214, 'M'), TASTO(626, 150, 'Z'), TASTO(38, 560, 'R')],
    ['per-tocco', PILA(38, 62), TONDO(38, 214, 'GPS'), linea('M618 164v-22a6 6 0 0 1 12 0v14l14 4q5 2 4 8l-3 14h-20l-12-16q0-6 5-2M612 136a13 13 0 0 1 24 0'), TONDO(38, 560, '5G')],
  ];
  return `<svg viewBox="0 0 740 770" aria-hidden="true"><defs><clipPath id="c-schermo"><rect x="143" y="92" width="204" height="356"/></clipPath></defs>${mano()}`
    + richiamo([345, 44], [310, 62], [166, 62]) + richiamo([300, 214], [152, 214]) + richiamo([441, 222], [520, 150], [586, 150]) + richiamo([300, 470], [220, 560], [196, 560])
    + '<circle cx="441" cy="222" r="26" class="tratto"/>'
    + testo(74, 62, 'torcia') + testo(74, 214, 'mappa') + testo(664, 150, 'zoom') + testo(74, 548, '5G,') + testo(74, 572, 'da fermo')
    + modi.map(([c, ...t]) => `<g class="${c}">${t.join('')}</g>`).join('') + '</svg>';
}

/* ── quello che hai in mano tu ── */
function controller() {
  const stelo = (x, y) => `<circle cx="${x}" cy="${y}" r="35" class="nero"/><circle cx="${x}" cy="${y}" r="23"/><circle cx="${x}" cy="${y}" r="15" class="fine"/>`;
  return linea('M250 212C252 176 292 168 304 202', 'nero') + linea('M536 202C548 168 588 176 590 212', 'nero')   // LT e RT
    + linea('M226 250C236 214 280 200 330 214L324 236Z', 'nero') + linea('M510 214C560 200 604 214 614 250L516 236Z', 'nero')   // LB e RB
    + linea('M326 232C300 212 248 214 226 250C190 312 160 412 168 468C176 516 224 514 256 478C280 446 304 430 340 430H500C536 430 560 446 584 478C616 514 664 516 672 468C680 412 650 312 614 250C592 214 540 212 514 232Q420 244 326 232Z', 'velo')
    + linea('M182 440C196 404 206 360 214 318M658 440C644 404 634 360 626 318', 'fine')
    + stelo(286, 302) + stelo(484, 384) + '<circle cx="420" cy="272" r="17"/><circle cx="420" cy="272" r="11" class="fine"/><rect x="372" y="298" width="22" height="12" rx="6"/><rect x="446" y="298" width="22" height="12" rx="6"/>'
    + '<circle cx="356" cy="384" r="34" class="fine"/>' + linea('M347 358h18v17h17v18h-17v17h-18v-17h-17v-18h17z')
    + TONDO(554, 266, 'Y', 17) + TONDO(554, 338, 'A', 17) + TONDO(518, 302, 'X', 17) + TONDO(590, 302, 'B', 17)
    + `<text class="t" x="284" y="226" style="font-size:14px">LB</text><text class="t" x="556" y="226" style="font-size:14px">RB</text>`
    + richiamo([276, 184], [240, 130], [176, 130]) + testo(164, 118, 'LT', 'end') + testo(164, 142, 'corri', 'end')
    + richiamo([262, 302], [176, 302]) + testo(164, 302, 'cammina', 'end')
    + richiamo([484, 407], [484, 580], [670, 580]) + testo(682, 580, 'guarda')
    + richiamo([457, 298], [457, 70], [670, 70]) + testo(682, 70, 'pausa')
    + richiamo([518, 285], [518, 140], [670, 140]) + testo(682, 140, 'prendi')
    + richiamo([607, 302], [670, 302]) + testo(682, 302, 'abbassati')
    + richiamo([571, 338], [670, 380]) + testo(682, 380, 'salta');
}
function tastiera() {
  const freccia = (x, y, r) => `<path d="M0 0V-26M-8 -17L0 -27L8 -17" transform="translate(${x} ${y}) rotate(${r})"/>`;
  return TASTO(230, 130, 'W', 62, 62) + TASTO(162, 198, 'A', 62, 62) + TASTO(230, 198, 'S', 62, 62) + TASTO(298, 198, 'D', 62, 62) + testo(230, 262, 'cammina', 'middle')
    + '<rect x="560" y="92" width="92" height="144" rx="44" class="nero"/><path d="M560 154H652M606 92V154"/><rect x="599" y="112" width="14" height="28" rx="7" class="nero"/>' + linea('M606 92C606 66 640 70 640 44', 'fine')
    + freccia(606, 84, 0).replace('M0 0V', 'M0 -4V').replace('translate(606 84)', 'translate(540 164) rotate(-90)') + freccia(672, 164, 90) + testo(606, 262, 'guarda', 'middle')
    + TASTO(180, 380, 'Shift', 112, 56) + testo(256, 380, 'corri')
    + TASTO(208, 470, 'Spazio', 168, 56) + testo(312, 470, 'salta')
    + TASTO(530, 380, 'E', 56, 56) + testo(578, 380, 'prendi')
    + TASTO(530, 470, 'C', 56, 56) + testo(578, 470, 'abbassati')
    + TASTO(530, 560, 'Esc', 56, 56) + testo(578, 560, 'pausa');
}
function dita() {
  const freccia = (x, y, r) => `<path d="M0 -40V-62M-7 -54L0 -63L7 -54" transform="translate(${x} ${y}) rotate(${r})"/>`, croce = (x, y) => [0, 90, 180, 270].map(r => freccia(x, y, r)).join('');
  return '<rect x="50" y="190" width="740" height="372" rx="40" class="velo"/><rect x="92" y="206" width="656" height="340" rx="10" class="fine"/><rect x="66" y="346" width="10" height="60" rx="5" class="fine"/>'
    + linea('M390 206V546', 'tratto')
    + '<circle cx="224" cy="380" r="34"/><circle cx="224" cy="380" r="15" class="pieno"/>' + croce(224, 380) + testo(224, 490, 'cammina', 'middle')
    + '<circle cx="520" cy="290" r="13" class="pieno"/>' + croce(520, 290).replaceAll('-40V-62M-7 -54L0 -63L7 -54', '-24V-46M-7 -38L0 -47L7 -38') + testo(604, 290, 'guarda')
    + TONDO(694, 482, 'CORRI', 42) + PILA(612, 500, 29) + TONDO(612, 436, 'SALTA', 29) + TONDO(546, 436, 'GIÙ', 29) + TONDO(546, 500, 'GPS', 29);
}
const tavolaMani = () => `<svg viewBox="0 0 840 640" aria-hidden="true"><g class="per-pad">${controller()}</g><g class="per-tastiera">${tastiera()}</g><g class="per-tocco">${dita()}</g></svg>`;

/* via() = si parte, indietro() = si torna al menu */
export function creaComandi({ via, indietro }) {
  const S = document.getElementById('comandi'), C = { aperta: false };
  S.innerHTML = `<div class="tavole">${tavolaTelefono()}${tavolaMani()}</div><button id="comandi-via" class="voce" type="button">Inizia</button>`;
  C.apri = () => { C.aperta = true; };
  const parti = () => { if (C.aperta) { C.aperta = false; via(); } };
  C.chiudi = () => { if (C.aperta) { C.aperta = false; indietro(); } };
  S.addEventListener('click', parti);   // un tocco dove vuoi
  addEventListener('keydown', e => {
    if (!C.aperta) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); C.chiudi(); return; }
    if (e.repeat || !['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(e.code)) return;
    e.preventDefault(); e.stopImmediatePropagation(); parti();
  }, true);
  return C;
}
