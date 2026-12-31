/* ════════════════════════════════════════════════════════════════
   AVATAR: il personaggino di ogni account, fatto a pezzi.
   Script classico, senza dipendenze. Disegna in SVG; gli oggetti dei giochi sono le immagini vere dei giochi.

   API (window.GoGoAvatar):
     CATEGORIE            → [{ id, nome, vuoto?, colore? }]  nell'ordine dell'editor
     PEZZI                → { idPezzo: { cat, nome, rar, prezzo, da? } }   (id = 'cat.nome', da non cambiare mai: finisce nel database)
     RARITA               → { serie, comune, raro, epico, leggendario, mitico }: { nome, prezzo }
     COLORI               → { pelle, capelli, occhi, vestito, sfondo }: liste di colori, gratis
     base()               → un avatar nuovo { pelle, colcap, colocc, colvest, colsfo, viso, capelli, ... }
     diSerie(nome)        → l'avatar di chi non se l'è ancora fatto: solo pezzi gratis, sempre lo stesso per quel nome
     pulisci(av)          → lo stesso avatar con solo pezzi e colori che esistono (sempre, su quello che arriva dal database)
     caso(pezzi?)         → un avatar a caso, usando solo gli id passati (o tutti)
     svg(av, opzioni)     → stringa <svg>. opzioni: { ritaglio: 'intero' | 'busto' | 'faccia', fermo: true, sfondo: false }
     valore(av)           → quanto valgono i pezzi addosso
     GATTI, gatto(id, fermo) → le skin del gatto della home { id: { nome, prezzo } } e il loro disegno
     radice               → percorso della radice del sito, per le immagini
   Per aggiungere un pezzo: una riga P('cat.nome', 'Nome', 'rarità', disegno, 'gioco da cui viene').
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GoGoAvatar) return;
  var me = document.currentScript;
  var X = { radice: me && /risorse\/js\//.test(me.src) ? new URL('../../', me.src).href : '' };
  var K = '#1a1408', n = 0;                                    // inchiostro dei contorni; contatore per gli id interni
  var RARITA = {
    serie:       { nome: 'Di serie',    prezzo: 0 },
    comune:      { nome: 'Comune',      prezzo: 1000 },
    raro:        { nome: 'Raro',        prezzo: 10000 },
    epico:       { nome: 'Epico',       prezzo: 100000 },
    leggendario: { nome: 'Leggendario', prezzo: 1000000 },
    mitico:      { nome: 'Mitico',      prezzo: 10000000 }
  };
  var COLORI = {
    pelle:   ['#fbdcc4', '#f3c6a0', '#e5ab7e', '#c98a5b', '#9c6238', '#6b3f22', '#a8c98a', '#b9a7dd'],
    capelli: ['#17130f', '#3b2416', '#6b4122', '#a5682f', '#dcae55', '#c5482b', '#b9b4aa', '#f1ece0', '#e06a9a', '#3d78c9', '#3f9a62', '#7a4bb5'],
    occhi:   ['#3a2414', '#7a4c22', '#3f7d4a', '#3a78b8', '#7b8790', '#b5402c'],
    vestito: ['#d2452f', '#e4b33c', '#2f6f9f', '#3f8a58', '#5b3f8c', '#e58ab0', '#f2ead6', '#2a2a30'],
    sfondo:  ['#e4b33c', '#d2452f', '#3f7f9c', '#5d8f55', '#7d5aa6', '#e59ab6', '#cfc4a8', '#2c261c']
  };
  var CATEGORIE = [
    { id: 'viso', nome: 'Viso', colore: ['pelle', 'pelle'] },
    { id: 'capelli', nome: 'Capelli', vuoto: 'Pelato', colore: ['colcap', 'capelli'] },
    { id: 'sopr', nome: 'Sopracciglia', vuoto: 'Senza', colore: ['colcap', 'capelli'] },
    { id: 'occhi', nome: 'Occhi', colore: ['colocc', 'occhi'] },
    { id: 'naso', nome: 'Naso', vuoto: 'Senza' },
    { id: 'bocca', nome: 'Bocca' },
    { id: 'barba', nome: 'Barba', vuoto: 'Rasato', colore: ['colcap', 'capelli'] },
    { id: 'vestito', nome: 'Vestiti', colore: ['colvest', 'vestito'] },
    { id: 'testa', nome: 'In testa', vuoto: 'Niente' },
    { id: 'occhiali', nome: 'Occhiali', vuoto: 'Niente' },
    { id: 'mano', nome: 'In mano', vuoto: 'Niente' },
    { id: 'spalla', nome: 'Compagnia', vuoto: 'Da solo' },
    { id: 'effetto', nome: 'Effetti', vuoto: 'Niente' },
    { id: 'sfondo', nome: 'Sfondo', vuoto: 'Tinta unita', colore: ['colsfo', 'sfondo'] }
  ];
  var PEZZI = {};
  function P(id, nome, rar, f, da) { PEZZI[id] = { cat: id.split('.')[0], nome: nome, rar: rar, prezzo: RARITA[rar].prezzo, da: da || '', f: f }; }

  /* ── attrezzi ── */
  // le forme piene col contorno da 3 prendono da sole l'ombra in basso a destra
  function volume(forma, col, q) { var i = 'vo' + (++n); return '<clipPath id="' + i + '">' + forma + '</clipPath><g clip-path="url(#' + i + ')"><g fill="' + scuro(col, q || .24) + '">' + forma + '</g><g fill="' + col + '" transform="translate(-4 -3.5)">' + forma + '</g></g>'; }
  function p(d, fill, sw, extra) { if ((sw == null || sw === 3) && !extra && /^#/.test(fill || '')) return volume('<path d="' + d + '"/>', fill) + '<path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="3"/>'; return '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + K + '" stroke-width="' + (sw == null ? 3 : sw) + '" ' + (extra || '') + '/>'; }
  function liscio(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function tratto(d, col, sw) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>'; }
  function c(x, y, r, fill, sw) { if (sw === 3 && r >= 9 && /^#/.test(fill) && fill !== '#fff') return volume('<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>', fill) + '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + K + '" stroke-width="3"/>'; return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (sw ? ' stroke="' + K + '" stroke-width="' + sw + '"' : '') + '/>'; }
  function e(x, y, rx, ry, fill, sw) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (sw ? ' stroke="' + K + '" stroke-width="' + sw + '"' : '') + '/>'; }
  function img(f, x, y, w, h, giro) { return '<image href="' + X.radice + f + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (giro ? ' transform="' + giro + '"' : '') + '/>'; }
  // più forme unite in una sagoma sola: prima tutte col contorno, poi tutte senza
  function unite(forme, col) { return '<g fill="' + col + '"><g stroke="' + K + '" stroke-width="6">' + forme + '</g></g>' + volume(forme, col); }
  function palle(l) { return l.map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '"/>'; }).join(''); }
  function due(s) { return '<g transform="translate(140 110)">' + s + '</g><g transform="translate(100 110) scale(-1 1)">' + s + '</g>'; }   // lo stesso disegno sui due occhi
  function mescola(col, con, q) {
    if (/^#...$/.test(col)) col = '#' + col[1] + col[1] + col[2] + col[2] + col[3] + col[3];
    if (!/^#/.test(col)) return con === '#1a0c08' ? '#9a6512' : '#fff1b8';   // l'oro è un gradiente
    var a = parseInt(col.slice(1), 16), b = parseInt(con.slice(1), 16), r = 0;
    for (var s = 16; s >= 0; s -= 8) r = r * 256 + Math.round((a >> s & 255) * (1 - q) + (b >> s & 255) * q);
    return '#' + ('00000' + r.toString(16)).slice(-6);
  }
  function scuro(col, q) { return mescola(col, '#1a0c08', q || .22); }
  function chiaro(col, q) { return mescola(col, '#fff6e0', q || .3); }

  /* ── viso: sopra è uguale per tutti (ci si appoggiano i capelli), cambia la mandibola ── */
  function viso(w, h, esp) {
    var d = 'M68 104 C68 34 172 34 172 104', i, N = 14;
    for (i = 1; i < N; i++) {
      var t = Math.PI * i / N, co = Math.cos(t), si = Math.sin(t), r = 2 / esp;
      var x = 120 + (52 * (1 - i * (N - i) / 49) + w * (i * (N - i) / 49)) * Math.sign(co) * Math.pow(Math.abs(co), r), y = 104 + h * Math.pow(si, r);
      d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d + ' Z';
  }
  [['tondo', 'Tondo', 52, 52, 2], ['uovo', 'A uovo', 48, 58, 1.75], ['quadro', 'Mascella', 52, 52, 3.1], ['punta', 'A punta', 45, 60, 1.45], ['pera', 'Guanciotte', 60, 50, 2.5], ['lungo', 'Lungo', 47, 66, 2.3]]
    .forEach(function (v, i) { P('viso.' + v[0], v[1], i < 3 ? 'serie' : 'comune', function () { return viso(v[2], v[3], v[4]); }); });

  /* ── capelli: { r: dietro la testa, d: davanti } ── */
  function calotta(att, col) { return p('M65 112 C48 20 192 20 175 112 ' + att + ' Z', col) + tratto('M81 71 Q95 55 115 51 M125 50 L130 50.3', chiaro(col, .3), 5) + tratto('M165 66 Q172 80 172 96', scuro(col, .45), 2); }
  function H(id, nome, rar, f, da) { P('capelli.' + id, nome, rar, f, da); }
  H('corti', 'Corti', 'serie', function (k) { return { d: calotta('Q170 86 160 80 Q120 68 80 80 Q70 86 65 112', k) }; });
  H('riga', 'Riga di lato', 'serie', function (k) { return { d: calotta('Q172 90 160 84 Q112 86 94 64 Q86 82 74 88 Q68 94 65 112', k) + tratto('M94 64 Q98 50 108 44', scuro(k, .5), 2.5) }; });
  H('caschetto', 'Caschetto', 'serie', function (k) { return { r: p('M62 100 C46 20 194 20 178 100 L182 156 Q120 170 58 156 Z', scuro(k)), d: calotta('L166 98 Q120 88 74 98 L65 112', k) }; });
  H('lunghi', 'Lunghi', 'serie', function (k) { return { r: p('M62 100 C46 20 194 20 178 100 L186 206 Q120 218 54 206 Z', scuro(k)), d: calotta('Q168 82 120 62 Q72 82 65 112', k) }; });
  H('rasati', 'Rasati', 'comune', function (k) { return { d: '<g opacity=".45">' + liscio('M69 100 C62 36 178 36 171 100 Q164 80 154 76 Q120 66 86 76 Q76 80 69 100 Z', k) + '</g>' }; });
  H('frangia', 'Frangetta', 'comune', function (k) { return { d: calotta('L168 90 L156 94 L146 89 L132 95 L120 89 L106 95 L94 89 L82 94 L72 90 L65 112', k) }; });
  H('scodella', 'Scodella', 'comune', function (k) { return { d: p('M58 100 C44 14 196 14 182 100 Q120 82 58 100 Z', k) + tratto('M82 48 Q100 36 122 36', chiaro(k, .35), 4) }; });
  H('ciuffo', 'Ciuffo alto', 'comune', function (k) { return { d: calotta('Q170 90 162 82 Q120 76 78 82 Q70 90 65 112', k) + p('M76 78 C52 40 88 10 132 20 C176 14 186 54 164 76 C150 58 118 58 76 78 Z', k) + tratto('M88 62 Q104 34 142 36', chiaro(k, .3), 4) }; });
  H('emo', 'Ciuffo triste', 'comune', function (k) { return { d: calotta('Q172 88 162 76 Q140 60 116 58 L108 118 Q90 130 72 118 L65 112', k) + tratto('M108 66 Q100 92 88 112', scuro(k, .4), 2.5) }; });
  H('coda', 'Coda', 'comune', function (k) { return { r: p('M150 40 C200 10 222 60 204 128 C198 140 190 128 188 112 C188 80 176 62 150 62 Z', k), d: calotta('Q168 80 120 66 Q72 80 65 112', k) + c(162, 46, 7, '#d2452f', 3) }; });
  H('codini', 'Codini', 'comune', function (k) { var s = 'M62 74 C28 58 14 100 28 146 C44 140 58 116 64 92 Z'; return { r: p(s, k) + '<g transform="translate(240 0) scale(-1 1)">' + p(s, k) + '</g>', d: calotta('L166 94 Q144 84 120 62 Q96 84 74 94 L65 112', k) + c(62, 80, 6, '#d2452f', 3) + c(178, 80, 6, '#d2452f', 3) }; });
  H('cipolla', 'Cipolla', 'comune', function (k) { return { r: c(120, 24, 21, k, 3) + tratto('M110 18 Q120 10 130 20', scuro(k, .4), 2.5), d: calotta('Q168 78 120 66 Q72 78 65 112', k) }; });
  H('fraticello', 'Quel che resta', 'comune', function (k) { var s = palle([[66, 98, 11], [64, 112, 10], [70, 84, 9]]), t = palle([[174, 98, 11], [176, 112, 10], [170, 84, 9]]); return { r: unite(s, k) + unite(t, k), d: tratto('M112 50 Q104 34 118 30 M122 50 Q126 34 138 36', k, 3) }; });
  H('mullet', 'Mullet', 'comune', function (k) { return { r: p('M66 100 L60 176 L76 168 L88 182 L104 170 L120 184 L136 170 L152 182 L164 168 L180 176 L174 100 Z', scuro(k)), d: calotta('Q172 82 156 74 L146 82 L132 72 L120 82 L106 72 L94 82 L84 74 Q68 82 65 112', k) }; });
  H('cresta', 'Cresta', 'raro', function (k) { return { r: '', d: '<g opacity=".35">' + liscio('M69 100 C62 36 178 36 171 100 Q164 80 154 76 Q120 66 86 76 Q76 80 69 100 Z', k) + '</g>' + p('M104 74 L92 34 L106 40 L104 8 L120 28 L134 4 L136 38 L150 32 L136 74 Q120 66 104 74 Z', k) }; });
  H('punte', 'Punte da cartone', 'raro', function (k) { return { r: p('M66 116 L34 108 L52 88 L22 66 L52 60 L34 28 L70 40 L74 4 L104 30 L128 -4 L142 30 L178 8 L172 42 L210 32 L190 62 L220 74 L188 90 L204 112 L174 116 Z', k), d: p('M66 104 C62 60 90 46 120 46 C150 46 178 60 174 104 L160 82 L148 100 L134 78 L118 102 L104 78 L90 98 L80 82 Z', k, 3) + liscio('M72 78 C80 52 100 48 120 48 C144 48 160 54 168 78 L160 76 L134 70 L104 70 L80 76 Z', k) }; });
  H('dread', 'Dread', 'raro', function (k) { var s = '', x; for (x = 0; x < 9; x++) s += '<path d="M' + (66 + x * 13.5) + ' 70 Q' + (56 + x * 16) + ' 130 ' + (56 + x * 16) + ' ' + (186 + (x % 3) * 9) + '" fill="none" stroke="K" stroke-width="W" stroke-linecap="round"/>'; return { r: s.replace(/"K"/g, '"' + K + '"').replace(/"W"/g, '"17"') + s.replace(/"K"/g, '"' + scuro(k) + '"').replace(/"W"/g, '"11"'), d: calotta('Q168 82 156 80 L150 92 L142 78 L128 86 L120 74 L108 86 L98 78 L90 92 L84 80 Q70 86 65 112', k) }; });
  H('trecce', 'Trecce', 'raro', function (k) { var l = [], r = [], i; for (i = 0; i < 6; i++) { l.push([62 - i * 2, 122 + i * 17, 12 - i * .7]); r.push([178 + i * 2, 122 + i * 17, 12 - i * .7]); } function uno(q) { return q.map(function (z) { return c(z[0], z[1], z[2], k, 3); }).join(''); } return { d: calotta('Q168 82 120 62 Q72 82 65 112', k) + tratto('M120 34 L120 62', scuro(k, .5), 2.5) + uno(l) + uno(r) + c(50, 218, 6, '#e4b33c', 3) + c(190, 218, 6, '#e4b33c', 3) }; });
  H('afro', 'Afro', 'raro', function (k) { var l = [], i; for (i = 0; i < 15; i++) { var a = Math.PI * (1.12 - i * .0888 * 1) ; a = Math.PI * (-0.12 + i * 1.24 / 14); l.push([120 - Math.cos(a) * 66, 82 - Math.sin(a) * 58, 20]); } return { r: unite(palle(l) + '<ellipse cx="120" cy="78" rx="70" ry="62"/>', k), d: liscio('M70 100 C66 52 94 48 120 48 C146 48 174 52 170 100 Q164 78 120 74 Q76 78 70 100 Z', k) }; });
  var ricciMarf = [[70, 88, 15], [66, 72, 15], [74, 54, 17], [92, 40, 18], [114, 34, 18], [136, 36, 18], [156, 46, 17], [170, 62, 16], [174, 82, 14], [90, 66, 15], [110, 64, 14], [130, 66, 14], [150, 70, 14], [100, 78, 9], [140, 82, 9]];
  H('marf', 'Ricci di Marf', 'raro', function (k) { return { d: unite(palle(ricciMarf), k) + tratto('M80 58 q8 -10 16 0 M106 46 q8 -10 16 0 M136 50 q8 -10 16 0 M94 70 q7 8 14 0 M144 68 q7 8 13 0', chiaro(k, .35), 2.6) }; }, 'Corri Marf!');
  H('madelucata', 'Chioma MaDeLucata', 'epico', function (k) { var l = [], i; for (i = 0; i < 9; i++) { l.push([54 - (i % 2) * 8, 74 + i * 14, 17]); l.push([186 + (i % 2) * 8, 74 + i * 14, 17]); } return { r: unite(palle(l) + '<path d="M60 90 C50 10 190 10 180 90 L186 178 L54 178 Z"/>', scuro(k, .12)), d: calotta('Q178 104 166 96 Q142 88 128 60 Q118 92 78 98 Q70 104 65 112', k) + tratto('M124 40 Q112 66 86 84 M134 42 Q146 70 164 82', chiaro(k, .3), 3) }; }, 'Corri Marf!');
  H('fiamme', 'Testa calda', 'epico', function () { return { r: '<g class="av-fiamma">' + p('M62 112 C36 84 56 62 50 34 C70 44 72 36 78 10 C94 22 98 24 108 -4 C124 12 130 14 146 0 C146 22 158 24 172 16 C166 40 194 54 178 112 Z', '#d2452f') + liscio('M74 104 C56 80 72 62 68 48 C84 54 86 40 92 28 C102 38 110 32 114 18 C126 32 134 34 144 22 C146 40 154 42 162 38 C160 58 178 74 166 104 Z', '#f08a2c') + '</g>', d: '<g class="av-fiamma b">' + liscio('M70 100 C64 72 82 66 82 50 C94 62 102 52 108 40 C116 54 128 54 136 42 C140 58 152 58 156 54 C156 70 176 78 170 100 Q160 80 146 84 Q134 70 120 80 Q104 68 94 84 Q78 80 70 100 Z', '#f6d77a') + '</g>' }; });
  H('oro', 'Colata d\'oro', 'leggendario', function () { return { d: p('M65 112 C48 20 192 20 175 112 Q174 122 168 114 Q168 92 158 90 Q152 94 152 106 Q148 114 143 104 Q143 86 132 82 Q124 82 123 92 Q119 100 115 91 Q114 78 104 80 Q96 84 96 100 Q91 110 87 99 Q86 88 78 90 Q72 98 72 114 Q66 122 65 112 Z', '@ORO') + tratto('M82 62 Q96 40 124 38', '#fff6cf', 6) + '<g class="av-luce">' + liscio('M150 52 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 Z', '#fffbe6') + '</g>' }; });

  /* ── sopracciglia (disegnate sull'occhio destro, specchiate a sinistra) ── */
  [['dritte', 'Dritte', 'M-11 -21 L11 -21', 5, 'serie'], ['arco', 'Ad arco', 'M-11 -18 Q0 -29 12 -19', 4.5, 'serie'], ['fini', 'Fini', 'M-10 -20 Q0 -26 11 -20', 2.5, 'serie'],
    ['folte', 'Folte', 'M-12 -20 Q0 -25 13 -19', 9, 'comune'], ['toste', 'Incazzate', 'M-12 -15 L12 -25', 6, 'comune'], ['tristi', 'Afflitte', 'M-11 -26 L12 -17', 5, 'comune'],
    ['corte', 'Puntini', 'M-3 -22 L3 -23', 7, 'comune'], ['onda', 'Onda', 'M-12 -20 Q-5 -28 0 -21 T12 -22', 4, 'comune'], ['alte', 'Sbalordite', 'M-11 -30 Q0 -40 12 -31', 5, 'comune']]
    .forEach(function (s) { P('sopr.' + s[0], s[1], s[4], function (k) { return due(tratto(s[2], k === '#f1ece0' ? '#cfc7b4' : k, s[3])); }); });
  P('sopr.taglio', 'Col taglio', 'raro', function (k, a) { return due(tratto('M-12 -20 Q0 -26 13 -20', k, 6) + tratto('M5 -30 L8 -15', a.pelle, 3)); });
  P('sopr.mono', 'Una sola', 'raro', function (k) { return tratto('M86 91 Q104 84 120 91 Q136 84 154 91', k, 9); });
  P('sopr.scettica', 'Scettica', 'raro', function (k) { return tratto('M128 82 Q142 70 154 80', k, 6) + tratto('M88 94 L112 92', k, 6); });
  P('sopr.fulmini', 'Fulmini', 'epico', function () { return due(p('M-13 -19 L2 -30 L2 -24 L15 -28 L1 -15 L0 -21 Z', '#f6d77a', 2.5)); });

  /* ── occhi ── */
  function O(id, nome, rar, f, da) { P('occhi.' + id, nome, rar, function (k, a) { return due(f(k, a)); }, da); }
  function lucido(x, y, r) { return c(x, y, r, '#fff'); }
  O('puntini', 'Puntini', 'serie', function () { return e(0, 0, 5, 7, K) + lucido(1.6, -2.6, 1.7); });
  O('tondi', 'Tondi', 'serie', function (k) { return e(0, 0, 10, 11, '#fff', 3) + c(0, 1, 6, k) + c(0, 1, 3, K) + lucido(2, -2, 2); });
  O('mandorla', 'A mandorla', 'serie', function (k) { return p('M-12 2 Q0 -12 13 -3 Q4 10 -12 2 Z', '#fff') + c(0, -1, 5, k) + c(0, -1, 2.5, K) + lucido(2, -3, 1.5); });
  O('felici', 'Felici', 'serie', function () { return tratto('M-10 4 Q0 -11 10 4', K, 4.5); });
  O('chiusi', 'Chiusi', 'comune', function () { return tratto('M-10 -1 Q0 8 10 -1', K, 4); });
  O('sonno', 'Assonnati', 'comune', function (k, a) { return e(0, 0, 10, 10, '#fff', 3) + c(0, 3, 5.5, k) + c(0, 3, 2.7, K) + p('M-11 0 C-11 -14 11 -14 11 0 Z', scuro(a.pelle, .1)); });
  O('sospetto', 'Sospettosi', 'comune', function (k, a) { return p('M-12 -4 L12 -4 Q10 9 0 9 Q-10 9 -12 -4 Z', '#fff') + '<path d="M-1 -3 a5 5 0 0 0 10 0 Z" fill="' + K + '"/>' + tratto('M-13 -4 L13 -4', K, 4.5); });
  O('grandi', 'Occhioni', 'comune', function (k) { return e(0, 0, 13, 15, '#fff', 3) + e(0, 2, 9, 11, k) + e(0, 3, 5, 7, K) + lucido(3, -4, 3.6) + lucido(-3.5, 6, 1.8); });
  O('ciglia', 'Ciglia', 'comune', function (k) { return p('M-11 2 Q0 -14 12 -2 Q4 11 -11 2 Z', '#fff') + c(0, 0, 5.5, k) + c(0, 0, 2.7, K) + lucido(2, -2, 1.6) + tratto('M-11 1 Q0 -14 12 -3 M10 -6 L17 -12 M12 -3 L19 -5 M6 -9 L10 -16', K, 3.4); });
  O('furbi', 'Furbi', 'comune', function (k) { return p('M-12 -6 L13 -10 Q12 7 0 7 Q-11 6 -12 -6 Z', '#fff') + c(1, -2, 5, k) + c(1, -2, 2.5, K) + tratto('M-13 -5 L14 -10', K, 4.5); });
  O('occhiaie', 'Notte in bianco', 'comune', function (k) { return liscio('M-12 6 Q0 24 13 6 Z', '#7a4f7a', 'opacity=".45"') + e(0, 0, 10, 10, '#fff', 3) + c(0, 1, 5, k) + c(0, 1, 2.5, K) + tratto('M-9 13 Q0 19 9 13', K, 1.8); });
  O('manga', 'Manga', 'raro', function (k) { return liscio('M-11 -8 Q0 -19 12 -8 L10 10 Q0 17 -9 10 Z', '#fff') + liscio('M-8 -8 Q0 -14 8 -8 L7 9 Q0 15 -7 9 Z', k) + liscio('M-8 -8 Q0 -14 8 -8 L7 0 L-7 0 Z', scuro(k, .6)) + lucido(-3, -6, 3.4) + lucido(3, 6, 2) + tratto('M-12 -7 Q0 -20 13 -8 L15 -3', K, 4.5) + tratto('M-7 13 Q0 17 7 13', K, 2.4); });
  O('rossi', 'Rossi rossi', 'raro', function (k, a) { return p('M-12 0 Q0 -9 12 0 Q0 10 -12 0 Z', '#f2a59a') + tratto('M-10 1 L-5 0 M10 1 L5 2', '#c9302a', 1.4) + c(0, 1, 4.4, k) + c(0, 1, 2.2, K) + p('M-13 0 C-9 -13 9 -13 13 0 Q0 -7 -13 0 Z', scuro(a.pelle, .15), 2.6); });
  O('morti', 'KO', 'raro', function () { return tratto('M-8 -8 L8 8 M8 -8 L-8 8', K, 5); });
  O('cuori', 'Cuori', 'raro', function () { return p('M0 11 C-20 -3 -11 -16 0 -6 C11 -16 20 -3 0 11 Z', '#d2452f') + lucido(5, -5, 2); });
  O('spirale', 'Ipnotizzati', 'raro', function () { return c(0, 0, 13, '#fff', 3) + '<g class="av-gira">' + tratto('M0 0 C3 -4 7 0 4 4 C0 9 -8 6 -7 -1 C-6 -9 4 -11 9 -5', K, 2.8) + '</g>'; });
  O('stelle', 'Stelle', 'epico', function () { return '<g class="av-luce lenta">' + p('M0 -15 L4 -5 L15 -4 L7 3 L9 14 L0 8 L-9 14 L-7 3 L-15 -4 L-4 -5 Z', '#f6d77a') + '</g>'; });
  O('neko', 'Occhi da neko', 'epico', function () { return liscio('M-14 -1 Q-6 -16 10 -11 L19 -13 L15 -6 Q17 12 0 13 Q-13 11 -14 -1 Z', K) + e(1, -2, 4.2, 6, '#fff') + tratto('M-10 13 Q0 18 9 13', '#d2452f', 2); }, 'Il gatto della home');
  O('papi', 'Sguardo di Papi', 'leggendario', function () { return e(0, 0, 15, 15, '#050407') + '<g class="av-papi">' + c(0, 0, 9, '#fff', 0).replace('/>', ' opacity=".25"/>') + c(0, 0, 4.6, '#fff') + '</g>'; }, 'Resident Crevil');
  O('ggb', 'Occhi a GGB', 'leggendario', function () { return '<g class="av-moneta">' + c(0, 0, 14, '@ORO', 3) + '<svg x="-9" y="-9" width="18" height="18" viewBox="205 237 649 616" color="#5a3a08">' + GLIFO + '</svg></g>'; });
  O('laser', 'Laser', 'mitico', function () { return '<g class="av-laser">' + liscio('M0 -5 L160 34 L160 62 L0 5 Z', '#ff3b2a', 'opacity=".35"') + liscio('M0 -3 L160 42 L160 54 L0 3 Z', '#ff6a4a') + liscio('M0 -1.2 L160 46 L160 50 L0 1.2 Z', '#fff') + '</g>' + c(0, 0, 10, '#ff3b2a', 3) + c(0, 0, 5, '#fff'); }, 'Corri Marf!');
  var GLIFO = '<path fill="currentColor" fill-rule="evenodd" d="M453 237V428L432 425L355 431L297 456L245 505L217 559L205 618V662L214 715L250 784L303 827L369 849L436 851L497 836L534 816L578 841L658 853L736 835L806 782L845 707L854 622L834 534L780 466L718 435L657 426L602 428V237ZM621 519L688 528L728 566L743 626L737 687L705 738L664 758L602 752V672H663V584H602V527ZM403 518L453 524V605H395V693H453V752L411 759L354 739L321 687L317 610L342 551Z"/>';

  /* ── naso ── */
  function N(id, nome, rar, f) { P('naso.' + id, nome, rar, function (k, a) { return f(scuro(a.pelle, .32), a.pelle); }); }
  N('punto', 'Accennato', 'serie', function (s) { return tratto('M115 125 Q120 129 125 125', s, 3.5); });
  N('elle', 'Di profilo', 'serie', function (s) { return tratto('M121 108 L128 124 L118 126', s, 3.5); });
  N('patata', 'Patata', 'serie', function (s, k) { return e(120, 123, 11, 8.5, chiaro(k, .12)) + tratto('M109 123 A11 8.5 0 0 0 131 123', s, 3); });
  N('narici', 'Narici', 'comune', function (s) { return e(115, 125, 2.4, 1.8, s) + e(125, 125, 2.4, 1.8, s) + tratto('M107 125 Q106 118 111 117 M133 125 Q134 118 129 117', s, 3); });
  N('aquilino', 'Aquilino', 'comune', function (s, k) { return p('M116 102 Q132 112 131 125 Q122 132 112 126', chiaro(k, .1), 0) + tratto('M117 102 Q133 112 131 125 Q122 132 112 126', s, 3.5); });
  N('lungo', 'Importante', 'comune', function (s, k) { return p('M114 106 L110 132 Q120 142 130 132 L126 106', chiaro(k, .1), 3, 'style="stroke:' + s + '"'); });
  N('rosso', 'Du\' bicchieri', 'raro', function () { return c(120, 124, 9.5, '#d8503c', 3) + c(123, 121, 2.6, '#ffd9cc'); });
  N('maiale', 'Grugno', 'raro', function () { return e(120, 124, 14, 10, '#eb9aa6', 3) + e(115, 124, 2.6, 4, K) + e(125, 124, 2.6, 4, K); });
  N('clown', 'Pagliaccio', 'raro', function () { return c(120, 123, 14, '#d2452f', 3) + c(125, 118, 4, '#fff'); });

  /* ── bocca ── */
  function B(id, nome, rar, f, da) { P('bocca.' + id, nome, rar, f, da); }
  B('sorriso', 'Sorriso', 'serie', function () { return tratto('M106 138 Q120 150 134 138', K, 4); });
  B('dritta', 'Impassibile', 'serie', function () { return tratto('M109 141 L131 141', K, 4); });
  B('risata', 'Risata', 'serie', function () { return p('M102 135 Q120 139 138 135 Q136 156 120 156 Q104 156 102 135 Z', '#6b1e1e') + liscio('M106 138 Q120 141 134 138 L133 142 Q120 145 107 142 Z', '#fff') + liscio('M110 152 Q120 145 130 152 Q120 157 110 152 Z', '#e0705f'); });
  B('broncio', 'Broncio', 'comune', function () { return tratto('M107 145 Q120 134 133 145', K, 4); });
  B('smorfia', 'Mezzo ghigno', 'comune', function () { return tratto('M106 142 Q124 146 136 134 M137 130 Q141 133 139 138', K, 4); });
  B('oh', 'Oh', 'comune', function () { return e(120, 143, 7, 9, '#6b1e1e', 3); });
  B('labbra', 'Labbra', 'comune', function () { return p('M103 141 Q112 132 120 137 Q128 132 137 141 Q120 157 103 141 Z', '#c8434a') + tratto('M104 141 Q120 145 136 141', K, 2.4); });
  B('lingua', 'Linguaccia', 'comune', function () { return p('M112 141 L130 141 L130 153 Q121 164 112 153 Z', '#e0705f') + tratto('M121 143 L121 152', '#a83f36', 2) + tratto('M104 139 Q120 145 136 139', K, 4); });
  B('denti', 'Tutti i denti', 'comune', function () { return p('M100 134 L140 134 Q140 152 120 152 Q100 152 100 134 Z', '#fff') + tratto('M110 135 L110 150 M120 135 L120 152 M130 135 L130 150 M101 142 L139 142', K, 1.8); });
  B('gatto', 'Micio', 'raro', function () { return tratto('M104 137 Q112 148 120 137 Q128 148 136 137', '#d2452f', 4); }, 'Il gatto della home');
  B('zigzag', 'A disagio', 'raro', function () { return tratto('M103 141 l6 -5 6 9 6 -9 6 9 6 -9 5 6', K, 3.5); });
  B('sbadiglio', 'Urlo', 'raro', function () { return p('M104 134 Q120 128 136 134 Q140 160 120 162 Q100 160 104 134 Z', '#6b1e1e') + liscio('M108 135 Q120 131 132 135 L131 140 L109 140 Z', '#fff') + e(120, 156, 9, 4, '#e0705f'); });
  B('oro', 'Dente d\'oro', 'raro', function () { return p('M102 134 L138 134 Q137 152 120 152 Q103 152 102 134 Z', '#fff') + liscio('M121 135.5 h9 v12 q-5 3 -9 3 Z', '@ORO') + tratto('M112 135 V150 M121 135 V152 M130 135 V150', K, 1.8); });
  B('sangue', 'Ha morso qualcosa', 'epico', function () { return p('M102 136 Q120 140 138 136 Q134 154 120 154 Q106 154 102 136 Z', '#3a0808') + liscio('M106 137 l4 9 4 -8 Z M126 138 l4 8 4 -9 Z', '#fff') + liscio('M106 148 q-3 14 1 20 q5 -4 3 -18 Z M126 153 q-2 14 2 22 q5 -6 2 -23 Z', '#a81616'); }, 'Resident Crevil');
  B('griglia', 'Griglia d\'oro', 'leggendario', function () { return p('M100 134 L140 134 Q140 153 120 153 Q100 153 100 134 Z', '@ORO') + tratto('M110 135 V151 M120 135 V153 M130 135 V151 M101 143 H139', '#7a4e08', 2) + '<g class="av-luce">' + liscio('M133 130 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 Z', '#fffbe6') + '</g>'; });

  /* ── barba ── */
  function BB(id, nome, rar, f) { P('barba.' + id, nome, rar, f); }
  BB('baffetti', 'Baffetti', 'serie', function (k) { return tratto('M108 133 Q114 129 119 132 M132 133 Q126 129 121 132', k, 4); });
  BB('ombra', 'Di tre giorni', 'serie', function (k, a) { return '<g opacity=".3" clip-path="url(#' + a.i + 'v)">' + liscio('M64 112 Q84 138 104 128 Q120 122 136 128 Q156 138 176 112 L190 180 L50 180 Z M104 139 Q120 156 136 139 Q120 132 104 139 Z', k, 'fill-rule="evenodd"') + '</g>'; });
  BB('pizzetto', 'Pizzetto', 'comune', function (k) { return p('M112 152 Q120 148 128 152 L124 168 Q120 173 116 168 Z', k); });
  BB('baffoni', 'Baffoni', 'comune', function (k) { return p('M120 130 C110 124 98 130 92 144 C104 146 114 142 120 136 C126 142 136 146 148 144 C142 130 130 124 120 130 Z', k); });
  BB('piena', 'Barba piena', 'comune', function (k, a) { return '<g clip-path="url(#' + a.i + 'v)">' + p('M66 106 Q78 128 92 130 Q106 122 120 129 Q134 122 148 130 Q162 128 174 106 L186 186 L54 186 Z M103 138 Q120 156 137 138 Q120 131 103 138 Z', k, 3, 'fill-rule="evenodd"') + '</g>' + '<use href="#' + a.i + 'f" fill="none" stroke="' + K + '" stroke-width="3"/>'; });
  BB('mosca', 'Mosca', 'comune', function (k) { return liscio('M116 151 L124 151 L120 160 Z', k); });
  BB('manubrio', 'A manubrio', 'raro', function (k) { return p('M120 131 C108 126 98 140 86 134 C78 130 82 120 88 122 C76 118 70 136 86 142 C102 148 114 142 120 136 C126 142 138 148 154 142 C170 136 164 118 152 122 C158 120 162 130 154 134 C142 140 132 126 120 131 Z', k, 2.6); });
  BB('mago', 'Da mago', 'raro', function (k) { return p('M66 108 Q80 134 100 130 Q120 122 140 130 Q160 134 174 108 Q176 160 150 190 Q136 214 120 226 Q104 214 90 190 Q64 160 66 108 Z M104 138 Q120 154 136 138 Q120 131 104 138 Z', k, 3, 'fill-rule="evenodd"') + tratto('M100 160 Q104 186 114 204 M140 160 Q136 186 126 204 M120 162 V206', scuro(k, .35), 2.4); });

  /* ── vestiti: { m: colore maniche, lun: manica lunga, t: sul busto, g: pantaloni, s: scarpe, o: sopra a tutto } ── */
  var BUSTO = 'M94 160 Q120 150 146 160 Q156 164 156 178 L156 230 Q120 238 84 230 L84 178 Q84 164 94 160 Z';
  function V(id, nome, rar, f, da) { P('vestito.' + id, nome, rar, f, da); }
  V('maglietta', 'Maglietta', 'serie', function (k) { return { b: k, m: k, g: '#3b4a63', t: tratto('M106 157 Q120 168 134 157', scuro(k, .35), 3.5) }; });
  V('felpa', 'Felpa', 'serie', function (k) { return { b: k, m: k, lun: 1, g: '#2a2a30', t: p('M98 158 Q120 180 142 158 Q132 170 120 170 Q108 170 98 158 Z', scuro(k)) + tratto('M112 172 V188 M128 172 V188', '#f2ead6', 2.6) + p('M98 206 L142 206 L148 224 L92 224 Z', scuro(k, .12), 2.4) }; });
  V('righe', 'A righe', 'serie', function (k) { return { b: '#f2ead6', m: '#f2ead6', lun: 1, g: '#3b4a63', t: '<path d="M80 174 H160 M80 190 H160 M80 206 H160 M80 222 H160" stroke="' + k + '" stroke-width="7"/>' }; });
  V('salopette', 'Salopette', 'comune', function (k) { return { b: k, m: k, g: '#3d5f8f', t: p('M98 188 H142 V240 H80 V214 L98 208 Z M142 208 L160 214 V240 H140', '#3d5f8f') + p('M98 190 L94 156 L102 154 L108 190 Z M142 190 L146 156 L138 154 L132 190 Z', '#3d5f8f', 2.6) + c(103, 192, 3, '#e4b33c') + c(137, 192, 3, '#e4b33c') }; });
  V('canotta', 'Canottiera', 'comune', function (k, a) { return { b: '#f7f3e8', m: a.pelle, nuda: 1, g: '#6d6a5c', t: liscio('M80 150 L100 150 Q100 180 84 186 Z M160 150 L140 150 Q140 180 156 186 Z', a.pelle) + tratto('M100 156 Q101 180 84 187 M140 156 Q139 180 156 187 M101 158 Q120 184 139 158', K, 2.6) + liscio('M102 157 Q120 181 138 157 Z', a.pelle) }; });
  V('hawaii', 'Camicia da ferie', 'comune', function (k) { var f = ''; [[96, 178], [144, 186], [98, 212], [142, 218], [128, 202], [110, 194]].forEach(function (q) { for (var i = 0; i < 5; i++) f += c(q[0] + Math.cos(i * 1.257) * 4, q[1] + Math.sin(i * 1.257) * 4, 3, '#fff3d6'); f += c(q[0], q[1], 2.2, '#e4b33c'); }); return { b: k, m: k, g: '#d9c79c', t: f + tratto('M120 172 V236', scuro(k, .4), 2.4) + p('M104 156 L120 172 L110 184 L96 160 Z M136 156 L120 172 L130 184 L144 160 Z', chiaro(k, .15), 2.6) }; });
  V('cravatta', 'Giacca e cravatta', 'comune', function (k) { return { b: '#2c2f3a', m: '#2c2f3a', lun: 1, g: '#2c2f3a', s: '#17130f', t: p('M104 154 L120 206 L136 154 Z', '#fff') + p('M115 164 L125 164 L122 172 L127 194 L120 202 L113 194 L118 172 Z', k, 2.4) + p('M102 155 L120 208 L108 200 L92 176 L98 158 Z M138 155 L120 208 L132 200 L148 176 L142 158 Z', '#3c404e', 2.6) }; });
  V('pelle', 'Chiodo', 'raro', function (k) { return { b: k, m: '#22201f', lun: 1, g: '#26262b', s: '#17130f', t: p('M80 150 L108 154 L116 240 L78 240 Z M160 150 L132 154 L124 240 L162 240 Z', '#22201f') + p('M100 154 L114 178 L96 188 L88 162 Z M140 154 L126 178 L144 188 L152 162 Z', '#34302e', 2.6) + tratto('M113 190 L115 236', '#cfc4a8', 2.4) + c(94, 206, 2.4, '#cfc4a8') + c(94, 218, 2.4, '#cfc4a8') }; });
  V('polo', 'Polo gialla del greppo', 'raro', function (k, a) { return { b: '#e9c33b', m: '#e9c33b', g: '#7b7466', s: '#4b3a28', t: liscio('M110 156 L120 178 L130 156 Z', a.pelle) + p('M100 156 L118 178 L106 184 L94 162 Z M140 156 L122 178 L134 184 L146 162 Z', '#f3d564', 2.6) + liscio('M88 214 q10 -5 14 4 q-6 8 -14 4 Z M138 222 q8 -8 14 -2 q0 8 -10 6 Z', '#7a5a2c', 'opacity=".6"') }; }, 'Resident Crevil');
  V('marf', 'Completo di Marf', 'epico', function () { return { b: '#8791a0', m: '#262a35', lun: 1, g: '#46566e', s: '#1f1f24', t: p('M80 150 L104 156 Q98 200 104 240 L78 240 Z M160 150 L136 156 Q142 200 136 240 L162 240 Z', '#262a35') + p('M100 157 Q120 184 140 157 Q136 176 120 176 Q104 176 100 157 Z', '#6d7787', 2.6) + p('M110 190 h20 v24 h-20 Z', '#d9dde4', 2) + liscio('M113 212 v-10 l4 -4 v14 Z M119 212 v-18 h4 v18 Z M125 212 v-13 h3 v13 Z', '#262a35') + tratto('M113 178 V188 M127 178 V188', '#e9ecf1', 2.4) }; }, 'Corri Marf!');
  V('crivo', 'Giaccone di Crivo', 'epico', function () { return { b: '#1f4a4e', m: '#1f7a57', lun: 1, g: '#5b78a3', s: '#7a4c2a', t: p('M78 148 L106 154 L112 240 L76 240 Z M162 148 L134 154 L128 240 L164 240 Z', '#1f7a57') + p('M106 154 L98 154 L104 200 L111 214 Z M134 154 L142 154 L136 200 L129 214 Z', '#7a45a8', 2.4) + liscio('M101 164 l5 6 -4 6 Z M139 170 l-5 6 4 6 Z', '#33c2c9') + p('M96 154 Q120 146 144 154 Q148 168 138 174 Q120 182 102 174 Q92 168 96 154 Z', '#1d5560') + tratto('M100 164 Q120 174 140 164', '#123a42', 2.6) + p('M84 206 h16 v14 h-16 Z M140 206 h16 v14 h-16 Z', '#1a6a4b', 2.2) }; }, 'Corri Marf!');
  V('tromba', 'Gilet der Tromba', 'epico', function () { return { b: '#fff', m: '#fff', lun: 1, g: '#17140f', s: '#0f0d0a', t: p('M80 152 L102 156 L120 200 L138 156 L160 152 L158 236 L128 230 L120 240 L112 230 L82 236 Z', '#2b2517') + tratto('M92 160 V232 M102 176 V230 M148 160 V232 M138 176 V230', '#6b5a2a', 1.2) + tratto('M102 156 L120 200 L138 156', '@ORO', 3) + c(120, 208, 2.6, '#e4b33c') + c(120, 219, 2.6, '#e4b33c') + p('M120 162 L104 154 L104 172 Z M120 162 L136 154 L136 172 Z', '#0f0d0a', 2) + c(120, 163, 4, '#2b2517', 2) + tratto('M122 210 Q136 222 150 206', '@ORO', 2) }; }, 'La Bisca der Tromba');
  V('carabiniere', 'Divisa', 'epico', function () { return { b: '#20222c', m: '#20222c', lun: 1, polso: '#c7352b', g: '#20222c', riga: '#c7352b', s: '#0f0d0a', t: p('M100 155 L120 172 L140 155 L144 164 L120 182 L96 164 Z', '#c7352b', 2.4) + p('M90 160 L100 157 L154 224 L150 234 Z', '#f2ead6', 2.4) + '<path d="M78 222 H162" stroke="' + K + '" stroke-width="13"/><path d="M78 222 H162" stroke="#f2ead6" stroke-width="8"/>' + p('M113 215 h14 v13 h-14 Z', '#e4b33c', 2.4) + c(120, 192, 2.6, '#e4b33c') + c(120, 206, 2.6, '#e4b33c') }; }, 'Corri Marf!');
  V('neko', 'Tuta da maneki neko', 'leggendario', function () { return { b: '#f6f1e6', m: '#f6f1e6', lun: 1, zampe: 1, g: '#f6f1e6', s: '#f6f1e6', t: liscio('M80 232 q10 -20 22 -8 q8 8 -2 16 Z M160 232 q-10 -20 -22 -8 q-8 8 2 16 Z', '#d2452f') + '<path d="M92 164 Q120 182 148 164" fill="none" stroke="' + K + '" stroke-width="12"/><path d="M92 164 Q120 182 148 164" fill="none" stroke="#d2452f" stroke-width="7"/>' + c(120, 202, 20, '@ORO', 3) + c(120, 202, 15, 'none', 0).replace('/>', ' stroke="#8a5c10" stroke-width="1.5"/>') + '<svg x="108" y="190" width="24" height="24" viewBox="205 237 649 616" color="#3a2606">' + GLIFO + '</svg>' + c(120, 178, 6, '@ORO', 2.4) }; }, 'Il gatto della home');
  V('oro', 'Armatura d\'oro', 'mitico', function () { return { b: '@ORO', m: '@ORO', lun: 1, g: '@ORO', s: '@ORO', guanti: '@ORO', t: p('M88 164 Q104 158 119 170 L119 200 Q98 206 86 192 Z M152 164 Q136 158 121 170 L121 200 Q142 206 154 192 Z', '@ORO2') + tratto('M94 212 Q120 220 146 212 M92 224 Q120 232 148 224', '#7a4e08', 2.6) + tratto('M94 170 Q102 164 112 170', '#fff8d8', 4), o: p('M66 176 Q68 152 94 154 Q104 160 100 176 Q82 170 66 176 Z M174 176 Q172 152 146 154 Q136 160 140 176 Q158 170 174 176 Z', '@ORO2') + '<g class="av-luce">' + liscio('M146 176 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 Z', '#fffbe6') + '</g>' }; });
  V('papi', 'Cappotto di Papi', 'mitico', function () { return { b: '#0b0a0f', m: '#0b0a0f', lun: 1, g: '#08070b', s: '#050407', guanti: '#d8d2cc', t: p('M102 154 L120 190 L138 154 Z', '#17151d', 2.4), o: p('M82 170 L62 276 L74 270 L82 282 L94 272 L106 284 L118 272 L118 188 L100 154 Z M158 170 L178 276 L166 270 L158 282 L146 272 L134 284 L122 272 L122 188 L140 154 Z', '#0b0a0f', 3, 'style="stroke:#3a3648"') + p('M100 152 L86 142 L84 170 L118 196 Z M140 152 L154 142 L156 170 L122 196 Z', '#15131b', 3, 'style="stroke:#3a3648"') + '<g class="av-polvere">' + [[60, 270, 3], [68, 284, 2], [180, 262, 3], [186, 280, 2.4], [52, 250, 2], [192, 244, 2], [98, 290, 2.4], [148, 290, 3]].map(function (q) { return c(q[0], q[1], q[2], '#0b0a0f'); }).join('') + '</g>' }; }, 'Resident Crevil');

  function calcio(b, r, col, g) { return function () { return { b: b, m: b, g: g, corti: 1, s: '#1f1f24', t: (r ? '<path d="M92 150 V240 M108 150 V240 M124 150 V240 M140 150 V240 M156 150 V240" stroke="' + r + '" stroke-width="8"/>' : liscio('M80 150 L98 154 L88 240 H76 Z M160 150 L142 154 L152 240 H164 Z', '#fff', 'opacity=".75"')) + tratto('M106 157 L120 170 L134 157', col, 4) }; }; }
  V('celeste', 'Maglia celeste', 'raro', calcio('#7fc0ea', '', '#fff', '#f7f3e8'), 'Corri Marf!');
  V('bianconera', 'Maglia bianconera', 'raro', calcio('#f7f3e8', '#1f1f24', '#1f1f24', '#1f1f24'), 'Corri Marf!');
  V('vito', 'Tenuta di Vito', 'raro', function () { return { b: '#6b6d73', m: '#6b6d73', g: '#dccba6', corti: 1, s: '#3c3d44', t: tratto('M106 157 Q120 168 134 157', '#3f4046', 3.5) + tratto('M96 206 Q102 212 98 222 M142 200 Q136 208 142 218', '#4e5056', 2.2) }; }, 'Corri Marf!');
  V('dado', 'Vestito da dado', 'epico', function () { return { b: '#fffaf0', m: '#fffaf0', lun: 1, g: '#d2452f', s: '#d2452f', o: '<rect x="78" y="152" width="84" height="80" rx="15" fill="#d9cfba" stroke="' + K + '" stroke-width="3"/><rect x="78" y="152" width="78" height="74" rx="14" fill="#fffaf0"/>' + [[98, 172], [138, 172], [118, 190], [98, 208], [138, 208]].map(function (q) { return c(q[0], q[1], 6.5, K) + c(q[0] - 2, q[1] - 2, 1.8, '#6d665a'); }).join('') }; }, 'GoGoBarty');

  /* ── in testa: { d, r, copre: taglia i capelli sopra la fronte, maschera: copre tutta la faccia } ── */
  function T(id, nome, rar, f, da) { P('testa.' + id, nome, rar, f, da); }
  T('cappellino', 'Cappellino', 'comune', function (k, a) { return { copre: 1, d: p('M64 80 C56 14 184 14 176 80 Q120 64 64 80 Z', a.colvest) + p('M112 74 Q170 62 206 84 Q196 94 172 90 Q142 78 112 82 Z', scuro(a.colvest)) + c(120, 31, 4, scuro(a.colvest), 2.4) + tratto('M120 34 Q114 52 116 70', scuro(a.colvest, .4), 2) }; });
  T('coppola', 'Coppola', 'comune', function () { return { copre: 1, d: p('M58 78 C50 30 120 16 168 38 Q196 54 186 82 Q130 60 58 78 Z', '#7b6a54') + p('M118 72 Q168 66 194 86 Q160 92 118 80 Z', '#5c4d3b') + tratto('M74 54 Q110 34 160 48 M70 66 Q116 48 176 66', '#5c4d3b', 1.8) }; });
  T('paglia', 'Cappello di paglia', 'comune', function () { return { copre: 1, d: e(120, 76, 88, 18, '#e3c06a', 3) + p('M74 74 C70 14 170 14 166 74 Q120 88 74 74 Z', '#edd085') + liscio('M73 60 Q120 74 167 60 L166 74 Q120 88 74 74 Z', '#d2452f') }; });
  T('crivo', 'Berretto di Crivo', 'raro', function () { return { copre: 1, d: p('M62 84 C56 34 92 16 116 18 C140 -4 184 14 174 40 Q182 60 178 84 Q120 66 62 84 Z', '#3a2c38') + p('M60 88 Q120 66 180 88 L179 70 Q120 50 61 70 Z', '#4a3947') + tratto('M96 28 Q88 44 88 60 M120 24 V56 M146 20 Q152 40 152 60', '#2a1f29', 2.6) }; }, 'Corri Marf!');
  T('fiori', 'Coroncina', 'raro', function () { var s = tratto('M66 82 Q120 50 174 82', '#3f7d4a', 6); [[68, 80, '#e06a9a'], [86, 68, '#f2ead6'], [106, 61, '#e4b33c'], [128, 61, '#d2452f'], [150, 68, '#f2ead6'], [171, 80, '#e06a9a']].forEach(function (q) { for (var i = 0; i < 5; i++) s += c(q[0] + Math.cos(i * 1.257) * 7, q[1] + Math.sin(i * 1.257) * 7, 5, q[2], 2); s += c(q[0], q[1], 4, '#f6d77a', 1.6); }); return { d: s }; });
  T('vueltiao', 'Vueltiao', 'raro', function () { return { copre: 1, d: p('M22 70 Q30 90 120 92 Q210 90 218 70 Q200 80 120 78 Q40 80 22 70 Z', '#efe3c4') + tratto('M34 77 Q70 85 120 85 Q170 85 206 77', K, 3) + p('M74 78 C76 20 100 22 120 28 C140 22 164 20 166 78 Q120 86 74 78 Z', '#efe3c4') + tratto('M77 62 Q120 72 163 62 M80 44 Q120 54 160 44', K, 5) + tratto('M78 70 l8 -5 8 7 8 -5 9 6 9 -5 9 5 9 -6 8 5 8 -7 8 5', K, 2) }; }, 'Ritorno al GoGoBar');
  T('neko', 'Orecchie da neko', 'raro', function () { var o = 'M70 70 Q62 24 74 12 Q100 22 112 48 Q88 52 70 70 Z', q = 'M76 58 Q72 32 78 24 Q92 32 100 46 Q86 48 76 58 Z'; return { d: '<g>' + p(o, '#f6f1e6') + liscio(q, '#c93a22') + '</g><g transform="translate(240 0) scale(-1 1)">' + p(o, '#f6f1e6') + liscio(q, '#c93a22') + '</g>' }; }, 'Il gatto della home');
  T('cuffie', 'Cuffie insonorizzate', 'raro', function () { return { d: tratto('M66 104 C54 22 186 22 174 104', K, 15) + tratto('M66 104 C54 22 186 22 174 104', '#d2452f', 9) + tratto('M80 56 Q98 40 120 40', '#f08a6e', 3.5) + '<g>' + p('M70 90 Q50 88 50 112 Q50 136 70 134 Z', '#2a2a30') + tratto('M57 102 V122', '#6a6878', 3) + '</g><g transform="translate(240 0) scale(-1 1)">' + p('M70 90 Q50 88 50 112 Q50 136 70 134 Z', '#2a2a30') + tratto('M57 102 V122', '#6a6878', 3) + '</g>' }; }, 'Corri Marf!');
  T('arancino', 'Arancino in equilibrio', 'raro', function () { return { d: '<g class="av-dondola">' + img('giochi/corri-marf/ogg/arancino.webp', 92, -20, 56, 67) + '</g>' }; }, 'Corri Marf!');
  T('festa', 'Cappellino da festa', 'comune', function () { return { d: p('M88 58 L122 4 L152 60 Q120 48 88 58 Z', '#7d5aa6') + liscio('M104 32 L113 18 L139 38 L145 49 Z M92 52 L98 41 L151 58 Z', '#e4b33c') + p('M88 58 L122 4 L152 60 Q120 48 88 58 Z', 'none', 2.9) + unite(palle([[122, 4, 7], [115, 0, 5], [129, 0, 5], [122, -4, 5]]), '#d2452f') }; }, 'GoGoBarty');
  T('cono', 'Cono stradale', 'raro', function () { return { copre: 1, d: p('M64 80 L176 80 L170 66 L70 66 Z', '#e8622a') + p('M82 68 L112 -8 Q120 -14 128 -8 L158 68 Z', '#ef7431') + liscio('M99 26 L141 26 L149 46 L91 46 Z', '#f7f3e8') + tratto('M99 26 H141 M91 46 H149', K, 2) }; }, 'Corri Marf!');
  T('carabiniere', 'Cappello d\'ordinanza', 'epico', function () { return { copre: 1, d: p('M50 48 Q60 14 120 14 Q180 14 190 48 Q184 64 170 66 L70 66 Q56 64 50 48 Z', '#20222c') + p('M68 62 H172 V80 Q120 68 68 80 Z', '#c7352b') + p('M66 80 Q120 62 174 80 Q166 98 120 92 Q74 98 66 80 Z', '#0f0f14') + tratto('M84 86 Q120 78 150 84', '#5a5c6b', 3) + p('M120 22 Q130 32 124 40 L132 50 L120 58 L108 50 L116 40 Q112 32 120 22 Z', '@ORO', 2.4) }; }, 'Corri Marf!');
  T('aureola', 'Aureola', 'epico', function () { return { d: '<g class="av-galla"><ellipse cx="120" cy="22" rx="42" ry="11" fill="none" stroke="' + K + '" stroke-width="12"/><ellipse cx="120" cy="22" rx="42" ry="11" fill="none" stroke="#f6d77a" stroke-width="7"/><ellipse cx="120" cy="20" rx="42" ry="11" fill="none" stroke="#fffbe6" stroke-width="2"/></g>' }; });
  T('corna', 'Corna', 'epico', function () { var o = 'M78 64 C54 54 46 26 56 4 C66 22 80 32 98 48 Z'; return { d: p(o, '#8f1d18') + tratto('M62 32 L72 28 M66 44 L80 38', '#5a0f0c', 2.6) + '<g transform="translate(240 0) scale(-1 1)">' + p(o, '#8f1d18') + tratto('M62 32 L72 28 M66 44 L80 38', '#5a0f0c', 2.6) + '</g>' }; });
  T('corona', 'Corona', 'leggendario', function () { return { d: p('M72 74 L62 22 L90 46 L104 8 L120 42 L136 8 L150 46 L178 22 L168 74 Q120 58 72 74 Z', '@ORO') + p('M72 74 Q120 58 168 74 L166 86 Q120 70 74 86 Z', '@ORO2', 3) + c(62, 20, 6, '#d2452f', 2.6) + c(104, 7, 6, '#3a78b8', 2.6) + c(136, 7, 6, '#3f8a58', 2.6) + c(178, 20, 6, '#d2452f', 2.6) + p('M120 50 l7 8 -7 8 -7 -8 Z', '#d2452f', 2.4) + tratto('M80 62 L74 38', '#fff8d8', 4) + '<g class="av-luce">' + liscio('M150 26 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 Z', '#fffbe6') + '</g>' }; });
  T('maneki', 'Testa del gatto', 'mitico', function (k, a) { return { maschera: 1, d: '<clipPath id="' + a.i + 'm"><path d="M30 -30 H210 V120 Q206 164 120 168 Q34 164 30 120 Z"/></clipPath><g clip-path="url(#' + a.i + 'm)">' + img('risorse/img/maneki-neko.webp', 25, -10, 192, 251) + '</g>' }; }, 'Il gatto della home');

  /* ── occhiali ── */
  function Q(id, nome, rar, f, da) { P('occhiali.' + id, nome, rar, f, da); }
  var STANGHE = tratto('M82 106 L68 102 M158 106 L172 102', K, 4);
  Q('tondi', 'Tondi', 'comune', function () { return STANGHE + '<g fill="#fff" fill-opacity=".25" stroke="' + K + '" stroke-width="4"><circle cx="100" cy="110" r="17"/><circle cx="140" cy="110" r="17"/></g>' + tratto('M117 107 Q120 104 123 107', K, 4); });
  Q('montatura', 'Montatura spessa', 'comune', function () { return STANGHE + '<g fill="#fff" fill-opacity=".2" stroke="' + K + '" stroke-width="6"><rect x="81" y="95" width="35" height="28" rx="6"/><rect x="124" y="95" width="35" height="28" rx="6"/></g>' + tratto('M116 104 H124', K, 6); });
  Q('sole', 'Da sole', 'comune', function () { return STANGHE + p('M78 98 H162 L158 118 Q150 128 138 124 Q126 120 123 108 H117 Q114 120 102 124 Q90 128 82 118 Z', '#1c1a22') + tratto('M88 104 L98 116 M130 104 L140 116', '#6a6878', 4); });
  Q('benda', 'Benda', 'raro', function () { return tratto('M70 88 L172 122', K, 4) + p('M122 98 Q142 90 160 104 Q158 128 140 128 Q124 124 122 98 Z', '#1c1a22'); });
  Q('cuori', 'A cuore', 'raro', function () { var h = 'M100 130 C72 110 82 90 100 100 C118 90 128 110 100 130 Z'; return STANGHE + p(h, '#e0567f', 3.5) + p(h, '#e0567f', 3.5, 'transform="translate(40 0)"') + tratto('M90 104 l6 8 M130 104 l6 8', '#ffd3df', 3.5); });
  Q('3d', '3D del cinema', 'raro', function () { return STANGHE + p('M78 94 H162 V124 H128 L120 114 L112 124 H78 Z', '#f7f3e8') + liscio('M84 100 H112 V118 H84 Z', '#d2452f', 'opacity=".85"') + liscio('M128 100 H156 V118 H128 Z', '#2f8fc9', 'opacity=".85"'); });
  Q('pixel', 'Affare fatto', 'epico', function () { return '<g shape-rendering="crispEdges">' + liscio('M66 96 H174 V104 H168 V112 H162 V120 H132 V112 H126 V104 H114 V112 H108 V120 H84 V112 H78 V104 H66 Z', '#0b0a0f') + liscio('M84 104 h6 v6 h-6 Z M90 110 h6 v6 h-6 Z M132 104 h6 v6 h-6 Z M138 110 h6 v6 h-6 Z', '#fff') + '</g>'; });
  Q('monocolo', 'Monocolo d\'oro', 'epico', function () { return tratto('M154 122 Q166 150 156 180', '@ORO', 3) + '<circle cx="140" cy="110" r="18" fill="#fff" fill-opacity=".3" stroke="' + K + '" stroke-width="7"/><circle cx="140" cy="110" r="18" fill="none" stroke="@ORO" stroke-width="4"/>' + tratto('M130 104 l8 -6', '#fff', 3); });

  /* ── in mano: la mano destra (a destra di chi guarda) sta in 182,196 ── */
  function M(id, nome, rar, f, da) { P('mano.' + id, nome, rar, f, da); }
  M('birra', 'Birretta', 'comune', function () { return p('M196 176 h12 v24 h-12', 'none', 5) + p('M168 164 H198 L196 208 H170 Z', '#eeb13a') + liscio('M171 176 h4 l1 28 h-4 Z', '#ffe08c') + unite(palle([[172, 164, 7], [182, 160, 8], [193, 164, 7]]), '#fffaf0'); });
  M('suppli', 'Supplì', 'comune', function () { return img('giochi/corri-marf/ogg/suppli.webp', 160, 162, 46, 46); }, 'Corri Marf!');
  M('biscotto', 'Biscotto', 'comune', function () { return img('giochi/corri-marf/ogg/biscotto.webp', 158, 176, 62, 19, 'rotate(-24 182 190)'); }, 'Corri Marf!');
  M('microfono', 'Microfono', 'comune', function () { return '<g transform="rotate(16 182 196)">' + p('M177 178 H189 L187 222 H179 Z', '#2a2a30') + c(183, 168, 12, '#a9adb6', 3) + tratto('M174 163 H192 M173 170 H193 M179 157 V179 M187 157 V179', '#5a5c6b', 1.6) + '</g>'; }, 'Musica');
  M('vinile', 'Vinile', 'raro', function () { return '<g class="av-gira">' + c(196, 172, 30, '#17140f', 3) + '<g fill="none" stroke="#4a4338" stroke-width="1.4"><circle cx="196" cy="172" r="24"/><circle cx="196" cy="172" r="19"/></g>' + tratto('M178 156 Q184 149 193 147', '#8d8270', 3) + c(196, 172, 11, '#d2452f', 2) + c(196, 172, 2.4, '#f2ead6') + tratto('M190 167 h12', '#f2ead6', 1.8) + '</g>'; }, 'Musica');
  M('fiches', 'Pila di fiches', 'raro', function () { var s = '', i; for (i = 0; i < 6; i++) { var y = 190 - i * 7, k = ['#d2452f', '#2f6f9f', '#1f1f24', '#3f8a58'][i % 4]; s += '<path d="M166 ' + y + ' v6 a17 6 0 0 0 34 0 v-6 Z" fill="' + scuro(k, .25) + '" stroke="' + K + '" stroke-width="2.2"/>' + e(183, y, 17, 6, k, 2.2) + '<ellipse cx="183" cy="' + y + '" rx="12" ry="4" fill="none" stroke="#fffaf0" stroke-width="1.8" stroke-dasharray="5 4"/>'; } return s; }, 'La Bisca der Tromba');
  M('telefono', 'Telefono col GPS', 'raro', function () { return '<g transform="rotate(9 182 180)">' + p('M168 142 h30 q4 0 4 4 v56 q0 4 -4 4 h-30 q-4 0 -4 -4 v-56 q0 -4 4 -4 Z', '#1c1c22') + liscio('M168 149 h30 v48 h-30 Z', '#2b4a34') + tratto('M170 190 L180 176 L176 164 L190 152', '#8fd08a', 2) + tratto('M168 170 Q182 164 198 172', '#456e4f', 2) + '<g class="av-papi">' + c(190, 158, 3.4, '#ff4a36') + '</g>' + c(180, 176, 3, '#f6d77a') + '</g>'; }, 'Resident Crevil');
  M('re', 'Il Re di GGB', 'epico', function () { return img('giochi/bisca-del-tromba/assets/slot/k.webp', 162, 132, 46, 69, 'rotate(12 184 180)'); }, 'La Bisca der Tromba');
  M('trifase', 'Trifase', 'leggendario', function () { return img('giochi/corri-marf/ogg/trifase.webp', 168, 136, 72, 56) + '<g class="av-fumo">' + tratto('M232 138 q-10 -14 0 -26 q10 -12 0 -26 q-8 -12 2 -22', '#efe9da', 7) + tratto('M224 136 q-12 -12 -4 -26 q8 -12 -2 -24', '#d9d2c2', 4.5) + '</g>'; }, 'Corri Marf!');
  M('fiore', 'Fiore', 'comune', function () { var s = tratto('M182 206 Q186 176 184 156', '#3f7d4a', 4.5); for (var i = 0; i < 6; i++) s += c(184 + Math.cos(i * 1.047) * 9, 148 + Math.sin(i * 1.047) * 9, 7, '#e58ab0', 2.4); return s + c(184, 148, 6, '#f6d77a', 2.4); });
  M('carta', 'Quattro di quadri', 'raro', function () { return '<g transform="rotate(12 184 180)">' + p('M168 148 h34 v48 h-34 Z', '#fffaf0', 2.6) + ['176 158', '194 158', '176 186', '194 186'].map(function (q) { return '<path transform="translate(' + q + ')" d="M0 -6 L5 0 L0 6 L-5 0 Z" fill="#c9302a"/>'; }).join('') + '</g>'; }, 'La Bisca der Tromba');
  M('pringles', 'Tubo di scudo', 'raro', function () { return img('giochi/corri-marf/ogg/pringles.webp', 164, 142, 36, 74, 'rotate(8 182 180)'); }, 'Corri Marf!');
  M('santos', 'Super Santos', 'raro', function () { return img('giochi/corri-marf/ogg/super-santos.webp', 158, 158, 50, 50); }, 'Corri Marf!');
  M('torcia', 'Torcia', 'raro', function () { return liscio('M196 178 L262 120 L262 196 Z', '#fff2b8', 'opacity=".45" class="av-trema"') + '<g transform="rotate(-18 182 194)">' + p('M160 188 h26 v12 h-26 Z', '#33343c') + p('M186 184 h12 v20 h-12 Z', '#8c8f9a') + '</g>'; }, 'Resident Crevil');
  M('canna', 'Canna', 'epico', function () { return img('giochi/corri-marf/ogg/canna.webp', 172, 150, 58, 46) + '<g class="av-fumo">' + tratto('M226 152 q-8 -12 0 -22 q8 -10 0 -22', '#efe9da', 5) + tratto('M230 150 q8 -14 0 -26', '#efe9da', 3) + '</g>'; }, 'Corri Marf!');
  M('polaroid', 'Polaroid sbagliata', 'epico', function () { return img('giochi/resident-crevil/texture/ps1/polaroid-papi.png', 160, 148, 48, 58, 'rotate(9 184 178)'); }, 'Resident Crevil');
  M('spada', 'Pesce spada', 'leggendario', function () { return img('giochi/corri-marf/ogg/pesce-spada.webp', 112, 112, 164, 60, 'rotate(-74 190 150)'); }, 'Corri Marf!');
  M('roncola', 'La roncola', 'leggendario', function (k, a) { return '<g transform="rotate(-6 182 196)">' + p('M176 224 L176 150 L190 150 L189 224 Q182 230 176 224 Z', '#7a4a24') + tratto('M180 160 V218', '#a56a38', 2.4) + p('M173 156 V146 H193 V156 Z', '#4a4a50', 2.6) + p('M175 148 L174 104 Q172 74 200 66 Q226 60 232 84 Q218 74 207 84 Q196 94 197 112 L196 148 Z', '#a9adb6') + p('M197 112 Q196 94 207 84 Q218 74 232 84 Q222 80 213 90 Q203 100 203 118 L202 148 L196 148 Z', '#e9ecf0', 2) + liscio('M203 122 q-3 -18 6 -28 q8 -8 18 -10 q-8 8 -10 16 q-2 5 -5 1 q-5 9 -4 20 q-3 8 -5 1 Z', '#a81616') + '<g class="av-goccia">' + liscio('M207 124 q-4 8 0 10 q4 -2 0 -10 Z', '#a81616') + '</g></g>'; }, 'Resident Crevil');

  /* ── compagnia ── */
  function S(id, nome, rar, f, da) { P('spalla.' + id, nome, rar, f, da); }
  S('piantina', 'Piantina', 'comune', function () { return p('M24 252 h34 l-5 30 h-24 Z', '#c2613a') + p('M41 252 Q34 226 16 224 Q20 246 41 252 Q40 214 44 204 Q56 222 41 252 Q50 232 68 230 Q62 250 41 252 Z', '#4f9a55', 2.6); });
  S('palla', 'Pallone da seduta', 'raro', function () { return c(40, 262, 25, '#eeb53a', 3) + tratto('M22 252 Q40 262 58 252 M20 266 Q40 278 60 266', '#c98a1c', 2.4) + tratto('M28 248 Q34 242 42 242', '#ffe9a8', 4); }, 'Corri Marf!');
  S('dadi', 'Dadi', 'raro', function () { function d(x, y, r, pt) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')"><rect x="-13" y="-13" width="26" height="26" rx="5" fill="#fffaf0" stroke="' + K + '" stroke-width="3"/>' + pt.map(function (q) { return c(q[0], q[1], 2.6, K); }).join('') + '</g>'; } return d(30, 266, -12, [[-6, -6], [6, 6], [0, 0], [-6, 6], [6, -6]]) + d(56, 270, 14, [[-6, -6], [6, 6], [0, 0]]); }, 'GoGoBarty');
  S('transenna', 'Transenna del Comune', 'raro', function () { return { davanti: img('giochi/corri-marf/ogg/transenna.webp', -8, 224, 96, 58) }; }, 'Corri Marf!');
  S('carrello', 'Carrello', 'raro', function () { return { dietro: img('giochi/corri-marf/ogg/carrello.webp', 140, 206, 104, 78) }; }, 'Corri Marf!');
  S('lupa', 'La Lupa', 'epico', function () { return { dietro: img('giochi/corri-marf/sfondo/lupa.webp', 172, 162, 71, 123) }; }, 'Corri Marf!');
  S('punto', 'La Punto bianca', 'epico', function () { return { dietro: img('giochi/corri-marf/ogg/punto.webp', -26, 150, 292, 135) }; }, 'Corri Marf!');
  S('nekino', 'Nekino', 'epico', function () { return '<g class="av-galla">' + img('risorse/img/maneki-neko.webp', 12, 214, 56, 73) + '</g>'; }, 'Il gatto della home');
  S('pappagallo', 'Pappagallo', 'leggendario', function () { return '<g class="av-galla">' + img('giochi/corri-marf/ogg/pappagallo.webp', -6, 132, 80, 45, 'rotate(-24 34 154)') + '</g>'; }, 'Corri Marf!');
  S('papi', 'Papi dietro', 'mitico', function () { return { dietro: '<g class="av-dietro">' + liscio('M150 300 L158 96 Q160 70 184 62 Q176 50 178 26 Q182 4 202 4 Q222 4 225 26 Q226 50 219 62 Q240 72 242 98 L250 300 Z', '#08070b', 'stroke="#2f2b3c" stroke-width="3"') + '<g class="av-papi">' + c(194, 32, 3.6, '#fff') + c(211, 32, 3.6, '#fff') + '</g>' + tratto('M170 110 Q158 190 164 262', '#2f2b3c', 2.6) + '</g>' }; }, 'Resident Crevil');

  /* ── effetti (sopra a tutto) ── */
  function EF(id, nome, rar, f, da) { P('effetto.' + id, nome, rar, f, da); }
  EF('mosche', 'Mosche', 'raro', function () { return '<g class="av-galla">' + [[50, 60], [186, 40], [62, 28]].map(function (q) { return e(q[0] - 3, q[1] - 3, 4, 2.4, '#fff') + e(q[0] + 3, q[1] - 3, 4, 2.4, '#fff') + c(q[0], q[1], 3, K); }).join('') + '</g>'; });
  EF('pioggia', 'Nuvola personale', 'epico', function () { return '<g transform="translate(0 10)"><g class="av-pioggia">' + tratto('M80 24 l-5 16 M104 26 l-5 16 M128 24 l-5 16 M152 26 l-5 16 M92 52 l-5 16 M164 54 l-5 16', '#8fc4e6', 3.4) + '</g>' + unite(palle([[86, 6, 14], [108, -2, 18], [132, -2, 17], [152, 6, 14]]) + '<rect x="84" y="4" width="70" height="16" rx="8"/>', '#8b93a3') + '</g>'; });
  EF('note', 'Radio accesa', 'raro', function () { return '<g class="av-galla">' + [[34, 60, '#e4b33c'], [206, 44, '#d2452f'], [24, 130, '#f2ead6'], [218, 120, '#e4b33c']].map(function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ')">' + tratto('M-5 12 V-12 L11 -16 V8', K, 7) + e(-9, 12, 6, 4.6, q[2], 3) + e(7, 8, 6, 4.6, q[2], 3) + tratto('M-5 12 V-12 L11 -16 V8', q[2], 3) + '</g>'; }).join('') + '</g>'; }, 'Musica');
  EF('nebbia', 'Nebbia del greppo', 'epico', function () { return '<g class="av-nebbia">' + [[30, 262, 80, 20, .55], [150, 276, 110, 22, .6], [226, 250, 60, 16, .4], [96, 240, 60, 11, .28]].map(function (q) { return e(q[0], q[1], q[2], q[3], '#b9c6c8').replace('/>', ' opacity="' + q[4] + '"/>'); }).join('') + '</g>'; }, 'Resident Crevil');
  EF('jet', 'Le Frecce', 'leggendario', function () { return '<g transform="translate(0 -20)"><g class="av-jet">' + liscio('M-110 22 Q-20 26 60 30 L60 34 Q-20 34 -110 34 Z', '#3f8a58') + liscio('M-110 34 Q-20 34 60 34 L60 38 Q-20 42 -110 46 Z', '#f7f3e8') + liscio('M-110 46 Q-20 42 60 38 L60 42 Q-20 50 -110 58 Z', '#d2452f') + '<g transform="translate(142 0) scale(-1 1)">' + img('giochi/corri-marf/ogg/jet.webp', 0, 16, 96, 35) + '</g></g></g>'; }, 'Corri Marf!');
  EF('carte', 'Carte in aria', 'epico', function () { return '<g class="av-galla">' + [[32, 60, -22, '♥', '#c9302a'], [206, 70, 18, '♠', K], [24, 150, 14, '♣', K], [214, 158, -14, '♦', '#c9302a'], [54, 14, 24, '♦', '#c9302a'], [186, 12, -20, '♠', K]].map(function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ')"><rect x="-10" y="-14" width="20" height="28" rx="2.5" fill="#fffaf0" stroke="' + K + '" stroke-width="2.4"/><text x="0" y="6" text-anchor="middle" font-size="17" font-family="serif" fill="' + q[4] + '">' + q[3] + '</text></g>'; }).join('') + '</g>'; }, 'La Bisca der Tromba');
  EF('monete', 'Piove GGB', 'leggendario', function () { return '<g class="av-monete">' + [[30, 30], [58, 120], [196, 20], [214, 110], [22, 210], [206, 226], [172, 60], [66, 60]].map(function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ')">' + c(0, 0, 10, '@ORO', 2.4) + '<svg x="-6" y="-6" width="12" height="12" viewBox="205 237 649 616" color="#5a3a08">' + GLIFO + '</svg></g>'; }).join('') + '</g>'; });

  /* ── sfondi ── */
  function F(id, nome, rar, f, da) { P('sfondo.' + id, nome, rar, f, da); }
  F('scacchi', 'Scacchi', 'comune', function (k) { var s = '', x, y; for (y = 0; y < 8; y++) for (x = 0; x < 6; x++) if ((x + y) % 2) s += '<path d="M' + x * 40 + ' ' + (y * 40 - 20) + 'h40v40h-40Z"/>'; return '<g fill="' + scuro(k, .16) + '">' + s + '</g>'; });
  F('raggi', 'Raggi', 'comune', function (k) { var s = '', i; for (i = 0; i < 12; i++) { var a = i * Math.PI / 6, b = a + Math.PI / 12; s += 'M120 130 L' + (120 + Math.cos(a) * 300).toFixed(0) + ' ' + (130 + Math.sin(a) * 300).toFixed(0) + ' L' + (120 + Math.cos(b) * 300).toFixed(0) + ' ' + (130 + Math.sin(b) * 300).toFixed(0) + ' Z '; } return '<g class="av-raggi">' + liscio(s, chiaro(k, .28)) + '</g>'; });
  F('mattoni', 'Muro', 'comune', function () { var s = '', y, x; for (y = 0; y < 16; y++) for (x = -1; x < 6; x++) s += '<path d="M' + (x * 48 + (y % 2) * 24 + 2) + ' ' + (y * 20 - 18) + 'h44v16h-44Z" fill="' + ['#8f3f2c', '#9c4a33', '#83382a'][(x * 7 + y * 5 + 21) % 3] + '"/>'; return '<path d="M0 -20H240V300H0Z" fill="#4a2018"/>' + s; });
  F('tavolo', 'Tavolo verde', 'raro', function () { return '<path d="M0 -20H240V300H0Z" fill="#14573a"/>' + tratto('M-20 60 Q120 -40 260 60 M-20 84 Q120 -14 260 84', '#e4b33c', 3) + '<g font-size="46" font-family="serif" fill="#0e4029" text-anchor="middle"><text x="34" y="150">♠</text><text x="206" y="150">♦</text><text x="34" y="236">♥</text><text x="206" y="236">♣</text></g>'; }, 'La Bisca der Tromba');
  F('tramonto', 'Tramonto di Medellín', 'epico', function () { return '<image href="' + X.radice + 'giochi/ritorno-al-gogobar/copertina.jpg" x="-560" y="-292" width="1052" height="592" preserveAspectRatio="xMidYMid slice"/>'; }, 'Ritorno al GoGoBar');
  F('greppo', 'Il greppo di notte', 'epico', function () { var s = '', i; [[14, 26], [52, 18], [96, 14], [150, 15], [194, 20], [228, 28]].forEach(function (q, j) { s += '<path d="M' + (q[0] - q[1] / 2) + ' -20h' + q[1] + 'l4 330h-' + (q[1] + 8) + 'Z" fill="' + (j % 2 ? '#141c1e' : '#0c1214') + '"/>'; }); return '<path d="M0 -20H240V300H0Z" fill="#27363a"/>' + s + '<g class="av-nebbia">' + e(60, 200, 150, 34, '#6d8287').replace('/>', ' opacity=".35"/>') + e(190, 150, 130, 26, '#6d8287').replace('/>', ' opacity=".28"/>') + '</g><path d="M0 262 Q60 246 120 258 T240 254 V300 H0Z" fill="#0c1214"/>'; }, 'Resident Crevil');
  F('festa', 'Notte di dadi', 'raro', function () { var s = '<path d="M0 -20H240V300H0Z" fill="#4b2f6b"/>'; [[30, 20, -14, 5], [108, -4, 20, 3], [196, 26, 12, 6], [20, 108, 18, 2], [222, 116, -20, 5], [36, 196, -8, 6], [212, 206, 24, 3]].forEach(function (q) { var l = { 2: [[-9, -9], [9, 9]], 3: [[-9, -9], [0, 0], [9, 9]], 5: [[-9, -9], [9, -9], [0, 0], [-9, 9], [9, 9]], 6: [[-9, -10], [9, -10], [-9, 0], [9, 0], [-9, 10], [9, 10]] }[q[3]]; s += '<g transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ')"><rect x="-19" y="-17" width="40" height="40" rx="9" fill="#2f1b47"/><rect x="-20" y="-20" width="40" height="40" rx="9" fill="#f2ead6"/>' + l.map(function (z) { return c(z[0], z[1], 3.8, '#4b2f6b'); }).join('') + '</g>'; }); return s; }, 'GoGoBarty');
  F('telecom', 'Torre Telecom', 'raro', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/torre-telecom.webp', 136, -14, 108, 282) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>' + tratto('M10 286 h34 M78 286 h34 M146 286 h34 M214 286 h34', '#f2ead6', 4); }, 'Corri Marf!');
  F('idrico', 'Centro Idrico', 'raro', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/centro-idrico.webp', -14, -6, 156, 276) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>' + tratto('M10 286 h34 M78 286 h34 M146 286 h34 M214 286 h34', '#f2ead6', 4); }, 'Corri Marf!');
  F('palazzone', 'Er palazzone', 'raro', function () { return img('giochi/corri-marf/palazzo/facciata.webp', -4, -50, 248, 354); }, 'Corri Marf!');
  F('568', 'Davanti al 568', 'epico', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/bar-568.webp', -88, -16, 416, 281) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>' + tratto('M10 286 h34 M78 286 h34 M146 286 h34 M214 286 h34', '#f2ead6', 4); }, 'Corri Marf!');
  F('laurentina', 'Capolinea Laurentina', 'epico', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/metro-laurentina.webp', -44, -8, 322, 277) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>' + tratto('M10 286 h34 M78 286 h34 M146 286 h34 M214 286 h34', '#f2ead6', 4); }, 'Corri Marf!');
  F('kebab', 'Pizzeria Kebab', 'epico', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/pizzeria-kebab.webp', -36, -8, 312, 275) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>' + tratto('M10 286 h34 M78 286 h34 M146 286 h34 M214 286 h34', '#f2ead6', 4); }, 'Corri Marf!');
  F('colombo', 'La Colombo di notte', 'epico', function () { return '<path d="M0 -20H240V300H0Z" fill="#141a33"/>' + c(196, 24, 17, '#f6e7b0') + c(189, 19, 15, '#141a33') + [[20, 20], [60, 44], [96, 6], [140, 30], [222, 70], [34, 84]].map(function (q) { return c(q[0], q[1], 1.6, '#fff'); }).join('') + unite(palle([[8, 128, 26], [44, 122, 22], [80, 130, 20], [160, 130, 20], [196, 122, 24], [234, 128, 26]]), '#0f2a22') + '<path d="M98 140 H142 L300 300 H-60 Z" fill="#2c2f3d"/>' + liscio('M118 146 h4 l2 16 h-8 Z M115 174 h10 l4 26 h-18 Z M109 216 h22 l8 44 h-38 Z', '#f2ead6') + '<g class="av-pulsa">' + c(66, 190, 5, '#fff6c0') + c(78, 190, 5, '#fff6c0') + e(72, 192, 26, 9, '#fff2b8').replace('/>', ' opacity=".25"/>') + '</g>' + c(176, 182, 4, '#ff3b2a') + c(186, 182, 4, '#ff3b2a'); }, 'La Bisca der Tromba');
  F('casapapi', 'Casa di Papi', 'leggendario', function () { return '<path d="M0 -20H240V300H0Z" fill="#1d0f10"/><path d="M0 -20H240V226H0Z" fill="#33191a"/>' + [20, 60, 100, 140, 180, 220].map(function (x) { return liscio('M' + (x - 1) + ' -20h2v246h-2Z', '#241112'); }).join('') + '<g class="av-trema">' + e(120, 70, 150, 130, '#ff5a2a').replace('/>', ' opacity=".13"/>') + e(42, 118, 40, 46, '#ffb04a').replace('/>', ' opacity=".22"/>') + e(204, 118, 36, 46, '#ffb04a').replace('/>', ' opacity=".22"/>') + '</g><path d="M22 -20 H92 V96 H22 Z" fill="#0a0709" stroke="#120a0a" stroke-width="7"/><path d="M57 -20 V96 M22 40 H92" stroke="#120a0a" stroke-width="5"/><g class="av-papi">' + c(44, 62, 3.4, '#fff') + c(56, 62, 3.4, '#fff') + '</g>' + img('giochi/resident-crevil/texture/ps1/polaroid-papi.png', 168, 20, 36, 44, 'rotate(-7 186 40)') + img('giochi/resident-crevil/texture/ps1/polaroid-papi.png', 200, 52, 30, 37, 'rotate(9 214 70)') + [[42, 150], [204, 150]].map(function (q) { return p('M' + (q[0] - 7) + ' ' + (q[1] - 22) + ' h14 v30 h-14 Z', '#e6dcc0') + '<g class="av-fiamma">' + liscio('M' + q[0] + ' ' + (q[1] - 48) + ' q12 16 0 25 q-12 -9 0 -25 Z', '#ffb84a') + '</g>'; }).join('') + '<path d="M0 226H240V300H0Z" fill="#150a0a"/><path d="M12 158 H72 V166 H12 Z M176 158 H236 V166 H176 Z" fill="#4a2a1c" stroke="' + K + '" stroke-width="3"/>' + liscio('M96 232 q24 -8 52 0 q20 10 -10 14 q-46 6 -42 -14 Z', '#7a1414', 'opacity=".8"'); }, 'Resident Crevil');
  F('jackpot', 'Jackpot', 'leggendario', function () { var s = '<path d="M0 -20H240V300H0Z" fill="#7a1414"/>', x, y, q = ['ggb', 'neko', 'canna', 'tromba']; for (x = 0; x < 3; x++) { s += '<path d="M' + (6 + x * 78) + ' -20h72v320h-72Z" fill="#fbf3de" stroke="@ORO" stroke-width="5"/>'; for (y = 0; y < 4; y++) s += img('giochi/bisca-del-tromba/assets/slot/' + (y === 1 ? 'ggb' : q[(x + y * 2 + (y > 1)) % 4]) + '.webp', 12 + x * 78, -14 + y * 78, 60, 60); } return s + '<path d="M0 60 H240 V128 H0 Z" fill="none" stroke="#d2452f" stroke-width="5" class="av-papi"/>'; }, 'La Bisca der Tromba');
  F('caveau', 'Tutto oro', 'leggendario', function () { var s = '', i; for (i = 0; i < 12; i++) { var a = i * Math.PI / 6, b = a + Math.PI / 12; s += 'M120 130 L' + (120 + Math.cos(a) * 300).toFixed(0) + ' ' + (130 + Math.sin(a) * 300).toFixed(0) + ' L' + (120 + Math.cos(b) * 300).toFixed(0) + ' ' + (130 + Math.sin(b) * 300).toFixed(0) + ' Z '; } return '<path d="M0 -20H240V300H0Z" fill="@ORO"/><g class="av-raggi">' + liscio(s, '#fff3b8', 'opacity=".55"') + '</g>'; });

  /* ── montaggio ── */
  function base() {
    return { pelle: COLORI.pelle[1], colcap: COLORI.capelli[1], colocc: COLORI.occhi[0], colvest: COLORI.vestito[0], colsfo: COLORI.sfondo[2],
      viso: 'viso.tondo', capelli: 'capelli.corti', sopr: 'sopr.dritte', occhi: 'occhi.puntini', naso: 'naso.punto', bocca: 'bocca.sorriso', vestito: 'vestito.maglietta' };
  }
  function ha(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function diSerie(nome) {
    var h = 7; String(nome || '').split('').forEach(function (x) { h = (h * 31 + x.charCodeAt(0)) >>> 0; });
    function scegli(l) { h = (h * 1103515245 + 12345) >>> 0; return l[(h >>> 8) % l.length]; }
    var a = base();
    a.pelle = scegli(COLORI.pelle.slice(0, 6)); a.colcap = scegli(COLORI.capelli.slice(0, 7)); a.colocc = scegli(COLORI.occhi); a.colvest = scegli(COLORI.vestito); a.colsfo = scegli(COLORI.sfondo);
    CATEGORIE.forEach(function (k) {
      var l = Object.keys(PEZZI).filter(function (i) { return PEZZI[i].cat === k.id && !PEZZI[i].prezzo; });
      if (l.length) a[k.id] = scegli(l);
    });
    return a;
  }
  function pulisci(av) {
    var a = base(), b = {}; av = av || {};
    [['pelle', 'pelle'], ['colcap', 'capelli'], ['colocc', 'occhi'], ['colvest', 'vestito'], ['colsfo', 'sfondo']].forEach(function (q) { b[q[0]] = COLORI[q[1]].indexOf(av[q[0]]) < 0 ? a[q[0]] : av[q[0]]; });
    CATEGORIE.forEach(function (k) {
      var i = av[k.id];
      if (typeof i === 'string' && ha(PEZZI, i) && PEZZI[i].cat === k.id) b[k.id] = i;
      else if (!k.vuoto) b[k.id] = a[k.id];
    });
    return b;
  }
  function pesca(l) { return l[Math.floor(Math.random() * l.length)]; }
  function caso(ids) {
    var a = {}, tutti = ids || Object.keys(PEZZI);
    a.pelle = pesca(COLORI.pelle.slice(0, 6)); a.colcap = pesca(COLORI.capelli); a.colocc = pesca(COLORI.occhi); a.colvest = pesca(COLORI.vestito); a.colsfo = pesca(COLORI.sfondo);
    CATEGORIE.forEach(function (k) {
      var l = tutti.filter(function (i) { return PEZZI[i] && PEZZI[i].cat === k.id; });
      if (l.length && !(k.vuoto && Math.random() < (/capelli|sopr|naso/.test(k.id) ? .08 : .6))) a[k.id] = pesca(l);
    });
    return a;
  }
  function manica(x0, y0, x1, y1, x2, y2, v, a) {
    var col = v.lun ? v.m : a.pelle, luce = ' transform="translate(-2 -1.2)"';
    var d = 'M' + x0 + ' ' + y0 + ' Q' + x1 + ' ' + y1 + ' ' + x2 + ' ' + y2, xm = (x0 + 2 * x1 + x2) / 4, ym = (y0 + 2 * y1 + y2) / 4;
    var s = tratto(d, K, 23) + tratto(d, scuro(col, .24), 17) + '<g' + luce + '>' + tratto(d, col, 12.5) + '</g>';
    if (!v.lun && !v.nuda) { var m = 'M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + ((y0 + y1) / 2) + ' ' + xm + ' ' + ym; s += tratto(m, K, 26) + tratto(m, scuro(v.m, .24), 20) + '<g' + luce + '>' + tratto(m, v.m, 15.5) + '</g>'; }
    return s;
  }
  // lato: -1 a sinistra di chi guarda, 1 a destra. stretta: il pugno chiuso attorno all'oggetto
  function mano(x, y, v, a, lato, stretta) {
    var col = v.guanti || (v.zampe ? '#f6f1e6' : a.pelle), om = scuro(col, .42);
    var s = v.lun ? tratto('M' + (x - 8 * 1) + ' ' + (y - 9) + ' L' + (x + 8) + ' ' + (y - 9), K, 9) + tratto('M' + (x - 8) + ' ' + (y - 9) + ' L' + (x + 8) + ' ' + (y - 9), v.polso || scuro(v.m, .12), 4) : '';
    if (stretta) {
      s = '';
      s += '<g transform="rotate(-8 ' + x + ' ' + y + ')">' + p('M' + (x - 11) + ' ' + (y - 5) + ' Q' + (x - 11) + ' ' + (y - 11) + ' ' + (x - 4) + ' ' + (y - 11) + ' H' + (x + 6) + ' Q' + (x + 12) + ' ' + (y - 11) + ' ' + (x + 12) + ' ' + (y - 4) + ' V' + (y + 5) + ' Q' + (x + 12) + ' ' + (y + 11) + ' ' + (x + 5) + ' ' + (y + 11) + ' H' + (x - 4) + ' Q' + (x - 11) + ' ' + (y + 11) + ' ' + (x - 11) + ' ' + (y + 5) + ' Z', col);
      s += v.zampe ? tratto('M' + (x + 11) + ' ' + (y - 4) + ' h-8 M' + (x + 11) + ' ' + (y + 3) + ' h-8', '#d2452f', 2.4) : tratto('M' + (x + 11) + ' ' + (y - 4.5) + ' h-10 M' + (x + 11.5) + ' ' + (y + .5) + ' h-10 M' + (x + 11) + ' ' + (y + 5.5) + ' h-9', om, 1.8);
      return s + '<ellipse cx="' + (x - 6) + '" cy="' + (y - 3) + '" rx="4.4" ry="7" transform="rotate(-38 ' + (x - 6) + ' ' + (y - 3) + ')" fill="' + col + '" stroke="' + K + '" stroke-width="2.2"/></g>';
    }
    s += '<ellipse cx="' + (x - lato * 8) + '" cy="' + (y + 1) + '" rx="4" ry="7.5" transform="rotate(' + lato * -24 + ' ' + (x - lato * 8) + ' ' + (y + 1) + ')" fill="' + col + '" stroke="' + K + '" stroke-width="2.6"/>';
    s += p('M' + (x - 9) + ' ' + (y - 4) + ' Q' + (x - 9) + ' ' + (y - 9) + ' ' + x + ' ' + (y - 9) + ' Q' + (x + 9) + ' ' + (y - 9) + ' ' + (x + 9) + ' ' + (y - 4) + ' L' + (x + 8) + ' ' + (y + 8) + ' Q' + (x + 6) + ' ' + (y + 14) + ' ' + x + ' ' + (y + 13) + ' Q' + (x - 6) + ' ' + (y + 14) + ' ' + (x - 8) + ' ' + (y + 8) + ' Z', col);
    s += tratto('M' + (x - 2.6) + ' ' + (y + 5) + ' v7 M' + (x + 2.8) + ' ' + (y + 5) + ' v7', v.zampe ? '#d2452f' : om, v.zampe ? 2.4 : 1.8);
    return s + tratto('M' + (x - lato * 5) + ' ' + (y - 5) + ' Q' + (x - lato * 9) + ' ' + (y - 1) + ' ' + (x - lato * 7) + ' ' + (y + 4), col, 3);
  }
  function svg(av, o) {
    o = o || {}; av = av || base();
    var i = 'av' + (++n) + '_', a = Object.assign(base(), av, { i: i });
    CATEGORIE.forEach(function (k) { if (k.vuoto && !av[k.id]) a[k.id] = ''; });
    function fa(cat, col) { var z = a[cat] && PEZZI[a[cat]]; return z ? z.f(col, a) : ''; }
    var forma = fa('viso'), v = fa('vestito', a.colvest) || {}, h = fa('capelli', a.colcap) || {}, t = fa('testa') || {}, sp = fa('spalla') || '';
    var inMano = fa('mano'), alza = !!inMano;
    var s = '';
    if (o.sfondo !== false) s += '<path d="M-60 -60H300V360H-60Z" fill="' + a.colsfo + '"/>' + (a.sfondo ? '' : '<path d="M-60 -60H300V360H-60Z" fill="url(#' + i + 'l)"/>') + fa('sfondo', a.colsfo);
    if (sp.dietro) s += sp.dietro;
    if (o.sfondo !== false) s += e(120, 283, 52, 7, K).replace('/>', ' opacity=".28"/>');
    // dietro alla testa
    var mx = t.maschera, clip = t.copre ? ' clip-path="url(#' + i + 'c)"' : '';
    if (!mx && h.r) s += '<g' + clip + '>' + h.r + '</g>';
    if (t.r) s += t.r;
    // gambe
    ['M106 224 L105 264', 'M134 224 L135 264'].forEach(function (d) { var g = v.g || '#3b4a63'; s += tratto(d, K, 26) + tratto(d, scuro(g, .26), 20) + '<g transform="translate(-2.4 0)">' + tratto(d, g, 14.5) + '</g>'; if (v.corti) { var gp = d.replace(/L(\S+) 264/, 'L$1 262').replace(/M(\S+) 224/, 'M$1 250'); s += tratto(gp, K, 23) + tratto(gp, scuro(a.pelle, .2), 17) + '<g transform="translate(-2 0)">' + tratto(gp, a.pelle, 12) + '</g>'; } if (v.riga) s += tratto(d.replace('106', '100').replace('105', '99').replace('134', '140').replace('135', '141'), v.riga, 4); });
    var sc = v.s || '#efe6d2';
    ['', ' transform="translate(240 0) scale(-1 1)"'].forEach(function (g) { s += '<g' + g + '>' + p('M88 279 Q87 263 104 262 Q118 261 118 272 V279 Z', sc) + p('M87 278 H119 V283 H87 Z', scuro(sc, .5), 2.4) + tratto('M101 266 l7 2 M99 270 l8 2', scuro(sc, .5), 2) + '</g>'; });
    // braccio sinistro, busto
    s += manica(92, 172, 66, 186, 66, 212, v, a) + mano(65, 219, v, a, -1);
    if (alza) s += manica(148, 172, 172, 212, 182, 198, v, a); else s += manica(148, 172, 174, 186, 174, 212, v, a) + mano(175, 219, v, a, 1);
    s += '<clipPath id="' + i + 'b"><path d="' + BUSTO + '"/></clipPath>' + p(BUSTO, v.b || a.colvest, 6) + '<g clip-path="url(#' + i + 'b)"><path d="' + BUSTO + '" fill="' + (v.b || a.colvest) + '"/>' + (v.t || '') + '<path d="M143 150 Q150 196 141 240 H170 V150 Z" fill="#1a0c08" opacity=".16"/>' + e(120, 157, 36, 11, '#1a0c08').replace('/>', ' opacity=".22"/>') + '</g><path d="' + BUSTO + '" fill="none" stroke="' + K + '" stroke-width="3"/>';
    if (v.o) s += v.o;
    // testa
    s += '<defs><path id="' + i + 'f" d="' + forma + '"/><clipPath id="' + i + 'v"><use href="#' + i + 'f"/></clipPath><clipPath id="' + i + 'c"><path d="M-60 68H300V360H-60Z"/></clipPath></defs>';
    if (!mx) {
      s += e(67, 112, 9, 12, a.pelle, 3) + e(173, 112, 9, 12, a.pelle, 3) + tratto('M64 108 Q70 112 66 118 M176 108 Q170 112 174 118', scuro(a.pelle, .3), 2);
      s += '<g clip-path="url(#' + i + 'v)"><use href="#' + i + 'f" fill="' + scuro(a.pelle, .15) + '"/><use href="#' + i + 'f" fill="' + a.pelle + '" transform="translate(-5 -4)"/>' + (h.d ? '<path d="M60 40 H180 V94 Q120 78 60 94 Z" fill="' + scuro(a.pelle, .3) + '" opacity=".3"/>' : '') + e(92, 76, 15, 8, '#fff').replace('/>', ' opacity=".16" transform="rotate(-28 92 76)"/>') + '</g><use href="#' + i + 'f" fill="none" stroke="' + K + '" stroke-width="3.5"/>';
      s += '<g clip-path="url(#' + i + 'v)">' + e(84, 130, 11, 7, '#e8604a').replace('/>', ' opacity=".22"/>') + e(156, 130, 11, 7, '#e8604a').replace('/>', ' opacity=".22"/>') + '</g>';
      s += fa('barba', a.colcap) + fa('bocca') + fa('naso');
      var occ = fa('occhi', a.colocc), sotto = a.occhi === 'occhi.laser';
      if (!sotto) s += occ;
      if (h.d) s += '<g' + clip + '>' + h.d + '</g>';
      s += fa('sopr', a.colcap) + fa('occhiali') + (sotto ? occ : '');
    }
    if (t.d) s += t.d;
    s += typeof sp === 'string' ? sp : sp.davanti || '';
    if (alza) s += inMano + mano(182, 198, v, a, 1, true);
    s += fa('effetto');
    var oro = '<linearGradient id="' + i + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe9a0"/><stop offset=".45" stop-color="#e4b33c"/><stop offset="1" stop-color="#a86f14"/></linearGradient><linearGradient id="' + i + 'p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3bf"/><stop offset=".5" stop-color="#efc24e"/><stop offset="1" stop-color="#b77c18"/></linearGradient>';
    oro += '<radialGradient id="' + i + 'l" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fff6e0" stop-opacity=".42"/><stop offset=".55" stop-color="#fff6e0" stop-opacity="0"/><stop offset="1" stop-color="#1a0c08" stop-opacity=".3"/></radialGradient>';
    s = s.replace(/@ORO2/g, 'url(#' + i + 'p)').replace(/@ORO/g, 'url(#' + i + 'o)');
    var vb = { intero: '0 -20 240 320', busto: '20 -20 200 200', faccia: '50 28 140 140' }[o.ritaglio || 'intero'];
    return '<svg class="avatar' + (o.fermo ? ' fermo' : '') + '" viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>' + oro + '</defs>' + s + '</svg>';
  }
  function valore(av) { return CATEGORIE.reduce(function (s, k) { var z = PEZZI[av[k.id]]; return s + (z ? z.prezzo : 0); }, 0); }

  /* ── le skin del gatto della home: la foto del maneki neko (anche ridipinta, in risorse/img/gatti/) più, se serve, i pezzi disegnati sopra ── */
  var GATTI = {}, PREZZO_GATTO = 10000;
  // tutto nelle misure della foto (689 x 900). dietro = sotto il gatto (roba tenuta in zampa), davanti = sopra, orecchie = le orecchie tornano davanti al cappello
  function Z(id, nome, file, f) { GATTI[id] = { nome: nome, prezzo: id === 'classico' ? 0 : PREZZO_GATTO, file: file || 'maneki-neko', f: f }; }
  // una forma smaltata come la ceramica del gatto: colore sfumato, bordo in ombra, riflesso lucido. lux = [x, y, rx, ry, giro]
  function smalto(d, col, lux, o) {
    var i = 'sm' + (++n), oro = col === '@ORO';
    var st = oro ? ['#fff0b4', '#dba532', '#7d4d0a'] : [chiaro(col, .28), col, scuro(col, .5)];
    return '<g' + (o || '') + '><linearGradient id="' + i + 'g" x1=".15" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="' + st[0] + '"/><stop offset=".45" stop-color="' + st[1] + '"/><stop offset="1" stop-color="' + st[2] + '"/></linearGradient><clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'
      + '<path d="' + d + '" fill="url(#' + i + 'g)"/><g clip-path="url(#' + i + ')"><path d="' + d + '" fill="none" stroke="' + (oro ? '#5a3405' : scuro(col, .75)) + '" stroke-width="26" opacity=".5" filter="url(#@SF)"/>'
      + (lux || []).map(function (q) { return '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="' + q[2] + '" ry="' + q[3] + '" transform="rotate(' + (q[4] || 0) + ' ' + q[0] + ' ' + q[1] + ')" fill="#fff" opacity="' + (oro ? .75 : .5) + '" filter="url(#@SP)"/>'; }).join('')
      + '</g><path d="' + d + '" fill="none" stroke="' + (oro ? '#5a3405' : scuro(col, .72)) + '" stroke-width="4"/></g>';
  }
  function perla(x, y, r, col) { return smalto('M' + (x - r) + ' ' + y + ' a' + r + ' ' + r + ' 0 1 0 ' + r * 2 + ' 0 a' + r + ' ' + r + ' 0 1 0 ' + -r * 2 + ' 0 Z', col, [[x - r * .3, y - r * .4, r * .32, r * .2, -30]]); }
  function appoggio(x, y, rx, ry) { return '<g clip-path="url(#@SC)">' + e(x, y, rx, ry, '#1a0c08').replace('/>', ' opacity=".5" filter="url(#@SG)"/>') + '</g>'; }   // l'ombra che la roba fa sul gatto
  function occhiG(f) { return f(233, 249) + f(464, 246); }
  var IN_ZAMPA = 'translate(78 322) ';     // il pugno alzato: la roba esce da qui, dietro la zampa

  Z('classico', 'Classico'); Z('nero', 'Nero', 'gatti/nero'); Z('oro', 'Tutto d\'oro', 'gatti/oro'); Z('giada', 'Giada', 'gatti/giada'); Z('rosa', 'Rosa', 'gatti/rosa'); Z('blu', 'Blu di notte', 'gatti/blu');
  Z('porcellana', 'Porcellana della nonna', 'gatti/porcellana'); Z('pixel', 'Ritorno al Gattobar', 'gatti/pixel');
  Z('crepe', 'Rotto e aggiustato', 'gatti/nero', function () {
    var d = 'M112 128 L150 190 L138 238 L186 286 L170 330 M186 286 L262 300 L290 352 M560 380 L520 430 L548 486 L500 540 L540 620 L508 690 M500 540 L446 560 M548 486 L606 500 M470 110 L452 160 L486 196 M90 620 L140 664 L126 730 L190 800 L176 890 M140 664 L196 650';
    return { davanti: '<g fill="none"><path d="' + d + '" stroke="#3a2203" stroke-width="13" opacity=".6"/><path d="' + d + '" stroke="@ORO" stroke-width="8"/><path d="' + d + '" stroke="#fff3c4" stroke-width="2" transform="translate(-1.5 -1.5)"/></g>' };
  });
  Z('crivo', 'Crivo', 'gatti/giada', function () {
    return { davanti: appoggio(345, 186, 235, 26) + smalto('M116 176 C84 20 190 -92 330 -92 C372 -132 470 -118 484 -62 C578 -14 602 80 574 176 Q345 92 116 176 Z', '#4a3550', [[235, -20, 74, 20, -38], [430, -78, 34, 10, 18]])
      + '<path d="M232 -58 Q182 20 188 112 M330 -88 Q316 0 322 92 M448 -84 Q472 10 466 106" fill="none" stroke="#21142a" stroke-width="7" opacity=".55"/>'
      + smalto('M104 190 Q345 92 586 190 L580 126 Q345 34 110 126 Z', '#5d4465', [[210, 116, 60, 9, -14]]), orecchie: 1 };
  });
  Z('tromba', 'Er Tromba', '', function () {
    var carte = [[-34, 'A', '♠', K], [-17, 'K', '♦', '#c9302a'], [0, 'Q', '♣', K], [17, 'J', '♥', '#c9302a']].map(function (q) { return '<g transform="' + IN_ZAMPA + 'rotate(' + (q[0] - 38) + ')"><rect x="-46" y="-232" width="92" height="140" rx="10" fill="#fffaf0" stroke="#2a2118" stroke-width="4"/><text x="-26" y="-196" font-size="36" font-family="Georgia,serif" font-weight="700" fill="' + q[3] + '" text-anchor="middle">' + q[1] + '</text><text x="6" y="-128" font-size="66" font-family="serif" fill="' + q[3] + '" text-anchor="middle">' + q[2] + '</text></g>'; }).join('');
    return { dietro: carte, davanti: appoggio(348, 112, 130, 20) + '<g transform="rotate(5 348 90)">' + smalto('M262 86 C254 -30 262 -58 348 -58 C434 -58 442 -30 434 86 Z', '#2a2530', [[292, 0, 13, 44, 6], [350, -44, 50, 7]]) + smalto('M261 84 L259 48 Q348 66 437 48 L435 84 Z', '#c9932c', [[300, 66, 26, 7]]) + smalto('M204 78 Q196 104 250 108 Q348 124 446 108 Q500 104 492 78 Q440 92 348 92 Q256 92 204 78 Z', '#2a2530', [[270, 99, 44, 5, 4]]) + '</g>'
      + smalto('M350 500 L236 452 Q218 500 236 548 Z', '#1f1a24', [[266, 482, 22, 8, 22]]) + smalto('M350 500 L464 452 Q482 500 464 548 Z', '#1f1a24', [[414, 478, 22, 7, -22]]) + perla(350, 500, 25, '#c9932c') };
  });
  Z('marf', 'Marf', '', function () {
    var d = 'M178 168 q-44 -22 -18 -66 q-28 -48 26 -72 q4 -52 62 -48 q24 -48 76 -28 q42 -34 84 0 q56 -14 74 32 q56 4 56 54 q44 30 14 72 q18 42 -22 58 q-22 22 -44 -6 q-24 24 -50 -4 q-28 26 -54 -2 q-30 26 -56 0 q-28 24 -52 0 q-24 26 -48 6 q-26 24 -48 4 Z';
    var r = [[204, 118, 1], [236, 62, -1], [296, 28, 1], [366, 14, -1], [428, 46, 1], [482, 92, -1], [276, 104, -1], [342, 84, 1], [410, 112, -1], [500, 140, 1], [232, 150, -1], [330, 142, 1]].map(function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[2] + ' 1)"><path d="M-30 14 C-34 -24 22 -34 28 0 C30 24 -8 26 -8 6 C-8 -6 10 -8 12 2" fill="none" stroke="#0e0a11" stroke-width="7" opacity=".75"/><path d="M-22 4 C-20 -18 12 -24 20 -4" fill="none" stroke="#8d8399" stroke-width="5" opacity=".6"/></g>'; }).join('');
    return { davanti: appoggio(345, 176, 190, 24) + smalto(d, '#2b2430', [[262, 8, 40, 10, -30], [390, -14, 36, 8, 8]]) + r };
  });
  Z('fumato', 'Dopo le undici', '', function () {
    return { davanti: occhiG(function (x, y) { return '<path d="M' + (x - 72) + ' ' + (y + 2) + ' Q' + (x - 10) + ' ' + (y - 74) + ' ' + (x + 68) + ' ' + (y - 6) + ' Q' + x + ' ' + (y + 22) + ' ' + (x - 72) + ' ' + (y + 2) + ' Z" fill="url(#@PAL)" stroke="#1c1410" stroke-width="6"/><path d="M' + (x - 48) + ' ' + (y + 44) + ' Q' + x + ' ' + (y + 74) + ' ' + (x + 48) + ' ' + (y + 42) + '" fill="none" stroke="#c9302a" stroke-width="7" opacity=".55"/>'; })
      + '<g transform="rotate(26 462 374)">' + img('giochi/corri-marf/ogg/trifase.webp', 458, 196, 246, 184) + '</g><g class="av-fumo" filter="url(#@SP)">' + tratto('M700 268 q-34 -46 0 -90 q34 -44 0 -92 q-28 -40 6 -80', '#f3eee2', 20) + tratto('M682 262 q-30 -40 -6 -76 q26 -38 -6 -78', '#d9d2c2', 11) + '</g>' };
  });
  Z('papi', 'Papi', 'gatti/nero', function () {
    return { dietro: '<g class="av-nebbia">' + [[60, 760, 210, 90], [640, 700, 190, 100], [345, 860, 420, 80]].map(function (q) { return e(q[0], q[1], q[2], q[3], '#050407').replace('/>', ' opacity=".75" filter="url(#@SG)"/>'); }).join('') + '</g>',
      davanti: '<path d="M0 0 H689 V900 H0 Z" fill="#050407" opacity=".42" clip-path="url(#@SC)"/>' + occhiG(function (x, y) { return e(x, y, 66, 52, '#030205') + '<g class="av-papi">' + c(x, y, 50, '#fff').replace('/>', ' opacity=".55" filter="url(#@SG)"/>') + c(x, y, 17, '#fff') + '</g>'; }) + '<g class="av-nebbia">' + e(200, 880, 300, 60, '#0b0a0f').replace('/>', ' opacity=".9" filter="url(#@SG)"/>') + e(560, 870, 260, 60, '#0b0a0f').replace('/>', ' opacity=".85" filter="url(#@SG)"/>') + '</g>' };
  });
  Z('greppo', 'Morte sul greppo', '', function () {
    var d = 'M452 372 C450 410 442 440 450 462 C458 478 474 470 473 450 C472 424 470 404 474 370 Z';
    return { dietro: '<g transform="' + IN_ZAMPA + 'rotate(-19) scale(.86)">' + smalto('M-22 60 L-20 -150 H20 L22 60 Z', '#8a5528', [[-8, -70, 5, 60]]) + smalto('M-26 -138 H26 V-172 H-26 Z', '#5a5c66', [[-8, -156, 12, 5]]) + smalto('M-24 -170 L-26 -300 C-30 -400 -112 -420 -196 -352 C-150 -352 -100 -340 -86 -290 C-78 -250 -84 -210 -80 -170 Z', '#aeb4c0', [[-52, -270, 8, 74, 2]]) + '<path d="M-196 -352 C-150 -352 -100 -340 -86 -290 C-78 -250 -84 -210 -80 -170 L-66 -170 C-70 -214 -62 -256 -72 -298 C-90 -356 -146 -366 -196 -352 Z" fill="#eef1f5"/>' + smalto('M-196 -352 C-150 -352 -100 -340 -86 -290 C-80 -262 -82 -240 -82 -222 q22 12 24 -16 q10 -20 0 -62 C-72 -350 -120 -384 -196 -352 Z', '#b01a1a', [[-96, -334, 20, 5, 34]]) + '</g>',
      davanti: smalto(d, '#b01a1a', [[460, 440, 3, 16]]) + smalto('M150 598 q-12 34 6 60 q22 14 26 -14 q-6 -30 -32 -46 Z M600 560 q-16 20 -4 44 q20 12 24 -12 q0 -22 -20 -32 Z', '#b01a1a') };
  });
  Z('laser', 'Boss del Vitoscopio', '', function () {
    return { davanti: occhiG(function (x, y) { return '<g class="av-laser"><path d="M' + x + ' ' + (y - 16) + ' L' + (x + 900) + ' ' + (y + 250) + ' V' + (y + 350) + ' L' + x + ' ' + (y + 16) + ' Z" fill="#ff3b2a" opacity=".5" filter="url(#@SP)"/><path d="M' + x + ' ' + (y - 7) + ' L' + (x + 900) + ' ' + (y + 284) + ' V' + (y + 316) + ' L' + x + ' ' + (y + 7) + ' Z" fill="#fff"/></g>' + c(x, y, 54, '#ff3b2a').replace('/>', ' opacity=".7" filter="url(#@SG)"/>') + c(x, y, 24, '#fff'); }) };
  });
  Z('pescatore', 'Pescatore', 'gatti/blu', function () {
    return { dietro: '<g transform="' + IN_ZAMPA + 'rotate(-24)">' + img('giochi/corri-marf/ogg/pesce-spada.webp', -250, -92, 500, 185, 'translate(-4 -196) rotate(90)') + '</g>',
      davanti: appoggio(345, 128, 250, 24) + smalto('M236 78 C222 -58 300 -74 345 -74 C390 -74 468 -58 454 78 Z', '#e3bd63', [[288, -10, 16, 44, 14]]) + smalto('M234 78 L236 34 Q345 58 454 34 L456 78 Z', '#c0392b', [[292, 60, 34, 7, 4]]) + smalto('M84 84 Q80 60 140 62 L236 74 Q345 100 454 74 L550 62 Q610 60 606 84 Q570 138 345 142 Q120 138 84 84 Z', '#edcd7c', [[200, 100, 74, 8, 9]]) + '<path d="M120 92 Q220 122 345 124 Q470 122 570 92" fill="none" stroke="#8f6a20" stroke-width="4" opacity=".6"/>', orecchie: 1 };
  });
  Z('festa', 'GoGoBarty', 'gatti/rosa', function () {
    function dado(x, y, r, pt) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' + smalto('M-52 -66 H52 Q66 -66 66 -52 V52 Q66 66 52 66 H-52 Q-66 66 -66 52 V-52 Q-66 -66 -52 -66 Z', '#fff8ea', [[-34, -46, 22, 7]]) + pt.map(function (q) { return c(q[0], q[1], 11, '#1f1a24'); }).join('') + '</g>'; }
    return { davanti: appoggio(352, 112, 96, 18) + '<g transform="rotate(7 350 100)">' + smalto('M262 104 L350 -152 L438 104 Q350 132 262 104 Z', '#7d4fb0', [[322, -10, 9, 84, 18]]) + '<clipPath id="@CO"><path d="M264 102 L350 -148 L436 102 Q350 130 264 102 Z"/></clipPath><g clip-path="url(#@CO)" stroke="#f0c14a" stroke-width="20" opacity=".9"><path d="M240 60 L460 -20 M240 -20 L460 -100 M240 140 L460 60"/></g>' + perla(350, -154, 32, '#d2452f') + '</g>' + dado(92, 822, -14, [[-30, -30], [30, -30], [0, 0], [-30, 30], [30, 30]]) + dado(604, 832, 11, [[-30, 30], [0, 0], [30, -30]]) };
  });
  Z('appuntato', 'L\'appuntato', '', function () {
    return { davanti: appoggio(345, 152, 200, 26) + smalto('M118 34 C120 -66 240 -104 345 -104 C450 -104 570 -66 572 34 C560 70 520 76 506 80 Q345 30 184 80 C170 76 130 70 118 34 Z', '#23263a', [[240, -46, 84, 17, -14]]) + smalto('M178 78 Q345 28 512 78 L508 124 Q345 76 182 124 Z', '#c0392b', [[250, 80, 52, 7, -10]]) + smalto('M170 126 Q345 66 520 126 Q500 182 345 172 Q190 182 170 126 Z', '#17171f', [[260, 124, 74, 9, -7]]) + smalto('M345 -86 Q374 -58 360 -34 Q402 -26 380 10 Q362 32 345 32 Q328 32 310 10 Q288 -26 330 -34 Q316 -58 345 -86 Z', '@ORO', [[334, -14, 8, 18]]), orecchie: 1 };
  });
  Z('re', 'Er Re', 'gatti/oro', function () {
    return { davanti: appoggio(345, 116, 130, 18) + smalto('M236 96 L206 -66 L276 6 L304 -98 L345 -14 L386 -98 L414 6 L484 -66 L454 96 Q345 62 236 96 Z', '@ORO', [[262, 40, 9, 32, -10], [352, 26, 34, 9]]) + smalto('M234 92 Q345 58 456 92 L452 130 Q345 98 238 130 Z', '#a8231f', [[290, 92, 36, 6, -8]]) + [[206, -74, '#d2452f'], [304, -106, '#3a78b8'], [386, -106, '#3f8a58'], [484, -74, '#d2452f']].map(function (q) { return perla(q[0], q[1], 17, q[2]); }).join('') + [[290, 102], [345, 96], [400, 102]].map(function (q) { return perla(q[0], q[1], 9, '#fff4d0'); }).join('') + perla(345, 44, 17, '#d2452f') + '<g class="av-luce">' + liscio('M440 -10 l9 27 27 9 -27 9 -9 27 -9 -27 -27 -9 27 -9 Z', '#fffbe6') + '</g>' };
  });
  Z('generale', 'Generalissimo', 'gatti/porcellana', function () {
    var i, s = appoggio(345, 128, 250, 26) + smalto('M392 -150 Q376 -262 470 -300 Q590 -318 612 -218 Q548 -246 512 -200 Q470 -132 392 -150 Z', '#f6efe0', [[500, -262, 44, 10, -14]]);
    s += smalto('M96 104 C178 40 196 -62 262 -124 Q345 -186 428 -124 C494 -62 512 40 594 104 Q470 80 345 100 Q220 80 96 104 Z', '#27407c', [[262, -40, 22, 66, 28]]) + '<path d="M118 98 Q230 66 345 84 Q460 66 572 98" fill="none" stroke="#6b4508" stroke-width="19"/><path d="M118 96 Q230 64 345 82 Q460 64 572 96" fill="none" stroke="@ORO" stroke-width="13"/>' + perla(345, -54, 46, '#c0392b') + perla(345, -54, 27, '#f6efe0') + perla(345, -54, 12, '#27407c');
    s += smalto('M345 366 C300 338 246 362 206 408 C262 424 312 412 345 384 C378 412 428 424 484 408 C444 362 390 338 345 366 Z', '#f3ead8', [[276, 384, 34, 6, -18]]);
    for (i = 0; i < 3; i++) s += '<g transform="translate(' + (500 + i * 48) + ' ' + (612 - i * 10) + ') rotate(-6)">' + smalto('M-18 -34 H18 V6 L0 18 L-18 6 Z', ['#c0392b', '#3f8a58', '#7d4fb0'][i], [[-8, -20, 4, 9]]) + perla(0, 36, 21, '@ORO') + '</g>';
    return { davanti: s, orecchie: 1 };
  });
  function gatto(id, fermo) {
    var g = GATTI[id] || GATTI.classico, i = 'gt' + (++n) + '_', f = g.f ? g.f() : {}, foto = '<image href="' + X.radice + 'risorse/img/' + g.file + '.webp" width="689" height="900"' + (id === 'pixel' ? ' style="image-rendering:pixelated"' : '') + '/>';
    var s = (f.dietro || '') + foto + (f.davanti || '');
    if (f.orecchie) s += '<clipPath id="' + i + 'E"><path d="M72 226 L74 60 Q94 -4 158 8 L282 88 L262 104 Q176 124 118 214 Z M618 226 L618 60 Q594 -4 530 8 L412 88 L432 104 Q520 124 580 214 Z"/></clipPath><g clip-path="url(#' + i + 'E)">' + foto + '</g>';
    s = s.replace(/@ORO2|@ORO/g, 'url(#' + i + 'o)').replace(/@(SF|SP|SG|SC|PAL|CO)\b/g, i + '$1');
    function sfoca(q, k) { return '<filter id="' + i + q + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="' + k + '"/></filter>'; }
    return '<svg class="avatar gatto' + (fermo ? ' fermo' : '') + '" viewBox="-175 -310 1040 1210" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>' + sfoca('SF', 9) + sfoca('SP', 4) + sfoca('SG', 18)
      + '<clipPath id="' + i + 'SC"><path d="M78 235 L78 60 Q110 0 160 14 L275 90 H415 L530 12 Q590 0 612 60 L612 440 Q700 560 676 900 H20 Q0 600 60 480 L40 300 Z"/></clipPath><linearGradient id="' + i + 'PAL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f1e6"/><stop offset="1" stop-color="#cfc3b2"/></linearGradient>'
      + '<linearGradient id="' + i + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe9a0"/><stop offset=".45" stop-color="#e4b33c"/><stop offset="1" stop-color="#a86f14"/></linearGradient></defs>' + s + '</svg>';
  }

  // movimenti dei pezzi rari
  var st = document.createElement('style');
  st.textContent = '.avatar{display:block;overflow:hidden}.avatar [class^=av-]{transform-box:fill-box}'
    + '@media (prefers-reduced-motion:no-preference){.avatar:not(.fermo) .av-luce{transform-origin:center;animation:av-luce 2.4s ease-in-out infinite}.avatar:not(.fermo) .av-luce.lenta{animation-name:av-pulsa}'
    + '.avatar:not(.fermo) .av-galla{animation:av-galla 3s ease-in-out infinite}.avatar:not(.fermo) .av-gira{transform-origin:center;animation:av-gira 2s linear infinite}'
    + '.avatar:not(.fermo) .av-fumo{animation:av-fumo 3s ease-out infinite}.avatar:not(.fermo) .av-fiamma{transform-origin:bottom;animation:av-fiamma .5s ease-in-out infinite alternate}.avatar:not(.fermo) .av-fiamma.b{animation-duration:.37s}'
    + '.avatar:not(.fermo) .av-papi{animation:av-papi 5s steps(1) infinite}.avatar:not(.fermo) .av-laser{animation:av-laser .12s linear infinite alternate}.avatar:not(.fermo) .av-goccia{animation:av-goccia 2.6s ease-in infinite}'
    + '.avatar:not(.fermo) .av-moneta{transform-origin:center;animation:av-moneta 2.8s ease-in-out infinite}.avatar:not(.fermo) .av-pioggia{animation:av-pioggia .6s linear infinite}.avatar:not(.fermo) .av-monete{animation:av-monete 2.6s ease-in infinite}'
    + '.avatar:not(.fermo) .av-nebbia{animation:av-nebbia 9s ease-in-out infinite alternate}.avatar:not(.fermo) .av-polvere{animation:av-polvere 2.4s ease-out infinite}.avatar:not(.fermo) .av-dietro{animation:av-dietro 7s ease-in-out infinite}.avatar:not(.fermo) .av-jet{animation:av-jet 6s linear infinite}.avatar:not(.fermo) .av-dondola{transform-origin:bottom;animation:av-dondola 1.6s ease-in-out infinite alternate}.avatar:not(.fermo) .av-trema{animation:av-laser .4s linear infinite alternate}.avatar:not(.fermo) .av-pulsa{animation:av-laser 1.4s ease-in-out infinite alternate}}'
    + '@keyframes av-luce{0%,60%,100%{transform:scale(0)}80%{transform:scale(1.15) rotate(40deg)}}@keyframes av-pulsa{50%{transform:scale(1.18)}}@keyframes av-galla{50%{transform:translateY(-6px)}}@keyframes av-gira{to{transform:rotate(360deg)}}'
    + '@keyframes av-fumo{0%{opacity:0;transform:translateY(10px)}40%{opacity:.9}100%{opacity:0;transform:translateY(-16px)}}@keyframes av-fiamma{to{transform:scale(1.03,1.09)}}@keyframes av-papi{0%{opacity:1}92%{opacity:0}95%{opacity:1}97%{opacity:0}98%{opacity:1}}'
    + '@keyframes av-jet{0%{transform:translateX(-190px)}55%,100%{transform:translateX(330px)}}@keyframes av-dondola{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}@keyframes av-laser{to{opacity:.72}}@keyframes av-goccia{0%,30%{transform:none;opacity:1}100%{transform:translateY(80px);opacity:0}}@keyframes av-moneta{50%{transform:scaleX(.15)}}@keyframes av-pioggia{from{transform:translateY(-6px);opacity:.3}to{transform:translateY(16px);opacity:1}}'
    + '@keyframes av-monete{0%{transform:translateY(-34px);opacity:0}15%,85%{opacity:1}100%{transform:translateY(34px);opacity:0}}@keyframes av-nebbia{from{transform:translateX(-26px)}to{transform:translateX(26px)}}@keyframes av-polvere{to{transform:translate(14px,-22px);opacity:0}}@keyframes av-dietro{50%{transform:translateX(-5px)}}';
  st.setAttribute('data-resta', '');   // filodiffusione: resta quando si cambia pagina
  document.head.append(st);

  window.GoGoAvatar = Object.assign(X, { CATEGORIE: CATEGORIE, PEZZI: PEZZI, RARITA: RARITA, COLORI: COLORI, base: base, diSerie: diSerie, pulisci: pulisci, caso: caso, svg: svg, valore: valore, GATTI: GATTI, gatto: gatto });
})();
