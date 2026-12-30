#!/usr/bin/env python3
"""Calcola la forma d'onda di ogni mp3 in musica/brani/ e la salva in musica/brani/picchi.json.

La pagina Musica disegna le barre da questo file, invece di scaricare e decodificare l'mp3 nel browser.
Un brano che manca qui funziona lo stesso: la pagina se lo calcola da sola, come prima.
Da lanciare quando aggiungi o cambi un mp3:  python musica/strumenti/picchi.py
Serve ffmpeg nel PATH e numpy.
"""
import json, pathlib, subprocess, sys
import numpy as np

N = 400  # barre per brano: la pagina le ricampiona sulla larghezza del lettore
BRANI = pathlib.Path(__file__).resolve().parent.parent / 'brani'
USCITA = BRANI / 'picchi.json'


def picchi(mp3):
    # come faceva la pagina: solo il primo canale, il valore più alto di ogni tratto, poi tutto in proporzione al più alto
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp3), '-map', '0:a:0', '-af', 'pan=mono|c0=c0',
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    c = np.abs(np.frombuffer(pcm, dtype='<f4'))
    passo = len(c) // N
    if not passo:
        raise ValueError('brano troppo corto')
    out = c[:passo * N].reshape(N, passo).max(axis=1)
    out = out / (out.max() or 1)
    return [int(round(v * 100)) for v in out]  # da 0 a 100


def main():
    tutti = {}
    for mp3 in sorted(BRANI.glob('*.mp3')):
        try:
            tutti[mp3.name] = picchi(mp3)
            print('ok  ', mp3.name)
        except Exception as e:
            print('salto', mp3.name, '·', e, file=sys.stderr)
    # un brano per riga: quando cambia un mp3, il diff mostra solo la sua riga
    righe = ',\n'.join(f'    {json.dumps(nome)}: {json.dumps(p, separators=(",", ":"))}' for nome, p in tutti.items())
    USCITA.write_text('{\n  "n": %d,\n  "brani": {\n%s\n  }\n}\n' % (N, righe), encoding='utf-8', newline='\n')
    print(f'{len(tutti)} brani in {USCITA.relative_to(BRANI.parent.parent).as_posix()}')


if __name__ == '__main__':
    main()
