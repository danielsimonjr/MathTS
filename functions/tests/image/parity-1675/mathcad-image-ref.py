#!/usr/bin/env python3
"""Reference values of the Mathcad image functions (#1674 rows 56, 63-65, 68-70, 80-84, 89; #1675
rows 1, 3, 6, 8-12, 14, 18-20, 22, 24, 25).

Mathcad is not available for execution. The values come from engines that implement the same
operation: scipy.ndimage (morphology, labels, distances), scikit-image (Hu moments, the skeleton
of Lee) and PyWavelets (`dwt2`, mode "periodization"). Where no engine has the function, the
definition in the PTC help or in the cited paper is written directly with numpy. (The "zhang"
method of scikit-image removes more patterns than the paper of Zhang and Suen.)

Run: python3 functions/tests/image/parity-1675/mathcad-image-ref.py
"""
import sys
from pathlib import Path

import numpy as np
import pywt
import scipy
import skimage
from scipy import ndimage as ndi
from skimage import measure
from skimage.morphology import skeletonize

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "parity-1674"))
from refcases import UNDEFINED, Cases, Flag  # noqa: E402

rng = np.random.default_rng(1675)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__,
           "scikit-image": skimage.__version__, "PyWavelets": pywt.__version__})
grey = rng.integers(0, 256, (7, 9)).astype(float)
G = c.input("grey", grey)
u = UNDEFINED

# --- Binary and greyscale morphology ----------------------------------------------------------
elements = {"square": np.ones((3, 3), int), "lopsided": np.array([[1, 1, 0, 1], [0, 1, 1, 0]]),
            "row": np.array([[1, 1, 1]])}
low = ndi.uniform_filter(grey, 3)
L = c.input("smooth", low)
bw = low > 120


