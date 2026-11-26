"""Le nuvole di Medellín, dipinte pixel per pixel come le Ande (strumenti/ande.py).

Ogni cumulo è fatto in 3D di sfere: quelle grandi fanno il corpo, tante piccole fanno il "cavolfiore"
in cima, e la base è tagliata piatta (come i cumuli veri). Per ogni pixel si trova la sfera più vicina
a chi guarda: da lì la normale e la luce del pomeriggio (da ovest), con:
  - lati al sole caldi (crema), lati in ombra lilla e grigio-blu (spostamento di tinta),
  - le basi scure, le pieghe tra una bolla e l'altra in penombra (occlusione dalla profondità),
  - i bordi contro il sole argentati,
  - colori ridotti a una tavolozza, retino ordinato 4x4 e una sfocatura leggerissima.
Il temporale invece è uno strato basso e scuro col fondo sfrangiato e le cortine di pioggia.

Scrive dati/nuvole-sereno.png, dati/nuvole-cumuli.png, dati/nuvole-pioggia.png (trasparenti dove c'è cielo).
Solo Python standard.  uso: python3 -I -B strumenti/nuvole.py
"""
import math, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ande import scrivi_png, BAYER, mescola, rumore   # stesse utilità delle Ande

GIOCO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOLE = (-0.62, -0.55, 0.56)                           # luce da sinistra e dall'alto (x destra, y giù, z verso chi guarda)
L = math.sqrt(sum(v * v for v in SOLE)); SOLE = tuple(v / L for v in SOLE)


def rampa(r, t):
    t = max(0.0, min(0.999, t)) * (len(r) - 1)
    i = int(t)
    return mescola(r[i], r[i + 1], t - i)


# rampe dall'ombra alla luce
CUMULO = [(70, 82, 140), (112, 122, 176), (160, 172, 212), (206, 214, 236), (246, 242, 236), (255, 250, 238)]
CUMULO_LONTANO = [(92, 112, 176), (128, 146, 198), (168, 184, 224), (204, 214, 240), (232, 236, 248), (244, 246, 252)]
TEMPORALE = [(26, 30, 42), (40, 46, 60), (58, 64, 80), (80, 88, 106), (106, 114, 132), (138, 146, 164)]


def tavolozza(rampe, passi=4):
    out = []
    for r in rampe:
        for k in range(len(r) * passi):
            out.append(tuple(round(v) for v in rampa(r, k / (len(r) * passi - 1))))
    return out


def piu_vicino(pal, c):
    return min(pal, key=lambda p: (p[0] - c[0]) ** 2 * 0.3 + (p[1] - c[1]) ** 2 * 0.59 + (p[2] - c[2]) ** 2 * 0.11)


def cumuli(W, H, quanti, grandezza, alto, rampa_c, seme, avvolgi=True):
    """Campo di cumuli: restituisce la tela RGBA come liste di righe."""
    rnd = random.Random(seme)
    z = [[-1e9] * W for _ in range(H)]              # profondità (verso chi guarda) della superficie più vicina
    nrm = [[None] * W for _ in range(H)]
    base_di = [[0] * W for _ in range(H)]
    for _ in range(quanti):
        cx, base = rnd.random() * W, H * (0.62 + rnd.random() * 0.3)
        larg, torre = grandezza * (0.7 + rnd.random() * 0.8), grandezza * alto * (0.5 + rnd.random() * 0.8)
        bolle = []
        # corpo: bolle grandi lungo la base, che salgono verso il centro (forma a cupola)
        for k in range(14):
            u = rnd.random() - 0.5
            r = grandezza * (0.28 + rnd.random() * 0.22) * (1 - abs(u) * 0.8)
            h = (1 - abs(u) * 1.6) * torre * rnd.random()
            bolle.append((cx + u * larg, base - r * 0.55 - max(0, h), rnd.random() * 10 - 5, r))
        # cavolfiore: tante bolle piccole sulla superficie di sopra delle grandi
        for _k in range(70):
            bx, by, bz, br = bolle[rnd.randrange(len(bolle))]
            a = -math.pi * (0.1 + rnd.random() * 0.8)
            r = br * (0.25 + rnd.random() * 0.3)
            bolle.append((bx + math.cos(a) * br * 0.85, by + math.sin(a) * br * 0.85, bz + rnd.random() * br * 0.5, r))
        for bx, by, bz, br in bolle:
            for y in range(max(0, int(by - br)), min(H, int(by + br) + 1)):
                if y > base:
                    continue                              # base piatta
                for xx in range(int(bx - br), int(bx + br) + 1):
                    x = xx % W if avvolgi else xx
                    if not 0 <= x < W:
                        continue
                    dx, dy = xx + 0.5 - bx, y + 0.5 - by
                    d2 = br * br - dx * dx - dy * dy
                    if d2 <= 0:
                        continue
                    dz = math.sqrt(d2)
                    if bz + dz > z[y][x]:
                        z[y][x] = bz + dz
                        nrm[y][x] = (dx / br, dy / br, dz / br)
                        base_di[y][x] = base
    # occlusione: dove la superficie è più indietro delle vicine (le pieghe) è più scura
    img = [[(0, 0, 0, 0)] * W for _ in range(H)]
    col = [[None] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            n = nrm[y][x]
            if not n:
                continue
            somma, k = 0.0, 0
            for oy in (-3, 0, 3):
                for ox in (-3, 0, 3):
                    yy, xx = y + oy, (x + ox) % W
                    if 0 <= yy < H and nrm[yy][xx]:
                        somma += z[yy][xx]; k += 1
            ao = max(0.0, min(1.0, (somma / k - z[y][x]) / 6))
            luce = max(0.0, n[0] * SOLE[0] + n[1] * SOLE[1] + n[2] * SOLE[2])
            t = 0.08 + 0.95 * luce ** 0.8 - ao * 0.35
            vicino_base = max(0.0, 1 - (base_di[y][x] - y) / 10)              # la base piatta è in ombra
            t -= vicino_base * 0.35
            c = rampa(rampa_c, t)
            # bordo argentato: pixel di contorno rivolti verso il sole
            bordo = any(not (0 <= y + oy < H) or not nrm[y + oy][(x + ox) % W] for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1)))
            if bordo and n[0] * SOLE[0] + n[1] * SOLE[1] > 0.25:
                c = mescola(c, (255, 252, 244), 0.6)
            col[y][x] = c
    return col


