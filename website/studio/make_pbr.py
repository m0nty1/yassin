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
# the floor: honed cream limestone, 2.4 m square = 4 long slabs across, staggered, as before
col, h, J, pit, fine = stone(n, 2, 4, .125, (233, 223, 203), 11, 2.2, 2.9)
save(col, 'floor-c.webp'); save(normal_map(h, 7), 'floor-n.webp', 90)
rough = .5 + .08 * fine + .25 * (1 - J) + .2 * pit
save(np.stack([rough] * 3, -1), 'floor-r.webp', 80)
# the walls: big dressed stone blocks, 2 courses per tile, hairline joints; height in red, roughness in green
col, h, J, pit, fine = stone(n, 2, 1, .5, (247, 242, 233), 23, 1.6, 3.0)
save(col, 'wall-c.webp')
save(np.stack([h, .82 + .08 * fine + .1 * pit, np.zeros_like(h)], -1), 'wall-hr.webp', 90)
print('ok')
