# Uso: python3 risorse/strumenti/mattoni.py  (serve numpy e Pillow) -> riscrive musica/mattoni.webp
# Muro di mattoni in bassorilievo, piastrella che si ripete senza cuciture.
# Genera una mappa d'altezza (mattoni smussati, malta incassata, sbeccature, grana),
# la illumina dall'alto a sinistra e la colora nella palette scura di GoGoBar.
import numpy as np
from PIL import Image
rng = np.random.default_rng(7)
W, H = 768, 768           # piastrella
BW, BH, M = 192, 64, 11    # mattone e malta (px) -> 4 mattoni x 12 file
def noise(scale, seed):
    r = np.random.default_rng(seed)
    w = r.standard_normal((H, W))
    fy = np.fft.fftfreq(H)[:, None]; fx = np.fft.fftfreq(W)[None, :]
    f = np.sqrt(fx**2 + fy**2)
    k = np.exp(-(f * scale) ** 2)
    n = np.real(np.fft.ifft2(np.fft.fft2(w) * k))
    return (n - n.mean()) / (n.std() + 1e-9)
y, x = np.mgrid[0:H, 0:W].astype(float)
row = (y // BH).astype(int)
xs = (x + (row % 2) * BW / 2) % W
col = (xs // BW).astype(int)
lx = xs - col * BW; ly = y - row * BH
# distanza dal bordo del mattone (dentro la malta = negativa)
d = np.minimum(np.minimum(lx - M / 2, BW - M / 2 - lx), np.minimum(ly - M / 2, BH - M / 2 - ly))
# deformazione dei bordi: i mattoni non sono perfetti
d = d + noise(18, 1) * 2.2 + noise(4, 2) * .8
nb = (W // BW) * (H // BH)
bid = (row * 97 + col * 13) % 1000
rh = np.random.default_rng(3).random(1000)
rt = np.random.default_rng(4).standard_normal((1000, 2))
bevel = 10.0
h = np.clip(d / bevel, 0, 1)
h = h * h * (3 - 2 * h)                      # smussatura
h = h * (0.9 + 0.2 * rh[bid])                # ogni mattone un po' più in fuori o in dentro
h += h * (rt[bid, 0] * (lx / BW - .5) + rt[bid, 1] * (ly / BH - .5)) * .08   # leggermente storti
h += (noise(2.5, 5) * .012 + noise(12, 6) * .026) * (h > 0.05)                   # grana e ondulazioni
# sbeccature: buchi vicino ai bordi
pits = noise(2.2, 8)
h -= np.clip(pits - 2.2, 0, None) * .25 * (h > 0.2)
chips = noise(9, 9)
h -= np.clip(chips - 1.6, 0, None) * .35 * (d < 14) * (d > 0)
# malta: ruvida e incassata
mortar = (d <= 0)
h = np.where(mortar, -0.15 + noise(2, 10) * .03, h)
# luce
hs = h * 42.0
gx = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) / 2
gy = (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) / 2
n = np.dstack([-gx, -gy, np.ones_like(hs)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
L = np.array([-0.45, -0.6, 0.66]); L /= np.linalg.norm(L)
lam = np.clip((n * L).sum(2), 0, 1)
# occlusione: la malta e gli angoli sono più scuri
ao = np.clip(0.55 + 0.45 * (h + .15) / 1.15, 0, 1)
# colore: mattoni bruno-dorati scuri, ognuno un po' diverso; malta quasi nera
tint = np.random.default_rng(11).random((1000, 3))
base = np.array([40, 30, 19], float)
bc = base[None, None, :] * (0.85 + 0.3 * tint[bid][..., :1]) + (tint[bid][..., :1] - .5) * np.array([7, 4, 1])
bc = bc * (1 + noise(6, 12)[..., None] * .06)
mc = np.array([17, 14, 10], float)
col_ = np.where(mortar[..., None], mc, bc)
img = col_ * (0.22 + 1.35 * lam[..., None]) * ao[..., None]
img = np.clip(img, 0, 255).astype(np.uint8)
im = Image.fromarray(img, 'RGB')
import os
QUI = os.path.dirname(os.path.abspath(__file__))
im.save(os.path.join(QUI, '..', '..', 'musica', 'mattoni.webp'), quality=82, method=6)
# prova: 2x2 per vedere le cuciture
t = Image.new('RGB', (W * 2, H * 2))
for i in range(2):
    for j in range(2): t.paste(im, (i * W, j * H))
t.save('mattoni-prova.png')   # 2x2: per controllare che non si vedano le cuciture
print('ok')
