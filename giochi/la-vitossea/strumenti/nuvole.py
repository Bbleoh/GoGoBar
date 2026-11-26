"""Le nuvole di Medellín, dipinte come le Ande (strumenti/ande.py): non disegnate a lobi, ma illuminate.

Ogni nuvola è un mucchio di masse morbide (grandi in basso, piccole in cima, sbuffi sul bordo). Tutte le masse
di uno strato vanno in un solo campo, così due nuvole che si toccano si fondono invece di sovrapporsi.
Il campo si ammorbidisce e la luce si calcola dalla sua pendenza, come per il terreno vero:
  - sbuffi al sole (dall'alto a sinistra) chiari e caldi, quelli in ombra lilla;
  - le parti in ombra rivolte in su e di lato riflettono il blu del cielo, la pancia un filo del caldo della città;
  - i bordi sfumano in 2-3 pixel (trasparenza a gradini, resta pixel art) e la base non è tagliata col righello:
    ondeggia e svanisce nel cielo;
  - colori a bande pulite (niente retino), le nuvole lontane velate dal colore del cielo.

Scrive dati/nuvole-<tempo>-<0|1|2>.png (0 = lontane, 2 = vicine) per sereno, nuvoloso, pioggia.
Solo Python standard.  uso: python3 -I -B strumenti/nuvole.py
"""
import math, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ande import scrivi_png, mescola, rumore

GIOCO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOLE = (-0.55, -0.6, 0.58)
_l = math.sqrt(sum(v * v for v in SOLE)); SOLE = tuple(v / _l for v in SOLE)

RAMPE = {   # dall'ombra alla luce
    'sereno':   [(132, 140, 196), (172, 182, 226), (212, 222, 244), (240, 245, 252), (255, 255, 255)],
    'nuvoloso': [(138, 132, 172), (178, 172, 204), (216, 212, 230), (244, 238, 238), (255, 250, 238)],
    'pioggia':  [(40, 46, 60), (56, 63, 79), (74, 82, 99), (96, 104, 122), (124, 132, 150)],
}
CIELO = {'sereno': (140, 196, 242), 'nuvoloso': (185, 211, 236), 'pioggia': (78, 89, 109)}     # velo della distanza
RIFLESSO = {'sereno': (64, 126, 222), 'nuvoloso': (104, 146, 210), 'pioggia': (58, 70, 94)}    # il cielo che si specchia nelle ombre
RIMBALZO = (214, 168, 132)                                                                     # il caldo della città sotto
TONI = 6


def rampa(r, t):
    t = max(0.0, min(0.999, t)) * (len(r) - 1)
    i = int(t)
    return mescola(r[i], r[i + 1], t - i)


def fbm(x, y, seme, ottave=4):
    s, a, f, tot = 0.0, 1.0, 1.0, 0.0
    for o in range(ottave):
        s += rumore(x * f, y * f, seme + o * 17) * a
        tot += a; a *= 0.5; f *= 2.1
    return s / tot


def masse_nuvola(cx, base, larg, alto, rnd, torre=False):
    """le masse di una nuvola: (x, y, raggio, base della sua nuvola)"""
    masse = []
    righe = 6 if torre else 3
    r0 = larg * (0.16 if torre else 0.2)
    for k in range(righe):
        frac = k / max(1, righe - 1)
        lr = larg * (1 - frac * (0.35 if torre else 0.55)) * (1.15 if torre and k == righe - 1 else 1)   # la torre si allarga in cima
        r = r0 * (1 - frac * 0.35) * (0.85 + rnd.random() * 0.3)
        y = base - r * 0.5 - frac * (alto - r * 1.2)
        n = max(1, int(lr / (r * 1.1)))
        for i in range(n):
            u = (i + 0.5) / n - 0.5
            masse.append((cx + u * lr + (rnd.random() - 0.5) * r * 0.5, y + (rnd.random() - 0.5) * r * 0.4, r * (0.8 + rnd.random() * 0.35), base))
    for _ in range(int(len(masse) * 0.6)):                    # sbuffi piccoli sul bordo di sopra
        mx, my, mr, b = masse[rnd.randrange(len(masse))]
        a = -math.pi * (0.15 + rnd.random() * 0.7)
        masse.append((mx + math.cos(a) * mr * 0.8, my + math.sin(a) * mr * 0.8, mr * (0.35 + rnd.random() * 0.25), b))
    return masse


