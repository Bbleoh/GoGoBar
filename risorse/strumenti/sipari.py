# Uso: python3 risorse/strumenti/sipari.py  (serve numpy e Pillow)
# Il sipario (quello di sinistra; il destro è lo stesso specchiato in CSS) e la fila di poltroncine
# della pagina Video, in bassorilievo come i mattoni di Musica: una mappa d'altezza che esce dal muro,
# illuminata dall'alto a sinistra. Il muro intorno è piatto e ha esattamente il colore FONDO:
# lo stesso dello sfondo della pagina (--muro in video/index.html), così le immagini non hanno bordi.
# Il rilievo tende al rosso scuro, il muro resta quasi nero.
import os
import numpy as np
from PIL import Image
QUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(QUI, '..', '..', 'video')
L = np.array([-0.5, -0.55, 0.67]); L /= np.linalg.norm(L)
FONDO = np.array([20, 12, 10], float)      # il muro: #140c0a
ROSSO = np.array([66, 24, 19], float)      # il velluto in rilievo: appena rosso

def noise(shape, scale, seed):
    r = np.random.default_rng(seed); w = r.standard_normal(shape)
    fy = np.fft.fftfreq(shape[0])[:, None]; fx = np.fft.fftfreq(shape[1])[None, :]
    n = np.real(np.fft.ifft2(np.fft.fft2(w) * np.exp(-((fx**2 + fy**2) * scale**2))))
    return (n - n.mean()) / (n.std() + 1e-9)

def luce(h, rilievo, ripeti_x=False):
    """h = 0 è il muro, h > 0 esce. Ritorna RGB: dove h = 0 il colore è esattamente FONDO.
    ripeti_x: la piastrella si ripete in orizzontale (le poltroncine), altrimenti i bordi non si toccano."""
    hs = h * rilievo
    p = np.pad(hs, 1, mode='edge')
    if ripeti_x: p[:, 0], p[:, -1] = p[:, -2], p[:, 1]
    gx = (p[1:-1, 2:] - p[1:-1, :-2]) / 2
    gy = (p[2:, 1:-1] - p[:-2, 1:-1]) / 2
    n = np.dstack([-gx, -gy, np.ones_like(hs)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    lam = np.clip((n * L).sum(2), 0, 1)
    k = (0.25 + 1.25 * lam) * np.clip(0.45 + 0.55 * h, 0, 1)      # luce x occlusione
    k0 = (0.25 + 1.25 * L[2]) * 0.45                               # quanto vale sul muro piatto
    s = np.clip(h / 0.35, 0, 1); s = s * s * (3 - 2 * s)           # dal muro al velluto
    col = (FONDO / k0)[None, None, :] * (1 - s[..., None]) + ROSSO[None, None, :] * s[..., None]
    return Image.fromarray(np.clip(col * k[..., None], 0, 255).astype(np.uint8), 'RGB')

def liscio(v):
    v = np.clip(v, 0, 1); return v * v * (3 - 2 * v)

# ── SIPARIO (sinistro) ──
W, H = 560, 1500
y, x = np.mgrid[0:H, 0:W].astype(float)
t = y / H
tie = 0.66                                   # altezza del fermatenda
# bordo interno del telo: dritto in alto, stretto al fermatenda, si riapre in basso
e = np.where(t < tie, W * (0.9 - 0.52 * np.sin(np.clip(t / tie, 0, 1) * np.pi / 2) ** 1.6),
             W * (0.38 + 0.2 * np.clip((t - tie) / (1 - tie), 0, 1) ** 0.7))
u = np.clip(x / e, 0, 1.2)
nf = 9
pieghe = 0.5 + 0.5 * np.cos(2 * np.pi * nf * u ** 1.08 + noise((H, W), 60, 1) * 0.5)
h = 0.3 + 0.6 * pieghe ** 0.8
h += 0.25 * np.exp(-((t - tie) / 0.025) ** 2)                  # rigonfiamento al fermatenda
corda = (np.abs(t - tie) < 0.012)
h = np.where(corda, 0.95 + 0.05 * np.cos(x / 5), h)
h *= liscio((e - x) / 30)                                       # scende nel muro dolcemente
# mantovana in alto: festoni
mt = 150
fest = mt + 26 * np.abs(np.sin(np.pi * x / (W / 3)))
hm = 0.7 + 0.3 * np.cos(2 * np.pi * y / 38) * (y > 30)
hm = np.where(y < 30, 1.0, hm) * liscio((fest - y) / 14)
h = np.maximum(h, hm)
frangia = (y >= fest) & (y < fest + 18) & (np.sin(x * 1.3) > 0)
h = np.where(frangia, np.maximum(h, 0.5), h)
h += noise((H, W), 6, 4) * 0.006 * (h > 0.02)
h = np.clip(h, 0, 1.2)
luce(h, 26).save(os.path.join(OUT, 'sipario.webp'), quality=90, method=6)

# ── POLTRONCINE: due file (quella dietro più bassa e sfalsata di mezzo posto), si ripete in orizzontale ──
W, H = 240, 300
y, x = np.mgrid[0:H, 0:W].astype(float)
def poltrona(px, py, alto):
    """px, py: coordinate rispetto al centro del posto; alto: quanto esce dal muro"""
    def tondo(x0, y0, x1, y1, r):
        cx = np.clip(px, x0 + r, x1 - r); cy = np.clip(py, y0 + r, y1 - r)
        return r - np.hypot(px - cx, py - cy)
    sd = tondo(-94, 0, 94, 400, 60)                              # schienale (esce dal basso)
    hb = liscio(sd / 30)
    cuc = np.minimum(np.abs(px + 30), np.abs(px - 30))           # cuciture del cuscino
    hb = hb - 0.18 * np.exp(-(cuc / 3) ** 2) * (py > 24) * (sd > 0)
    hb = hb + 0.12 * np.exp(-((py - 18) / 12) ** 2) * (sd > 0)
    br = np.maximum(tondo(-118, 104, -88, 400, 14), tondo(88, 104, 118, 400, 14))
    return np.maximum(np.clip(hb, 0, None), liscio(br / 10) * 0.75) * alto
# fila davanti: posto al centro della piastrella, schienale a y = 76
davanti = poltrona(x - W / 2, y - 76, 1.0)
# fila dietro: sfalsata di mezzo posto (centrata sul bordo, così la piastrella si ripete), più in alto e più bassa
xd = (x % W) - np.where(x < W / 2, 0, W)
dietro = poltrona(xd, y - 6, 0.55)
h = np.maximum(davanti, dietro)
h += noise((H, W), 5, 5) * 0.006 * (h > 0.02)
luce(h, 26, ripeti_x=True).save(os.path.join(OUT, 'poltrona.webp'), quality=90, method=6)
print('ok')
