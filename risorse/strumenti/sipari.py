# Uso: python3 risorse/strumenti/sipari.py  (serve numpy e Pillow)
# Disegna in bassorilievo il sipario (quello di sinistra; il destro è lo stesso specchiato in CSS)
# e la fila di poltroncine della pagina Video: mappa d'altezza -> luce dall'alto a sinistra ->
# rosso scuro nella palette di GoGoBar, con un'ombra morbida sullo sfondo. Escono PNG trasparenti in video/.
import os
import numpy as np
from PIL import Image, ImageFilter
QUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(QUI, '..', '..', 'video')
L = np.array([-0.5, -0.55, 0.67]); L /= np.linalg.norm(L)

def noise(shape, scale, seed):
    r = np.random.default_rng(seed); w = r.standard_normal(shape)
    fy = np.fft.fftfreq(shape[0])[:, None]; fx = np.fft.fftfreq(shape[1])[None, :]
    n = np.real(np.fft.ifft2(np.fft.fft2(w) * np.exp(-((fx**2 + fy**2) * scale**2))))
    return (n - n.mean()) / (n.std() + 1e-9)

def illumina(h, dentro, colore, rilievo, ombra=18, buio=0.55):
    hs = h * rilievo
    gx = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) / 2
    gy = (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) / 2
    n = np.dstack([-gx, -gy, np.ones_like(hs)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    lam = np.clip((n * L).sum(2), 0, 1)
    ao = np.clip(0.45 + 0.55 * h, 0, 1)
    rgb = np.array(colore, float)[None, None, :] * (0.25 + 1.25 * lam[..., None]) * ao[..., None]
    rgb = np.clip(rgb, 0, 255)
    # ombra portata sullo sfondo (in basso a destra)
    m = Image.fromarray((dentro * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(ombra))
    sh = np.roll(np.roll(np.asarray(m, float) / 255, ombra // 2, 0), ombra // 2, 1)
    a = np.maximum(dentro, sh * buio)
    rgb = np.where(dentro[..., None] > 0, rgb, 0)
    return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), 'RGBA')

# ── SIPARIO (sinistro) ──
W, H = 560, 1500
y, x = np.mgrid[0:H, 0:W].astype(float)
t = y / H
tie = 0.66                                   # altezza del fermatenda
# bordo interno del telo: dritto in alto, stretto al fermatenda, si riapre in basso
e = np.where(t < tie, W * (0.98 - 0.58 * np.sin(np.clip(t / tie, 0, 1) * np.pi / 2) ** 1.6),
             W * (0.40 + 0.22 * np.clip((t - tie) / (1 - tie), 0, 1) ** 0.7))
u = np.clip(x / e, 0, 1.2)
dentro = (x <= e).astype(float)
nf = 9
pieghe = 0.5 + 0.5 * np.cos(2 * np.pi * nf * u ** 1.08 + noise((H, W), 60, 1) * 0.5)
pieghe = pieghe ** 0.8
h = 0.25 + 0.65 * pieghe
# al fermatenda le pieghe si stringono: un rigonfiamento
h += 0.25 * np.exp(-((t - tie) / 0.025) ** 2) * dentro
# fascia del fermatenda (corda)
corda = (np.abs(t - tie) < 0.012) & (x < e)
h = np.where(corda, 0.95 + 0.05 * np.cos(x / 5), h)
# bordo interno smussato
d_bordo = np.clip((e - x) / 22, 0, 1)
h *= 0.4 + 0.6 * d_bordo
# mantovana in alto: festoni
mt = 150
fest = mt + 26 * np.abs(np.sin(np.pi * x / (W / 3)))
in_mant = y < fest
hm = 0.7 + 0.3 * np.cos(2 * np.pi * y / 38) * (y > 30) + 0.02 * noise((H, W), 10, 3)
hm = np.where(y < 30, 1.0, hm)
h = np.where(in_mant, hm, h)
dentro = np.where(in_mant, 1.0, dentro)
# frange sotto i festoni
frangia = (y >= fest) & (y < fest + 18) & (np.sin(x * 1.3) > 0)
h = np.where(frangia, 0.6, h); dentro = np.where(frangia, 1.0, dentro)
h += noise((H, W), 6, 4) * 0.006
h = np.clip(h, 0, 1.2) * dentro
img = illumina(h, dentro, (84, 22, 17), 30, ombra=22, buio=.6)
img.save(os.path.join(OUT, 'sipario.webp'), quality=82, method=6)

# ── POLTRONCINE (una, si ripete in orizzontale) ──
W, H = 240, 230
y, x = np.mgrid[0:H, 0:W].astype(float)
def tondo(x0, y0, x1, y1, r):
    cx = np.clip(x, x0 + r, x1 - r); cy = np.clip(y, y0 + r, y1 - r)
    return r - np.hypot(x - cx, y - cy)        # >0 dentro
sd = tondo(26, 16, 214, 260, 60)               # schienale (esce dal basso)
dentro = (sd > 0).astype(float)
hb = np.clip(sd / 30, 0, 1); hb = hb * hb * (3 - 2 * hb)
# cuciture verticali del cuscino
cuc = np.minimum(np.abs(x - 90), np.abs(x - 150))
hb -= 0.18 * np.exp(-(cuc / 3) ** 2) * (y > 40)
# bordo superiore imbottito
hb += 0.12 * np.exp(-((y - 34) / 12) ** 2)
# braccioli ai lati
br = np.maximum(tondo(2, 120, 32, 260, 14), tondo(208, 120, 238, 260, 14))
hbr = np.clip(br / 10, 0, 1) * 0.75
h = np.where(sd > 0, hb, 0); h = np.maximum(h, hbr)
dentro = np.maximum(dentro, (br > 0).astype(float))
h += noise((H, W), 5, 5) * 0.006
img = illumina(h * dentro, dentro, (86, 22, 17), 30, ombra=10, buio=.7)
img.save(os.path.join(OUT, 'poltrona.webp'), quality=84, method=6)
print('ok')
