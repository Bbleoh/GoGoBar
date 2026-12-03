"""Le Ande vere viste da Ayurá, dipinte pixel per pixel dai dati di quota.

Per ogni colonna (un quarto di grado, 360° che si ripetono) e per ogni fascia di distanza
si cammina sul terreno dal vicino al lontano (come i vecchi motori "voxel space"): ogni pixel
sa a che distanza è, a che quota, com'è inclinato il pendio. Da lì:
  - luce del pomeriggio da ovest-sud-ovest, con le ombre spostate verso il viola e il verde-azzurro
    e le facce al sole verso il giallo caldo (hue shifting, come nella pixel art dipinta);
  - bosco a ciuffi, prati più chiari in cresta, la città di mattone dove la valle è abitata
    (sotto i ~1850 m), con qualche casa colorata e qualche torre bianca;
  - foschia che sale con la distanza e nebbia che ristagna nelle valli;
  - un filo di luce sulle creste;
  - colori ridotti a una tavolozza e retino ordinato 4×4 (pixel art vera, niente sfumature morbide);
  - un'ombra di sfocatura che cresce con la distanza (profondità di campo).
Scrive dati/ande-0.png (vicino) … dati/ande-3.png (lontano), trasparenti dove c'è cielo.

Quote: AWS Terrain Tiles (Terrarium), vedi panorama.py. Solo Python standard.
uso: python3 -I strumenti/ande.py
"""
import math, os, struct, sys, zlib, random

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from panorama import Quote, PUNTO, OCCHIO, R_TERRA   # stessa lettura dei tile

GIOCO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = 960                          # colonne (0,375° l'una): scala dello schermo 320×180
H = 100                          # righe
ORIZ = 78                        # riga dell'orizzonte
PX_GRADO = 5.5                   # pixel per grado in verticale (le Ande un po' esagerate, come nei quadri)
RETINO = 0                       # stile Celeste: niente retino, bande di colore pulite
FASCE = [(150, 2500), (2500, 6000), (6000, 12000), (12000, 42000)]
SOLE = (math.radians(250), math.radians(32))         # azimut, altezza: pomeriggio da ovest-sud-ovest
CITTA = 1640                                         # sotto questa quota, nella valle, c'è città (sui pendii sale un po', col rumore)

