"""Le Ande vere viste da Ayurá: calcola il profilo dei monti a 360° da dati di quota reali.

Per ogni direzione (un quarto di grado alla volta) cammina sul terreno fino a ~40 km e per
4 fasce di distanza tiene l'angolo più alto sopra l'orizzonte: sono le creste che si vedono,
dalla collina vicina alle Ande lontane. Il gioco le disegna come strati di parallasse.

Quote: AWS Terrain Tiles (formato Terrarium, open data), zoom 12 e 11. Se i tile non sono in
riferimenti/vito-a-roma/andes/terrarium/ li scarica da
https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png
Solo Python standard (niente librerie da installare).

uso: python3 -I strumenti/panorama.py      (scrive dati/ande.js)
"""
import json, math, os, struct, urllib.request, zlib

QUI = os.path.dirname(os.path.abspath(__file__))
GIOCO = os.path.dirname(QUI)
TILE = os.path.join(GIOCO, '..', '..', 'riferimenti', 'vito-a-roma', 'andes', 'terrarium')
USCITA = os.path.join(GIOCO, 'dati', 'ande.js')

PUNTO = (6.18615, -75.58606)          # stazione Ayurá (centro dell'impronta OSM)
OCCHIO = 12                           # metri sopra il terreno (dalla passerella della stazione)
COLONNE = 1440                        # 0,25° per colonna: 360° che si ripetono senza cuciture
FASCE = [(300, 2500), (2500, 6000), (6000, 12000), (12000, 40000)]
R_TERRA = 6371000


def leggi_png(dati):
    """PNG RGB 8 bit non interlacciato → lista di righe di byte."""
    assert dati[:8] == b'\x89PNG\r\n\x1a\n'
    p, idat, w = 8, b'', 0
    while p < len(dati):
        n, tipo = struct.unpack('>I4s', dati[p:p + 8])
        corpo = dati[p + 8:p + 8 + n]
        if tipo == b'IHDR':
            w, h, bd, ct = struct.unpack('>IIBB', corpo[:10])
            assert bd == 8 and ct == 2, 'serve un PNG RGB a 8 bit'
        elif tipo == b'IDAT':
            idat += corpo
        p += 12 + n
    raw, bpp, stride = zlib.decompress(idat), 3, w * 3
    righe, prima = [], bytearray(stride)
    for y in range(len(raw) // (stride + 1)):
        f, r = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for i in range(stride):
            a = r[i - bpp] if i >= bpp else 0
            b, c = prima[i], prima[i - bpp] if i >= bpp else 0
            if f == 1: r[i] = (r[i] + a) & 255
            elif f == 2: r[i] = (r[i] + b) & 255
            elif f == 3: r[i] = (r[i] + (a + b) // 2) & 255
            elif f == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                r[i] = (r[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        righe.append(r); prima = r
    return righe


class Quote:
    def __init__(self):
        self.tile = {}

    def carica(self, z, x, y):
        k = (z, x, y)
        if k in self.tile:
            return self.tile[k]
        f = os.path.join(TILE, f'z{z}_{x}_{y}.png')
        if os.path.exists(f):
            dati = open(f, 'rb').read()
        else:
            try:
                req = urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
                                             headers={'User-Agent': 'GoGoBar-panorama/1.0'})
                dati = urllib.request.urlopen(req, timeout=30).read()
                os.makedirs(TILE, exist_ok=True); open(f, 'wb').write(dati)
            except Exception:
                self.tile[k] = None; return None
        righe = leggi_png(dati)
        self.tile[k] = [[(r[i] * 256 + r[i + 1] + r[i + 2] / 256) - 32768 for i in range(0, 768, 3)] for r in righe]
        return self.tile[k]

    def quota(self, lat, lon):
        for z in (12, 11):
            n = 2 ** z * 256
            gx = (lon + 180) / 360 * n
            s = math.sin(math.radians(lat))
            gy = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n
            t = self.carica(z, int(gx // 256), int(gy // 256))
            if t is None:
                continue
            px, py = gx % 256, gy % 256
            x0, y0 = min(254, int(px)), min(254, int(py))
            fx, fy = px - x0, py - y0
            return (t[y0][x0] * (1 - fx) * (1 - fy) + t[y0][x0 + 1] * fx * (1 - fy) +
                    t[y0 + 1][x0] * (1 - fx) * fy + t[y0 + 1][x0 + 1] * fx * fy)
        return None


def main():
    q = Quote()
    lat0, lon0 = PUNTO
    occhio = q.quota(lat0, lon0) + OCCHIO
    fasce = [[None] * COLONNE for _ in FASCE]
    for c in range(COLONNE):
        az = math.radians(c * 360 / COLONNE)
        d = FASCE[0][0]
        while d < FASCE[-1][1]:
            lat = lat0 + d * math.cos(az) / 111320
            lon = lon0 + d * math.sin(az) / (111320 * math.cos(math.radians(lat0)))
            h = q.quota(lat, lon)
            if h is None:
                break
            ang = math.degrees(math.atan2(h - occhio - d * d / (2 * R_TERRA) * 0.87, d))
            for i, (a, b) in enumerate(FASCE):
                if a <= d < b and (fasce[i][c] is None or ang > fasce[i][c]):
                    fasce[i][c] = ang
            d += 30 if d < 3000 else 60 if d < 10000 else 120
    # dove una fascia non ha dati (fuori dai tile) prende la vicina
    for f in fasce:
        for c in range(COLONNE):
            if f[c] is None:
                f[c] = f[c - 1] if f[c - 1] is not None else 0
    os.makedirs(os.path.dirname(USCITA), exist_ok=True)
    dati = {'punto': PUNTO, 'quotaOcchio': round(occhio), 'gradiPerColonna': 360 / COLONNE,
            'fasce': [[a, b] for a, b in FASCE],
            'angoli': [[round(v, 2) for v in f] for f in fasce]}
    with open(USCITA, 'w') as fh:
        fh.write('/* Generato da strumenti/panorama.py: le creste delle Ande viste da Ayurá, a 360°.\n'
                 '   angoli[fascia][colonna] = gradi sopra l\'orizzonte (colonna 0 = nord, in senso orario). */\n')
        fh.write('export default ' + json.dumps(dati, separators=(',', ':')) + ';\n')
    mx = [max(f) for f in fasce]
    print('quota occhio', round(occhio), 'm; angolo massimo per fascia:', [round(m, 1) for m in mx])
    print('scritto', USCITA, os.path.getsize(USCITA), 'byte')


if __name__ == '__main__':
    main()