def erode(a, s, at):
    """Pixels outside the image do not take part: they count as foreground."""
    shift = [p - n // 2 for p, n in zip(at, s.shape)]
    return ndi.binary_erosion(a, s, border_value=1, origin=shift)


def dilate(a, s, at):
    shift = [p - n // 2 for p, n in zip(at, s.shape)]
    return ndi.binary_dilation(a, s, origin=shift)


for name, s in elements.items():
    for at in ([(n - 1) // 2 for n in s.shape], [0, s.shape[1] - 1]):
        o = {"threshold": 120, "originRow": at[0], "originCol": at[1]}
        c.add("imageErode", f"{name} {at}", [L, s, o], erode(bw, s, at))
        c.add("imageDilate", f"{name} {at}", [L, s, o], dilate(bw, s, at))
        c.add("imageOpen", f"{name} {at}", [L, s, o], dilate(erode(bw, s, at), s, at))
        c.add("imageClose", f"{name} {at}", [L, s, {**o, "foregroundValue": 255}],
              255 * erode(dilate(bw, s, at), s, at))
        h = rng.integers(-9, 30, s.shape).astype(float)
        shift = [p - n // 2 for p, n in zip(at, s.shape)]
        whole = np.ones(s.shape, bool)
        # scipy reflects the element about its origin; -1e9 and 1e9 outside never win.
        up = lambda a: ndi.grey_dilation(a, footprint=whole, structure=h, mode="constant",
                                         cval=-1e9, origin=shift)
        down = lambda a: ndi.grey_erosion(a, footprint=whole, structure=h, mode="constant",
                                          cval=1e9, origin=shift)
        o = {"originRow": at[0], "originCol": at[1]}
        c.add("grayErode", f"{name} {at}", [G, h, o], down(grey))
        c.add("grayDilate", f"{name} {at}", [G, h, o], up(grey))
        c.add("grayOpen", f"{name} {at}", [G, h, o], up(down(grey)))
        c.add("grayClose", f"{name} {at}", [G, h, o], down(up(grey)))
c.add("imageErode", "default", [bw, elements["square"]], erode(bw, elements["square"], [1, 1]))

blob = ndi.zoom(rng.random((5, 6)) < 0.6, 3, order=0) | (rng.random((15, 18)) < 0.15)
B = c.input("blob", blob)
c.add("imageSkeleton", "lee", [B], skeletonize(blob, method="lee") > 0)


def zhang_suen(a):
    a = np.pad(a.astype(bool), 1)
    ring = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
    while True:
        before = a.copy()
        for second in (False, True):
            p = np.array([np.roll(a, (-r, -k), (0, 1)) for r, k in ring])
            n, _, e, _, s, _, w, _ = p
            sides = (~(n & e & w) & ~(n & s & w)) if second else (~(n & e & s) & ~(e & s & w))
            steps = (~p & np.roll(p, -1, 0)).sum(0)
            a = a & ~((p.sum(0) >= 2) & (p.sum(0) <= 6) & (steps == 1) & sides)
        if (a == before).all():
            return a[1:-1, 1:-1]


c.add("imageThin", "default", [B], zhang_suen(blob))
c.add("imageThin", "threshold", [255 * blob, 100], zhang_suen(blob))

# --- Labels, distances, moments ---------------------------------------------------------------
spots = rng.integers(0, 3, (8, 9))
P = c.input("spots", spots)
c.add("concomp", "default", [P], ndi.label(spots == 1, np.ones((3, 3)))[0])
c.add("concomp", "4", [P, 4], ndi.label(spots == 1)[0])
c.add("concomp", "4 of value 2", [P, 4, 2], ndi.label(spots == 2)[0])
c.add("distform", "default", [P], ndi.distance_transform_edt(spots != 1))
c.add("distform", "value 0", [P, 0], ndi.distance_transform_edt(spots != 0))


def hu(a):
    return measure.moments_hu(measure.moments_normalized(measure.moments_central(a)))


def swap_axes(h):
    """scikit-image orders the axes (row, column); with (x, y) the seventh one changes sign."""
    return [*h[:6], -h[6]]


c.add("momentInvariant", "grey", [G], swap_axes(hu(grey)), 1e-14)
wedge = np.triu(np.ones((6, 9))) * np.arange(1, 10)
c.add("momentInvariant", "wedge", [wedge], swap_axes(hu(wedge)), 1e-14)

ORDERS = [(0, 0), (1, 0), (0, 1), (2, 0), (1, 1), (0, 2), (3, 0), (2, 1), (1, 2), (0, 3)]
labels, count = ndi.label(blob)
rows = []
for k in range(1, count + 1):
    a = (labels == k).astype(float)
    y, x = np.nonzero(a)
    raw = measure.moments(a)  # raw[row power, column power]
    central = measure.moments_central(a)
    eta = measure.moments_normalized(central)
    eta[0, 0], eta[0, 1], eta[1, 0] = 1, 0, 0
    central[0, 1], central[1, 0] = 0, 0
    cov = np.cov(np.stack([x, y]), bias=True) if len(x) > 1 else np.zeros((2, 2))
    values, vectors = np.linalg.eigh(cov)
    minor, major = values
    angle = 0.0
    if major - minor > 1e-12:
        vx, vy = vectors[:, 1]
        angle = np.arctan2(vy, vx)
        angle = angle - np.pi if angle > np.pi / 2 + 1e-9 else angle
        angle = angle + np.pi if angle <= -np.pi / 2 + 1e-9 else angle
    minor = 0.0 if abs(minor) < 1e-12 else minor
    ecc = np.sqrt(1 - minor / major) if major > 0 else 0.0
    rows.append([x.mean(), y.mean(), x.var(), y.var(), major, minor, len(x), len(x) / a.size,
                 angle, ecc, x.min(), x.max(), y.min(), y.max(),
                 *[raw[q, p] for p, q in ORDERS], *[central[q, p] for p, q in ORDERS],
                 *[eta[q, p] for p, q in ORDERS], *swap_axes(hu(a))])
c.add("shapeFeatures", "blobs", [labels], rows)


def reg_grow(a, w, h, n):
    """Merges the cheapest pair of adjacent regions, found by a full search at every step."""
    r, k = np.indices(a.shape)
    lab = (r // h) * (a.shape[1] // w) + k // w
    while len(np.unique(lab)) > n:
        borders = {}
        for p, q in ((lab[:, :-1], lab[:, 1:]), (lab[:-1], lab[1:])):
            for i, j in zip(p.ravel(), q.ravel()):
                if i != j:
                    key = (min(i, j), max(i, j))
                    borders[key] = borders.get(key, 0) + 1
        best = None
        for (i, j), length in sorted(borders.items()):
            x, y = a[lab == i], a[lab == j]
            cost = len(x) * len(y) / (len(x) + len(y)) * (x.mean() - y.mean()) ** 2 / length
            if best is None or cost < best[0]:
                best = (cost, i, j)
        lab[lab == best[2]] = best[1]
    _, first = np.unique(lab, return_index=True)
    out = np.zeros_like(lab)
    for number, at in enumerate(sorted(first), 1):
        out[lab == lab.ravel()[at]] = number
    return out


scene = np.kron(rng.integers(0, 5, (3, 4)) * 40, np.ones((6, 6))) + rng.integers(0, 25, (18, 24))
S = c.input("scene", scene)
for w, h, n in ((2, 2, 7), (3, 2, 4), (4, 6, 5), (6, 9, 1), (2, 3, 72)):
    c.add("regGrow", f"{w} {h} {n}", [S, w, h, n], reg_grow(scene, w, h, n))

# --- Pixel functions --------------------------------------------------------------------------
c.add("imageBinarize", "one threshold", [G, 100], grey > 100)
c.add("imageBinarize", "two thresholds", [G, 60, 180], (grey >= 60) & (grey <= 180))
c.add("imageBinarize", "values", [G, 60, 180, 200, 10],
      np.where((grey >= 60) & (grey <= 180), 200, 10))
groups = np.where(rng.random((6, 6)) < 0.4, 200, 20) + rng.integers(0, 15, (6, 6))
c.add("imageBinarize", "automatic", [groups], groups > 100)
c.add("imageThreshold", "below", [G, 90], np.maximum(grey, 90))
c.add("imageThreshold", "above", [G, -90], np.minimum(grey, 90))
c.add("imageThreshold", "replacement", [G, 90, {"replacement": 0}], np.where(grey < 90, 0, grey))
for lo, hi in ((0, 255), (-1, 1), (5, 2)):
    c.add("imageScale", f"{lo} {hi}", [G, lo, hi], np.interp(grey, [grey.min(), grey.max()],
                                                             [lo, hi]))
c.add("imageScale", "default", [G], np.interp(grey, [grey.min(), grey.max()], [0, 255]))
for by in ((2, 3), (-1, 4), (0, -5), (7, 0)):
    c.add("imageTranslate", str(by), [G, *by, 9], ndi.shift(grey, by, order=0, cval=9))
patch = rng.integers(0, 9, (3, 4))
put = grey.copy()
put[4:7, 5:9] = patch
c.add("putregion", "corner", [G, patch, 4, 5], put)
c.add("horzflip", "grey", [G], grey[:, ::-1])
c.add("vertflip", "grey", [G], grey[::-1])
rgb = rng.integers(0, 256, (4, 5, 3))
packed = np.concatenate([rgb[..., k] for k in range(3)], axis=1)
for name, a in (("rgb", rgb), ("packed", packed)):
    A = c.input(name, a)
    for k in (1, 2, 3):
        c.add("extractColorPlane", f"{name} {k}", [A, k], rgb[..., k - 1])
    c.add("rgbToGray", name, [A], rgb @ np.array([0.299, 0.587, 0.114]))
table = np.array([[20, 0, 10, 255], [100, 250, 0, 30], [101, 5, 6, 7], [230, 90, 255, 0]])
colours = np.stack([np.interp(grey, table[:, 0], table[:, k]) for k in (1, 2, 3)], -1)
c.add("grayToRgb", "colour image", [G, table], colours)
c.add("grayToRgb", "packed", [G, table, {"packed": Flag(True)}],
      np.concatenate([colours[..., k] for k in range(3)], axis=1))

# --- Wavelets ---------------------------------------------------------------------------------
# Burt-Adelson bank (Cohen, Daubechies and Feauveau 1992): analysis low-pass (-1 5 12 5 -1) / 20,
# synthesis low-pass (-3 -15 73 170 73 -15 -3) / 280, times sqrt(2).
five = np.array([-1, 5, 12, 5, -1]) / 20 * np.sqrt(2)
seven = np.array([-3, -15, 73, 170, 73, -15, -3]) / 280 * np.sqrt(2)


def circulant(taps, centre, n):
    out = np.zeros((n // 2, n))
    for i in range(n // 2):
        for k, v in enumerate(taps):
            out[i, (2 * i + centre + k - len(taps) // 2) % n] += v
    return out


def burt_adelson(n):
    alternate = np.array([-1, 1, -1, 1, -1, 1, -1])
    return np.vstack([circulant(five, 0, n), circulant(seven * alternate, 1, n)])


def synthesis(n):
    alternate = np.array([1, -1, 1, -1, 1])
    return np.vstack([circulant(seven, 0, n), circulant(five * alternate, 1, n)]).T


for n in (2, 4, 6, 8, 16):  # perfect reconstruction, also when the filters wrap
    np.testing.assert_allclose(synthesis(n) @ burt_adelson(n), np.eye(n), atol=1e-14)


def forward(a, levels, wavelet):
    out = a.astype(float).copy()
    h, w = out.shape
    for _ in range(levels):
        block = out[:h, :w]
        if wavelet is None:
            out[:h, :w] = burt_adelson(h) @ block @ burt_adelson(w).T
        else:
            ll, (lh, hl, hh) = pywt.dwt2(block, wavelet, mode="periodization")
            out[:h, :w] = np.block([[ll, hl], [lh, hh]])  # horizontal detail at the upper right
        h, w = h // 2, w // 2
    return out


def scaled(a, levels, lo, hi):
    out = a.copy()
    h, w = a.shape

    def one(r, k, h, w):
        q = a[r:r + h, k:k + w]
        span = q.max() - q.min()
        out[r:r + h, k:k + w] = lo + (q - q.min()) / span * (hi - lo) if span > 0 else lo

    for level in range(levels):
        h, w = h // 2, w // 2
        for r, k in ((0, w), (h, 0), (h, w)):
            one(r, k, h, w)
    one(0, 0, h, w)
    return out


image = rng.integers(0, 200, (8, 16)).astype(float)
W = c.input("waveImage", image)
for wavelet in (None, "haar", "db2", "db4", "sym3", "coif1"):
    for levels in (1, 2, 3) if wavelet in (None, "haar") else (2,):
        o = [W, levels] + ([] if wavelet is None else [{"wavelet": wavelet}])
        f = forward(image, levels, wavelet)
        # The published coefficients of the sym3 filter are orthogonal to 1e-12 only: the inverse
        # of two levels is wrong by 1.2e-11.
        c.add("wave2d", f"{wavelet} {levels}", o, f)
        c.add("iwave2d", f"{wavelet} {levels}", [f, *o[1:]], image,
              1e-10 if wavelet == "sym3" else 1e-11)
c.add("wavescale", "burt-adelson", [W, 2, 0, 255], scaled(forward(image, 2, None), 2, 0, 255),
      1e-11)
c.add("wavescale", "haar", [W, 1, -1, 1, {"wavelet": "haar"}],
      scaled(forward(image, 1, "haar"), 1, -1, 1), 1e-11)

c.write(Path(__file__).with_name("mathcad-image-ref.json"))