# rampe di colore: (ombra fredda, mezzotono, luce calda)
BOSCO = [(14, 20, 54), (16, 56, 60), (26, 94, 54), (58, 132, 56), (122, 170, 72)]
PRATO = [(26, 34, 72), (34, 84, 70), (64, 126, 62), (116, 162, 70), (176, 196, 96)]
MATTONE = [(40, 24, 50), (98, 40, 40), (150, 62, 40), (200, 98, 58), (238, 150, 96)]
COLORATE = [(255, 90, 140), (255, 210, 70), (40, 200, 190), (140, 100, 255), (255, 140, 40), (90, 180, 255)]
FOSCHIA = [(58, 96, 176), (66, 106, 186), (82, 122, 198), (104, 140, 210)]           # per fascia, dal vicino: blu profondo, non lattiginoso
NEBBIA = (150, 176, 220)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def mescola(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def rampa(r, t):
    """t da 0 (ombra) a 1 (luce piena) lungo una rampa di 5 colori"""
    t = max(0.0, min(0.999, t)) * (len(r) - 1)
    i = int(t)
    return mescola(r[i], r[i + 1], t - i)


def rumore(x, y, s):
    """rumore a valore, ripetibile (per i ciuffi di bosco e la città)"""
    def h(i, j):
        n = (i * 374761393 + j * 668265263 + s * 2147483647) & 0xffffffff
        n = (n ^ (n >> 13)) * 1274126177 & 0xffffffff
        return (n & 0xffff) / 65535
    xi, yi = int(math.floor(x)), int(math.floor(y)); fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b, c, d = h(xi, yi), h(xi + 1, yi), h(xi, yi + 1), h(xi + 1, yi + 1)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy


def scrivi_png(nome, w, h, pixel):
    """pixel: lista di righe di tuple RGBA"""
    raw = b''.join(b'\x00' + bytes(v for p in riga for v in p) for riga in pixel)
    def chunk(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    with open(nome, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) +
                chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def tavolozza(fascia):
    """colori ammessi per una fascia: le rampe già velate dalla foschia di quella distanza"""
    out = []
    for r in (BOSCO, PRATO, MATTONE):
        for k in range(5):
            for velo in (0.0, 0.25, 0.5, 0.75):
                out.append(mescola(r[k], FOSCHIA[fascia], velo * (0.4 + fascia * 0.2)))
    for c in COLORATE:
        out.append(mescola(c, FOSCHIA[fascia], 0.15 + fascia * 0.15))
    out += [mescola(NEBBIA, FOSCHIA[fascia], k / 3) for k in range(4)] + [(250, 246, 232), (236, 232, 220)]
    return [tuple(round(v) for v in c) for c in out]


def piu_vicino(pal, c):
    return min(pal, key=lambda p: (p[0] - c[0]) ** 2 * 0.3 + (p[1] - c[1]) ** 2 * 0.59 + (p[2] - c[2]) ** 2 * 0.11)


def main():
    q = Quote()
    lat0, lon0 = PUNTO
    occhio = q.quota(lat0, lon0) + OCCHIO
    coslat = math.cos(math.radians(lat0))
    sole = (math.cos(SOLE[1]) * math.sin(SOLE[0]), math.cos(SOLE[1]) * math.cos(SOLE[0]), math.sin(SOLE[1]))   # est, nord, su
    rnd = random.Random(7)
    for b, (d0, d1) in enumerate(FASCE):
        pal = tavolozza(b)
        cache = {}
        img = [[(0, 0, 0, 0)] * W for _ in range(H)]
        info = [[None] * W for _ in range(H)]
        for c in range(W):
            az = math.radians(c * 360 / W)
            sa, ca = math.sin(az), math.cos(az)
            ymin = H
            d = d0
            while d < d1 and ymin > 0:
                lat = lat0 + d * ca / 111320
                lon = lon0 + d * sa / (111320 * coslat)
                h = q.quota(lat, lon)
                if h is None:
                    break
                ang = math.degrees(math.atan2(h - occhio - d * d / (2 * R_TERRA) * 0.87, d))
                r = int(ORIZ - ang * PX_GRADO)
                if r < ymin:
                    for y in range(max(0, r), ymin):
                        info[y][c] = (d, h, lat, lon, y == max(0, r))
                    ymin = max(0, r)
                d += 15 if d < 2500 else 30 if d < 6000 else 60 if d < 12000 else 110
        # colore di ogni pixel
        col = [[None] * W for _ in range(H)]
        for y in range(H):
            for c in range(W):
                inf = info[y][c]
                if not inf:
                    continue
                d, h, lat, lon, cresta = inf
                k = (round(lat, 4), round(lon, 4))
                if k not in cache:
                    e = 45.0
                    dlat, dlon = e / 111320, e / (111320 * coslat)
                    hx = (q.quota(lat, lon + dlon) or h) - (q.quota(lat, lon - dlon) or h)
                    hy = (q.quota(lat + dlat, lon) or h) - (q.quota(lat - dlat, lon) or h)
                    n = (-hx / (2 * e), -hy / (2 * e), 1.0)
                    l = math.sqrt(n[0] ** 2 + n[1] ** 2 + 1)
                    cache[k] = (n[0] / l, n[1] / l, 1 / l)
                n = cache[k]
                luce = max(0.0, n[0] * sole[0] + n[1] * sole[1] + n[2] * sole[2])
                t = 0.04 + math.pow(luce, 0.85) * 1.05
                # materiale: città in valle, prato in cresta, bosco a ciuffi nel mezzo
                u = rumore(c * 0.9, y * 1.3, 3)
                soglia = CITTA + (rumore(c * 0.05, h * 0.01, 9) - 0.5) * 140
                if h < soglia and d < 9000:
                    # città: mattone a isolati, chiome d'albero a gruppi, cemento e qualche casa dipinta
                    verde = rumore(c * 0.35, y * 0.5, 11)
                    isolato = rumore(c * 0.7, y * 1.1, 13)
                    if verde > 0.62:
                        base = rampa(BOSCO, t * 0.95 + (u - 0.5) * 0.3)
                    elif isolato > 0.8:
                        base = mescola(rampa(MATTONE, t), (226, 222, 210), 0.7)          # torri chiare
                    else:
                        base = rampa(MATTONE, t * 0.85 + (isolato - 0.5) * 0.2)
                        hsh = (c * 92821 + y * 68917) % 100
                        if hsh < 2:
                            base = mescola(base, COLORATE[hsh % len(COLORATE)], 0.7)
                elif h > 2500 or rumore(c * 0.08, y * 0.12, 5) > 0.82:
                    base = rampa(PRATO, t + (u - 0.5) * 0.1)
                else:
                    ciuffo = rumore(c * 0.6, y * 0.9, 1)
                    base = rampa(BOSCO, t + (ciuffo - 0.5) * 0.22)
                # foschia con la distanza, nebbia nelle valli lontane
                base = tuple(v * (0.8, 0.9, 1.0, 1.0)[b] for v in base)        # le colline vicine stanno in penombra
                velo = 1 - math.exp(-d / 22000)
                base = mescola(base, FOSCHIA[b], min(0.7, velo * 1.15))
                if d > 4000 and h < 1700:
                    base = mescola(base, NEBBIA, min(0.4, (1700 - h) / 400) * min(1, d / 10000))
                if cresta:
                    base = mescola(base, (255, 222, 172), 0.35)
                col[y][c] = base
        # sfocatura leggerissima, più forte lontano (profondità di campo)
        forza = [0.3, 0.4, 0.5, 0.6][b]                     # più morbido: bande pulite come gli sfondi di Celeste
        sf = [[None] * W for _ in range(H)]
        for y in range(H):
            for c in range(W):
                if col[y][c] is None:
                    continue
                somma, peso = [0.0, 0.0, 0.0], 0.0
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        p = col[y + dy][(c + dx) % W] if 0 <= y + dy < H else None
                        if p is None:
                            continue
                        wgt = 1.0 if dx == 0 and dy == 0 else forza
                        somma = [somma[i] + p[i] * wgt for i in range(3)]; peso += wgt
                sf[y][c] = tuple(s / peso for s in somma)
        # tavolozza + retino ordinato
        for y in range(H):
            for c in range(W):
                p = sf[y][c]
                if p is None:
                    continue
                soglia = (BAYER[y % 4][c % 4] / 16 - 0.5) * RETINO
                p2 = tuple(max(0, min(255, v + soglia)) for v in p)
                img[y][c] = piu_vicino(pal, p2) + (255,)
        nome = os.path.join(GIOCO, 'dati', f'ande-{b}.png')
        scrivi_png(nome, W, H, img)
        print('fascia', b, f'{d0}-{d1} m ->', nome, os.path.getsize(nome), 'byte')


if __name__ == '__main__':
    main()
