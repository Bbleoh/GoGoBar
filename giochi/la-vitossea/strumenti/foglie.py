"""Le piante di Medellín in primo piano, dipinte come le Ande e le nuvole: illuminate, non disegnate a contorni.

Ogni foglia è un rilievo: la lamina è inarcata (alta sulla costola, bassa ai bordi), le venature laterali
sono piccole creste in diagonale, le foglie di banano hanno gli strappi tra una vena e l'altra. La luce viene
dalla pendenza del rilievo (sole dall'alto a sinistra): facce al sole verde-giallo caldo, ombre verde scuro
che prendono un filo di blu dal cielo, e un bagliore giallo dove la luce passa attraverso la foglia sottile.
Colori a bande pulite, come il resto del paesaggio.

Pezzi (in dati/foglie-<nome>.png):
  banano       cespo di foglie di banano che sale dal basso
  palma        foglie di palma (foglioline strette lungo un rachide arcuato) che salgono dal basso
  guayacan     ramo di guayacán fiorito (giallo) che scende dall'alto
  buganvilla   bouganville magenta che pende dall'alto
Nel gioco stanno davanti a tutto: scure e sfocate (profondità di campo), vedi arte/sfondo.js.
Solo Python standard.  uso: python3 -I -B strumenti/foglie.py
"""
import math, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ande import scrivi_png, mescola, rumore

GIOCO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOLE = (-0.5, -0.65, 0.57)
_l = math.sqrt(sum(v * v for v in SOLE)); SOLE = tuple(v / _l for v in SOLE)
CIELO = (70, 130, 220)

VERDE = [(14, 38, 28), (24, 70, 36), (46, 112, 44), (96, 160, 58), (168, 206, 86), (220, 236, 140)]
GIALLO = [(120, 70, 10), (186, 120, 12), (232, 172, 20), (255, 210, 50), (255, 236, 120), (255, 248, 190)]
MAGENTA = [(84, 14, 54), (140, 26, 90), (196, 44, 128), (232, 84, 166), (250, 140, 200), (255, 196, 228)]
LEGNO = [(40, 24, 18), (64, 40, 28), (92, 60, 40), (122, 84, 56), (150, 110, 76), (176, 136, 98)]
TONI = 7


def rampa(r, t):
    t = max(0.0, min(0.999, t)) * (len(r) - 1)
    i = int(t)
    return mescola(r[i], r[i + 1], t - i)


