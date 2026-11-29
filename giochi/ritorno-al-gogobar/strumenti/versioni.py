#!/usr/bin/env python3
"""Mette in index.html una import map con l'impronta (hash) di ogni modulo JS del gioco.

Il browser tiene in cache i moduli importati (./motore/input.js...) anche quando gioco.js è nuovo: si mescolano file
vecchi e nuovi e il gioco si rompe. Con la import map ogni modulo ha un indirizzo che cambia quando cambia il file
(./motore/input.js -> ./motore/input.js?v=1a2b3c4d), per tutti gli import, statici e dinamici.
Da lanciare prima di ogni commit che tocca i .js:  python3 strumenti/versioni.py
"""
import hashlib, json, pathlib, re

QUI = pathlib.Path(__file__).resolve().parent.parent
INDEX = QUI / 'index.html'

def impronta(p):
    return hashlib.sha1(p.read_bytes()).hexdigest()[:8]

moduli = sorted(p for p in QUI.rglob('*.js') if 'strumenti' not in p.parts)
mappa = {f'./{p.relative_to(QUI).as_posix()}': f'./{p.relative_to(QUI).as_posix()}?v={impronta(p)}' for p in moduli}
blocco = ('  <!-- versioni:inizio (strumenti/versioni.py) -->\n  <script type="importmap">\n'
          + '  ' + json.dumps({'imports': mappa}, indent=2).replace('\n', '\n  ') + '\n  </script>\n  <!-- versioni:fine -->\n')
html = INDEX.read_text()
if '<!-- versioni:inizio' in html:
    html = re.sub(r'  <!-- versioni:inizio.*?<!-- versioni:fine -->\n', lambda m: blocco, html, flags=re.S)
else:
    html = html.replace('</head>', blocco + '</head>')
html = re.sub(r'src="gioco\.js\?v=[^"]*"', f'src="gioco.js?v={impronta(QUI / "gioco.js")}"', html)
INDEX.write_text(html)
print(f'{len(mappa)} moduli in index.html')
