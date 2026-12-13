"""Stone for the museum, drawn as real surfaces: colour, height (for depth under light) and roughness.
Run: python3 studio/make_pbr.py  ->  img/museum/pbr/*.webp   (numpy + Pillow only; everything tiles)"""
import numpy as np
from PIL import Image
OUT = 'img/museum/pbr/'
rng = np.random.default_rng(7)

def noise(n, beta, seed):
    """tileable fractal noise by spectral synthesis; larger beta = smoother"""
    r = np.random.default_rng(seed)
    f = np.fft.fftfreq(n)[:, None] ** 2 + np.fft.fftfreq(n)[None, :] ** 2
    f[0, 0] = 1
    a = (r.normal(size=(n, n)) + 1j * r.normal(size=(n, n))) / f ** (beta / 2)
    a[0, 0] = 0
    x = np.real(np.fft.ifft2(a))
    return (x - x.mean()) / x.std()

def blur(x, s):
    n = x.shape[0]; f = np.fft.fftfreq(n)
    g = np.exp(-(f[:, None] ** 2 + f[None, :] ** 2) * (2 * np.pi * s) ** 2 / 2)
    return np.real(np.fft.ifft2(np.fft.fft2(x) * g))

def joints(n, rows, cols, stagger, width):
    """1 inside a block, falling to 0 in a soft groove along every joint; also an id per block"""
    y, x = np.mgrid[0:n, 0:n] / n
    r = np.floor(y * rows); xs = (x + (r % 2) * stagger) % 1
    c = np.floor(xs * cols)
    dy = np.minimum((y * rows) % 1, 1 - (y * rows) % 1) / rows
    dx = np.minimum((xs * cols) % 1, 1 - (xs * cols) % 1) / cols
    d = np.minimum(dx, dy) * n
    g = np.clip(d / width, 0, 1); g = g * g * (3 - 2 * g)
    return g, (r * 31 + c * 7) % 97

def normal_map(h, strength):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1)
    return np.stack([(-gx * nz + 1) / 2, (gy * nz + 1) / 2, (nz + 1) / 2], -1)

def save(a, name, q=86):
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(OUT + name, 'WEBP', quality=q, method=6)

def stone(n, rows, cols, stagger, base, seed, jw, pores):
    J, ids = joints(n, rows, cols, stagger, jw)
    tone = np.vectorize(lambda i: np.random.default_rng(int(i) + seed).normal())(ids)    # each block cut from a slightly different bed
    big, mid, fine = noise(n, 3.2, seed), noise(n, 2.2, seed + 1), noise(n, 1.1, seed + 2)
    veins = np.abs(noise(n, 2.6, seed + 3)); veins = blur(np.clip(1 - veins * 16, 0, 1) ** 2, .7)   # faint, hair-thin bedding lines
    g = noise(n, .2, seed + 4); pit = blur((g > pores).astype(float), .9); grain = blur((g < -2.1).astype(float) - .6 * (np.abs(g - .4) < .03), .5)   # small pores and shell grains in the stone
    shade = 1 + .012 * tone + .014 * big + .012 * mid + .014 * fine - .035 * veins - .3 * pit - .07 * grain
    col = np.array(base)[None, None, :] / 255 * shade[..., None]
    col = col * (.82 + .18 * J[..., None])                                               # the joint is a little darker
    h = .55 * J + .5 + .06 * big + .03 * mid + .018 * fine - .35 * pit - .01 * veins
    return col, (h - h.min()) / (h.max() - h.min()), J, pit, fine

n = 1024
# the floor (Ayman, 13 Dec: dark): honed charcoal stone, 2.4 m square = 4 long slabs across, staggered; hairline joints, no veins
J, ids = joints(n, 2, 4, .125, 1.2)
tone = np.vectorize(lambda i: np.random.default_rng(int(i) + 11).normal())(ids)
big, mid, fine = noise(n, 3.2, 11), noise(n, 2.2, 12), noise(n, 1.1, 13)
shade = 1 + .02 * tone + .012 * big + .008 * mid + .012 * fine
col = np.array((62, 58, 54))[None, None, :] / 255 * shade[..., None] * (.7 + .3 * J[..., None])
save(col, 'floor-c.webp')
h = .5 * J + .5 + .03 * big + .01 * fine
save(normal_map((h - h.min()) / (h.max() - h.min()), 4), 'floor-n.webp', 90)
rough = .38 + .02 * fine + .3 * (1 - J)
save(np.stack([rough] * 3, -1), 'floor-r.webp', 80)
# the walls (Ayman, 13 Dec: no joints or veins): smooth warm plaster, only the faintest trowel cloud; height in red, roughness in green
big, mid, fine = noise(n, 3.4, 23), noise(n, 2.4, 24), noise(n, 1.0, 25)
col = np.array((247, 242, 233))[None, None, :] / 255 * (1 + .008 * big + .005 * mid)[..., None]
save(col, 'wall-c.webp')
h = .5 + .12 * big + .06 * mid + .02 * fine
save(np.stack([(h - h.min()) / (h.max() - h.min()), .86 + .04 * fine, np.zeros_like(h)], -1), 'wall-hr.webp', 90)
print('ok')