class Tela:
    """altezza, materiale e ordine per pixel: si disegna dal dietro al davanti"""
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.alt = [[None] * w for _ in range(h)]
        self.mat = [[None] * w for _ in range(h)]

    def metti(self, x, y, h, mat):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.alt[y][x] = h; self.mat[y][x] = mat

    def lamina(self, percorso, larg, mat, vene=0.0, strappi=False, seme=0, curva_largh=0.6):
        """una lamina lungo un percorso [(x,y)...]: inarcata, con venature e strappi"""
        n = len(percorso)
        lung = sum(math.dist(percorso[i], percorso[i + 1]) for i in range(n - 1))
        rnd = random.Random(seme)
        tagli = sorted(rnd.random() for _ in range(int(lung / 9))) if strappi else []
        xs = [p[0] for p in percorso]; ys = [p[1] for p in percorso]
        for y in range(int(min(ys) - larg - 2), int(max(ys) + larg + 3)):
            for x in range(int(min(xs) - larg - 2), int(max(xs) + larg + 3)):
                # punto più vicino sul percorso (a segmenti)
                best, bs, bt, acc = 1e9, 0, 0, 0.0
                for i in range(n - 1):
                    ax, ay = percorso[i]; bx, by = percorso[i + 1]
                    dx, dy = bx - ax, by - ay; l2 = dx * dx + dy * dy or 1e-6
                    u = max(0.0, min(1.0, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / l2))
                    px, py = ax + dx * u, ay + dy * u
                    d = math.hypot(x + 0.5 - px, y + 0.5 - py)
                    if d < best:
                        lseg = math.sqrt(l2)
                        segno = 1 if (dx * (y + 0.5 - ay) - dy * (x + 0.5 - ax)) > 0 else -1
                        best, bs, bt = d, (acc + u * lseg) / lung, segno
                    acc += math.sqrt(l2)
                w = larg * math.sin(math.pi * min(1.0, max(0.0, bs))) ** curva_largh
                if best > w or w <= 0:
                    continue
                t = best / w                                              # 0 sulla costola, 1 al bordo
                if strappi and t > 0.35:
                    pos = bs + t * 0.06 * bt
                    if any(abs(pos - c) < 0.006 for c in tagli):
                        continue                                          # strappo tra due vene
                h = (1 - t * t) * 0.6 + 0.4
                if vene:
                    h += math.sin((bs * lung + t * w * 0.7) * vene) * 0.05 * t
                if t < 0.08:
                    h += 0.08                                             # costola centrale
                self.metti(x, y, h, mat)

    def bolla(self, cx, cy, r, mat, alt=1.0):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if d <= r:
                    self.metti(x, y, alt * math.sqrt(max(0.0, 1 - (d / r) ** 2)), mat)

    def ramo(self, a, b, spess, mat):
        n = int(math.dist(a, b) * 2) + 1
        for i in range(n + 1):
            u = i / n
            self.bolla(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, spess * (1 - u * 0.4), mat, 0.6)

    def illumina(self, nome):
        RAMPE = {'verde': VERDE, 'giallo': GIALLO, 'magenta': MAGENTA, 'legno': LEGNO}
        out = [[(0, 0, 0, 0)] * self.w for _ in range(self.h)]
        for y in range(self.h):
            for x in range(self.w):
                h = self.alt[y][x]
                if h is None:
                    continue
                def H(xx, yy):
                    v = self.alt[yy][xx] if 0 <= xx < self.w and 0 <= yy < self.h else None
                    return h if v is None or self.mat[yy][xx] != self.mat[y][x] else v
                hx = (H(x + 1, y) - H(x - 1, y)) * 3.5
                hy = (H(x, y + 1) - H(x, y - 1)) * 3.5
                ln = math.sqrt(hx * hx + hy * hy + 1)
                n = (-hx / ln, -hy / ln, 1 / ln)
                luce = max(0.0, n[0] * SOLE[0] + n[1] * SOLE[1] + n[2] * SOLE[2])
                t = 0.08 + luce * 0.8 + h * 0.15
                bordo = any(not (0 <= x + ox < self.w and 0 <= y + oy < self.h) or self.alt[y + oy][x + ox] is None for ox, oy in ((-1, 0), (0, -1)))
                if bordo:
                    t += 0.2
                t = round(max(0.0, min(1.0, t)) * (TONI - 1)) / (TONI - 1)
                c = rampa(RAMPE[self.mat[y][x]], t)
                if self.mat[y][x] == 'verde':
                    c = mescola(c, (200, 226, 90), max(0.0, (1 - luce) * 0.22 * h))      # luce che passa attraverso la foglia
                c = mescola(c, CIELO, max(0.0, -n[1]) * (1 - t) * 0.25)                    # il cielo nelle ombre
                out[y][x] = tuple(round(v) for v in c) + (255,)
        f = os.path.join(GIOCO, 'dati', f'foglie-{nome}.png')
        scrivi_png(f, self.w, self.h, out)
        print(f'foglie-{nome}.png', self.w, 'x', self.h, os.path.getsize(f), 'byte')


def curva(p0, ang, lung, piega, passi=16):
    """percorso che parte da p0 con angolo ang (gradi, 0 = su) e si piega di 'piega' gradi in tutto"""
    pts, x, y = [p0], p0[0], p0[1]
    for i in range(passi):
        a = math.radians(ang + piega * i / passi)
        x += math.sin(a) * lung / passi; y -= math.cos(a) * lung / passi
        pts.append((x, y))
    return pts