def temporale(W, H, seme):
    """Strato basso e scuro (nembostrato) col fondo sfrangiato e cortine di pioggia."""
    rnd = random.Random(seme)
    col = [[None] * W for _ in range(H)]
    for x in range(W):
        fondo = H * 0.55 + (rumore(x * 0.02, 0, seme) - 0.5) * 40 + (rumore(x * 0.11, 3, seme) - 0.5) * 14
        for y in range(H):
            if y > fondo:
                continue
            # rilievo dello strato: rumore a più scale, luce dall'alto
            h = rumore(x * 0.03, y * 0.05, seme + 1) * 0.6 + rumore(x * 0.09, y * 0.12, seme + 2) * 0.3 + rumore(x * 0.3, y * 0.3, seme + 3) * 0.1
            hy = rumore(x * 0.03, (y - 1) * 0.05, seme + 1) * 0.6 + rumore(x * 0.09, (y - 1) * 0.12, seme + 2) * 0.3
            luce = 0.45 + (h - hy) * 6 + h * 0.35
            luce -= max(0, (y - (fondo - 14)) / 14) * 0.35                      # il fondo è più scuro
            col[y][x] = rampa(TEMPORALE, luce)
    # cortine di pioggia che pendono sotto lo strato
    for _ in range(9):
        x0, larg = rnd.random() * W, 30 + rnd.random() * 80
        for x in range(int(x0), int(x0 + larg)):
            xx = x % W
            inizio = next((y for y in range(H - 1, -1, -1) if col[y][xx]), None)
            if inizio is None:
                continue
            fine = min(H, inizio + int(20 + 40 * math.sin(math.pi * (x - x0) / larg)))
            for y in range(inizio + 1, fine):
                if (x + y // 2) % 3 == 0:
                    a = 1 - (y - inizio) / (fine - inizio)
                    col[y][xx] = mescola(col[inizio][xx], (120, 130, 150), 0.3) + (int(140 * a),)
    return col


def finisci(col, pal, sfocatura, nome):
    H, W = len(col), len(col[0])
    out = [[(0, 0, 0, 0)] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            p = col[y][x]
            if p is None:
                continue
            # sfocatura leggerissima con le vicine (solo dentro la nuvola)
            s, n = [0.0, 0.0, 0.0], 0.0
            for ox, oy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
                q = col[y + oy][(x + ox) % W] if 0 <= y + oy < H else None
                if q is None:
                    continue
                w = 1.0 if (ox, oy) == (0, 0) else sfocatura
                for i in range(3): s[i] += q[i] * w
                n += w
            c = tuple(v / n for v in s)
            soglia = (BAYER[y % 4][x % 4] / 16 - 0.5) * 9
            c = piu_vicino(pal, tuple(max(0, min(255, v + soglia)) for v in c))
            out[y][x] = c + ((p[3],) if len(p) > 3 else (255,))
    f = os.path.join(GIOCO, 'dati', nome)
    scrivi_png(f, W, H, out)
    print(nome, W, 'x', H, os.path.getsize(f), 'byte')


def main():
    # sereno: cumuli sparsi, bassi e nitidi; più piccoli e più azzurri quelli lontani
    lontani = cumuli(1600, 120, 9, 22, 0.6, CUMULO_LONTANO, 3)
    vicini = cumuli(1600, 120, 6, 34, 0.8, CUMULO, 4)
    for y in range(120):
        for x in range(1600):
            if vicini[y][x] is None:
                vicini[y][x] = lontani[y][x]
    finisci(vicini, tavolozza([CUMULO, CUMULO_LONTANO]), 0.15, 'nuvole-sereno.png')
    # pomeriggio: torri di cumulo enormi che crescono sopra le Ande
    finisci(cumuli(1800, 230, 6, 70, 1.6, CUMULO, 7), tavolozza([CUMULO]), 0.18, 'nuvole-cumuli.png')
    # temporale: nembostrato basso e scuro con le cortine di pioggia
    finisci(temporale(1600, 200, 11), tavolozza([TEMPORALE]) + [(120, 130, 150)], 0.25, 'nuvole-pioggia.png')


if __name__ == '__main__':
    main()
