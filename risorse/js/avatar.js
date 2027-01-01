/* ════════════════════════════════════════════════════════════════
   AVATAR: il personaggino di ogni account, fatto a pezzi.
   Script classico, senza dipendenze. Qui catalogo, prezzi, sfondi, gatti e la versione piatta in SVG; i gogome in 3D li fa gogome3d.js, caricato da solo quando serve.

   API (window.GoGoAvatar):
     CATEGORIE            → [{ id, nome, vuoto?, colore? }]  nell'ordine dell'editor
     PEZZI                → { idPezzo: { cat, nome, rar, prezzo, da? } }   (id = 'cat.nome', da non cambiare mai: finisce nel database)
     RARITA               → { serie, comune, raro, epico, leggendario, mitico }: { nome, prezzo }
     COLORI               → { pelle, capelli, occhi, vestito, sfondo }: liste di colori, gratis
     base()               → un avatar nuovo { pelle, colcap, colocc, colvest, colsfo, viso, capelli, ... }
     diSerie()            → l'avatar di chi non se l'è ancora fatto: neutro, uguale per tutti
     pulisci(av)          → lo stesso avatar con solo pezzi e colori che esistono (sempre, su quello che arriva dal database)
     caso(pezzi?)         → un avatar a caso, usando solo gli id passati (o tutti)
     svg(av, opzioni)     → stringa <svg>. opzioni: { ritaglio: 'intero' | 'busto' | 'faccia', fermo: true, sfondo: false }
     figura(av, vista)    → stringa HTML con la foto in 3D (vista: 'intero' | 'busto' | 'faccia' | 'corpo' | 'collo' | 'mano' | 'compagnia'); dopo averla messa in pagina: sviluppa(contenitore)
     miniatura(cat, id)   → stringa HTML con la miniatura già pronta di un pezzo ('' = senza)
     palco(dove, av)      → il gogome in 3D dal vivo: { metti(av), vista(nome), giro(), via() }. via() quando si toglie
     valore(av)           → quanto valgono i pezzi addosso
     GATTI, gatto(id, fermo) → le skin del gatto della home { id: { nome, prezzo } } e il loro disegno
     radice               → percorso della radice del sito, per le immagini
   Per aggiungere un pezzo: una riga P('cat.nome', 'Nome', 'rarità', disegno, 'gioco da cui viene') e la sua forma in gogome3d-*.js. Poi si rifanno le miniature: node risorse/gogome/rifai.js
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.GoGoAvatar) return;
  var me = document.currentScript;
  var X = { radice: me && /risorse\/js\//.test(me.src) ? new URL('../../', me.src).href : '' };
  var K = '#1a1408', n = 0, GLIFO;                                    // inchiostro dei contorni; contatore per gli id interni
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
    { id: 'corpo', nome: 'Corporatura' },
    { id: 'capelli', nome: 'Capelli', vuoto: 'Pelato', colore: ['colcap', 'capelli'] },
    { id: 'sopr', nome: 'Sopracciglia', vuoto: 'Senza', colore: ['colcap', 'capelli'] },
    { id: 'occhi', nome: 'Occhi', colore: ['colocc', 'occhi'] },
    { id: 'naso', nome: 'Naso', vuoto: 'Senza' },
    { id: 'bocca', nome: 'Bocca' },
    { id: 'barba', nome: 'Barba', vuoto: 'Rasato', colore: ['colcap', 'capelli'] },
    { id: 'segni', nome: 'Segni', vuoto: 'Pulito' },
    { id: 'vestito', nome: 'Vestiti', colore: ['colvest', 'vestito'] },
    { id: 'collo', nome: 'Al collo', vuoto: 'Niente' },
    { id: 'testa', nome: 'In testa', vuoto: 'Niente' },
    { id: 'occhiali', nome: 'Occhiali', vuoto: 'Niente' },
    { id: 'mano', nome: 'In mano', vuoto: 'Niente' },
    { id: 'spalla', nome: 'Compagnia', vuoto: 'Da solo' },
    { id: 'effetto', nome: 'Effetti', vuoto: 'Niente' },
    { id: 'sfondo', nome: 'Sfondo', vuoto: 'Tinta unita', colore: ['colsfo', 'sfondo'] }
  ];
  // gratis solo i pezzi del gogome neutro (base()); i comuni del corpo (CORPO) costano 100 GGB, gli altri comuni 1.000 (Leo, 01/01/2027)
  var NEUTRI = ['viso.tondo', 'corpo.medio', 'capelli.corti', 'sopr.dritte', 'occhi.puntini', 'naso.punto', 'bocca.sorriso', 'vestito.maglietta'];
  var CORPO = ['viso', 'corpo', 'capelli', 'sopr', 'occhi', 'naso', 'bocca', 'barba'];
  var PEZZI = {};
  function P(id, nome, rar, f, da) {
    if (rar === 'serie' && NEUTRI.indexOf(id) < 0) rar = 'comune';
    var cat = id.split('.')[0];
    PEZZI[id] = { cat: cat, nome: nome, rar: rar, prezzo: rar === 'comune' && CORPO.indexOf(cat) >= 0 ? 100 : RARITA[rar].prezzo, da: da || '', f: f }; }

  /* ── attrezzi ── */
  // Statuina, non collage: una luce sola (in alto a sinistra), contorno del colore del pezzo, ombra morbida dove un pezzo si appoggia a un altro.
  // @Grrggbb = la sfumatura di quel colore; svg() e gatto() la preparano una volta per disegno (vedi sfuma)
  function sei(col) { return (/^#...$/.test(col) ? '#' + col[1] + col[1] + col[2] + col[2] + col[3] + col[3] : col).toLowerCase(); }
  function luce(col) { return /^#/.test(col || '') ? 'url(#@G' + sei(col).slice(1) + ')' : col || 'none'; }
  function orlo(col) { return /^#/.test(col || '') ? mescola(col, '#24100c', .72) : /@ORO/.test(col || '') ? '#6b3f08' : K; }
  function sfuma(s, i) {
    var visti = {}, d = '';
    s = s.replace(/@G([0-9a-f]{6})/g, function (_, h) {
      if (!visti[h]) { visti[h] = 1; var k = '#' + h; d += '<radialGradient id="' + i + 'g' + h + '" cx=".34" cy=".2" r="1"><stop offset="0" stop-color="' + chiaro(k, .3) + '"/><stop offset=".42" stop-color="' + k + '"/><stop offset="1" stop-color="' + mescola(k, '#3a1030', .42) + '"/></radialGradient>'; }
      return i + 'g' + h;
    });
    return [s, d];
  }
  function volume(forma, col) { return '<g fill="' + luce(col) + '">' + forma + '</g>'; }
  function p(d, fill, sw, extra) { return '<path d="' + d + '" fill="' + luce(fill) + '" stroke="' + orlo(fill) + '" stroke-width="' + (sw == null ? 2.4 : sw * .85) + '" ' + (extra || '') + '/>'; }
  function liscio(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function tratto(d, col, sw) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '"/>'; }
  function c(x, y, r, fill, sw) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (r >= 6 ? luce(fill) : fill) + '"' + (sw ? ' stroke="' + orlo(fill) + '" stroke-width="' + sw * .8 + '"' : '') + '/>'; }
  function e(x, y, rx, ry, fill, sw) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + (sw ? luce(fill) : fill) + '"' + (sw ? ' stroke="' + orlo(fill) + '" stroke-width="' + sw * .8 + '"' : '') + '/>'; }
  function img(f, x, y, w, h, giro) { return '<image href="' + X.radice + f + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (giro ? ' transform="' + giro + '"' : '') + '/>'; }
  // più forme unite in una sagoma sola: prima tutte col contorno, poi tutte senza
  function unite(forme, col) { return '<g fill="' + col + '"><g stroke="' + orlo(col) + '" stroke-width="4.6">' + forme + '</g></g>' + volume(forme, col); }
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
  [['tondo', 'Tondo', 52, 52, 2], ['uovo', 'A uovo', 44, 62, 1.8], ['quadro', 'Mascella', 56, 54, 3.6], ['punta', 'A punta', 42, 66, 1.4], ['pera', 'Guanciotte', 67, 50, 2.5], ['lungo', 'Lungo', 45, 72, 2.4]]
    .forEach(function (v, i) { P('viso.' + v[0], v[1], i < 3 ? 'serie' : 'comune', function () { return viso(v[2], v[3], v[4]); }); });

  /* ── corporatura: { l: quanto è largo il busto, pancia: quanto sporge in basso, su: quanto è più alto (gambe più lunghe) } ── */
  [['medio', 'Regolare', 1, 0, 0, 'serie'], ['smilzo', 'Mingherlino', .84, -3, 0, 'serie'], ['tondo', 'Rotondetto', 1.14, 12, -4, 'serie'], ['armadio', 'Armadio', 1.28, -8, 4, 'comune'], ['tappo', 'Tappo', 1.08, 4, -16, 'comune'], ['lungagnone', 'Lungagnone', .9, -2, 14, 'comune']]
    .forEach(function (v) { P('corpo.' + v[0], v[1], v[5], function () { return { l: v[2], pancia: v[3], su: v[4] }; }); });

  /* ── capelli: { r: dietro la testa, d: davanti } ── */
  // la calotta: più voluminosa della testa, coi ciuffi che partono dalla chierica e una fascia lucida
  var CUPOLA = 'M63 116 C40 12 200 12 177 116 ';
  function ciocche(k) { return tratto('M118 38 Q92 42 78 74 M120 38 Q108 48 104 70 M124 38 Q140 46 142 70 M126 38 Q156 44 166 82', scuro(k, .32), 1.8) + '<path d="M79 72 Q88 50 112 43 Q96 56 90 74 Q84 76 79 72 Z M122 42 Q134 44 141 50 Q132 50 127 56 Z" fill="' + chiaro(k, .42) + '" opacity=".75"/>'; }
  function calotta(att, col) { return p(CUPOLA + att + ' Z', col) + ciocche(col); }
  function H(id, nome, rar, f, da) { P('capelli.' + id, nome, rar, f, da); }
  H('corti', 'Corti', 'serie', function (k) { return { d: calotta('Q177 94 168 82 Q162 84 154 71 Q148 79 138 68 Q130 77 118 67 Q108 79 98 70 Q90 83 80 78 Q74 92 63 116', k) }; });
  H('riga', 'Riga di lato', 'serie', function (k) { return { d: p('M63 116 C40 12 200 12 177 116 Q176 98 168 90 Q132 92 98 58 Q88 80 74 90 Q66 102 63 116 Z', k) + ciocche(k) + p('M92 62 C96 24 176 16 184 82 Q186 92 178 96 Q132 98 92 62 Z', k) + tratto('M104 62 Q138 82 172 84 M108 50 Q142 66 176 74', scuro(k, .3), 1.8) + tratto('M112 38 Q138 32 160 48', chiaro(k, .4), 4) }; });
  H('caschetto', 'Caschetto', 'serie', function (k) { return { r: p('M60 96 C40 8 200 8 180 96 C186 122 192 142 184 162 Q168 172 150 160 L90 160 Q72 172 56 162 C48 142 54 122 60 96 Z', scuro(k, .16)), d: p('M63 116 C40 12 200 12 177 116 L170 128 Q168 104 160 90 Q146 98 132 90 Q120 100 106 90 Q92 98 80 90 Q72 104 70 128 Z', k) + ciocche(k) }; });
  H('lunghi', 'Lunghi', 'serie', function (k) { return { r: p('M60 96 C40 8 200 8 180 96 C184 130 200 150 188 176 C186 190 194 198 184 210 Q170 204 160 210 L80 210 Q70 204 56 210 C46 198 54 190 52 176 C40 150 56 130 60 96 Z', scuro(k, .16)) + tratto('M66 130 Q58 162 66 200 M174 130 Q182 162 174 200', scuro(k, .4), 2), d: p('M63 116 C40 12 200 12 177 116 L172 142 Q172 106 158 88 Q136 80 122 56 Q104 84 82 90 Q68 106 68 142 Z', k) + ciocche(k) }; });
  H('rasati', 'Rasati', 'comune', function (k) { return { d: '<g opacity=".45">' + liscio('M69 100 C62 36 178 36 171 100 Q164 80 154 76 Q120 66 86 76 Q76 80 69 100 Z', k) + '</g>' }; });
  H('frangia', 'Frangetta', 'comune', function (k) { return { d: calotta('Q176 104 170 94 Q164 102 156 92 Q150 104 140 93 Q132 104 122 93 Q112 104 104 93 Q96 104 88 92 Q80 102 72 94 Q66 104 63 116', k) }; });
  H('scodella', 'Scodella', 'comune', function (k) { return { d: p('M56 104 C38 8 202 8 184 104 Q150 92 120 93 Q90 92 56 104 Z', k) + ciocche(k) + tratto('M62 97 Q120 80 178 97', scuro(k, .3), 2) }; });
  H('ciuffo', 'Ciuffo alto', 'comune', function (k) { return { d: calotta('Q174 98 164 86 Q120 78 76 86 Q68 98 63 116', k) + p('M74 82 C46 44 76 4 126 10 C150 -2 196 22 184 56 C184 68 176 78 166 80 C152 62 116 60 74 82 Z', k) + tratto('M92 66 Q104 32 146 26 M112 60 Q130 38 170 42', scuro(k, .3), 2) + tratto('M80 52 Q90 26 118 20', chiaro(k, .42), 4.5) }; });
  H('emo', 'Ciuffo triste', 'comune', function (k) { return { d: calotta('Q176 92 164 80 Q146 62 122 58 Q118 96 106 122 Q100 116 98 124 Q88 132 70 122 L63 116', k) + tratto('M118 62 Q112 96 98 116 M106 60 Q98 92 82 114', scuro(k, .32), 2) }; });
  H('coda', 'Coda', 'comune', function (k) { return { r: p('M150 40 C200 10 222 60 204 128 C198 140 190 128 188 112 C188 80 176 62 150 62 Z', k), d: calotta('Q168 80 120 66 Q72 80 65 112', k) + c(162, 46, 7, '#d2452f', 3) }; });
  H('codini', 'Codini', 'comune', function (k) { var s = 'M62 74 C28 58 14 100 28 146 C44 140 58 116 64 92 Z'; return { r: p(s, k) + '<g transform="translate(240 0) scale(-1 1)">' + p(s, k) + '</g>', d: calotta('L166 94 Q144 84 120 62 Q96 84 74 94 L65 112', k) + c(62, 80, 6, '#d2452f', 3) + c(178, 80, 6, '#d2452f', 3) }; });
  H('cipolla', 'Cipolla', 'comune', function (k) { return { r: c(120, 24, 21, k, 3) + tratto('M110 18 Q120 10 130 20', scuro(k, .4), 2.5), d: calotta('Q168 78 120 66 Q72 78 65 112', k) }; });
  H('fraticello', 'Quel che resta', 'comune', function (k) { var s = palle([[66, 98, 11], [64, 112, 10], [70, 84, 9]]), t = palle([[174, 98, 11], [176, 112, 10], [170, 84, 9]]); return { r: unite(s, k) + unite(t, k), d: tratto('M112 50 Q104 34 118 30 M122 50 Q126 34 138 36', k, 3) }; });
  H('mullet', 'Mullet', 'comune', function (k) { return { r: p('M64 100 L56 178 Q68 172 74 182 Q86 174 92 186 Q104 176 112 188 Q120 180 128 188 Q138 176 148 186 Q156 174 166 182 Q172 172 184 178 L176 100 Z', scuro(k, .16)), d: calotta('Q176 92 164 80 Q152 90 142 78 Q132 90 120 78 Q108 90 98 78 Q88 90 76 80 Q66 96 63 116', k) }; });
  H('cresta', 'Cresta', 'raro', function (k) { return { r: '', d: '<g opacity=".35">' + liscio('M69 100 C62 36 178 36 171 100 Q164 80 154 76 Q120 66 86 76 Q76 80 69 100 Z', k) + '</g>' + p('M104 74 L92 34 L106 40 L104 8 L120 28 L134 4 L136 38 L150 32 L136 74 Q120 66 104 74 Z', k) }; });
  H('punte', 'Punte da cartone', 'raro', function (k) { return { r: p('M66 116 L34 108 L52 88 L22 66 L52 60 L34 28 L70 40 L74 4 L104 30 L128 -4 L142 30 L178 8 L172 42 L210 32 L190 62 L220 74 L188 90 L204 112 L174 116 Z', k), d: p('M66 104 C62 60 90 46 120 46 C150 46 178 60 174 104 L160 82 L148 100 L134 78 L118 102 L104 78 L90 98 L80 82 Z', k, 3) + liscio('M72 78 C80 52 100 48 120 48 C144 48 160 54 168 78 L160 76 L134 70 L104 70 L80 76 Z', k) }; });
  H('dread', 'Dread', 'raro', function (k) { var s = '', x; for (x = 0; x < 9; x++) s += '<path d="M' + (66 + x * 13.5) + ' 70 Q' + (56 + x * 16) + ' 130 ' + (56 + x * 16) + ' ' + (186 + (x % 3) * 9) + '" fill="none" stroke="K" stroke-width="W" stroke-linecap="round"/>'; return { r: s.replace(/"K"/g, '"' + K + '"').replace(/"W"/g, '"17"') + s.replace(/"K"/g, '"' + scuro(k) + '"').replace(/"W"/g, '"11"'), d: calotta('Q168 82 156 80 L150 92 L142 78 L128 86 L120 74 L108 86 L98 78 L90 92 L84 80 Q70 86 65 112', k) }; });
  H('trecce', 'Trecce', 'raro', function (k) { var l = [], r = [], i; for (i = 0; i < 6; i++) { l.push([62 - i * 2, 122 + i * 17, 12 - i * .7]); r.push([178 + i * 2, 122 + i * 17, 12 - i * .7]); } function uno(q) { return q.map(function (z) { return c(z[0], z[1], z[2], k, 3); }).join(''); } return { d: calotta('Q168 82 120 62 Q72 82 65 112', k) + tratto('M120 34 L120 62', scuro(k, .5), 2.5) + uno(l) + uno(r) + c(50, 218, 6, '#e4b33c', 3) + c(190, 218, 6, '#e4b33c', 3) }; });
  H('afro', 'Afro', 'raro', function (k) { var l = [], i; for (i = 0; i < 15; i++) { var a = Math.PI * (1.12 - i * .0888 * 1) ; a = Math.PI * (-0.12 + i * 1.24 / 14); l.push([120 - Math.cos(a) * 66, 82 - Math.sin(a) * 58, 20]); } return { r: unite(palle(l) + '<ellipse cx="120" cy="78" rx="70" ry="62"/>', k), d: liscio('M70 100 C66 52 94 48 120 48 C146 48 174 52 170 100 Q164 78 120 74 Q76 78 70 100 Z', k) }; });
  var ricciMarf = [[70, 88, 15], [66, 72, 15], [74, 54, 17], [92, 40, 18], [114, 34, 18], [136, 36, 18], [156, 46, 17], [170, 62, 16], [174, 82, 14], [90, 66, 15], [110, 64, 14], [130, 66, 14], [150, 70, 14], [100, 78, 9], [140, 82, 9]];
  H('marf', 'Ricci di Marf', 'raro', function (k) { return { d: unite(palle(ricciMarf), k) + tratto('M80 58 q8 -10 16 0 M106 46 q8 -10 16 0 M136 50 q8 -10 16 0 M94 70 q7 8 14 0 M144 68 q7 8 13 0', chiaro(k, .35), 2.6) }; }, 'Corri Marf!');
  H('madelucata', 'Chioma cattiva', 'epico', function (k) { var l = [], i; for (i = 0; i < 9; i++) { l.push([54 - (i % 2) * 8, 74 + i * 14, 17]); l.push([186 + (i % 2) * 8, 74 + i * 14, 17]); } return { r: unite(palle(l) + '<path d="M60 90 C50 10 190 10 180 90 L186 178 L54 178 Z"/>', scuro(k, .12)), d: calotta('Q178 104 166 96 Q142 88 128 60 Q118 92 78 98 Q70 104 65 112', k) + tratto('M124 40 Q112 66 86 84 M134 42 Q146 70 164 82', chiaro(k, .3), 3) }; }, 'Corri Marf!');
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
  // bianco dell'occhio con la palpebra che fa ombra, e iride con l'alone chiaro sotto
  function globo(rx, ry) { return e(0, 0, rx, ry, '#fffdf8') + '<path d="M' + -rx + ' 0 A' + rx + ' ' + ry + ' 0 0 1 ' + rx + ' 0 Q0 ' + -ry * .55 + ' ' + -rx + ' 0 Z" fill="#5a3a4a" opacity=".22"/><path d="M' + -rx + ' 2 A' + rx + ' ' + ry + ' 0 0 0 ' + rx + ' 2" fill="none" stroke="#6b3a30" stroke-width="1.4" opacity=".55"/><path d="M' + (-rx - .5) + ' 1 A' + rx + ' ' + ry + ' 0 0 1 ' + (rx + .5) + ' 0 l3 -3" fill="none" stroke="' + K + '" stroke-width="3.2"/>'; }
  function iride(x, y, r, k) { return c(x, y, r, scuro(k, .45)) + c(x, y, r * .84, k).replace(/url\(#@G(\w+)\)/, '#$1') + '<path d="M' + (x - r * .6) + ' ' + (y + r * .25) + ' A' + r * .65 + ' ' + r * .65 + ' 0 0 0 ' + (x + r * .6) + ' ' + (y + r * .25) + ' Q' + x + ' ' + (y + r * .5) + ' ' + (x - r * .6) + ' ' + (y + r * .25) + ' Z" fill="' + chiaro(k, .55) + '"/>' + c(x, y, r * .5, '#120a08').replace(/url\(#@G(\w+)\)/, '#$1') + c(x + r * .36, y - r * .4, r * .3, '#fff') + c(x - r * .4, y + r * .42, r * .13, '#fff'); }
  function lucido(x, y, r) { return c(x, y, r, '#fff'); }
  O('puntini', 'Puntini', 'serie', function (k, a) { return e(0, 0, 6.2, 8.4, '#1c100d') + lucido(2, -3.4, 2.3) + lucido(-1.8, 3.6, 1.1); });
  O('tondi', 'Tondi', 'serie', function (k, a) { return globo(10.5, 12) + iride(0, .5, 8.8, k); });
  O('mandorla', 'A mandorla', 'serie', function (k, a) { return p('M-12 3 Q-2 -12 14 -5 Q6 10 -12 3 Z', '#fffdf8', 1.6) + '<g clip-path="url(#' + a.i + 'y)">' + iride(1, -1, 6.4, k) + '</g>' + tratto('M-12 3 Q-2 -12 15 -6', K, 3.6); });
  O('felici', 'Felici', 'serie', function () { return tratto('M-10 4 Q0 -11 10 4', K, 4.5); });
  O('chiusi', 'Chiusi', 'comune', function () { return tratto('M-10 -1 Q0 8 10 -1', K, 4); });
  O('sonno', 'Assonnati', 'comune', function (k, a) { return globo(11, 11) + iride(0, 3, 7.4, k) + '<path d="M-12 1 C-12 -15 12 -15 12 1 Q0 -2 -12 1 Z" fill="' + scuro(a.pelle, .12) + '"/>' + tratto('M-12 1 Q0 -2 13 1', K, 3); });
  O('sospetto', 'Sospettosi', 'comune', function (k, a) { return '<path d="M-12 -4 H12 Q10 9 0 9 Q-10 9 -12 -4 Z" fill="#fffdf8"/>' + iride(4, 1.6, 5.2, k) + '<path d="M-13 -11 H14 V-4 H-13 Z" fill="' + scuro(a.pelle, .1) + '"/>' + tratto('M-13 -4 H13', K, 3.8) + tratto('M-10 3 Q-7 10 0 10 Q8 10 11 3', '#6b3a30', 1.3); });
  O('grandi', 'Occhioni', 'comune', function (k, a) { return globo(14, 16) + iride(0, 1, 12.6, k); });
  O('ciglia', 'Ciglia', 'comune', function (k, a) { return globo(12.5, 9.4) + iride(0, 0, 7.8, k) + tratto('M9 -7 L16 -14 M12 -3 L20 -7 M4 -10 L8 -18', K, 2.6); });
  O('furbi', 'Furbi', 'comune', function (k, a) { return p('M-12 -6 L13 -10 Q12 8 0 8 Q-11 7 -12 -6 Z', '#fffdf8', 1.4) + iride(1, -1, 5.6, k) + tratto('M-13 -5 L14 -11', K, 4); });
  O('occhiaie', 'Notte in bianco', 'comune', function (k, a) { return liscio('M-12 6 Q0 24 13 6 Z', '#7a4f7a', 'opacity=".45"') + globo(11, 11) + iride(0, 1, 5.6, k) + tratto('M-9 14 Q0 20 9 14', '#5a3a4a', 1.6); });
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
  N('punto', 'Accennato', 'serie', function (s) { return e(120, 122, 7, 5, s).replace('/>', ' opacity=".28"/>') + tratto('M115 124 Q120 128.5 125 124', s, 2.8) + e(118.5, 119, 3, 1.8, '#fff').replace('/>', ' opacity=".5"/>'); });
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
  B('sorriso', 'Sorriso', 'serie', function () { return tratto('M107 138 Q120 150 133 138', '#4a1c18', 3.6) + tratto('M104 136.5 q2 .5 3.4 2.4 M136 136.5 q-2 .5 -3.4 2.4', '#4a1c18', 2.4) + tratto('M114 151 Q120 153.5 126 151', '#8a3a2a', 2).replace('/>', ' opacity=".35"/>'); });
  B('dritta', 'Impassibile', 'serie', function () { return tratto('M109 141 Q120 143 131 141', '#4a1c18', 3.6) + tratto('M114 148 Q120 150 126 148', '#8a3a2a', 2).replace('/>', ' opacity=".35"/>'); });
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
  function busto(b) {
    var w = 37 * b.l, q = w + b.pancia, t = function (x) { return x.toFixed(1); };
    return 'M' + t(120 - w * .66) + ' 159 Q120 152 ' + t(120 + w * .66) + ' 159 C' + t(120 + w) + ' 162 ' + t(120 + w) + ' 176 ' + t(120 + (w + q) / 2 + b.pancia * .3) + ' 196 Q' + t(120 + q + 2) + ' 214 ' + t(120 + q) + ' 228 Q120 240 ' + t(120 - q) + ' 228 Q' + t(120 - q - 2) + ' 214 ' + t(120 - (w + q) / 2 - b.pancia * .3) + ' 196 C' + t(120 - w) + ' 176 ' + t(120 - w) + ' 162 ' + t(120 - w * .66) + ' 159 Z';
  }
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
  // cappelli troppo alti: si schiacciano un po' da terra (y 84), sennò il riquadro li taglia
  function basso(k, s) { return '<g transform="translate(0 ' + (84 - 84 * k).toFixed(1) + ') scale(1 ' + k + ')">' + s + '</g>'; }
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
  // presa: 'impugna' = il manico passa nel pugno, palmo dietro e dita davanti; 'regge' = l'oggetto sta davanti alla mano, col pollice sopra
  function M(id, nome, rar, f, da, presa) { P('mano.' + id, nome, rar, f, da); PEZZI['mano.' + id].presa = presa || (/^(birra|microfono|fiore|torcia|canna|trifase|spada|roncola)$/.test(id) ? 'impugna' : 'regge'); }
  M('birra', 'Birretta', 'comune', function () { return p('M196 182 h-14 v30 h14', 'none', 8) + tratto('M196 182 h-14 v30 h14', '#fbe3a6', 3) + p('M194 170 H224 L222 220 H196 Z', '#eeb13a') + liscio('M197 182 h4 l1 32 h-4 Z', '#ffe08c') + unite(palle([[198, 170, 7], [208, 166, 8], [219, 170, 7]]), '#fffaf0'); });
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

  /* ════ SECONDA INFORNATA (31/12/2026): segni sul viso, roba al collo e altri pezzi per ogni categoria ════ */
  function griglia(l, f) { return l.map(f).join(''); }
  function cuore(x, y, s, col, sw) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 11 C-20 -3 -11 -16 0 -6 C11 -16 20 -3 0 11 Z" fill="' + col + '"' + (sw ? ' stroke="' + K + '" stroke-width="' + sw + '"' : '') + '/>'; }
  function stella(x, y, r, col, sw) { var d = '', i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return '<path d="' + d + 'Z" fill="' + col + '"' + (sw ? ' stroke="' + K + '" stroke-width="' + sw + '"' : '') + '/>'; }
  function glifo(x, y, l, col) { return '<svg x="' + (x - l / 2) + '" y="' + (y - l / 2) + '" width="' + l + '" height="' + l + '" viewBox="205 237 649 616" color="' + col + '">' + GLIFO + '</svg>'; }
  var GIALLO = '#f0b32c', PORPORA = '#8e1f2f', NERO = '#1f1f24', BIANCO = '#f7f3e8';

  /* ── segni (sul viso, sotto occhi e occhiali) ── */
  function SG(id, nome, rar, f, da) { P('segni.' + id, nome, rar, f, da); }
  SG('lentiggini', 'Lentiggini', 'serie', function (k, a) { return griglia([[88, 122], [94, 127], [100, 122], [82, 128], [90, 133], [140, 122], [146, 127], [152, 122], [158, 128], [150, 133]], function (q) { return c(q[0], q[1], 1.7, scuro(a.pelle, .42)); }); });
  SG('neo', 'Neo', 'serie', function () { return c(143, 133, 2.6, K); });
  SG('guance', 'Guance rosse', 'comune', function () { return e(84, 128, 12, 8, '#e4574a').replace('/>', ' opacity=".6"/>') + e(156, 128, 12, 8, '#e4574a').replace('/>', ' opacity=".6"/>') + tratto('M79 130 l4 -5 M86 130 l4 -5 M151 130 l4 -5 M158 130 l4 -5', '#a8302a', 1.8); });
  SG('cerotto', 'Cerotto', 'comune', function () { return '<g transform="rotate(-28 151 128)"><rect x="135" y="122" width="32" height="13" rx="6" fill="#e9b98a" stroke="' + K + '" stroke-width="2.4"/><rect x="145" y="122.5" width="12" height="12" fill="#f7e3c8"/>' + c(149, 126, 1, '#a87a50') + c(153, 126, 1, '#a87a50') + c(149, 131, 1, '#a87a50') + c(153, 131, 1, '#a87a50') + '</g>'; });
  SG('sudore', 'Goccia di sudore', 'comune', function () { return p('M160 74 Q150 90 160 95 Q170 90 160 74 Z', '#8fd0f0', 2.4) + tratto('M157 87 q1 4 4 4', '#fff', 2); });
  SG('cicatrice', 'Cicatrice', 'raro', function (k, a) { return tratto('M146 84 L156 136', scuro(a.pelle, .5), 4) + tratto('M144 94 l10 -3 M147 124 l10 -3 M149 133 l10 -3', scuro(a.pelle, .5), 2.6); });
  SG('lacrima', 'Lacrima tatuata', 'raro', function () { return liscio('M92 124 Q86 133 92 136 Q98 133 92 124 Z', '#26384f'); });
  SG('guerra', 'Pittura di guerra', 'raro', function () { return tratto('M74 120 L106 124 M76 128 L104 131 M166 120 L134 124 M164 128 L136 131', K, 5); });
  SG('baci', 'Baci di rossetto', 'raro', function () { return griglia([[88, 130, -18], [152, 90, 20], [102, 78, 8]], function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ')">' + liscio('M-10 0 Q-4 -8 0 -4 Q4 -8 10 0 Q0 2 -10 0 Z M-9 2 Q0 4 9 2 Q0 12 -9 2 Z', '#c8203f', 'opacity=".8"') + '</g>'; }); });
  function bandiera(col) { return function () { return griglia([[72, 1], [168, -1]], function (q) { return '<g transform="translate(' + q[0] + ' 116) scale(' + q[1] + ' 1) rotate(-8)">' + griglia(col, function (z, i) { return i; }).replace(/\d/g, function (i) { return '<rect x="' + (+i * 26 / col.length).toFixed(1) + '" width="' + (26 / col.length + .3).toFixed(1) + '" height="15" fill="' + col[+i] + '"/>'; }) + '</g>'; }); }; }
  SG('tricolore', 'Tricolore in faccia', 'raro', bandiera(['#3f8a58', BIANCO, '#d2452f']));
  SG('giallorosso', 'Faccia giallorossa', 'raro', bandiera([GIALLO, PORPORA]));
  SG('bianconero', 'Faccia bianconera', 'raro', bandiera([NERO, BIANCO, NERO, BIANCO]));
  SG('baffineko', 'Baffi da neko', 'raro', function () { return tratto('M76 118 L98 122 M74 127 H97 M76 136 L98 131 M164 118 L142 122 M166 127 H143 M164 136 L142 131', '#2a1f1a', 2.4); }, 'Il gatto della home');
  SG('fango', 'Fango di Capricchia', 'epico', function () { return griglia([[82, 84, 11, 7], [150, 138, 14, 8], [94, 142, 8, 6], [160, 98, 6, 9], [120, 74, 9, 5]], function (q) { return e(q[0], q[1], q[2], q[3], '#4b3826') + c(q[0] + q[2], q[1] + q[3] * .7, q[3] * .34, '#4b3826') + e(q[0] - 2, q[1] - 2, q[2] * .4, q[3] * .25, '#7d6448'); }); }, 'Resident Crevil');
  SG('schizzi', 'Sangue non suo', 'epico', function () { return liscio('M148 74 Q160 70 172 82 L170 104 Q166 96 162 100 Q160 116 156 112 Q156 96 150 92 Q144 84 148 74 Z', '#a81616') + griglia([[140, 82, 3], [146, 100, 2], [92, 136, 4], [84, 126, 2.4], [102, 144, 2], [166, 122, 3]], function (q) { return c(q[0], q[1], q[2], '#a81616'); }); }, 'Resident Crevil');
  SG('timbro', 'Timbrato GGB', 'epico', function () { return '<g transform="translate(54 68) scale(.8) rotate(-14 120 78)"><rect x="98" y="66" width="44" height="22" rx="3" fill="none" stroke="#c9302a" stroke-width="3" opacity=".85"/>' + glifo(109, 77, 13, '#c9302a') + '<text x="128" y="83" text-anchor="middle" font-size="15" font-weight="700" font-family="Archivo,sans-serif" fill="#c9302a">OK</text></g>'; });
  SG('teschio', 'Trucco da teschio', 'epico', function () { return e(100, 110, 18, 19, '#141216') + e(140, 110, 18, 19, '#141216') + liscio('M120 116 L112 130 Q120 126 128 130 Z', '#141216') + tratto('M92 142 H148 M100 136 V148 M110 137 V149 M120 137 V150 M130 137 V149 M140 136 V148', '#141216', 2.4); });
  SG('kintsugi', 'Aggiustato con l\'oro', 'leggendario', function () { var d = 'M150 48 L142 72 L156 84 L148 104 L166 118 M142 72 L124 80 M148 104 L136 126 L146 146 L138 164 M72 92 L86 100 L82 120 L98 136 L92 156'; return tratto(d, '#5a3405', 5) + tratto(d, '@ORO', 3.4) + tratto(d, '#fff3c4', .9); });

  /* ── al collo (sopra i vestiti, sotto la testa) ── */
  function CO(id, nome, rar, f, da) { P('collo.' + id, nome, rar, f, da); }
  function sciarpa(a, b) { return function () { var i, s = ''; for (i = 0; i < 5; i++) s += '<path d="M134 ' + (166 + i * 11) + ' l19 -3 v5.5 l-19 3 Z" fill="' + b + '"/>'; return p('M132 162 L153 158 L158 216 L138 220 Z', a) + s + tratto('M132 162 L138 220 L158 216 L153 158', K, 3) + tratto('M140 220 l1 8 M147 219 l1 8 M154 217 l1 8', a, 3) + p('M82 156 Q120 176 158 156 Q162 168 156 174 Q120 190 84 174 Q78 168 82 156 Z', a) + liscio('M94 161 L104 164 L102 180 L91 177 Z M114 166 H126 V183 H114 Z M136 164 L146 161 L149 177 L138 180 Z', b) + tratto('M82 156 Q120 176 158 156 Q162 168 156 174 Q120 190 84 174 Q78 168 82 156 Z', K, 3); }; }
  function ghirlanda(l, f) { var s = '', i; for (i = 0; i <= l; i++) { var t = Math.PI * i / l; s += f(120 - Math.cos(t) * 28, 162 + Math.sin(t) * 28, i); } return s; }
  CO('catenina', 'Catenina', 'comune', function () { return tratto('M100 158 Q120 194 140 158', '#a86f14', 3.4) + tratto('M100 158 Q120 194 140 158', '#f6d77a', 1.8) + p('M117 177 h6 v5 h5 v5 h-5 v9 h-6 v-9 h-5 v-5 h5 Z', '#f0c14a', 1.8); });
  CO('sciarpa', 'Sciarpa rossa', 'comune', sciarpa('#c93a2e', '#e8604a'));
  CO('bandana', 'Fazzoletto', 'comune', function () { return p('M88 156 Q120 172 152 156 L122 196 Z', '#2f6f9f') + griglia([[108, 168], [122, 170], [136, 166], [116, 178], [126, 180], [121, 188]], function (q) { return c(q[0], q[1], 1.8, '#fff'); }); });
  CO('papillon', 'Farfallino', 'comune', function (k) { return p('M120 164 L100 154 V176 Z', '#d2452f') + p('M120 164 L140 154 V176 Z', '#d2452f') + c(120, 164, 5, '#8f2413', 2.4); });
  CO('asciugamano', 'Asciugamano', 'comune', function () { return p('M86 156 L102 152 L108 214 L88 216 Z', '#f2ead6') + p('M154 156 L138 152 L132 214 L152 216 Z', '#f2ead6') + tratto('M89 206 l18 -2 M151 206 l-18 -2', '#3a78b8', 4); });
  CO('giallorossa', 'Sciarpa giallorossa', 'raro', sciarpa(PORPORA, GIALLO));
  CO('bianconera', 'Sciarpa bianconera', 'raro', sciarpa(BIANCO, NERO));
  CO('hawaii', 'Collana di fiori', 'raro', function () { return ghirlanda(8, function (x, y, i) { var s = '', j; for (j = 0; j < 5; j++) s += c(x + Math.cos(j * 1.257) * 5, y + Math.sin(j * 1.257) * 5, 4, ['#e06a9a', '#f6d77a', '#f2ead6'][i % 3], 1.8); return s + c(x, y, 2.6, '#d2452f'); }); });
  CO('medaglia', 'Primo posto', 'raro', function () { return p('M104 154 L118 186 L124 184 L112 153 Z', '#3f8a58', 2.2) + p('M136 154 L122 186 L116 184 L128 153 Z', '#d2452f', 2.2) + c(120, 194, 12, '@ORO', 3) + '<text x="120" y="200" text-anchor="middle" font-size="16" font-weight="700" font-family="Archivo,sans-serif" fill="#5a3405">1</text>'; });
  CO('cuffie', 'Cuffie al collo', 'raro', function () { return tratto('M90 158 Q120 186 150 158', K, 12) + tratto('M90 158 Q120 186 150 158', '#3a3a44', 6) + griglia([[90, 12], [150, -12]], function (q) { return '<g transform="rotate(' + q[1] + ' ' + q[0] + ' 176)">' + e(q[0], 176, 12, 16, '#d2452f', 3) + e(q[0], 176, 6.5, 10, '#26262c') + '</g>'; }); }, 'Musica');
  CO('macchina', 'Macchina fotografica', 'raro', function () { return tratto('M98 156 L104 184 M142 156 L136 184', '#3a2a1c', 4) + p('M98 184 H142 V212 H98 Z', '#2a2a30') + p('M112 184 l3 -6 h10 l3 6 Z', '#4a4a52', 2.4) + c(120, 198, 10, '#8c8f9a', 3) + c(120, 198, 6, '#22384a') + c(118, 196, 2, '#fff') + c(136, 190, 2.4, '#d2452f'); }, 'Resident Crevil');
  CO('catenazzo', 'Catenazzo', 'epico', function () { return ghirlanda(10, function (x, y) { return '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="6" ry="5" fill="none" stroke="' + K + '" stroke-width="6"/><ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="6" ry="5" fill="none" stroke="@ORO" stroke-width="3.4"/>'; }); });
  CO('campanella', 'Campanella del gatto', 'epico', function () { return tratto('M88 159 Q120 178 152 159', K, 11) + tratto('M88 159 Q120 178 152 159', '#c93a22', 6.5) + c(120, 178, 12, '@ORO', 3) + tratto('M109 178 H131', '#5a3405', 2.4) + c(120, 184, 2.6, '#5a3405') + tratto('M113 172 q3 -4 7 -4', '#fff8d8', 2.4); }, 'Il gatto della home');
  CO('cono', 'Cono del veterinario', 'epico', function () { return '<path d="M92 168 Q24 150 28 88 Q34 22 120 20 Q206 22 212 88 Q216 150 148 168 Q120 182 92 168 Z" fill="#dff0f5" fill-opacity=".72" stroke="' + K + '" stroke-width="3"/>' + tratto('M28 88 Q34 22 120 20 Q206 22 212 88', '#fff', 3) + tratto('M44 60 L72 78 M34 120 L70 118 M196 60 L168 78 M206 120 L170 118 M80 28 L92 48 M160 28 L148 48', '#9fbcc6', 2.4); });
  CO('ggb', 'Ciondolo GGB', 'leggendario', function () { return ghirlanda(10, function (x, y) { return c(x, y, 4, '@ORO', 2); }) + '<g class="av-galla">' + c(120, 204, 17, '@ORO', 3) + c(120, 204, 13, '#5a3405') + c(120, 204, 11.5, '@ORO2') + glifo(120, 204, 15, '#5a3a08') + '</g>'; });

  /* ── capelli ── */
  H('samurai', 'Samurai', 'raro', function (k) { return { r: p('M110 40 C98 14 126 0 138 12 C146 24 132 32 128 42 Z', k) + c(119, 38, 6, '#d2452f', 2.6), d: calotta('Q172 92 166 86 Q150 54 120 52 Q90 54 74 86 Q68 92 65 112', k) }; });
  H('boccoli', 'Boccoli', 'comune', function (k) { var l = [], i; for (i = 0; i < 6; i++) { l.push([62 - (i % 2) * 6, 96 + i * 15, 12]); l.push([178 + (i % 2) * 6, 96 + i * 15, 12]); } return { r: unite(palle(l), k), d: calotta('Q168 82 120 62 Q72 82 65 112', k) }; });
  H('scossa', 'Dita nella presa', 'raro', function (k) { var d = '', i; for (i = 0; i <= 26; i++) { var a = Math.PI * (1.08 - i * 1.16 / 26), r = i % 2 ? 62 : 94; d += (i ? ' L' : 'M') + (120 + Math.cos(a) * r).toFixed(0) + ' ' + (92 - Math.sin(a) * r * .95).toFixed(0); } return { r: p(d + ' Z', k), d: calotta('Q170 86 160 80 Q120 68 80 80 Q70 86 65 112', k) }; });
  H('undercut', 'Mezzo e mezzo', 'raro', function (k) { return { r: p('M124 40 C186 34 190 90 186 190 L150 186 L148 90 Z', scuro(k)), d: '<g opacity=".4">' + liscio('M69 100 C62 36 178 36 171 100 Q164 80 154 76 Q120 66 86 76 Q76 80 69 100 Z', k) + '</g>' + p('M96 52 C130 22 184 40 178 122 L168 130 Q166 88 140 74 Q112 66 96 52 Z', k) + tratto('M116 50 Q150 52 164 88', chiaro(k, .3), 4) }; });
  H('arcobaleno', 'Arcobaleno', 'leggendario', function () { var s = '', col = ['#d2452f', '#ef8a2e', '#f6d44a', '#4fa85e', '#3a78b8', '#7a4bb5']; col.forEach(function (q, i) { var r = i * 7; s += liscio('M' + (56 + r) + ' 210 V104 C' + (50 + r) + ' ' + (10 + r) + ' ' + (190 - r) + ' ' + (10 + r) + ' ' + (184 - r) + ' 104 V210 Z', q); }); return { r: s + tratto('M56 210 V104 C50 10 190 10 184 104 V210', K, 3), d: '<clipPath id="arc' + (++n) + '"><path d="M65 112 C48 20 192 20 175 112 Q168 82 120 62 Q72 82 65 112 Z"/></clipPath><g clip-path="url(#arc' + n + ')">' + col.map(function (q, i) { return tratto('M' + (62 + i * 4) + ' 120 C' + (52 + i * 4) + ' ' + (34 + i * 7) + ' ' + (188 - i * 4) + ' ' + (34 + i * 7) + ' ' + (178 - i * 4) + ' 120', q, 9); }).join('') + '</g>' + tratto('M65 112 C48 20 192 20 175 112 Q168 82 120 62 Q72 82 65 112 Z', K, 3) }; });

  /* ── sopracciglia, occhi, naso, bocca, barba ── */
  P('sopr.fiamme', 'Sopracciglia a fuoco', 'epico', function () { return due('<g class="av-fiamma">' + p('M-13 -17 Q-14 -30 -6 -28 Q-6 -36 2 -34 Q4 -40 10 -36 Q18 -30 14 -17 Q0 -22 -13 -17 Z', '#ef7431', 2.4) + liscio('M-8 -19 Q-6 -27 0 -26 Q6 -32 9 -20 Q0 -23 -8 -19 Z', '#f6d77a') + '</g>'); });
  P('sopr.oro', 'Placcate', 'leggendario', function () { return due('<path d="M-12 -20 Q0 -27 13 -20" fill="none" stroke="' + K + '" stroke-width="10"/><path d="M-12 -20 Q0 -27 13 -20" fill="none" stroke="#e4b33c" stroke-width="6"/>' + tratto('M-8 -22 Q0 -26 6 -23', '#fff3c4', 2)); });
  O('lacrimoni', 'Lacrimoni', 'raro', function (k) { return e(0, 0, 12, 13, '#fff', 3) + e(0, 1, 8, 9, k) + e(0, 2, 4.5, 6, K) + lucido(3, -4, 3.4) + lucido(-3, 5, 2) + p('M-8 9 Q0 15 8 9 L9 30 Q4 36 0 30 Q-4 36 -9 30 Z', '#8fd0f0', 2) + tratto('M-4 15 V26 M4 16 V24', '#fff', 1.8); });
  O('girati', 'Occhi girati', 'raro', function () { return e(0, 0, 12, 11, '#fff', 3) + tratto('M-8 -2 l5 2 M8 2 l-5 -1 M-2 8 l1 -4', '#c9302a', 1.3) + '<path d="M-6 -9 a6.5 6 0 0 0 12 0 Z" fill="' + K + '"/>'; });
  O('pixel', 'Otto bit', 'raro', function (k) { return '<g shape-rendering="crispEdges">' + liscio('M-12 -9 H12 V9 H-12 Z', K) + liscio('M-9 -6 H9 V6 H-9 Z', '#fff') + liscio('M-3 -6 H6 V6 H-3 Z', k) + liscio('M0 -3 H3 V3 H0 Z', K) + '</g>'; }, 'Ritorno al GoGoBar');
  O('fuoco', 'Occhi di fuoco', 'epico', function () { return '<g class="av-fiamma">' + p('M-12 6 Q-18 -8 -8 -12 Q-8 -22 0 -26 Q0 -18 6 -18 Q16 -12 12 6 Q0 14 -12 6 Z', '#ef7431') + liscio('M-7 5 Q-10 -4 -3 -8 Q0 -14 2 -10 Q10 -6 7 5 Q0 9 -7 5 Z', '#f6d77a') + '</g>' + c(0, 1, 3.4, K); });
  O('galassia', 'Occhi galassia', 'leggendario', function () { return c(0, 0, 13, '#1a1440', 3) + e(0, 0, 11, 4, '#7a4bb5').replace('/>', ' opacity=".8" transform="rotate(-30)"/>') + c(0, 0, 3, '#fff') + '<g class="av-luce lenta">' + griglia([[-7, -5], [6, -7], [7, 5], [-5, 7]], function (q) { return c(q[0], q[1], 1.3, '#fff3c4'); }) + '</g>'; });
  function NN(id, nome, rar, f, da) { P('naso.' + id, nome, rar, f, da); }
  NN('anello', 'Anello al naso', 'raro', function (k, a) { return tratto('M112 124 Q120 130 128 124', scuro(a.pelle, .32), 3.5) + '<path d="M115 127 a5.5 6 0 1 0 10 0" fill="none" stroke="' + K + '" stroke-width="5"/><path d="M115 127 a5.5 6 0 1 0 10 0" fill="none" stroke="#e4b33c" stroke-width="2.6"/>'; });
  NN('cane', 'Muso da pane', 'epico', function () { return e(120, 132, 24, 17, '#c99a62', 3) + p('M108 118 Q120 110 132 118 Q130 130 120 131 Q110 130 108 118 Z', '#231b1a') + e(116, 118, 3.4, 1.8, '#8d7f7a') + griglia([[106, 134], [102, 139], [109, 141], [134, 134], [138, 139], [131, 141]], function (q) { return c(q[0], q[1], 1.4, '#6d4a24'); }); }, 'La Bisca der Tromba');
  NN('carota', 'Carota', 'raro', function () { return p('M112 116 Q104 126 114 132 L168 128 Z', '#ef8a2e') + tratto('M124 120 l2 6 M138 123 l1 5', '#a8541a', 2); });
  B('fischio', 'Fischiettata', 'comune', function () { return e(120, 142, 5, 5.5, '#6b1e1e', 3) + tratto('M108 138 Q112 142 108 147 M132 138 Q128 142 132 147', K, 2.4); });
  B('gomma', 'Gomma da masticare', 'raro', function () { return tratto('M108 139 H132', K, 3.5) + '<g class="av-luce lenta">' + c(122, 149, 14, '#f08fb4', 3) + c(117, 144, 4, '#ffd9e6') + '</g>'; });
  B('rosa', 'Rosa tra i denti', 'raro', function () { return tratto('M106 139 Q120 146 134 139', K, 4) + tratto('M92 146 L150 139', '#3f7d4a', 4) + p('M104 145 q-4 -10 -12 -6 q2 8 12 6 Z', '#4f9a55', 2) + c(156, 138, 9, '#d2452f', 3) + tratto('M151 137 q5 -6 10 0 q-5 6 -8 1', '#7a1414', 2); });
  B('bava', 'Bava', 'raro', function () { return p('M104 136 Q120 140 136 136 Q134 152 120 152 Q106 152 104 136 Z', '#6b1e1e') + p('M124 149 h9 v16 q-4 7 -8 0 Z', '#a9dbee', 2) + tratto('M127 153 v9', '#fff', 1.8); });
  B('zanne', 'Zanne', 'epico', function () { return p('M100 135 Q120 141 140 135 Q136 155 120 155 Q104 155 100 135 Z', '#3a0808') + p('M104 137 L108 154 L114 139 Z M136 137 L132 154 L126 139 Z', '#fffaf0', 2) + liscio('M112 154 q8 -7 16 0 q-8 4 -16 0 Z', '#c8434a'); });
  B('canna', 'Canna in bocca', 'epico', function () { return tratto('M106 141 Q118 146 132 140', K, 4) + img('giochi/corri-marf/ogg/canna.webp', 126, 104, 50, 38) + '<g class="av-fumo">' + tratto('M174 104 q-8 -12 0 -22 q8 -10 0 -22', '#efe9da', 5) + '</g>'; }, 'Corri Marf!');
  BB('basettoni', 'Basettoni', 'comune', function (k) { var d = 'M66 100 L78 100 L84 132 L92 146 L78 148 Q66 128 66 100 Z'; return p(d, k) + '<g transform="translate(240 0) scale(-1 1)">' + p(d, k) + '</g>'; });
  BB('vichinga', 'Barba intrecciata', 'raro', function (k) { return p('M66 108 Q80 134 100 130 Q120 122 140 130 Q160 134 174 108 Q174 146 146 164 L94 164 Q66 146 66 108 Z M104 138 Q120 154 136 138 Q120 131 104 138 Z', k, 3, 'fill-rule="evenodd"') + griglia([104, 136], function (x) { return c(x, 170, 9, k, 3) + c(x, 184, 8, k, 3) + p('M' + (x - 6) + ' 191 h12 l-2 6 h-8 Z', '#e4b33c', 2.2) + p('M' + (x - 5) + ' 197 h10 l-5 12 Z', k, 2.4); }); });
  BB('glitter', 'Barba di brillantini', 'epico', function (k, a) { return '<g clip-path="url(#' + a.i + 'v)">' + liscio('M66 112 Q80 134 100 130 Q120 124 140 130 Q160 134 174 112 L186 186 L54 186 Z M104 138 Q120 154 136 138 Q120 131 104 138 Z', '#7a4bb5', 'fill-rule="evenodd"') + griglia([[78, 132], [86, 144], [98, 150], [108, 158], [122, 160], [134, 156], [146, 148], [156, 140], [164, 128], [92, 136], [150, 134], [118, 154]], function (q, i) { return stella(q[0], q[1], 4, ['#f6d77a', '#8fd0f0', '#fff', '#e06a9a'][i % 4]); }) + '</g>'; });
  BB('oro', 'Baffi d\'oro', 'leggendario', function () { return p('M120 131 C108 126 98 140 86 134 C78 130 82 120 88 122 C76 118 70 136 86 142 C102 148 114 142 120 136 C126 142 138 148 154 142 C170 136 164 118 152 122 C158 120 162 130 154 134 C142 140 132 126 120 131 Z', '@ORO', 2.8) + '<g class="av-luce">' + liscio('M152 126 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 Z', '#fffbe6') + '</g>'; });

  /* ── vestiti ── */
  V('impermeabile', 'Impermeabile', 'comune', function () { return { b: '#e9c33b', m: '#e9c33b', lun: 1, g: '#3b4a63', s: '#3f7d4a', t: tratto('M120 158 V240', '#8f7010', 2.6) + p('M100 156 L120 170 L140 156 L146 166 L120 184 L94 166 Z', '#f3d564', 2.4) + griglia([188, 204, 220], function (y) { return c(126, y, 2.8, '#6b520c'); }) }; });
  V('accappatoio', 'Accappatoio', 'comune', function (k) { return { b: k, m: k, lun: 1, g: '#e5ab7e', s: '#f2ead6', t: p('M100 154 L124 204 L112 206 L90 164 Z M140 154 L116 204 L128 206 L150 164 Z', chiaro(k, .35), 2.4) + p('M80 202 H160 V212 H80 Z', chiaro(k, .35), 2.4) + p('M112 206 l-6 22 8 1 6 -20 Z', chiaro(k, .35), 2.2) }; });
  V('pigiama', 'Pigiama', 'comune', function () { return { b: '#8fc0de', m: '#8fc0de', lun: 1, g: '#8fc0de', s: '#f08fb4', t: griglia([[96, 176], [142, 172], [104, 200], [138, 198], [96, 222], [146, 222], [120, 186], [121, 214]], function (q, i) { return i % 2 ? stella(q[0], q[1], 5, '#fff3c4') : '<path d="M' + q[0] + ' ' + (q[1] - 5) + ' a5 5 0 1 0 5 7 a5 5 0 0 1 -5 -7 Z" fill="#fff3c4"/>'; }) }; });
  V('giallorossa', 'Maglia giallorossa', 'raro', function () { return { b: PORPORA, m: PORPORA, g: BIANCO, corti: 1, s: NERO, t: liscio('M78 150 L96 154 L88 240 H74 Z M162 150 L144 154 L152 240 H166 Z', GIALLO) + tratto('M106 157 L120 170 L134 157', GIALLO, 5) + '<text x="120" y="214" text-anchor="middle" font-size="32" font-weight="700" font-family="Anton,Archivo,sans-serif" fill="' + GIALLO + '">10</text>' }; });
  V('smoking', 'Smoking bianco', 'raro', function () { return { b: '#f7f3e8', m: '#f7f3e8', lun: 1, g: '#1f1f24', s: '#0f0d0a', t: p('M106 154 L120 200 L134 154 Z', '#fff') + p('M104 154 L120 204 L96 184 L94 160 Z M136 154 L120 204 L144 184 L146 160 Z', '#1f1f24', 2.4) + p('M120 164 L108 157 V171 Z M120 164 L132 157 V171 Z', '#1f1f24', 2) + c(121, 214, 2.6, K) + liscio('M140 196 l8 -4 2 8 -8 2 Z', '#d2452f') }; });
  V('toga', 'Toga', 'raro', function (k, a) { return { b: '#f4eedf', m: a.pelle, nuda: 1, g: '#f4eedf', s: '#8a5528', t: liscio('M80 150 H106 L82 196 Z', a.pelle) + tratto('M108 154 L82 198', '#8e1f2f', 6) + tratto('M124 158 L92 236 M140 160 L112 238 M154 170 L134 238', '#c9bfa6', 2.6) }; });
  V('kimono', 'Kimono', 'raro', function (k) { return { b: k, m: k, lun: 1, g: k, s: '#5c3a1e', t: p('M98 154 L132 210 L120 214 L88 162 Z M142 154 L108 210 L120 214 L152 162 Z', '#f7f3e8', 2.4) + p('M80 200 H160 V220 H80 Z', '#1f1f24', 2.6) + p('M112 200 h16 v20 h-16 Z', '#e4b33c', 2.2) }; });
  V('pane', 'Pettorina numero 1', 'raro', function () { return { b: '#d2452f', m: '#d2452f', g: '#f7f3e8', s: '#1f1f24', t: p('M96 172 H144 V220 H96 Z', '#f7f3e8') + '<text x="120" y="211" text-anchor="middle" font-size="38" font-weight="700" font-family="Anton,Archivo,sans-serif" fill="#1f1f24">1</text>' }; }, 'La Bisca der Tromba');
  V('mariachi', 'Completo da mariachi', 'raro', function () { return { b: '#1f1f24', m: '#1f1f24', lun: 1, polso: '@ORO', g: '#1f1f24', riga: '#e4b33c', s: '#17130f', t: p('M106 154 L120 198 L134 154 Z', '#fff') + p('M120 166 L102 158 V178 Z M120 166 L138 158 V178 Z', '#d2452f', 2.2) + tratto('M96 160 Q104 196 92 232 M144 160 Q136 196 148 232', '@ORO', 3.4) + griglia([186, 202, 218], function (y) { return c(108, y, 2.6, '#e4b33c') + c(132, y, 2.6, '#e4b33c'); }) }; }, 'Ritorno al GoGoBar');
  V('scheletro', 'Scheletro', 'epico', function () { return { b: '#141216', m: '#141216', lun: 1, g: '#141216', s: '#141216', guanti: '#f2ead6', riga: '#f2ead6', t: tratto('M120 164 V224', '#f2ead6', 5) + tratto('M98 172 Q120 180 142 172 M98 184 Q120 193 142 184 M100 196 Q120 205 140 196', '#f2ead6', 4.4) + liscio('M100 214 Q120 226 140 214 L136 232 Q120 222 104 232 Z', '#f2ead6') }; });
  V('astronauta', 'Tuta spaziale', 'epico', function () { return { b: '#eef0f2', m: '#eef0f2', lun: 1, polso: '#3a78b8', g: '#eef0f2', s: '#8c8f9a', guanti: '#c9ced4', t: p('M98 176 H142 V212 H98 Z', '#c9ced4', 2.6) + p('M103 181 h16 v10 h-16 Z', '#22384a', 2) + c(128, 186, 4, '#d2452f', 2) + c(136, 198, 3, '#e4b33c', 2) + tratto('M104 200 h16 M104 206 h12', '#5a5c66', 2.4) + tratto('M84 164 L98 180 M156 164 L142 180', '#3a78b8', 5) }; });
  V('coccodrillo', 'Pigiamone da coccodrillo', 'epico', function () { return { b: '#4f9a55', m: '#4f9a55', lun: 1, g: '#4f9a55', s: '#35703c', guanti: '#4f9a55', t: p('M100 160 Q120 152 140 160 L144 236 H96 Z', '#e8dfa0', 2.6) + tratto('M98 180 H142 M97 196 H143 M96 212 H144', '#bfb263', 2.6) }; });
  V('jackpot', 'Giacca di paillettes', 'leggendario', function () { return { b: '#d2452f', m: '#d2452f', lun: 1, polso: '@ORO', g: '#17140f', s: '@ORO', t: p('M106 154 L120 204 L134 154 Z', '#17140f') + p('M104 154 L120 206 L94 184 L92 160 Z M136 154 L120 206 L146 184 L148 160 Z', '@ORO', 2.4) + '<g class="av-luce lenta">' + griglia([[92, 200], [102, 214], [90, 224], [148, 200], [138, 214], [150, 224], [110, 226], [130, 226]], function (q) { return stella(q[0], q[1], 5, '#fff3c4'); }) + '</g>' }; }, 'La Bisca der Tromba');

  /* ── in testa ── */
  T('chef', 'Cappello da cuoco', 'comune', function () { return { copre: 1, d: basso(0.8, unite(palle([[86, 30, 24], [120, 16, 28], [154, 30, 24]]) + '<path d="M78 34 H162 V76 H78 Z"/>', '#fffaf0') + p('M74 58 Q120 46 166 58 L166 82 Q120 70 74 82 Z', '#f2ead6') + tratto('M102 26 Q106 40 104 50 M138 26 Q134 40 136 50', '#cfc7b4', 2.4)) }; });
  T('laurea', 'Tocco', 'comune', function () { return { copre: 1, d: p('M76 58 H164 V84 Q120 70 76 84 Z', '#1f1f24') + p('M120 18 L204 46 L120 72 L36 46 Z', '#2f2f38') + tratto('M120 45 Q176 46 184 60 V86', '#e4b33c', 3) + p('M179 84 h10 l2 16 h-14 Z', '#e4b33c', 2) }; });
  T('fascia', 'Fascetta', 'comune', function (k, a) { return { d: p('M66 84 Q120 62 174 84 L173 98 Q120 77 67 98 Z', a.colvest) }; });
  T('cilindro', 'Cilindro', 'raro', function () { return { copre: 1, d: basso(0.8, p('M78 70 L72 -8 Q120 -22 168 -8 L162 70 Q120 84 78 70 Z', '#25222c') + liscio('M76.6 50 Q120 64 163.4 50 L162 70 Q120 84 78 70 Z', '#d2452f') + p('M44 72 Q50 60 78 66 Q120 80 162 66 Q190 60 196 72 Q186 90 120 92 Q54 90 44 72 Z', '#25222c') + tratto('M86 4 L90 44', '#5a5668', 5)) }; });
  T('colapasta', 'Colapasta', 'raro', function () { return { copre: 1, d: tratto('M58 60 q-16 2 -8 16 M182 60 q16 2 8 16', K, 7) + p('M58 70 C58 0 182 0 182 70 Q120 86 58 70 Z', '#b9bec8') + griglia([[84, 42], [102, 32], [120, 28], [138, 32], [156, 42], [92, 58], [110, 50], [130, 50], [148, 58]], function (q) { return c(q[0], q[1], 3.4, '#3f424c'); }) + p('M54 66 Q120 84 186 66 L186 76 Q120 94 54 76 Z', '#d5d9e0', 2.6) }; });
  T('sombrero', 'Sombrero', 'raro', function () { return { copre: 1, d: basso(0.84, p('M8 62 Q24 88 120 90 Q216 88 232 62 Q236 84 206 96 Q120 112 34 96 Q4 84 8 62 Z', '#e0a83a') + p('M82 74 C86 34 100 -10 120 -12 C140 -10 154 34 158 74 Q120 88 82 74 Z', '#eebd55') + tratto('M86 58 Q120 70 154 58', '#d2452f', 7) + tratto('M91 40 Q120 50 149 40', '#3f8a58', 5) + griglia([30, 62, 96, 144, 178, 210], function (x) { return c(x, 92 + (x > 80 && x < 160 ? 7 : 0), 4, '#d2452f', 2); })) }; });
  T('casco', 'Casco da moto', 'raro', function () { return { copre: 1, d: p('M56 104 C46 -4 194 -4 184 104 L172 106 Q172 78 160 74 Q120 62 80 74 Q68 78 68 106 Z', '#d2452f') + liscio('M106 24 H134 L138 66 Q120 63 102 66 Z', '#f7f3e8') + p('M72 80 Q120 58 168 80 L164 94 Q120 74 76 94 Z', '#3a4a5c', 2.6) + tratto('M84 82 Q104 74 122 74', '#a9c4d6', 3) }; }, 'Ritorno al GoGoBar');
  T('papera', 'Paperella', 'raro', function () { return { d: basso(0.84, '<g class="av-dondola">' + p('M84 40 Q76 14 100 22 Q116 28 126 18 Q116 -16 144 -18 Q170 -14 162 14 Q160 48 126 50 Q96 52 84 40 Z', '#f6d24a') + p('M160 -4 Q178 -4 178 4 Q170 10 160 6 Z', '#ef7431', 2.4) + c(149, -4, 3, K) + tratto('M100 34 q12 8 24 0', '#b98a10', 2.6) + '</g>') }; });
  T('squalo', 'Pinna', 'raro', function () { return { d: p('M86 62 Q100 0 152 -12 Q138 26 156 62 Q120 50 86 62 Z', '#6f8aa6') + tratto('M106 48 Q114 22 136 4', '#a9c0d6', 4) }; }, 'Musica');
  T('vichingo', 'Elmo vichingo', 'epico', function () { var o = 'M66 56 C40 56 26 30 34 0 C44 24 58 30 74 36 Z'; return { copre: 1, d: p(o, '#f2ead6') + '<g transform="translate(240 0) scale(-1 1)">' + p(o, '#f2ead6') + '</g>' + p('M62 78 C60 6 180 6 178 78 Q120 62 62 78 Z', '#9aa0ac') + p('M58 72 Q120 52 182 72 L182 88 Q120 68 58 88 Z', '#c9932c') + p('M112 14 h16 l3 58 q-11 -2 -22 0 Z', '#c9932c', 2.6) + griglia([[72, 78], [94, 72], [146, 72], [168, 78]], function (q) { return c(q[0], q[1], 3, '#fff0b4', 1.8); }) }; });
  T('gladiatore', 'Elmo da centurione', 'epico', function () { return { copre: 1, d: basso(0.8, p('M70 34 Q74 -28 120 -30 Q166 -28 170 34 Q150 -2 120 -2 Q90 -2 70 34 Z', '#c0392b') + tratto('M84 6 L90 14 M98 -10 L102 0 M120 -16 V-4 M142 -10 L138 0 M156 6 L150 14', '#7a1414', 3) + p('M62 80 C58 0 182 0 178 80 Q120 62 62 80 Z', '@ORO') + p('M60 76 L78 78 L82 126 L68 132 Q58 104 60 76 Z M180 76 L162 78 L158 126 L172 132 Q182 104 180 76 Z', '@ORO') + p('M62 72 Q120 52 178 72 L178 84 Q120 64 62 84 Z', '@ORO2')) }; });
  T('antenne', 'Antennine', 'raro', function () { return { d: basso(0.78, '<g class="av-dondola">' + tratto('M100 46 Q94 16 78 6 M140 46 Q146 16 162 6', K, 6) + tratto('M100 46 Q94 16 78 6 M140 46 Q146 16 162 6', '#8b93a3', 2.6) + c(76, 2, 9, '#7bd06a', 3) + c(164, 2, 9, '#7bd06a', 3) + '</g>') }; });
  T('fumo', 'Cervello fumante', 'epico', function () { return { d: basso(0.8, '<g class="av-fumo">' + unite(palle([[104, 10, 13], [122, 0, 16], [140, 10, 13], [118, -12, 10]]), '#d9d2c2') + '</g>' + tratto('M96 40 l-6 -12 M120 34 v-12 M144 40 l6 -12', '#d2452f', 4)) }; });
  T('ggb', 'Corona di GGB', 'leggendario', function () { return { d: basso(0.86, '<g class="av-galla">' + griglia([[70, 40, 11], [88, 18, 12], [120, 6, 14], [152, 18, 12], [170, 40, 11]], function (q) { return c(q[0], q[1], q[2], '@ORO', 3) + glifo(q[0], q[1], q[2] * 1.2, '#5a3a08'); }) + '</g>') }; });

  /* ── occhiali ── */
  Q('stelle', 'A stella', 'raro', function () { return STANGHE + stella(100, 110, 23, '#e4b33c', 3.4) + stella(140, 110, 23, '#e4b33c', 3.4) + stella(100, 110, 13, '#3a2c10') + stella(140, 110, 13, '#3a2c10'); });
  Q('sci', 'Maschera da sci', 'raro', function () { return tratto('M66 104 L80 106 M174 104 L160 106', '#d2452f', 9) + p('M80 94 H160 Q168 110 156 126 H130 L120 118 L110 126 H84 Q72 110 80 94 Z', '#2f6f9f') + p('M86 99 H154 Q158 110 151 120 H133 L120 111 L107 120 H89 Q82 110 86 99 Z', '#ef8a2e', 2.2) + tratto('M96 104 L90 114 M110 103 L104 114', '#ffe0a8', 3.4); });
  Q('party', 'Occhiali 2027', 'raro', function () { return STANGHE + '<g font-family="Anton,Archivo,sans-serif" font-weight="700" font-size="34" text-anchor="middle" fill="#e4b33c" stroke="' + K + '" stroke-width="5" paint-order="stroke"><text x="82" y="122">2</text><text x="101" y="122">0</text><text x="139" y="122">2</text><text x="158" y="122">7</text></g>'; });
  Q('visore', 'Visiera del futuro', 'epico', function () { return p('M66 98 H174 L168 120 H72 Z', '#2a2a34') + '<g class="av-laser">' + liscio('M76 104 H164 L161 114 H79 Z', '#ff3b2a') + liscio('M82 106 H130 V109 H82 Z', '#ffd0c4') + '</g>'; });
  Q('sbirro', 'A specchio d\'oro', 'leggendario', function () { return STANGHE + p('M78 98 Q100 94 117 100 Q118 126 98 127 Q80 124 78 98 Z M162 98 Q140 94 123 100 Q122 126 142 127 Q160 124 162 98 Z', '@ORO', 3) + tratto('M112 99 Q120 95 128 99', '@ORO', 4) + tratto('M88 102 L98 118 M130 102 L140 118', '#fffbe6', 4); });

  /* ── in mano ── */
  M('arancino', 'Arancino', 'comune', function () { return img('giochi/corri-marf/ogg/arancino.webp', 160, 146, 45, 54); }, 'Corri Marf!', 'regge');
  M('caffe', 'Caffè', 'comune', function () { return '<g class="av-fumo">' + tratto('M178 164 q-5 -8 0 -14 q5 -7 0 -14 M188 164 q-5 -8 0 -14', '#efe9da', 3.4) + '</g>' + p('M166 170 H198 L194 202 H170 Z', '#fffaf0') + p('M167 178 H197 L195.4 190 H168.6 Z', '#8a5528', 2) + p('M163 164 H201 V171 H163 Z', '#4a3020', 2.4); }, '', 'regge');
  M('kebab', 'Kebab', 'comune', function () { return p('M164 168 Q182 150 202 168 L190 216 H176 Z', '#e8c48a') + unite(palle([[170, 164, 6], [180, 158, 7], [191, 159, 7], [198, 166, 5]]), '#8a4a28') + tratto('M168 160 q6 -6 12 0 M186 154 q6 -4 10 4', '#5fa84f', 4) + tratto('M174 166 q8 5 18 0', '#fffaf0', 3.4) + p('M168 184 L198 184 L190 216 H176 Z', '#fffaf0', 2.6) + tratto('M173 194 h20 M175 202 h16', '#d2452f', 2.4); }, 'Corri Marf!', 'regge');
  M('palloncino', 'Palloncino', 'comune', function () { return '<g class="av-dondola">' + tratto('M184 200 Q176 150 196 96', K, 2.4) + p('M196 24 C224 24 226 70 196 90 C166 70 168 24 196 24 Z', '#d2452f') + p('M191 96 L196 88 L201 96 Z', '#d2452f', 2.4) + e(186, 44, 5, 10, '#ff9d8a') + '</g>'; }, '', 'impugna');
  M('dado', 'Dado', 'raro', function () { return '<g transform="rotate(-10 184 178)"><rect x="162" y="154" width="44" height="44" rx="8" fill="#fffaf0" stroke="' + K + '" stroke-width="3"/>' + griglia([[173, 165], [195, 165], [184, 176], [173, 187], [195, 187]], function (q) { return c(q[0], q[1], 4, K); }) + '</g>'; }, 'GoGoBarty', 'regge');
  M('ombrello', 'Ombrello', 'raro', function () { return tratto('M182 212 V74 M182 212 q0 12 -10 10', K, 8) + tratto('M182 212 V74 M182 212 q0 12 -10 10', '#a56a38', 3.6) + p('M122 84 Q132 22 182 20 Q232 22 242 84 Q232 74 222 84 Q212 74 202 84 Q192 74 182 84 Q172 74 162 84 Q152 74 142 84 Q132 74 122 84 Z', '#3a78b8') + tratto('M182 22 Q160 46 162 82 M182 22 Q204 46 202 82', '#1f4a78', 2.6); }, '', 'impugna');
  M('ruota', 'Ruota della Punto', 'raro', function () { return img('giochi/corri-marf/ogg/punto-ruota.webp', 158, 146, 54, 54); }, 'Corri Marf!', 'regge');
  M('tromba', 'Tromba', 'raro', function () { return '<g transform="rotate(-24 182 196)">' + p('M150 190 H214 Q224 188 236 174 V220 Q224 206 214 204 H150 Z', '@ORO', 3) + p('M144 190 h8 v14 h-8 Z', '@ORO2', 2.4) + griglia([172, 182, 192], function (x) { return p('M' + (x - 3) + ' 176 h6 v14 h-6 Z', '@ORO2', 2); }) + '<path d="M168 204 v8 q0 6 6 6 h18 q6 0 6 -6 v-8" fill="none" stroke="' + K + '" stroke-width="6"/><path d="M168 204 v8 q0 6 6 6 h18 q6 0 6 -6 v-8" fill="none" stroke="#e4b33c" stroke-width="3"/></g>'; }, 'La Bisca der Tromba', 'impugna');
  function bandierone(a, b) { return function () { return tratto('M182 222 V44', K, 8) + tratto('M182 222 V44', '#a56a38', 3.6) + '<g class="av-dondola"><g transform="translate(33 0) scale(.82 1)">' + liscio('M184 48 Q204 38 220 48 T250 46 V74 Q236 82 220 74 T184 76 Z', a) + liscio('M184 74 Q204 64 220 74 T250 72 V100 Q236 108 220 100 T184 102 Z', b) + tratto('M184 48 Q204 38 220 48 T250 46 M184 102 Q204 92 220 100 T250 100', K, 3) + '</g></g>'; }; }
  M('giallorossa', 'Bandierone giallorosso', 'raro', bandierone(GIALLO, PORPORA), '', 'impugna');
  M('bianconera', 'Bandierone bianconero', 'raro', bandierone(BIANCO, NERO), '', 'impugna');
  M('regina', 'La Regina di GGB', 'epico', function () { return img('giochi/bisca-del-tromba/assets/slot/q.webp', 162, 132, 46, 69, 'rotate(12 184 180)'); }, 'La Bisca der Tromba', 'regge');
  M('fante', 'Il Fante di GGB', 'epico', function () { return img('giochi/bisca-del-tromba/assets/slot/j.webp', 162, 132, 46, 69, 'rotate(12 184 180)'); }, 'La Bisca der Tromba', 'regge');
  M('bifase', 'Bifase', 'epico', function () { return img('giochi/corri-marf/ogg/bifase.webp', 170, 146, 62, 48) + '<g class="av-fumo">' + tratto('M226 148 q-8 -12 0 -22 q8 -10 0 -22', '#efe9da', 5.5) + '</g>'; }, 'Corri Marf!', 'impugna');
  M('chitarra', 'Chitarra elettrica', 'epico', function () { return '<g transform="translate(8 8) rotate(12 182 198) scale(1 .96)">' + p('M176 70 h12 v116 h-12 Z', '#8a5528') + p('M172 48 h18 l4 24 h-22 Z', '#1f1f24') + p('M166 178 Q154 168 156 188 Q160 202 152 214 Q146 238 182 238 Q218 238 212 214 Q204 202 208 188 Q212 166 198 178 Q190 186 182 184 Q174 186 166 178 Z', '#d2452f') + p('M172 200 h20 v7 h-20 Z M172 216 h20 v7 h-20 Z', '#f2ead6', 1.8) + tratto('M179 72 V222 M185 72 V222', '#f2ead6', 1.2) + '</g>'; }, 'Musica', 'impugna');
  M('martello', 'Martellone', 'epico', function () { return '<g transform="rotate(16 182 198)">' + tratto('M182 224 V96', K, 12) + tratto('M182 224 V96', '#e4b33c', 6.5) + p('M144 60 H220 V104 H144 Z', '#d2452f') + p('M136 56 h12 v52 h-12 Z M216 56 h12 v52 h-12 Z', '#f6d77a') + tratto('M160 70 V94 M176 70 V94 M192 70 V94 M206 70 V94', '#8f2413', 3) + '</g>'; }, '', 'impugna');
  M('neon', 'Spadone al neon', 'leggendario', function () { return '<g transform="rotate(12 182 198)"><g class="av-laser">' + tratto('M182 178 V50', '#5fe08a', 20).replace('/>', ' opacity=".4"/>') + tratto('M182 178 V50', '#5fe08a', 11) + tratto('M182 178 V50', '#f2fff5', 5) + '</g>' + p('M175 178 h14 v44 h-14 Z', '#8c8f9a') + tratto('M175 206 h14 M175 213 h14', K, 2.4) + '</g>'; }, '', 'impugna');
  M('lingotto', 'Malloppo', 'leggendario', function () { return '<g class="av-dondola">' + p('M184 160 C150 166 146 204 158 210 H212 C224 204 220 166 186 160 Z', '#b98a52') + p('M172 146 Q184 152 198 146 L192 162 H178 Z', '#d6aa70', 2.6) + tratto('M174 162 H196', '#7a4e24', 4) + glifo(185, 188, 24, '#5a3405') + '</g>'; }, 'La Bisca der Tromba', 'regge');

  /* ── compagnia ── */
  S('cactus', 'Cactus', 'comune', function () { return p('M24 258 h36 l-5 25 h-26 Z', '#c2613a') + p('M34 258 V216 Q42 206 50 216 V258 Z', '#4f9a55') + p('M34 244 Q18 244 20 226 Q26 220 28 228 Q28 236 34 236 Z M50 238 Q64 238 62 220 Q56 214 54 222 Q54 230 50 230 Z', '#4f9a55', 2.6) + c(42, 211, 4, '#e06a9a', 2); });
  S('cono', 'Cono e transenna', 'comune', function () { return p('M16 276 H66 V284 H16 Z', '#e8622a') + p('M24 276 L36 226 Q41 222 46 226 L58 276 Z', '#ef7431') + liscio('M31 246 H51 L55 260 H28 Z', '#f7f3e8'); }, 'Corri Marf!');
  S('juventino', 'Fan della Juve', 'raro', function () { return { dietro: img('giochi/corri-marf/ogg/juve.webp', 172, 74, 60, 206) }; }, 'Corri Marf!');
  S('laziale', 'Fan della Lazio', 'raro', function () { return { dietro: img('giochi/corri-marf/ogg/lazio.webp', 172, 74, 60, 206) }; }, 'Corri Marf!');
  S('appuntato', 'Scorta', 'epico', function () { return { dietro: img('giochi/corri-marf/ogg/carabiniere.webp', 184, 56, 42, 226) + img('giochi/corri-marf/ogg/carabiniere.webp', 14, 56, 42, 226) }; }, 'Corri Marf!');
  S('aygo', 'La Aygo', 'epico', function () { return { dietro: img('giochi/corri-marf/ogg/aygo.webp', -20, 138, 280, 153) }; }, 'Corri Marf!');
  S('fantasma', 'Fantasmino', 'epico', function () { return '<g class="av-galla">' + '<path d="M14 214 C14 170 66 170 66 214 V256 L57 248 L49 257 L40 248 L31 257 L23 248 L14 256 Z" fill="#fff" fill-opacity=".86" stroke="' + K + '" stroke-width="3"/>' + e(32, 208, 3.6, 6, K) + e(48, 208, 3.6, 6, K) + e(40, 222, 4, 5, '#6b1e1e') + '</g>'; });
  S('pane', 'Pane da corsa', 'epico', function () { return tratto('M22 244 Q8 240 6 226', K, 7) + tratto('M22 244 Q8 240 6 226', '#c99a62', 3) + tratto('M28 262 V282 M36 264 V282 M58 260 V282 M66 258 V282', K, 8) + tratto('M28 262 V281 M36 264 V281 M58 260 V281 M66 258 V281', '#c99a62', 3.6) + p('M20 246 Q24 234 44 238 Q60 232 72 240 Q76 256 64 264 Q44 256 28 268 Q18 260 20 246 Z', '#c99a62') + p('M34 238 Q48 242 58 236 L60 260 Q46 256 36 262 Z', '#d2452f', 2.4) + '<text x="47" y="256" text-anchor="middle" font-size="16" font-weight="700" font-family="Archivo,sans-serif" fill="#fff">1</text>' + p('M66 242 Q66 218 80 214 Q88 212 100 224 Q100 230 88 231 Q82 246 74 250 Z', '#c99a62') + p('M78 216 Q68 212 64 224 Q72 230 78 224 Z', '#8a5f30', 2.2) + c(86, 221, 2.2, K) + c(99, 225, 2.8, K); }, 'La Bisca der Tromba');
  S('robot', 'Robottino', 'leggendario', function () { return '<g class="av-galla">' + tratto('M40 196 V184', K, 4) + '<g class="av-papi">' + c(40, 181, 5, '#ff4a36', 2.4) + '</g>' + p('M20 196 H60 V226 H20 Z', '#aeb4c0') + p('M25 202 H55 V218 H25 Z', '#17262e', 2) + c(33, 210, 3.6, '#6fe0d0') + c(47, 210, 3.6, '#6fe0d0') + p('M24 230 H56 V256 H24 Z', '#8c929f') + glifo(40, 243, 15, '#f6d77a') + p('M12 232 h8 v18 h-8 Z M60 232 h8 v18 h-8 Z', '#aeb4c0', 2.4) + liscio('M30 258 h20 l-10 18 Z', '#6fe0d0', 'opacity=".7"') + '</g>'; });

  /* ── effetti ── */
  EF('bolle', 'Bolle di sapone', 'comune', function () { return '<g class="av-galla">' + griglia([[34, 70, 12], [204, 52, 15], [22, 150, 8], [216, 128, 10], [60, 24, 7], [184, 12, 9]], function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="#d8f2ff" fill-opacity=".32" stroke="#eefaff" stroke-width="2"/>' + c(q[0] - q[2] * .35, q[1] - q[2] * .35, q[2] * .22, '#fff'); }) + '</g>'; });
  EF('zzz', 'Abbiocco', 'comune', function () { return '<g class="av-galla" font-family="Anton,Archivo,sans-serif" font-weight="700" fill="#fffaf0" stroke="' + K + '" stroke-width="5" paint-order="stroke"><text x="172" y="54" font-size="26">Z</text><text x="192" y="30" font-size="34">Z</text><text x="212" y="8" font-size="22">Z</text></g>'; });
  EF('coriandoli', 'Coriandoli', 'raro', function () { var s = '', i, x, y; for (i = 0; i < 44; i++) { x = (i * i * 41 + i * 73) % 240; y = (i * i * 59 + i * 31) % 300 - 14; s += '<rect x="' + x + '" y="' + y + '" width="9" height="5.4" rx="1" fill="' + ['#d2452f', '#e4b33c', '#3a78b8', '#4fa85e', '#e06a9a', '#fff'][i % 6] + '" transform="rotate(' + i * 41 % 180 + ' ' + x + ' ' + y + ')"/>'; } return '<g class="av-galla">' + s + '</g>'; }, 'GoGoBarty');
  EF('cuori', 'Innamorato', 'raro', function () { return '<g class="av-monete">' + griglia([[36, 70, 1], [204, 60, 1.2], [24, 160, .8], [216, 150, .9], [62, 16, .8], [180, 8, 1]], function (q) { return cuore(q[0], q[1], q[2], '#e0567f', 2.6); }) + '</g>'; });
  EF('neve', 'Nevicata', 'raro', function () { var s = '', i; for (i = 0; i < 26; i++) s += c((i * i * 37 + i * 61) % 240, (i * i * 53 + i * 29) % 290 - 10, 2 + i % 3 * 1.3, '#fff'); return '<g class="av-monete">' + s + '</g>'; });
  EF('fulmini', 'Fulmini', 'epico', function () { return '<g class="av-papi">' + griglia([[30, 30, 1], [206, 24, -1], [22, 150, .8], [218, 146, -.8]], function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[2] + ' ' + Math.abs(q[2]) + ')">' + p('M4 -30 L-16 4 L-2 4 L-8 32 L16 -8 L2 -8 Z', '#f6d77a') + '</g>'; }) + '</g>'; });
  EF('suppli', 'Supplì in orbita', 'epico', function () { return '<g class="av-galla">' + griglia([[14, 60, 40, -20], [188, 34, 44, 16], [4, 160, 36, 24], [196, 118, 36, -14]], function (q) { return img('giochi/corri-marf/ogg/suppli.webp', q[0], q[1], q[2], q[2] * .61, 'rotate(' + q[3] + ' ' + (q[0] + 20) + ' ' + (q[1] + 12) + ')'); }) + '</g>'; }, 'Corri Marf!');
  EF('aura', 'Aura d\'oro', 'leggendario', function () { return '<g class="av-luce lenta">' + griglia([[30, 40, 11], [208, 34, 13], [18, 120, 8], [222, 110, 9], [34, 206, 10], [210, 212, 12], [66, 4, 8], [174, 0, 9]], function (q) { return liscio('M' + q[0] + ' ' + (q[1] - q[2]) + ' l' + q[2] * .3 + ' ' + q[2] * .7 + ' ' + q[2] * .7 + ' ' + q[2] * .3 + ' ' + -q[2] * .7 + ' ' + q[2] * .3 + ' ' + -q[2] * .3 + ' ' + q[2] * .7 + ' ' + -q[2] * .3 + ' ' + -q[2] * .7 + ' ' + -q[2] * .7 + ' ' + -q[2] * .3 + ' ' + q[2] * .7 + ' ' + -q[2] * .3 + ' Z', '#fff3b8', 'stroke="#c9932c" stroke-width="1.6"'); }) + '</g>'; });

  /* ── sfondi ── */
  var FONDO = '<path d="M0 -20H240V300H0Z" fill="';
  F('pois', 'A pois', 'comune', function (k) { var s = '', x, y; for (y = 0; y < 9; y++) for (x = 0; x < 7; x++) s += c(x * 40 + (y % 2) * 20, y * 36 - 10, 8, chiaro(k, .35)); return s; });
  F('righe', 'A strisce', 'comune', function (k) { var s = '', x; for (x = -8; x < 8; x++) s += 'M' + (x * 44) + ' 300 L' + (x * 44 + 320) + ' -20 h22 L' + (x * 44 + 22) + ' 300 Z '; return liscio(s, scuro(k, .16)); });
  F('cuori', 'Cuoricini', 'comune', function (k) { var s = '', x, y; for (y = 0; y < 7; y++) for (x = 0; x < 6; x++) s += cuore(x * 48 + (y % 2) * 24, y * 46 - 4, .8, chiaro(k, .4)); return s; });
  function curva(a, b) { return function () { var s = FONDO + a + '"/>', x, y; for (x = 0; x < 6; x += 2) s += '<path d="M' + x * 40 + ' -20 h40 V130 h-40 Z" fill="' + b + '"/>'; for (y = 0; y < 5; y++) for (x = 0; x < 10; x++) { var cx = x * 27 + (y % 2) * 13 - 4, cy = 132 + y * 30, k = (x + y) % 2 ? a : b; s += '<path d="M' + (cx - 14) + ' ' + (cy + 40) + ' V' + (cy + 16) + ' Q' + cx + ' ' + (cy + 4) + ' ' + (cx + 14) + ' ' + (cy + 16) + ' V' + (cy + 40) + ' Z" fill="' + k + '" stroke="#1a1408" stroke-width="1.6"/>' + c(cx, cy, 9.5, COLORI.pelle[(x * 3 + y) % 6], 1.6); } return s + FONDO + '#1a0c08" opacity=".22"/>'; }; }
  F('curvaroma', 'Curva giallorossa', 'raro', curva(GIALLO, PORPORA));
  F('curvajuve', 'Curva bianconera', 'raro', curva(BIANCO, NERO));
  F('mare', 'In fondo al mare', 'raro', function () { return FONDO + '#1d5f8a"/>' + liscio('M20 -20 L70 -20 L0 300 H-60 Z M110 -20 H150 L130 300 H50 Z M200 -20 H240 V200 L190 300 H150 Z', '#3f8fb8', 'opacity=".4"') + tratto('M16 300 Q4 250 20 210 Q32 180 18 150 M40 300 Q50 260 38 230 M222 300 Q236 250 218 206 Q208 180 222 156', '#2f7d5a', 8) + griglia([[52, 60, '#ef8a2e', 1], [196, 96, '#f6d44a', -1], [40, 180, '#e06a9a', 1]], function (q) { return '<g class="av-galla"><g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[3] + ' 1)">' + p('M-18 0 Q0 -16 16 0 Q0 16 -18 0 Z', q[2], 2.4) + p('M-16 0 L-30 -10 V10 Z', q[2], 2.4) + c(8, -2, 2.4, K) + '</g></g>'; }) + griglia([[90, 30, 5], [160, 40, 7], [170, 20, 4], [84, 10, 3]], function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="none" stroke="#bfe6f5" stroke-width="2"/>'; }); });
  F('garbatella', 'Garbatella', 'raro', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/garbatella.webp', -900, 20, 3560, 245) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>'; }, 'Corri Marf!');
  F('eur', 'L\'EUR', 'raro', function () { return img('giochi/corri-marf/sfondo/cielo.jpg', -240, -20, 960, 320) + img('giochi/corri-marf/sfondo/eur.webp', -1420, 20, 4240, 245) + '<path d="M0 262H240V300H0Z" fill="#4a4a50"/><path d="M0 262H240V268H0Z" fill="#a8a294"/>'; }, 'Corri Marf!');
  F('disco', 'Pista da ballo', 'raro', function () { var s = FONDO + '#22143c"/>', x, y, q = ['#d2452f', '#e4b33c', '#3a78b8', '#4fa85e', '#e06a9a', '#7a4bb5']; for (y = 0; y < 3; y++) for (x = 0; x < 6; x++) s += '<path d="M' + (120 + (x - 3) * (34 + y * 16)) + ' ' + (222 + y * 26) + ' h' + (34 + y * 16) + ' l' + ((x - 2) * 16) + ' 26 h' + -(50 + y * 16) + ' Z" fill="' + q[(x * 2 + y * 3) % 6] + '" opacity=".75"/>'; return s + liscio('M120 14 L-20 210 H60 Z M120 14 L260 210 H180 Z', '#f6d77a', 'opacity=".18"') + tratto('M120 -20 V-2', '#8c8f9a', 3) + '<g class="av-luce lenta">' + c(120, 16, 20, '#c9ced4', 3) + tratto('M102 10 H138 M101 20 H139 M112 -2 Q106 16 112 34 M128 -2 Q134 16 128 34', '#6d7280', 1.8) + c(113, 9, 4, '#fff') + '</g>'; }, 'Musica');
  F('spazio', 'Nello spazio', 'epico', function () { var s = FONDO + '#0e0c24"/>', i; for (i = 0; i < 46; i++) s += c(i * 83 % 240, i * 59 % 320 - 18, .8 + i % 3 * .7, '#fff'); return s + e(120, 120, 150, 40, '#6a3fa0').replace('/>', ' opacity=".3" transform="rotate(-28 120 120)"/>') + '<g class="av-galla">' + c(200, 44, 26, '#ef8a2e', 0) + liscio('M176 36 Q200 44 225 34 L226 44 Q200 54 175 46 Z', '#c25a1c') + '<ellipse cx="200" cy="44" rx="42" ry="9" fill="none" stroke="#f6d77a" stroke-width="4" transform="rotate(-16 200 44)"/></g>' + c(34, 210, 16, '#8fc0de') + c(28, 206, 4, '#6a9cba') + c(40, 216, 3, '#6a9cba'); });
  F('vaporwave', 'Anni Ottanta', 'epico', function () { var s = FONDO + '#2b1254"/>' + '<path d="M0 90H240V190H0Z" fill="#7a2a80"/>' + c(120, 110, 96, '#f6a04a') + liscio('M20 118H220V122H20Z M20 134H220V140H20Z M20 152H220V160H20Z M20 170H220V180H20Z', '#7a2a80') + '<path d="M0 190H240V300H0Z" fill="#180a34"/>', i; for (i = -7; i <= 7; i++) s += tratto('M' + (120 + i * 14) + ' 190 L' + (120 + i * 60) + ' 300', '#e04fc0', 1.6); return s + tratto('M0 190H240 M0 200H240 M0 214H240 M0 234H240 M0 262H240', '#e04fc0', 1.6); });
  F('bisca', 'Dentro la Bisca', 'epico', function () { return img('giochi/bisca-del-tromba/assets/sfondo-poster.jpg', -14, -20, 580, 326).replace('/>', ' preserveAspectRatio="xMidYMid slice"/>'); }, 'La Bisca der Tromba');
  F('pani', 'Pista dei pani', 'epico', function () { return img('giochi/bisca-del-tromba/assets/pani/vetrina.jpg', -240, -20, 660, 330); }, 'La Bisca der Tromba');
  F('ogtracks', 'Copertina OG Tracks', 'epico', function () { return img('musica/copertine/og-tracks-fronte.jpg', -40, -20, 320, 320); }, 'Musica');
  F('diamanti', 'Pioggia di diamanti', 'mitico', function () { var s = FONDO + '#12304a"/>'; return s + '<g class="av-raggi">' + liscio('M120 130 L-80 -60 L20 -120 Z M120 130 L160 -160 L260 -100 Z M120 130 L340 80 L340 200 Z M120 130 L220 360 L100 380 Z M120 130 L-120 260 L-120 130 Z', '#7fd6f0', 'opacity=".22"') + '</g><g class="av-monete">' + griglia([[34, 40, 1.1], [200, 30, 1.3], [24, 130, .9], [214, 130, 1], [44, 220, 1.2], [198, 226, .9], [90, 10, .7], [150, 4, .8]], function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ') scale(' + q[2] + ')">' + p('M-18 -6 L-10 -16 H10 L18 -6 L0 18 Z', '#a8ecfb', 2.4) + tratto('M-18 -6 H18 M-8 -6 L0 18 L8 -6 L4 -16 M-8 -6 L-4 -16', '#4a9cbc', 1.6) + '</g>'; }) + '</g>'; });

  /* ── montaggio ── */
  function base() {
    return { pelle: COLORI.pelle[1], colcap: COLORI.capelli[1], colocc: COLORI.occhi[0], colvest: COLORI.vestito[6], colsfo: COLORI.sfondo[6],
      viso: 'viso.tondo', corpo: 'corpo.medio', capelli: 'capelli.corti', sopr: 'sopr.dritte', occhi: 'occhi.puntini', naso: 'naso.punto', bocca: 'bocca.sorriso', vestito: 'vestito.maglietta' };
  }
  function ha(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function diSerie() { return base(); }   // chi non se l'è ancora fatto ha il gogome neutro, uguale per tutti (Leo, 31/12)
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
  function tubo(d, l, col) { return tratto(d, orlo(col), l + 4.4) + tratto(d, mescola(col, '#3a1030', .26), l) + '<g transform="translate(-1.6 -.8)">' + tratto(d, col, l * .72) + '</g><g transform="translate(-' + l * .2 + ' -.8)" opacity=".5">' + tratto(d, chiaro(col, .35), l * .16) + '</g>'; }
  function manica(x0, y0, x1, y1, x2, y2, v, a) {
    var d = 'M' + x0 + ' ' + y0 + ' Q' + x1 + ' ' + y1 + ' ' + x2 + ' ' + y2, xm = (x0 + 2 * x1 + x2) / 4, ym = (y0 + 2 * y1 + y2) / 4;
    var s = tubo(d, v.lun ? 20 : 17, v.lun ? v.m : a.pelle);
    if (!v.lun && !v.nuda) s += tubo('M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + ((y0 + y1) / 2) + ' ' + xm + ' ' + ym, 22, v.m);
    return s;
  }
  // lato: -1 a sinistra di chi guarda, 1 a destra. stretta: il pugno chiuso attorno all'oggetto
  function mano(x, y, v, a, lato, stretta) {
    var col = v.guanti || (v.zampe ? '#f6f1e6' : a.pelle), om = scuro(col, .42);
    var s = v.lun ? tratto('M' + (x - 8 * 1) + ' ' + (y - 9) + ' L' + (x + 8) + ' ' + (y - 9), orlo(v.polso || v.m), 8.4) + tratto('M' + (x - 8) + ' ' + (y - 9) + ' L' + (x + 8) + ' ' + (y - 9), v.polso || scuro(v.m, .12), 4) : '';
    // le tre parti della mano che tiene qualcosa: 'palmo' (sotto l'oggetto), 'dita' (sopra il manico), 'pollice' (sul bordo dell'oggetto)
    if (stretta === 'palmo') return p('M' + (x - 11) + ' ' + (y - 3) + ' Q' + (x - 10) + ' ' + (y - 12) + ' ' + x + ' ' + (y - 12) + ' Q' + (x + 12) + ' ' + (y - 12) + ' ' + (x + 13) + ' ' + y + ' Q' + (x + 12) + ' ' + (y + 13) + ' ' + x + ' ' + (y + 13) + ' Q' + (x - 10) + ' ' + (y + 12) + ' ' + (x - 11) + ' ' + (y - 3) + ' Z', scuro(col, .1));
    if (stretta === 'dita') {
      var u = '', q = -9.5;
      for (; q < 12; q += 6.4) u += '<rect x="' + (x - 9) + '" y="' + (y + q - 3.4) + '" width="' + (q > 8 ? 17 : 20) + '" height="7" rx="3.5" fill="' + col + '" stroke="' + orlo(col) + '" stroke-width="2"/>';
      return '<g transform="rotate(-6 ' + x + ' ' + y + ')">' + u + (v.zampe ? tratto('M' + (x - 5) + ' ' + (y - 9.5) + ' h7 M' + (x - 5) + ' ' + (y - 3) + ' h7 M' + (x - 5) + ' ' + (y + 3.4) + ' h7', '#d2452f', 1.8) : '') + '</g>';
    }
    if (stretta === 'pollice') return '<ellipse cx="' + (x - 9) + '" cy="' + (y - 2) + '" rx="4.6" ry="9" transform="rotate(26 ' + (x - 9) + ' ' + (y - 2) + ')" fill="' + col + '" stroke="' + orlo(col) + '" stroke-width="2.4"/>';
    s += '<ellipse cx="' + (x - lato * 8) + '" cy="' + (y + 1) + '" rx="4" ry="7.5" transform="rotate(' + lato * -24 + ' ' + (x - lato * 8) + ' ' + (y + 1) + ')" fill="' + col + '" stroke="' + orlo(col) + '" stroke-width="2.6"/>';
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
    var inMano = fa('mano'), alza = !!inMano, b = fa('corpo') || { l: 1, pancia: 0, su: 0 };
    var s = '';
    if (o.sfondo !== false) s += '<path d="M-60 -60H300V360H-60Z" fill="' + a.colsfo + '"/>' + (a.sfondo ? '' : '<path d="M-60 -60H300V360H-60Z" fill="url(#' + i + 'l)"/>') + fa('sfondo', a.colsfo);
    if (o.solo) return chiudi('xMidYMax');
    if (sp.dietro) s += '<g filter="url(#' + i + 'z)">' + sp.dietro + '</g>';
    if (o.sfondo !== false) s += e(120, 283, 52, 7, K).replace('/>', ' opacity=".28"/>');
    // dietro alla testa
    var mx = t.maschera, clip = t.copre ? ' clip-path="url(#' + i + 'c)"' : '';
    if ((!mx && h.r) || t.r) s += '<g transform="translate(0 ' + -b.su + ')" filter="url(#' + i + 'z)">' + (!mx && h.r ? '<g' + clip + '>' + h.r + '</g>' : '') + (t.r || '') + '</g>';
    // gambe
    var cx = b.l > 1.1 ? 3 : b.l < .9 ? -2 : 0;
    ['M' + (105 - cx) + ' ' + (222 - b.su) + ' L' + (104 - cx) + ' 264', 'M' + (135 + cx) + ' ' + (222 - b.su) + ' L' + (136 + cx) + ' 264'].forEach(function (d, q) {
      s += tubo(d, 22, v.g || '#3b4a63');
      if (v.corti) s += tubo('M' + (q ? 136 + cx : 104 - cx) + ' 251 V262', 17, a.pelle);
      if (v.riga) s += tratto('M' + (q ? 144 + cx : 96 - cx) + ' ' + (226 - b.su) + ' V262', v.riga, 3.4);
    });
    var sc = v.s || '#efe6d2';
    ['', ' transform="translate(240 0) scale(-1 1)"'].forEach(function (g) { s += '<g' + g + '><g transform="translate(' + -cx + ' 0)">' + p('M84 279 Q82 261 102 260 Q119 259 119 271 V279 Z', sc) + p('M83 277.5 Q101 280 120 277.5 V281 Q120 284 116 284 H87 Q83 284 83 281 Z', scuro(sc, .42), 2) + tratto('M100 264.5 l8 2 M98 269 l9 2', scuro(sc, .5), 1.8) + e(92, 267, 4, 2.4, '#fff').replace('/>', ' opacity=".45" transform="rotate(-30 92 267)"/>') + '</g></g>'; });
    // tutto quello che sta sopra le gambe sale e scende con la statura
    s += '<g transform="translate(0 ' + -b.su + ')">';
    var BU = busto(b), dx = 37 * (b.l - 1), bv = v.b || a.colvest;
    s += '<g filter="url(#' + i + 'z)">' + manica(92 - dx, 172, 66 - dx, 186, 66 - dx, 211, v, a) + mano(65 - dx, 219, v, a, -1) + '</g>';
    s += '<g transform="translate(' + dx.toFixed(1) + ' 0)" filter="url(#' + i + 'z)">' + (alza ? manica(144, 170, 170, 212, 182, 198, v, a) : manica(148, 172, 174, 186, 174, 211, v, a) + mano(175, 219, v, a, 1)) + '</g>';
    s += '<clipPath id="' + i + 'b"><path d="' + BU + '"/></clipPath><g filter="url(#' + i + 'z)">' + p(BU, bv) + '</g><g clip-path="url(#' + i + 'b)"><g transform="translate(120 0) scale(' + ((1 + b.l) / 2 + Math.max(0, b.pancia) / 60).toFixed(2) + ' 1) translate(-120 0)">' + (v.t || '') + '</g><path d="' + BU + '" fill="url(#' + i + 'q)"/>' + e(120, 156, 40, 15, '#2a0c18').replace('/>', ' opacity=".3"/>') + '</g><path d="' + BU + '" fill="none" stroke="' + orlo(bv) + '" stroke-width="2.4"/>';
    if (v.o) s += v.o;
    if (a.collo) s += '<g filter="url(#' + i + 'z)">' + fa('collo') + '</g>';
    // testa
    s += '<defs><path id="' + i + 'f" d="' + forma + '"/><clipPath id="' + i + 'v"><use href="#' + i + 'f"/></clipPath><clipPath id="' + i + 'c"><path d="M-60 68H300V360H-60Z"/></clipPath></defs>';
    if (!mx) {
      var pe = a.pelle, rosso = mescola(pe, '#c8322a', .5);
      s += '<g filter="url(#' + i + 'z)">' + ['', ' transform="translate(240 0) scale(-1 1)"'].map(function (g) { return '<g' + g + '>' + e(66, 114, 10, 13, pe, 3) + '<path d="M61 109 Q70 108 67 116 Q64 118 66 122" fill="none" stroke="' + rosso + '" stroke-width="2.6" opacity=".7"/></g>'; }).join('') + '<use href="#' + i + 'f" fill="' + luce(pe) + '" stroke="' + orlo(pe) + '" stroke-width="2.6"/></g>';
      s += '<g clip-path="url(#' + i + 'v)">' + e(80, 131, 19, 13, 'url(#' + i + 'r)') + e(160, 131, 19, 13, 'url(#' + i + 'r)') + e(100, 112, 17, 14, mescola(pe, '#7a2a30', .5)).replace('/>', ' opacity=".09"/>') + e(140, 112, 17, 14, mescola(pe, '#7a2a30', .5)).replace('/>', ' opacity=".09"/>') + '<path d="M84 150 Q120 172 158 146 L170 180 H70 Z" fill="' + chiaro(pe, .5) + '" opacity=".16"/></g>';
      if (a.segni) s += '<g clip-path="url(#' + i + 'v)">' + fa('segni') + '</g>';
      s += fa('barba', a.colcap) + fa('bocca') + fa('naso');
      var occ = fa('occhi', a.colocc), sotto = a.occhi === 'occhi.laser';
      if (!sotto) s += occ;
      if (h.d) s += '<g filter="url(#' + i + 'z)"><g' + clip + '>' + h.d + '</g></g>';
      s += fa('sopr', a.colcap) + (a.occhiali ? '<g filter="url(#' + i + 'z)">' + fa('occhiali') + '</g>' : '') + (sotto ? occ : '');
    }
    if (t.d) s += '<g filter="url(#' + i + 'z)">' + t.d + '</g>';
    if (alza) s += '<g transform="translate(' + dx.toFixed(1) + ' 0)" filter="url(#' + i + 'z)">' + mano(182, 198, v, a, 1, 'palmo') + (PEZZI[a.mano].presa === 'impugna' ? inMano + mano(182, 198, v, a, 1, 'dita') : '<g transform="translate(0 -6)">' + inMano + '</g>' + mano(182, 198, v, a, 1, 'pollice')) + '</g>';
    s += '</g>';
    sp = typeof sp === 'string' ? sp : sp.davanti || '';
    if (sp) s += '<g filter="url(#' + i + 'z)">' + sp + '</g>';
    s += fa('effetto');
    return chiudi('xMidYMid');
    function chiudi(dove) {
    var oro = '<linearGradient id="' + i + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe9a0"/><stop offset=".45" stop-color="#e4b33c"/><stop offset="1" stop-color="#a86f14"/></linearGradient><linearGradient id="' + i + 'p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3bf"/><stop offset=".5" stop-color="#efc24e"/><stop offset="1" stop-color="#b77c18"/></linearGradient>';
    oro += '<radialGradient id="' + i + 'l" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fff6e0" stop-opacity=".42"/><stop offset=".55" stop-color="#fff6e0" stop-opacity="0"/><stop offset="1" stop-color="#1a0c08" stop-opacity=".3"/></radialGradient>';
    // z = l'ombra che ogni strato fa su quello sotto; q = il busto più scuro verso il basso; r = le guance
    oro += '<filter id="' + i + 'z" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="1.2" dy="3.2" stdDeviation="2.6" flood-color="#2a0c18" flood-opacity=".42"/></filter><linearGradient id="' + i + 'q" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff6e0" stop-opacity=".22"/><stop offset=".4" stop-color="#fff6e0" stop-opacity="0"/><stop offset="1" stop-color="#3a1030" stop-opacity=".34"/></linearGradient><radialGradient id="' + i + 'r"><stop offset="0" stop-color="#e8483a" stop-opacity=".36"/><stop offset="1" stop-color="#e8483a" stop-opacity="0"/></radialGradient><clipPath id="' + i + 'y"><path d="M-12 3 Q-2 -12 14 -5 Q6 10 -12 3 Z"/></clipPath>';
    var sf = sfuma(s, i); s = sf[0]; oro += sf[1];
    s = s.replace(/@ORO2/g, 'url(#' + i + 'p)').replace(/@ORO/g, 'url(#' + i + 'o)');
    var vb = { intero: '0 -20 240 320', busto: '20 -20 200 200', faccia: '50 28 140 140' }[o.ritaglio || 'intero'];
    return '<svg class="avatar' + (o.fermo ? ' fermo' : '') + '" viewBox="' + vb + '" preserveAspectRatio="' + dove + ' slice" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>' + oro + '</defs>' + s + '</svg>';
    }
  }
  function valore(av) { return CATEGORIE.reduce(function (s, k) { var z = PEZZI[av[k.id]]; return s + (z ? z.prezzo : 0); }, 0); }

  /* ── in 3D (gogome3d.js). Le miniature dei pezzi sono immagini già fatte (risorse/gogome/, le rifà rifai.js); il 3D vero serve solo al
     personaggio dal vivo e alle foto di FOMO, sta in un Worker e parte da solo quando serve. Senza WebGL resta il disegno in SVG ── */
  var VER = 2, COL = 8, STILE = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain', modulo, attese = {}, conta = 0;
  // → { foto(av, vista, lato) → Promise<Blob>, apri(tela, quieto, visto) → ordina(metodo, ...argomenti) } oppure null
  function tre() { return modulo = modulo || operaio().then(function (o) { return o || inPagina(); }).catch(function () { return null; }); }
  function operaio() {
    return new Promise(function (ok) {
      if (!window.Worker || !window.OffscreenCanvas || !HTMLCanvasElement.prototype.transferControlToOffscreen) return ok(null);
      var w, t = setTimeout(function () { basta(); }, 20000);
      function basta() { clearTimeout(t); if (w) w.terminate(); ok(null); }
      try { w = new Worker(X.radice + 'risorse/js/gogome3d-operaio.js?v=' + VER, { type: 'module' }); } catch (e) { return basta(); }
      w.onerror = basta;
      w.onmessage = function (e) {
        var m = e.data;
        if (m.t === 'pronto') { if (!m.ok) return basta(); clearTimeout(t); w.onerror = null; ok(api); }
        else if (m.t === 'foto') { attese['f' + m.n](m.foto); delete attese['f' + m.n]; }
        else if (m.t === 'visto' && attese['v' + m.k]) { attese['v' + m.k](); delete attese['v' + m.k]; }
      };
      var api = {
        foto: function (av, vista, lato) { var n = ++conta; return new Promise(function (fatto) { attese['f' + n] = fatto; w.postMessage({ t: 'foto', n: n, av: av, vista: vista, lato: lato }); }); },
        apri: function (tela, quieto, visto) {
          var k = ++conta, x = tela.transferControlToOffscreen(); attese['v' + k] = visto; w.postMessage({ t: 'apri', k: k, tela: x, quieto: quieto }, [x]);
          return function (t) { w.postMessage({ t: t, k: k, a: [].slice.call(arguments, 1) }); };
        }
      };
    });
  }
  function inPagina() {
    var g = null;
    try { g = document.createElement('canvas').getContext('webgl2'); } catch (e) { }
    if (!g) return null;
    var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    return import(X.radice + 'risorse/js/gogome3d.js?v=' + VER).then(function (m) {
      return m.pronto.then(function () {
        return m.accendi() ? {
          foto: function (av, vista, lato) { return m.foto(av, { vista: vista, lato: lato }).then(function (c) { return new Promise(function (ok) { c.toBlob(ok, 'image/webp', .9); }); }); },
          apri: function (tela, quieto, visto) { var p = m.palco(tela, { quieto: quieto, visto: visto }); return function (t) { p[t].apply(p, [].slice.call(arguments, 1)); }; }
        } : null;
      });
    });
  }
  function nudo(av) { var a = Object.assign(base(), av); delete a.sfondo; delete a.colsfo; CATEGORIE.forEach(function (k) { if (!av[k.id]) a[k.id] = ''; }); return a; }
  function largo(s) { return s.replace('<svg ', '<svg style="width:100%;height:100%" '); }
  // tinta unita: basta il CSS
  function fondale(av) { return '<span style="' + STILE + (av.sfondo && PEZZI[av.sfondo] ? '">' + largo(svg(av, { solo: true, fermo: true })) : ';background:radial-gradient(62% 62% at 50% 42%,#fff6e06b,#fff6e000 88%,#1a0c0833 162%) ' + (av.colsfo || base().colsfo) + '">') + '</span>'; }

  // miniatura di un pezzo ('' = senza): un ritaglio della tavola della categoria. L'ordine è quello di PEZZI
  var ordini = {};
  function ordine(cat) { return ordini[cat] = ordini[cat] || (CATEGORIE.find(function (k) { return k.id === cat; }).vuoto ? [''] : []).concat(Object.keys(PEZZI).filter(function (i) { return PEZZI[i].cat === cat; })); }
  function miniatura(cat, id) {
    var l = ordine(cat), i = l.indexOf(id), r = Math.ceil(l.length / COL);
    return '<span style="display:block;width:100%;height:100%;background:url(' + X.radice + 'risorse/gogome/' + cat + '.webp?v=1) ' + i % COL / (COL - 1) * 100 + '% ' + (r > 1 ? Math.floor(i / COL) / (r - 1) * 100 : 0) + '%/' + COL * 100 + '% ' + r * 100 + '%"></span>';
  }

  // foto ferma: stringa da mettere in pagina, poi sviluppa(contenitore). Le foto fatte restano nella cache del browser
  var occhio, album = {}, NEUTRO = JSON.stringify(nudo(base()));
  function figura(av, vista) {
    var a = JSON.stringify(nudo(av)), v = vista || 'intero', ferma = a === NEUTRO && /intero|busto/.test(v);
    return '<span ' + (ferma ? '' : 'data-gogome="' + JSON.stringify([JSON.parse(a), v]).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '" ') + 'style="position:relative;display:block;width:100%;height:100%;overflow:hidden">' + fondale(av)
      + (ferma ? immagine(X.radice + 'risorse/gogome/neutro-' + v + '.webp?v=1') : '') + '</span>';
  }
  function immagine(u) { return '<img src="' + u + '" alt="" decoding="async" style="' + STILE + ';object-position:50% 100%">'; }
  function sviluppa(dove) {
    occhio = occhio || new IntersectionObserver(function (l) { l.forEach(function (v) { if (v.isIntersecting) { occhio.unobserve(v.target); scatta(v.target); } }); }, { rootMargin: '150px' });
    dove.querySelectorAll('[data-gogome]').forEach(function (x) { occhio.observe(x); });
  }
  function impronta(chiave) { var h = 5381, i; for (i = 0; i < chiave.length; i++) h = (h * 33 ^ chiave.charCodeAt(i)) >>> 0; return X.radice + 'risorse/gogome/foto/' + h.toString(36) + '-' + chiave.length; }
  function scatta(x) {
    var chiave = x.getAttribute('data-gogome'), d = JSON.parse(chiave);
    (album[chiave] = album[chiave] || negativo(chiave, d)).then(function (u) {
      x.insertAdjacentHTML('beforeend', u ? immagine(u) : '<span style="' + STILE + '">' + largo(svg(d[0], { ritaglio: /faccia|busto/.test(d[1]) ? d[1] : 'intero', fermo: true, sfondo: false })) + '</span>');
    });
  }
  function negativo(chiave, d) {
    var nome = 'gogome-foto-' + VER, dove = impronta(chiave), cassa = window.caches ? caches.open(nome).catch(function () { return null; }) : Promise.resolve(null);
    if (window.caches && !album.pulito) { album.pulito = Promise.resolve(); caches.keys().then(function (l) { l.forEach(function (k) { if (/^gogome-foto-/.test(k) && k !== nome) caches.delete(k); }); }).catch(function () { }); }
    return cassa.then(function (c) {
      return (c ? c.match(dove) : Promise.resolve()).then(function (r) { return r && r.blob(); }).catch(function () { }).then(function (b) {
        return b || tre().then(function (m) { return m && m.foto(d[0], d[1], 400); }).then(function (b) { if (b && c) c.put(dove, new Response(b)).catch(function () { }); return b; });
      });
    }).then(function (b) { return b ? URL.createObjectURL(b) : null; }).catch(function () { return null; });
  }

  // dal vivo: { metti(av), vista(nome), giro(), via() }. Si gira col dito o con le frecce
  function palco(dove, av) {
    var vivo = true, o = null, piatta = false, vis = 'intero', ora = Object.assign({}, av), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    dove.style.position = 'relative';
    dove.innerHTML = '<span data-fondo>' + fondale(av) + '</span><span data-vivo style="' + STILE + '"></span>';
    var fo = dove.firstChild, vi = dove.lastChild, togli = [];
    function piatto() { vi.innerHTML = largo(svg(ora, { sfondo: false })); }
    // finché il 3D non è pronto: la foto già fatta, se c'è, grande uguale
    function attesa() {
      var a = JSON.stringify(nudo(ora)), k = JSON.stringify([JSON.parse(a), vis]), W = vi.clientWidth, H = vi.clientHeight, S = Math.min(H, W / .82);
      function metti(u) { if (!vivo || !u || vi.hasAttribute('data-pronto') || vi.querySelector('svg,img')) return; vi.insertAdjacentHTML('afterbegin', '<img src="' + u + '" alt="" style="position:absolute;left:' + (W - S) / 2 + 'px;top:' + (H - S) / 2 + 'px;width:' + S + 'px;height:' + S + 'px;max-width:none">'); }
      if (a === NEUTRO) metti(X.radice + 'risorse/gogome/neutro-' + vis + '.webp?v=1');
      else if (album[k]) album[k].then(metti);
      else if (window.caches) caches.open('gogome-foto-' + VER).then(function (c) { return c.match(impronta(k)); }).then(function (r) { return r && r.blob(); }).then(function (b) { metti(b && URL.createObjectURL(b)); }).catch(function () { });
    }
    Promise.resolve().then(attesa);   // dopo la prima vista()
    tre().then(function (m) {
      if (!vivo) return;
      if (!m) { piatta = true; return piatto(); }
      var x = document.createElement('canvas'), presa = null; x.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;opacity:0'; x.tabIndex = 0; x.setAttribute('role', 'img'); vi.append(x);
      o = m.apri(x, quieto, function () { vi.setAttribute('data-pronto', ''); x.style.opacity = 1; var i = vi.querySelector('img'); if (i) i.remove(); });
      function visibile() { o && o('guarda', dentro && !document.hidden); }
      var dentro = true, ro = new ResizeObserver(function () { if (o && vi.clientWidth) o('misura', vi.clientWidth, vi.clientHeight, window.devicePixelRatio || 1); }), io = new IntersectionObserver(function (l) { dentro = l[l.length - 1].isIntersecting; visibile(); });
      ro.observe(vi); io.observe(vi); document.addEventListener('visibilitychange', visibile);
      togli.push(function () { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', visibile); });
      x.addEventListener('pointerenter', function () { o && o('sveglia'); });
      x.addEventListener('pointerdown', function (e) { presa = { x: e.clientX, t: performance.now() }; x.setPointerCapture(e.pointerId); x.style.cursor = 'grabbing'; o('prendi'); });
      x.addEventListener('pointermove', function (e) { if (!presa || !o || e.clientX === presa.x) return; o('trascina', (e.clientX - presa.x) / Math.max(160, vi.clientWidth) * Math.PI * 1.5); presa.x = e.clientX; presa.t = performance.now(); });
      function lascia() { if (presa && o) o('lascia', performance.now() - presa.t > 90); presa = null; x.style.cursor = 'grab'; }
      x.addEventListener('pointerup', lascia); x.addEventListener('pointercancel', lascia);
      x.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && o) { o('slancio', d * 3.2); e.preventDefault(); } });
      o('misura', vi.clientWidth || 300, vi.clientHeight || 400, window.devicePixelRatio || 1); o('vista', vis); o('metti', nudo(ora));
    });
    return {
      metti: function (a) {
        if (a.sfondo !== ora.sfondo || a.colsfo !== ora.colsfo) fo.innerHTML = fondale(a);
        var cambia = JSON.stringify(nudo(a)) !== JSON.stringify(nudo(ora)); ora = Object.assign({}, a);
        if (o) { if (cambia) o('metti', nudo(a)); } else if (piatta) piatto();
      },
      vista: function (v) { if (v === vis) return; vis = v; if (o) o('vista', v); }, giro: function () { if (o) o('slancio', 16.3); },
      via: function () { vivo = false; togli.forEach(function (f) { f(); }); if (o) o('via'); o = null; vi.remove(); }
    };
  }

  /* ── le skin del gatto della home: la foto del maneki neko (anche ridipinta, in risorse/img/gatti/) più, se serve, i pezzi disegnati sopra ── */
  var GATTI = {}, PREZZO_GATTO = 10000;
  // tutto nelle misure della foto (689 x 900). dietro = sotto il gatto, davanti = sopra, mano = quello che stringe nella zampa alzata (0,0 = il centro del pugno; giro = gradi), orecchie = le orecchie tornano davanti al cappello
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
  var IN_ZAMPA = 'translate(116 340) ';    // il pugno alzato: la roba in 'mano' si disegna da qui, sopra la zampa; poi le dita della foto ci tornano davanti
  var DITA = 'M50 326 Q52 306 74 304 Q90 298 108 302 Q130 298 152 304 Q180 306 186 334 Q188 364 170 374 Q150 382 130 375 Q106 384 84 376 Q56 380 52 360 Z';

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
    var carte = [[-34, 'A', '♠', K], [-17, 'K', '♦', '#c9302a'], [0, 'Q', '♣', K], [17, 'J', '♥', '#c9302a']].map(function (q) { return '<g transform="rotate(' + q[0] + ')"><rect x="-46" y="-232" width="92" height="140" rx="10" fill="#fffaf0" stroke="#2a2118" stroke-width="4"/><text x="-26" y="-196" font-size="36" font-family="Georgia,serif" font-weight="700" fill="' + q[3] + '" text-anchor="middle">' + q[1] + '</text><text x="6" y="-128" font-size="66" font-family="serif" fill="' + q[3] + '" text-anchor="middle">' + q[2] + '</text></g>'; }).join('');
    return { mano: carte, giro: -8, davanti: appoggio(348, 112, 130, 20) + '<g transform="rotate(5 348 90)">' + smalto('M262 86 C254 -30 262 -58 348 -58 C434 -58 442 -30 434 86 Z', '#2a2530', [[292, 0, 13, 44, 6], [350, -44, 50, 7]]) + smalto('M261 84 L259 48 Q348 66 437 48 L435 84 Z', '#c9932c', [[300, 66, 26, 7]]) + smalto('M204 78 Q196 104 250 108 Q348 124 446 108 Q500 104 492 78 Q440 92 348 92 Q256 92 204 78 Z', '#2a2530', [[270, 99, 44, 5, 4]]) + '</g>'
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
    return { giro: -19, mano: '<g transform="scale(.86)">' + smalto('M-22 60 L-20 -150 H20 L22 60 Z', '#8a5528', [[-8, -70, 5, 60]]) + smalto('M-26 -138 H26 V-172 H-26 Z', '#5a5c66', [[-8, -156, 12, 5]]) + smalto('M-24 -170 L-26 -300 C-30 -400 -112 -420 -196 -352 C-150 -352 -100 -340 -86 -290 C-78 -250 -84 -210 -80 -170 Z', '#aeb4c0', [[-52, -270, 8, 74, 2]]) + '<path d="M-196 -352 C-150 -352 -100 -340 -86 -290 C-78 -250 -84 -210 -80 -170 L-66 -170 C-70 -214 -62 -256 -72 -298 C-90 -356 -146 -366 -196 -352 Z" fill="#eef1f5"/>' + smalto('M-196 -352 C-150 -352 -100 -340 -86 -290 C-80 -262 -82 -240 -82 -222 q22 12 24 -16 q10 -20 0 -62 C-72 -350 -120 -384 -196 -352 Z', '#b01a1a', [[-96, -334, 20, 5, 34]]) + '</g>',
      davanti: smalto(d, '#b01a1a', [[460, 440, 3, 16]]) + smalto('M150 598 q-12 34 6 60 q22 14 26 -14 q-6 -30 -32 -46 Z M600 560 q-16 20 -4 44 q20 12 24 -12 q0 -22 -20 -32 Z', '#b01a1a') };
  });
  Z('laser', 'Boss del Vitoscopio', '', function () {
    return { davanti: occhiG(function (x, y) { return '<g class="av-laser"><path d="M' + x + ' ' + (y - 16) + ' L' + (x + 900) + ' ' + (y + 250) + ' V' + (y + 350) + ' L' + x + ' ' + (y + 16) + ' Z" fill="#ff3b2a" opacity=".5" filter="url(#@SP)"/><path d="M' + x + ' ' + (y - 7) + ' L' + (x + 900) + ' ' + (y + 284) + ' V' + (y + 316) + ' L' + x + ' ' + (y + 7) + ' Z" fill="#fff"/></g>' + c(x, y, 54, '#ff3b2a').replace('/>', ' opacity=".7" filter="url(#@SG)"/>') + c(x, y, 24, '#fff'); }) };
  });
  Z('pescatore', 'Pescatore', 'gatti/blu', function () {
    return { giro: -24, mano: img('giochi/corri-marf/ogg/pesce-spada.webp', -250, -92, 500, 185, 'translate(-4 -150) rotate(90)'),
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
  /* ── altre skin (31/12/2026) ── */
  // vernice: colore steso sulla ceramica, che resta lucida sotto (multiply), ritagliato sulla sagoma vera della foto
  function vernice(s, op) { return '<g mask="url(#@MA)" style="mix-blend-mode:multiply" opacity="' + (op || 1) + '">' + s + '</g>'; }
  function campo(d, col) { return '<path d="' + d + '" fill="' + col + '" fill-rule="evenodd"/>'; }
  var TUTTO = 'M-20 -20 H710 V920 H-20 Z', MEDAGLIA = 'M204 757 a141 126 0 1 0 282 0 a141 126 0 1 0 -282 0 Z', SONAGLIO = 'M292 520 Q345 498 408 520 L402 600 L372 634 H322 L298 600 Z';
  // la maglia: dal collarino in giù, avambraccio e ciondolo esclusi
  var MAGLIA = 'M-20 920 V640 Q30 670 120 660 Q160 600 158 506 Q230 548 345 552 Q500 540 622 456 L710 480 V920 Z ' + MEDAGLIA + ' M296 551 H405 L402 600 L372 634 H322 L298 600 Z';
  function strisce(a, b, passo) { var s = campo(TUTTO, a), x; for (x = -20; x < 710; x += passo * 2) s += '<rect x="' + x + '" y="-20" width="' + passo + '" height="940" fill="' + b + '"/>'; return s; }
  function maglia(dentro) { return '<clipPath id="@MG"><path d="' + MAGLIA + '" clip-rule="evenodd"/></clipPath>' + vernice('<g clip-path="url(#@MG)">' + dentro + '</g>'); }
  function sciarpaG(a, b) {
    var d = 'M146 470 Q240 556 350 556 Q500 548 622 440 Q640 486 622 516 Q500 616 350 622 Q220 616 140 544 Q130 500 146 470 Z', l = 'M470 560 L560 528 L604 760 L508 780 Z', i = 'sg' + (++n), s = '', k;
    for (k = 0; k < 6; k++) s += '<path d="M' + (474 + k * 8) + ' ' + (590 + k * 38) + ' l110 -24 v18 l-110 24 Z" fill="' + b + '"/>';
    return appoggio(350, 640, 230, 26) + smalto(l, a) + '<clipPath id="' + i + 'l"><path d="' + l + '"/></clipPath><g clip-path="url(#' + i + 'l)">' + s + '</g><path d="' + l + '" fill="none" stroke="#1a1408" stroke-width="4"/>'
      + '<path d="M512 780 l4 34 M534 776 l4 34 M556 771 l4 34 M578 766 l4 34 M598 762 l4 34" stroke="' + a + '" stroke-width="10"/>' + smalto(d, a) + '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath><g clip-path="url(#' + i + ')">'
      + [150, 238, 326, 414, 502, 590].map(function (x, j) { return '<path d="M' + x + ' 440 h40 l' + (j < 3 ? 10 : -10) + ' 200 h-40 Z" fill="' + b + '"/>'; }).join('') + '<ellipse cx="280" cy="566" rx="90" ry="9" fill="#fff" opacity=".4" transform="rotate(6 280 566)" filter="url(#@SP)"/></g><path d="' + d + '" fill="none" stroke="#1a1408" stroke-width="4"/>';
  }
  function cappuccio(col, bordo, punta) { return appoggio(345, 130, 230, 22) + smalto(punta, col, [[270, 20, 14, 50, 20]]) + smalto('M196 70 Q345 40 494 70 Q522 96 494 130 Q345 100 196 130 Q168 96 196 70 Z', bordo, [[290, 78, 60, 8, -6]]); }

  Z('roma', 'Giallorosso', '', function () { return { davanti: maglia(campo(TUTTO, PORPORA) + '<path d="M-20 640 L110 650 L80 920 H-20 Z M560 480 L710 480 V920 H610 Z" fill="' + GIALLO + '"/>') + sciarpaG(PORPORA, GIALLO) }; });
  Z('juve', 'Bianconero', '', function () { return { davanti: maglia(strisce('#fff', '#26262c', 58)) + sciarpaG(BIANCO, NERO) }; });
  Z('tigre', 'Tigrato', '', function () { return { davanti: vernice(campo(TUTTO + MEDAGLIA + SONAGLIO, '#f2a04a')) + vernice(tratto('M345 84 V150 M300 88 Q296 120 306 146 M390 88 Q394 120 384 146 M80 250 Q120 256 140 276 M612 250 Q572 256 548 276 M600 330 Q570 330 552 344 M612 410 Q570 402 540 416 M30 700 Q80 690 110 714 M24 780 Q84 770 120 796 M660 640 Q610 640 576 660 M668 720 Q610 716 566 742 M30 860 Q90 850 130 872 M664 840 Q600 836 552 860 M44 440 Q80 430 120 450 M40 520 Q80 510 120 530', '#4a2410', 24)) }; });
  Z('zebra', 'Zebrato', '', function () { return { davanti: vernice(tratto('M345 84 V160 M296 88 Q290 130 312 164 M394 88 Q400 130 378 164 M74 236 Q120 246 150 290 M616 236 Q570 246 540 290 M622 330 Q580 330 540 366 M618 420 Q560 410 500 440 M200 470 Q220 430 260 430 M36 690 Q90 680 150 720 M20 780 Q100 760 170 800 M20 860 Q100 850 200 890 M664 620 Q600 640 560 610 M674 710 Q600 720 540 690 M676 800 Q600 800 520 830 M40 440 Q90 430 150 450 M40 520 Q90 510 146 530 M50 600 Q90 590 134 610', '#1c1a20', 27)) }; });
  Z('mucca', 'Pezzato', '', function () { return { davanti: vernice('<path d="M80 60 Q150 -10 250 90 Q290 160 250 200 Q160 190 120 260 Q60 240 80 60 Z M470 330 Q600 300 640 380 Q620 470 540 450 Q460 420 470 330 Z M20 680 Q110 640 170 700 Q190 800 110 850 Q20 830 20 680 Z M520 600 Q600 520 690 620 V760 Q600 760 540 700 Z M480 860 Q560 800 640 860 V920 H470 Z M40 430 Q110 420 130 480 Q120 540 50 530 Z" fill="#2a2428"/>') }; });
  Z('siamese', 'Siamese', '', function () { return { davanti: vernice(campo(TUTTO + MEDAGLIA + SONAGLIO, '#f3dfc0')) + vernice('<g filter="url(#@SG)"><path d="M60 -20 H200 L270 90 Q180 130 100 230 Z M630 -20 H490 L420 90 Q510 130 590 230 Z M345 200 Q480 220 470 340 Q440 420 345 420 Q250 420 220 340 Q210 220 345 200 Z M30 280 H200 V400 H30 Z M570 730 H700 V840 H570 Z" fill="#6b4632"/></g>') }; });
  Z('arcobaleno', 'Arcobaleno', '', function () { return { davanti: vernice(griglia(['#ff7a68', '#ffb45c', '#ffe469', '#86dc86', '#74bdf5', '#b58cf0'], function (q, i) { return '<rect x="-20" y="' + (i * 150 - 10) + '" width="730" height="152" fill="' + q + '"/>'; }).replace(/^/, '<g filter="url(#@SG)">') + '</g>') }; });
  Z('galassia', 'Galassia', 'gatti/nero', function () { var s = '', i; for (i = 0; i < 70; i++) s += c(i * 97 % 640 + 25, i * 149 % 860 + 20, 1.6 + i % 4 * 1.3, i % 5 ? '#fff' : '#f6d77a'); return { davanti: '<g mask="url(#@MA)" style="mix-blend-mode:screen"><g filter="url(#@SG)">' + e(180, 160, 200, 110, '#4a2a9a') + e(520, 380, 200, 150, '#1f4aa0') + e(180, 640, 210, 150, '#8a2a80') + e(560, 780, 180, 120, '#3a2a9a') + '</g></g><g mask="url(#@MA)" opacity=".85">' + s + '</g>' }; });
  Z('lava', 'Lava', 'gatti/nero', function () { var d = 'M90 60 L130 130 L110 190 L170 240 M560 40 L540 120 L590 190 L560 230 M345 90 L330 150 L370 190 M60 420 L110 470 L90 540 L130 610 M620 330 L560 380 L600 440 M40 720 L120 700 L160 780 L130 880 M660 600 L590 650 L620 740 L560 820 L600 890 M500 470 L540 430'; return { davanti: '<g class="av-laser"><path d="' + d + '" fill="none" stroke="#ff5a1c" stroke-width="30" opacity=".6" filter="url(#@SG)"/></g><path d="' + d + '" fill="none" stroke="#ff7a24" stroke-width="13"/><path d="' + d + '" fill="none" stroke="#ffe08a" stroke-width="5"/>' }; });
  Z('ghiaccio', 'Ghiacciato', 'gatti/porcellana', function () { return { davanti: vernice(campo(TUTTO + MEDAGLIA + SONAGLIO, '#b8e6fa')) + griglia([[230, 100, 70], [300, 92, 110], [372, 92, 84], [440, 100, 60], [80, 385, 80], [130, 385, 60], [600, 822, 60], [650, 818, 50]], function (q) { return smalto('M' + (q[0] - 20) + ' ' + q[1] + ' H' + (q[0] + 20) + ' L' + q[0] + ' ' + (q[1] + q[2]) + ' Z', '#a8dcf2', [[q[0] - 6, q[1] + 18, 4, 14]]); }) }; });
  Z('zombi', 'Non morto', 'gatti/giada', function () { return { davanti: vernice(campo(TUTTO + MEDAGLIA + SONAGLIO, '#c4d6a0')) + occhiG(function (x, y) { return e(x, y, 62, 48, '#e9e4c4', 0) + c(x + (x > 345 ? 14 : -8), y + 4, 11, '#a81616') + tratto('M' + (x - 50) + ' ' + y + ' l26 6 M' + (x + 48) + ' ' + (y + 8) + ' l-22 -6 M' + (x - 6) + ' ' + (y - 42) + ' l4 22', '#a81616', 4); }) + tratto('M440 130 L560 190', '#3a2020', 8) + tratto('M462 122 l-14 34 M494 138 l-14 34 M526 154 l-14 34', '#3a2020', 6) + smalto('M392 384 q-6 50 6 70 q18 10 20 -14 q0 -30 2 -62 Z M284 396 q-4 34 6 44 q14 4 14 -14 l2 -30 Z', '#8f1414') }; });
  Z('mummia', 'Mummia', '', function () { var s = '', y; for (y = 20; y < 900; y += 46) if (y < 200 || y > 290) s += '<path d="M-20 ' + (y + 20) + ' Q345 ' + (y + (y * 7 % 50) - 20) + ' 710 ' + (y - 8) + ' l0 48 Q345 ' + (y + 50) + ' -20 ' + (y + 66) + ' Z" fill="' + ['#efe3c4', '#e2d3ae', '#f5ecd4'][y % 3] + '" stroke="#8a7a54" stroke-width="4"/>'; return { davanti: vernice(s) + smalto('M600 500 Q700 520 720 640 Q700 660 690 640 Q670 560 596 548 Z', '#efe3c4') }; });
  Z('pirata', 'Pirata', 'gatti/porcellana', function () { return { davanti: tratto('M96 190 L604 330', '#17140f', 13) + smalto('M396 196 Q470 176 536 214 Q540 304 464 316 Q392 300 396 196 Z', '#1f1a24', [[440, 216, 24, 7, -8]]) + appoggio(345, 130, 240, 24) + smalto('M84 96 Q110 -40 210 -34 Q345 -150 480 -34 Q580 -40 606 96 Q470 36 345 70 Q220 36 84 96 Z', '#25222c', [[220, 0, 50, 12, -24]]) + '<path d="M84 96 Q220 36 345 70 Q470 36 606 96" fill="none" stroke="#c9932c" stroke-width="11"/>' + c(345, -20, 32, '#f2ead6') + '<rect x="328" y="4" width="34" height="18" rx="5" fill="#f2ead6"/>' + c(333, -20, 8, '#25222c') + c(357, -20, 8, '#25222c') + tratto('M300 40 L390 14 M300 14 L390 40', '#f2ead6', 8), mano: smalto('M-16 70 H16 V-60 H-16 Z', '#5c3a1e') + smalto('M-54 -58 Q0 -86 54 -58 L48 -38 Q0 -60 -48 -38 Z', '@ORO') + smalto('M-18 -70 Q-50 -220 40 -330 Q24 -200 26 -70 Z', '#c3c9d4', [[-6, -160, 6, 60, 4]]), giro: -30 }; });
  Z('mago', 'Stregatto', 'gatti/blu', function () { return { davanti: cappuccio('#4b2f8a', '#e4b33c', 'M206 96 Q260 -60 300 -160 Q330 -240 420 -250 Q386 -210 396 -160 Q420 -20 486 96 Q345 60 206 96 Z') + stella(310, 10, 26, '#f6d77a') + stella(390, -70, 18, '#f6d77a') + stella(410, 40, 15, '#f6d77a'), mano: smalto('M-10 80 L-8 -190 H8 L10 80 Z', '#6b4122') + '<g class="av-luce lenta">' + stella(0, -216, 54, '#f6d77a') + '</g>', giro: -28 }; });
  Z('cuoco', 'Capocuoco', '', function () { return { davanti: appoggio(345, 130, 170, 22) + '<g>' + smalto('M220 60 C120 40 130 -110 236 -96 C250 -190 440 -190 454 -96 C560 -110 570 40 470 60 Z', '#fffaf0', [[250, -40, 30, 40, 30]]) + tratto('M280 -40 Q292 10 286 50 M410 -40 Q398 10 404 50', '#cfc4ac', 7) + smalto('M212 40 Q345 10 478 40 L472 124 Q345 92 218 124 Z', '#f6efe0', [[270, 58, 40, 8, -8]]) + '</g>', mano: img('giochi/corri-marf/ogg/arancino.webp', -80, -186, 150, 180) }; });
  Z('dj', 'Selecta', 'gatti/viola', function () { return { davanti: tratto('M70 210 C40 -150 650 -150 620 210', '#17140f', 46) + tratto('M70 210 C40 -150 650 -150 620 210', '#d2452f', 24) + smalto('M36 170 Q100 140 116 200 V290 Q100 340 36 316 Z', '#2a2a34', [[66, 200, 14, 24]]) + smalto('M654 170 Q590 140 574 200 V290 Q590 340 654 316 Z', '#2a2a34', [[610, 200, 14, 24]]), giro: -14, mano: '<g transform="translate(0 -96) scale(.84)">' + c(0, 0, 112, '#17140f') + '<g fill="none" stroke="#4a4338" stroke-width="4"><circle r="94"/><circle r="78"/><circle r="62"/></g>' + tratto('M-70 -50 Q-50 -80 -16 -86', '#a89a84', 9) + c(0, 0, 38, '#d2452f') + c(0, 0, 8, '#f2ead6') + '</g>' }; });
  Z('vichingo', 'Vichingo', '', function () { var o = 'M196 60 C90 70 30 -40 70 -170 C100 -60 170 -50 232 -30 Z'; return { davanti: smalto(o, '#f2ead6', [[90, -60, 8, 40, 14]]) + '<g transform="translate(690 0) scale(-1 1)">' + smalto(o, '#f2ead6', [[90, -60, 8, 40, 14]]) + '</g>' + appoggio(345, 130, 190, 22) + smalto('M172 100 C160 -110 530 -110 518 100 Q345 60 172 100 Z', '#9aa0ac', [[240, 0, 20, 50, 20]]) + smalto('M312 -52 H378 L386 76 Q345 70 304 76 Z', '#c9932c') + smalto('M160 84 Q345 34 530 84 L526 134 Q345 84 164 134 Z', '#c9932c', [[260, 84, 60, 7, -8]]) + griglia([[200, 106], [270, 90], [420, 90], [490, 106]], function (q) { return perla(q[0], q[1], 11, '#fff0b4'); }) }; });
  Z('gladiatore', 'Ave', 'gatti/oro', function () { return { davanti: smalto('M180 20 Q170 -230 345 -240 Q520 -230 510 20 Q470 -110 345 -114 Q220 -110 180 20 Z', '#c0392b', [[270, -190, 50, 14, -30]]) + tratto('M212 -90 L244 -56 M270 -170 L290 -112 M345 -214 V-126 M420 -170 L400 -112 M478 -90 L446 -56', '#7a1414', 9) + appoggio(345, 130, 190, 22) + smalto('M172 104 C160 -110 530 -110 518 104 Q345 60 172 104 Z', '@ORO', [[240, 0, 20, 50, 20]]) + smalto('M160 84 Q345 34 530 84 L526 134 Q345 84 164 134 Z', '@ORO', [[260, 84, 60, 7, -8]]), mano: smalto('M-14 80 H14 V-40 H-14 Z', '#5c3a1e') + smalto('M-50 -38 H50 V-60 H-50 Z', '@ORO') + smalto('M-26 -60 V-250 L0 -300 L26 -250 V-60 Z', '#c3c9d4', [[-10, -160, 5, 70]]), giro: -26 }; });
  Z('astronauta', 'Miaonauta', '', function () { return { davanti: maglia(campo(TUTTO, '#dfe6ee')) + '<ellipse cx="345" cy="240" rx="380" ry="330" fill="#cfe9f7" opacity=".2"/><ellipse cx="345" cy="240" rx="380" ry="330" fill="none" stroke="#eef6fa" stroke-width="16"/><ellipse cx="345" cy="240" rx="380" ry="330" fill="none" stroke="#7d8b98" stroke-width="4"/><path d="M60 110 Q110 -10 240 -50" fill="none" stroke="#fff" stroke-width="26" opacity=".75"/>' + smalto('M90 520 Q345 640 606 510 L616 560 Q345 700 84 574 Z', '#aeb4c0', [[220, 580, 80, 8, 10]]) }; });
  Z('diavolo', 'Diavoletto', 'gatti/rosso', function () { var o = 'M250 104 C190 60 176 -40 226 -120 C240 -50 290 -10 330 70 Z'; return { davanti: appoggio(345, 110, 120, 18) + smalto(o, '#2a1a20', [[226, -30, 8, 40, 8]]) + '<g transform="translate(690 0) scale(-1 1)">' + smalto(o, '#2a1a20', [[226, -30, 8, 40, 8]]) + '</g>', mano: smalto('M-9 90 V-150 H9 V90 Z', '#2a1a20') + smalto('M-70 -270 L-54 -170 Q-48 -140 0 -140 Q48 -140 54 -170 L70 -270 L36 -176 L14 -170 L0 -300 L-14 -170 L-36 -176 Z', '@ORO'), giro: -20 }; });
  Z('angelo', 'Santarellino', 'gatti/porcellana', function () {
    var a = griglia([[70, 250, 34], [44, 270, 37], [16, 280, 40], [-12, 270, 42], [-40, 240, 42], [-66, 190, 38]], function (q) { return '<g transform="translate(80 540) scale(.84) rotate(' + (q[0] - 90) + ')">' + smalto('M0 -20 Q' + -q[2] * 1.3 + ' ' + -q[1] * .6 + ' 0 ' + -q[1] + ' Q' + q[2] * 1.3 + ' ' + -q[1] * .6 + ' 0 -20 Z', '#fbf6ea', [[-8, -q[1] * .7, 6, 40]]) + '</g>'; });
    return { dietro: a + '<g transform="translate(690 0) scale(-1 1)">' + a + '</g>', davanti: '<g class="av-galla"><ellipse cx="345" cy="-70" rx="170" ry="42" fill="none" stroke="#fff3b0" stroke-width="50" opacity=".4" filter="url(#@SG)"/><ellipse cx="345" cy="-70" rx="170" ry="42" fill="none" stroke="#7d4d0a" stroke-width="34"/><ellipse cx="345" cy="-72" rx="170" ry="42" fill="none" stroke="#e4b33c" stroke-width="26"/><ellipse cx="345" cy="-77" rx="170" ry="42" fill="none" stroke="#fff3c4" stroke-width="7"/></g>' }; });
  Z('natale', 'Miao Natale', '', function () { return { davanti: maglia(campo(TUTTO, '#d8382c')) + appoggio(345, 130, 190, 22) + smalto('M200 90 Q220 -130 380 -150 Q540 -150 600 40 Q560 20 540 50 Q500 -40 480 90 Q345 60 200 90 Z', '#c8302a', [[290, -60, 20, 50, 34]]) + smalto('M186 64 Q345 30 504 64 Q526 96 504 134 Q345 100 186 134 Q164 96 186 64 Z', '#fffaf0', [[280, 74, 70, 9, -6]]) + perla(576, 66, 40, '#fffaf0') }; });
  Z('ninja', 'Ombra', 'gatti/nero', function () { return { dietro: smalto('M590 150 Q690 100 760 160 Q740 190 700 176 Q760 220 740 280 Q680 210 590 190 Z', '#c0392b'), davanti: smalto('M84 140 Q345 90 606 140 L612 196 Q345 140 78 196 Z', '#c0392b', [[240, 138, 80, 8, -6]]) + smalto('M268 116 Q345 104 422 116 V166 Q345 152 268 166 Z', '#aeb4c0', [[320, 126, 40, 6, -3]]), mano: '<g transform="translate(-6 -80) rotate(20)">' + smalto('M0 -110 L22 -22 L110 0 L22 22 L0 110 L-22 22 L-110 0 L-22 -22 Z', '#8c92a0', [[-8, -50, 5, 24, 8]]) + c(0, 0, 14, '#1f1a24') + '</g>' }; });
  Z('cowboy', 'Sceriffo', '', function () { return { davanti: appoggio(345, 134, 260, 24) + smalto('M226 80 C210 -60 250 -130 300 -100 Q345 -70 390 -100 C440 -130 480 -60 464 80 Z', '#8a5528', [[270, -20, 14, 50, 10]]) + smalto('M224 84 L228 40 Q345 64 462 40 L466 84 Z', '#2a1a10') + smalto('M60 40 Q90 100 226 78 Q345 104 464 78 Q600 100 630 40 Q640 130 500 142 Q345 160 190 142 Q50 130 60 40 Z', '#a0683a', [[180, 110, 70, 9, 8]]) + '<g transform="translate(566 640)">' + stella(0, 0, 58, '#5a3405') + stella(0, 0, 50, '#e4b33c') + stella(-6, -8, 24, '#fff0b4') + '</g>' }; });
  Z('sombrero', 'Mariachi', '', function () { return { davanti: appoggio(345, 140, 280, 26) + smalto('M236 70 C250 -40 290 -170 345 -174 C400 -170 440 -40 454 70 Z', '#eebd55', [[296, -40, 14, 56, 14]]) + smalto('M243 40 Q345 74 447 40 L454 76 Q345 108 236 76 Z', '#d2452f') + smalto('M-90 20 Q-60 90 236 72 Q345 98 454 72 Q750 90 780 20 Q796 120 600 146 Q345 174 90 146 Q-106 120 -90 20 Z', '#e0a83a', [[120, 112, 110, 10, 6]]) + griglia([-50, 40, 140, 240, 345, 450, 550, 650, 740], function (x, i) { return perla(x, 74 + 84 * (1 - Math.pow((x - 345) / 400, 2)), 12, i % 2 ? '#3f8a58' : '#d2452f'); }), mano: '<g transform="rotate(10)">' + smalto('M-12 90 L-10 -60 H10 L12 90 Z', '#d2452f') + smalto('M0 -210 C70 -210 74 -90 0 -60 C-74 -90 -70 -210 0 -210 Z', '#e4b33c', [[-22, -160, 10, 30, 14]]) + tratto('M-50 -150 Q0 -130 50 -150 M-48 -120 Q0 -100 48 -120', '#3f8a58', 9) + '</g>', giro: -30 }; });
  Z('laureato', 'Dottore', '', function () { return { davanti: appoggio(345, 130, 170, 20) + smalto('M212 60 H478 V124 Q345 84 212 124 Z', '#1f1f28') + smalto('M345 -90 L640 0 L345 86 L50 0 Z', '#2f2f3c', [[250, -20, 80, 10, -16]]) + tratto('M345 0 Q560 10 580 60 V130', '#e4b33c', 9) + smalto('M564 126 h32 l8 66 h-48 Z', '#e4b33c'), giro: -12, mano: '<g transform="rotate(84) translate(-52 0)">' + smalto('M-130 -30 H130 V30 H-130 Z', '#fffaf0', [[-40, -14, 80, 7]]) + smalto('M-52 -34 H-24 V34 H-52 Z', '#d2452f') + '</g>' }; });
  Z('santos', 'Super Santos', '', function () { return { mano: img('giochi/corri-marf/ogg/super-santos.webp', -100, -196, 200, 206) }; });
  Z('regali', 'Il Re e la Regina', '', function () { return { davanti: appoggio(345, 130, 130, 20) + smalto('M236 96 L216 -40 L286 20 L345 -70 L404 20 L474 -40 L454 96 Q345 62 236 96 Z', '#c8203f', [[262, 50, 9, 26, -10]]) + smalto('M234 92 Q345 58 456 92 L452 126 Q345 94 238 126 Z', '@ORO'), mano: img('giochi/bisca-del-tromba/assets/slot/q.webp', -20, -250, 150, 225, 'rotate(16)') + img('giochi/bisca-del-tromba/assets/slot/k.webp', -110, -250, 150, 225, 'rotate(-12)') }; });
  Z('occhiali', 'In vacanza', 'gatti/menta', function () { return { davanti: tratto('M88 216 L150 230 M602 216 L540 230', '#17140f', 14) + smalto('M146 200 Q240 180 318 212 Q316 312 232 314 Q150 306 146 200 Z', '#1f1a24', [[206, 226, 40, 11, -14]]) + smalto('M544 200 Q450 180 372 212 Q374 312 458 314 Q540 306 544 200 Z', '#1f1a24', [[434, 226, 40, 11, -14]]) + tratto('M312 222 Q345 204 378 222', '#17140f', 14) + maglia(griglia([[70, 720], [150, 840], [560, 580], [640, 700], [560, 820], [60, 870], [520, 700]], function (q) { return griglia([0, 1, 2, 3, 4], function (i) { return c(q[0] + Math.cos(i * 1.257) * 22, q[1] + Math.sin(i * 1.257) * 22, 17, '#f08fb4'); }) + c(q[0], q[1], 11, '#f6d24a'); })), mano: '<g transform="rotate(8)">' + smalto('M-60 -170 H60 L10 -80 V-10 H34 V4 H-34 V-10 H-10 V-80 Z', '#cfeaf2', [[-26, -150, 14, 7]]) + '<path d="M-48 -150 H48 L6 -90 H-6 Z" fill="#ef7431"/>' + tratto('M20 -200 L-6 -110', '#d2452f', 8) + '</g>', giro: -8 }; });
  Z('ufo', 'Rapito', 'gatti/menta', function () { return { dietro: '<g class="av-laser"><path d="M200 -170 H490 L760 900 H-70 Z" fill="#b8ff9a" opacity=".32"/></g>', davanti: '<g class="av-galla">' + smalto('M230 -200 Q240 -300 345 -304 Q450 -300 460 -200 Z', '#9adcf0', [[300, -262, 30, 14, -20]]) + smalto('M90 -190 Q345 -260 600 -190 Q560 -130 345 -124 Q130 -130 90 -190 Z', '#8c92a0', [[240, -202, 90, 10, -6]]) + griglia([180, 262, 345, 428, 510], function (x) { return perla(x, -166, 15, '#f6d24a'); }) + '</g>' }; });
  Z('papera', 'Ora del bagnetto', 'gatti/menta', function () { return { davanti: appoggio(345, 110, 130, 18) + smalto('M220 60 Q200 -30 280 -20 Q330 0 366 -30 Q340 -130 430 -140 Q520 -130 494 -30 Q486 100 360 104 Q250 108 220 60 Z', '#f6d24a', [[290, 20, 40, 14, -8]]) + smalto('M488 -86 Q556 -90 556 -56 Q524 -34 486 -50 Z', '#ef7431') + c(448, -84, 11, '#17140f') + '<g opacity=".94">' + griglia([[40, 850, 60], [120, 880, 66], [220, 890, 60], [330, 900, 60], [440, 890, 64], [550, 880, 66], [650, 850, 60], [70, 790, 34], [620, 790, 36]], function (q) { return smalto('M' + (q[0] - q[2]) + ' ' + q[1] + ' a' + q[2] + ' ' + q[2] + ' 0 1 0 ' + q[2] * 2 + ' 0 a' + q[2] + ' ' + q[2] + ' 0 1 0 ' + -q[2] * 2 + ' 0 Z', '#eef8fc', [[q[0] - q[2] * .3, q[1] - q[2] * .4, q[2] * .3, q[2] * .18, -30]]); }) + '</g>' }; });
  Z('pane', 'Pane numero 1', 'gatti/bronzo', function () { return { davanti: maglia(campo(TUTTO, '#e0503c')) + p('M500 560 L640 520 L668 690 L528 728 Z', '#fffaf0', 4) + '<text x="586" y="672" text-anchor="middle" transform="rotate(-14 586 640)" font-size="120" font-weight="700" font-family="Anton,Archivo,sans-serif" fill="#1f1f24">1</text>' + smalto('M250 330 Q345 276 440 330 Q470 420 345 432 Q220 420 250 330 Z', '#c99a62', [[290, 360, 22, 10, -20]]) + smalto('M290 306 Q345 280 400 306 Q392 356 345 360 Q298 356 290 306 Z', '#1f1716', [[326, 310, 18, 6, -8]]) + tratto('M345 360 V392 M345 392 Q310 414 284 394 M345 392 Q380 414 406 394', '#3a2414', 8) }; });
  Z('bimba', 'Selfie sul greppo', 'gatti/bronzo', function () { return { mano: '<g transform="rotate(-8)">' + smalto('M-78 -230 H78 V10 H-78 Z', '#1c1c22', [[-60, -200, 4, 30]]) + '<path d="M-64 -212 H64 V-12 H-64 Z" fill="#2b4a34"/><path d="M-50 -40 L-10 -90 L-30 -140 L40 -190" fill="none" stroke="#8fd08a" stroke-width="8"/><path d="M-64 -120 Q0 -150 64 -110" fill="none" stroke="#456e4f" stroke-width="7"/><g class="av-papi">' + c(40, -174, 13, '#ff4a36') + '</g>' + c(-10, -90, 11, '#f6d77a') + '</g>', davanti: '<g class="av-nebbia">' + e(180, 880, 300, 60, '#b9c6c8').replace('/>', ' opacity=".7" filter="url(#@SG)"/>') + e(560, 860, 260, 60, '#b9c6c8').replace('/>', ' opacity=".6" filter="url(#@SG)"/>') + '</g>' }; });
  Z('argento', 'Argento vivo', 'gatti/argento'); Z('bronzo', 'Bronzo', 'gatti/bronzo'); Z('viola', 'Ametista', 'gatti/viola'); Z('menta', 'Menta', 'gatti/menta'); Z('rosso', 'Rubino', 'gatti/rosso');
  function gatto(id, fermo) {
    var g = GATTI[id] || GATTI.classico, i = 'gt' + (++n) + '_', f = g.f ? g.f() : {}, foto = '<image href="' + X.radice + 'risorse/img/' + g.file + '.webp" width="689" height="900"' + (id === 'pixel' ? ' style="image-rendering:pixelated"' : '') + '/>';
    var s = (f.dietro || '') + foto;
    if (f.mano) s += '<clipPath id="' + i + 'D"><path d="' + DITA + '"/></clipPath>';
    var zampa = f.mano ? '<g transform="' + IN_ZAMPA + 'rotate(' + (f.giro || 0) + ')">' + f.mano + '</g><path d="' + DITA + '" fill="#1a0c08" opacity=".45" filter="url(#@SF)" transform="translate(3 7)"/><g clip-path="url(#' + i + 'D)">' + foto + '</g>' : '';
    s += (f.davanti || '') + zampa;
    if (f.orecchie) s += '<clipPath id="' + i + 'E"><path d="M72 226 L74 60 Q94 -4 158 8 L282 88 L262 104 Q176 124 118 214 Z M618 226 L618 60 Q594 -4 530 8 L412 88 L432 104 Q520 124 580 214 Z"/></clipPath><g clip-path="url(#' + i + 'E)">' + foto + '</g>';
    var sf = sfuma(s, i); s = sf[0].replace(/@ORO2|@ORO/g, 'url(#' + i + 'o)').replace(/@(SF|SP|SG|SC|PAL|CO|MA|MG)\b/g, i + '$1');
    function sfoca(q, k) { return '<filter id="' + i + q + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="' + k + '"/></filter>'; }
    return '<svg class="avatar gatto' + (fermo ? ' fermo' : '') + '" viewBox="-175 -310 1040 1210" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>' + sfoca('SF', 9) + sfoca('SP', 4) + sfoca('SG', 18)
      + '<clipPath id="' + i + 'SC"><path d="M78 235 L78 60 Q110 0 160 14 L275 90 H415 L530 12 Q590 0 612 60 L612 440 Q700 560 676 900 H20 Q0 600 60 480 L40 300 Z"/></clipPath><mask id="' + i + 'MA" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="689" height="900"><image href="' + X.radice + 'risorse/img/maneki-neko.webp" width="689" height="900"/></mask><linearGradient id="' + i + 'PAL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f1e6"/><stop offset="1" stop-color="#cfc3b2"/></linearGradient>'
      + '<linearGradient id="' + i + 'o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe9a0"/><stop offset=".45" stop-color="#e4b33c"/><stop offset="1" stop-color="#a86f14"/></linearGradient>' + sf[1] + '</defs>' + s + '</svg>';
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

  window.GoGoAvatar = Object.assign(X, { CATEGORIE: CATEGORIE, PEZZI: PEZZI, RARITA: RARITA, COLORI: COLORI, base: base, diSerie: diSerie, pulisci: pulisci, caso: caso, svg: svg, figura: figura, fondale: fondale, miniatura: miniatura, ordine: ordine, sviluppa: sviluppa, palco: palco, valore: valore, GATTI: GATTI, gatto: gatto });
})();