def banano(seme=1):
    rnd = random.Random(seme)
    t = Tela(230, 180)
    t.ramo((115, 180), (116, 126), 5, 'verde')                               # pseudofusto
    for k, (ang, lung, piega) in enumerate([(-62, 92, -40), (-28, 104, -30), (8, 100, 20), (40, 96, 42), (70, 84, 48)]):
        base = (115 + rnd.uniform(-2, 2), 134 - k * 3)
        stelo = curva(base, ang * 0.7, 14, 0, 4)
        t.ramo(stelo[0], stelo[-1], 1.6, 'verde')
        t.lamina(curva(stelo[-1], ang, lung, piega), 17 + rnd.uniform(-2, 3), 'verde', vene=1.6, strappi=True, seme=seme * 10 + k)
    t.illumina('banano')


def palma(seme=2):
    rnd = random.Random(seme)
    t = Tela(250, 150)
    for k, (ang, lung, piega) in enumerate([(-70, 120, 60), (-20, 120, 50), (25, 116, 55), (64, 110, 50)]):
        rachide = curva((125 + rnd.uniform(-4, 4), 150), ang, lung, piega, 24)
        for i in range(2, len(rachide) - 1):
            px, py = rachide[i]
            dx, dy = rachide[i + 1][0] - px, rachide[i + 1][1] - py
            l = math.hypot(dx, dy) or 1
            for s in (-1, 1):                                              # foglioline ai due lati, inclinate in avanti
                nx, ny = -dy / l * s, dx / l * s
                ln = 16 * math.sin(math.pi * i / len(rachide)) + 4
                t.lamina([(px, py), (px + (nx * 0.8 + dx / l * 0.6) * ln, py + (ny * 0.8 + dy / l * 0.6) * ln + ln * 0.3)], 1.6, 'verde', curva_largh=0.4)
        for i in range(len(rachide) - 1):
            t.ramo(rachide[i], rachide[i + 1], 1.1, 'verde')
    t.illumina('palma')


def guayacan(seme=3):
    rnd = random.Random(seme)
    t = Tela(170, 110)
    rami = [((0, 6), (60, 30)), ((60, 30), (120, 22)), ((60, 30), (96, 64)), ((120, 22), (165, 40)), ((96, 64), (130, 86)), ((30, 18), (44, 52))]
    for a, b in rami:
        t.ramo(a, b, 3.2 if a[0] == 0 else 2, 'legno')
    for a, b in rami:                                                       # grappoli di fiori gialli lungo i rami
        for k in range(9):
            u = rnd.random(); x = a[0] + (b[0] - a[0]) * u + rnd.uniform(-7, 7); y = a[1] + (b[1] - a[1]) * u + rnd.uniform(-4, 9)
            for j in range(4):
                t.bolla(x + rnd.uniform(-4, 4), y + rnd.uniform(-3, 3), 2.2 + rnd.random() * 1.6, 'giallo')
    t.illumina('guayacan')


def buganvilla(seme=4):
    rnd = random.Random(seme)
    t = Tela(140, 120)
    for k in range(5):                                                      # tralci che pendono dall'alto
        x0 = 14 + k * 26 + rnd.uniform(-6, 6)
        tralcio = curva((x0, 0), 180 + rnd.uniform(-20, 20), 60 + rnd.random() * 50, rnd.uniform(-40, 40), 12)
        for i in range(len(tralcio) - 1):
            t.ramo(tralcio[i], tralcio[i + 1], 1.0, 'legno')
        for i in range(1, len(tralcio), 1):
            px, py = tralcio[i]
            for j in range(3):
                if rnd.random() < 0.3:
                    t.lamina(curva((px, py), rnd.uniform(-120, 120), 9, 20, 4), 3.2, 'verde', curva_largh=0.8)
                else:
                    t.bolla(px + rnd.uniform(-6, 6), py + rnd.uniform(-4, 4), 2.4 + rnd.random() * 1.4, 'magenta')
    t.illumina('buganvilla')


if __name__ == '__main__':
    banano(); palma(); guayacan(); buganvilla()
