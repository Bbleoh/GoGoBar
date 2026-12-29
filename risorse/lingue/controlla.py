#!/usr/bin/env python3
"""Controlla le traduzioni: ogni testo ha le quattro lingue con gli stessi buchi {0}, le Novità! e le battute di Crivo sono complete.
Dalla radice della repo: python3 risorse/lingue/controlla.py"""
import json, re, sys
from pathlib import Path

radice = Path(__file__).resolve().parents[2]
LINGUE = ['en', 'es', 'el', 'tr']
errori, testi = [], {}

for n, riga in enumerate((radice / 'risorse/lingue/testi.js').read_text(encoding='utf-8').splitlines(), 1):
    if not riga.startswith('  "'):
        continue
    try:
        (it, tr), = json.loads('{' + riga.strip().rstrip(',') + '}').items()
    except ValueError as e:
        errori.append(f'testi.js:{n} riga scritta male ({e})')
        continue
    if it in testi:
        errori.append(f'testi.js:{n} doppione: {it}')
    testi[it] = tr
    if len(tr) != 4 or not all(tr):
        errori.append(f'testi.js:{n} servono 4 traduzioni: {it}')
    buchi = sorted(re.findall(r'\{\d', it))
    for l, t in zip(LINGUE, tr):
        if sorted(re.findall(r'\{\d', t)) != buchi:
            errori.append(f'testi.js:{n} buchi diversi in {l}: {it}')

for v in json.loads((radice / 'novita.json').read_text(encoding='utf-8')):
    manca = [l for l in LINGUE if not v.get(l)]
    if manca:
        errori.append(f'novita.json manca {", ".join(manca)}: {v["testo"]}')

for lista in json.loads((radice / 'risorse/crivo/guida.json').read_text(encoding='utf-8'))['battute'].values():
    for b in lista:
        if b['t'] not in testi:
            errori.append(f'guida.json battuta senza traduzione: {b["t"]}')

print('\n'.join(errori) or f'Tutto a posto: {len(testi)} testi.')
sys.exit(bool(errori))