def campo_da_masse(masse, W, H, seme, frangia=0.18):
    """un solo campo per tutto lo strato: somma delle masse, sfumata sotto la base di ogni nuvola"""
    campo = [[-1.0] * W for _ in range(H)]
    somma = [[0.0] * W for _ in range(H)]
    for mx, my, mr, base in masse:
        for y in range(max(0, int(my - mr * 2.4)), min(H, int(my + mr * 2.4) + 1)):
            onda = (fbm(mx * 0.05 + y * 0.0, 0, seme) - 0.5) * 3              # la base ondeggia un po'
            sotto = (y + 0.5) - (base + onda)
            taglio = 1.0 if sotto < -4 else max(0.0, 1 - (sotto + 4) / 8)     # svanisce in ~8 px sotto la base (niente righe dove due nuvole si sovrappongono)
            if taglio <= 0:
                continue
            for x in range(max(0, int(mx - mr * 2.4)), min(W, int(mx + mr * 2.4) + 1)):
                d2 = ((x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2) / (mr * mr)
                if d2 < 6:
                    somma[y][x] += math.exp(-d2 * 1.4) * taglio
    for y in range(H):
        for x in range(W):
            if somma[y][x] > 0.05:
                campo[y][x] = somma[y][x] + (fbm(x * 0.12, y * 0.14, seme) - 0.5) * frangia - 0.5
    # ammorbidisce il campo (luce più uniforme dentro la nuvola)
    for _ in range(2):
        nuovo = [r[:] for r in campo]
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                if campo[y][x] > -0.9:
                    nuovo[y][x] = (campo[y][x] * 4 + campo[y - 1][x] + campo[y + 1][x] + campo[y][x - 1] + campo[y][x + 1]) / 8
        campo = nuovo
    return campo


def illumina(campo, W, H, tempo, velo, base_scura=6):
    r = RAMPE[tempo]
    out = [[(0, 0, 0, 0)] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            h = campo[y][x]
            if h <= 0:
                continue
            hx = (campo[y][min(W - 1, x + 1)] - campo[y][max(0, x - 1)]) * 3.2
            hy = (campo[min(H - 1, y + 1)][x] - campo[max(0, y - 1)][x]) * 3.2
            ln = math.sqrt(hx * hx + hy * hy + 1)
            n = (-hx / ln, -hy / ln, 1 / ln)
            luce = max(0.0, n[0] * SOLE[0] + n[1] * SOLE[1] + n[2] * SOLE[2])
            t = 0.12 + luce * 0.72 + min(1.0, h * 1.2) * 0.22
            sotto = 0
            for k in range(1, base_scura + 1):
                if y + k >= H or campo[y + k][x] <= 0:
                    break
                sotto += 1
            if sotto < base_scura:
                t -= (1 - sotto / base_scura) * 0.3
            if (x > 0 and campo[y][x - 1] <= 0) or (y > 0 and campo[y - 1][x] <= 0):
                t += 0.3                                                # bordo verso il sole: argentato
            t = round(max(0.0, min(1.0, t)) * (TONI - 1)) / (TONI - 1)
            c = rampa(r, t)
            # il cielo nelle ombre (facce rivolte in su o di lato), il caldo della città nella pancia
            cielo = max(0.0, -n[1] * 0.7 + abs(n[0]) * 0.5 + 0.15) * (1 - t) * 0.6
            c = mescola(c, RIFLESSO[tempo], min(0.55, cielo))
            c = mescola(c, RIMBALZO, max(0.0, n[1]) * (1 - t) * 0.18 if tempo != 'pioggia' else 0)
            if velo:
                c = mescola(c, CIELO[tempo], velo)
            # bordo morbido: trasparenza a gradini negli ultimi pixel
            a = 255 if h > 0.14 else 190 if h > 0.08 else 120 if h > 0.03 else 60
            out[y][x] = tuple(round(v) for v in c) + (a,)
    return out


def salva(img, W, H, nome, sfocatura):
    out = [[(0, 0, 0, 0)] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            p = img[y][x]
            if not p[3]:
                continue
            s, n = [0.0, 0.0, 0.0], 0.0
            for ox, oy in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, 1)):
                q = img[y + oy][x + ox] if 0 <= y + oy < H and 0 <= x + ox < W else None
                if not q or not q[3]:
                    continue
                w = 1.0 if (ox, oy) == (0, 0) else sfocatura
                for i in range(3): s[i] += q[i] * w
                n += w
            out[y][x] = tuple(round(v / n) for v in s) + (p[3],)
    f = os.path.join(GIOCO, 'dati', nome)
    scrivi_png(f, W, H, out)
    print(nome, W, 'x', H, os.path.getsize(f), 'byte')


def strato(tempo, k, W, H, quante, larg, alto, velo, sfocatura, seme, torre=False):
    rnd = random.Random(seme)
    masse = []
    for i in range(quante):
        lg = larg * (0.6 + rnd.random() * 0.8)
        cx = (i + 0.2 + rnd.random() * 0.6) / quante * W
        cx = min(W - lg * 0.8, max(lg * 0.8, cx))                      # mai a cavallo del bordo: lo strato si ripete pulito
        base = H - 4 - rnd.random() * (H * 0.22)
        masse += masse_nuvola(cx, base, lg, min(H - 8, alto * (0.6 + rnd.random() * 0.6)), rnd, torre)
    salva(illumina(campo_da_masse(masse, W, H, seme), W, H, tempo, velo), W, H, f'nuvole-{tempo}-{k}.png', sfocatura)


def coperta(W, H, seme):
    """il cielo basso del temporale: uno strato continuo, gonfio sotto, coi rigonfiamenti illuminati dall'alto"""
    campo = [[-1.0] * W for _ in range(H)]
    for x in range(W):
        fondo = H * 0.62 + (fbm(x * 0.012, 0, seme) - 0.5) * 34 + (fbm(x * 0.06, 3, seme) - 0.5) * 10
        for y in range(H):
            if y > fondo + 2:
                continue
            campo[y][x] = 0.4 + (fondo - y) / H + (fbm(x * 0.05, y * 0.07, seme + 1) - 0.5) * 0.7
    salva(illumina(campo, W, H, 'pioggia', None, base_scura=10), W, H, 'nuvole-pioggia-0.png', 0.4)


def main():
    strato('sereno', 0, 960, 50, 8, 34, 18, 0.5, 0.6, 3)
    strato('sereno', 1, 960, 64, 6, 56, 26, 0.22, 0.45, 4)
    strato('sereno', 2, 1080, 76, 4, 84, 34, None, 0.3, 5)
    strato('nuvoloso', 0, 960, 60, 7, 50, 26, 0.45, 0.6, 7)
    strato('nuvoloso', 1, 1080, 150, 3, 100, 135, 0.15, 0.45, 8, torre=True)
    strato('nuvoloso', 2, 1080, 80, 4, 90, 34, None, 0.3, 9)
    coperta(960, 96, 11)
    strato('pioggia', 1, 1080, 70, 6, 80, 26, None, 0.4, 12)


if __name__ == '__main__':
    main()
