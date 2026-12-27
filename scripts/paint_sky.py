"""Paint the two skies on the home page from layered noise. No photographs, no downloads.

Usage: python3 scripts/paint_sky.py   (needs numpy and Pillow; writes public/home/*.webp)
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "home"


def noise(rng, h, w, cells_y, cells_x):
    grid = rng.random((cells_y + 3, cells_x + 3))
    y, x = np.linspace(0, cells_y, h, endpoint=False), np.linspace(0, cells_x, w, endpoint=False)
    yi, xi = y.astype(int), x.astype(int)
    fy, fx = (y - yi)[:, None], (x - xi)[None, :]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b = grid[yi][:, xi], grid[yi][:, xi + 1]
    c, d = grid[yi + 1][:, xi], grid[yi + 1][:, xi + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def clouds(rng, h, w, base, octaves=6):
    total, amp, norm = np.zeros((h, w)), 1.0, 0.0
    for o in range(octaves):
        total += amp * noise(rng, h, w, base * 2**o, int(base * 1.7) * 2**o)
        norm += amp
        amp *= 0.52
    total /= norm
    return (total - total.min()) / (total.max() - total.min())


def bend(field, dx, dy, reach):
    h, w = field.shape
    yy, xx = np.mgrid[0:h, 0:w]
    return field[np.clip(yy + (dy - 0.5) * reach, 0, h - 1).astype(int), np.clip(xx + (dx - 0.5) * reach, 0, w - 1).astype(int)]


def step(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return (t * t * (3 - 2 * t))[..., None]


def paint(name, seed, size, deep, mid, glow, dots=False):
    w, h = size
    rng = np.random.default_rng(seed)
    warp_x, warp_y = clouds(rng, h, w, 2, 4), clouds(rng, h, w, 2, 4)
    body = bend(clouds(rng, h, w, 3), warp_x, warp_y, w * 0.22)
    wisps = bend(clouds(rng, h, w, 5), warp_y, warp_x, w * 0.16)
    white = np.array([255, 255, 255.0])
    img = np.ones((h, w, 3)) * np.array(mid, float)
    img = img * (1 - step(body, 0.5, 0.2)) + np.array(deep, float) * step(body, 0.5, 0.2)
    img = img * (1 - step(body, 0.42, 0.66)) + white * step(body, 0.42, 0.66)
    fall = np.linspace(0, 1, h)[:, None] * 0.35
    # warm light only where the cloud is already white: over blue it turns grey
    warm = step(wisps + fall, 0.5, 0.95) * step(body, 0.5, 0.68) * 0.8
    img = img * (1 - warm) + np.array(glow, float) * warm
    if dots:
        yy, xx = np.mgrid[0:h, 0:w]
        gap = 16
        ring = np.hypot(yy % gap - gap / 2, xx % gap - gap / 2)
        img += (np.clip(2.6 - ring, 0, 1) * np.clip((wisps - 0.45) * 3, 0, 1))[..., None] * 90
    img += rng.normal(0, 3.2, (h, w, 1))
    Image.fromarray(np.clip(img, 0, 255).astype("uint8")).save(OUT / name, quality=80, method=6)
    print(name, (OUT / name).stat().st_size)


OUT.mkdir(parents=True, exist_ok=True)
paint("sky.webp", 43, (1920, 1240), deep=(142, 215, 252), mid=(196, 235, 255), glow=(255, 226, 214))
paint("sky-close.webp", 1946, (1600, 560), deep=(74, 160, 236), mid=(160, 217, 252), glow=(255, 238, 220), dots=True)
