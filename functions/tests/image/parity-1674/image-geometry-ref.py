#!/usr/bin/env python3
"""Reference values of the MATLAB functions that GNU Octave lacks or computes in another way
(#1674 rows 8, 9, 12, 27, 38, 42, 43, 45, 47, 51, 54).

- bwskel: scikit-image `skeletonize(method="lee")`, the same algorithm (Lee, Kashyap and Chu).
- imtranslate, imrotate3: scipy.ndimage, with a rotation matrix from scipy.spatial.
- imresize, imresize3: the published rule of MATLAB written with dense weight matrices: the
  kernel is evaluated at the centres of the input samples, widened by 1/scale when the image
  shrinks, the weights are normalized, and samples outside are mirrored.
- strel("disk"): the periodic-line decomposition of Adams (1993) with scipy dilations.
- the others: the definition in the MATLAB documentation, written with numpy.

Run: python3 functions/tests/image/parity-1674/image-geometry-ref.py
"""
import math
from pathlib import Path

import numpy as np
import scipy
import skimage
from scipy import ndimage as ndi
from scipy.spatial.transform import Rotation
from skimage.morphology import skeletonize

from refcases import Cases, Flag

rng = np.random.default_rng(16744)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__,
           "scikit-image": skimage.__version__})
img = rng.integers(0, 50, (8, 11)).astype(float)
vol = rng.integers(0, 30, (5, 6, 4)).astype(float)
rgb = rng.integers(0, 50, (6, 5, 3)).astype(float)
I, V, C = c.input("img", img), c.input("vol", vol), c.input("rgb", rgb)


# --- imresize -------------------------------------------------------------------------------
def keys(x):
    x = np.abs(x)
    return np.where(x <= 1, 1.5 * x**3 - 2.5 * x**2 + 1,
                    np.where(x < 2, -0.5 * x**3 + 2.5 * x**2 - 4 * x + 2, 0))


def windowed(a):
    return lambda x: np.where(np.abs(x) < a, np.sinc(x) * np.sinc(x / a), 0)


KERNELS = {"box": lambda x: ((x >= -0.5) & (x < 0.5)).astype(float),
           "bilinear": lambda x: np.maximum(0, 1 - np.abs(x)), "bicubic": keys,
           "lanczos2": windowed(2), "lanczos3": windowed(3)}


def weights(n, m, scale, kernel, widen):
    """Matrix m x n; column sums over the mirrored copies of each sample."""
    copies = 40
    at = np.arange(-copies * n, (copies + 1) * n)
    h = scale if widen and scale < 1 else 1.0
    out = np.zeros((m, n))
    for i in range(m):
        centre = (i + 0.5) / scale - 0.5
        w = kernel(h * (centre - at))
        w = w / w.sum()
        k = np.mod(at, 2 * n)
        np.add.at(out[i], np.where(k < n, k, 2 * n - 1 - k), w)
    return out


def resize(a, size, method, widen=True):
    sides = a.shape[: len(size) if isinstance(size, tuple) else None]
    for d, n in enumerate(sides):
        scale = size[d] / n if isinstance(size, tuple) else size
        w = weights(n, math.ceil(n * scale), scale, KERNELS[method], widen)
        a = np.moveaxis(np.tensordot(w, a, (1, d)), 0, d)
    return a


for method in KERNELS:
    c.add("imresize", f"{method} 0.4", [I, 0.4, {"method": method}], resize(img, 0.4, method))
    c.add("imresize", f"{method} size", [I, [5, 17], {"method": method}],
          resize(img, (5, 17), method))
    c.add("imresize", f"{method} no antialiasing",
          [I, 0.6, {"method": method, "antialiasing": Flag(False)}],
          resize(img, 0.6, method, False))
    c.add("imresize3", method, [V, [3, 9, 5], {"method": method}], resize(vol, (3, 9, 5), method))
c.add("imresize", "default", [I, [3, 4]], resize(img, (3, 4), "bicubic"))
c.add("imresize", "colour", [C, [3, 7]], resize(rgb, (3, 7), "bicubic"))
c.add("imresize", "kept ratio", [I, ["NaN", 22]], resize(img, (16, 22), "bicubic"))
c.add("imresize3", "scale", [V, 0.5], resize(vol, 0.5, "bicubic"))

# --- impyramid: insert zeros, convolve with twice the generating kernel -----------------------
line = 2 * np.array([0.0625, 0.25, 0.375, 0.25, 0.0625])
for name, a, ref in (("grey", img, I), ("colour", rgb, C)):
    out = a
    for axis in (0, 1):
        n = out.shape[axis]
        width = [(1, 1) if d == axis else (0, 0) for d in range(out.ndim)]
        padded = np.pad(out, width, mode="edge")
        up = np.zeros([2 * (n + 2) if d == axis else s for d, s in enumerate(out.shape)])
        up[tuple(slice(None, None, 2) if d == axis else slice(None) for d in range(out.ndim))] = \
            padded
        full = ndi.convolve1d(up, line, axis, mode="constant")
        out = np.take(full, range(2, 2 + 2 * n - 1), axis)
    c.add("impyramid", f"expand {name}", [ref, "expand"], out)

# --- imcrop3, imtranslate ---------------------------------------------------------------------
c.add("imcrop3", "inside", [V, [1, 0, 2, 3, 2, 1]], vol[0:3, 1:5, 2:4])
c.add("imcrop3", "beyond", [V, [4, 3, 1, 9, 9, 9]], vol[3:, 4:, 1:])


def translate(a, by, order, cval, full):
    spatial = [by[1], by[0], *by[2:]]
    if full:
        a = np.pad(a, [(math.ceil(max(0, -s)), math.ceil(max(0, s))) for s in spatial]
                   + [(0, 0)] * (a.ndim - len(spatial)), constant_values=cval)
    return ndi.shift(a, spatial + [0] * (a.ndim - len(spatial)), order=order,
                     mode="grid-constant", cval=cval, prefilter=False)


for by in ([2, -1], [1.25, 0.6], [-0.3, 2.7], [20, 0]):
    for method, order in (("nearest", 0), ("linear", 1)):
        for view in ("same", "full"):
            if view == "full" and method == "nearest" and by[0] == 20:
                continue
            c.add("imtranslate", f"{by} {method} {view}",
                  [I, by, {"method": method, "fillValues": 7, "outputView": view}],
                  translate(img, by, order, 7, view == "full"))
c.add("imtranslate", "colour", [C, [0.5, 1.25]], translate(rgb, [0.5, 1.25], 1, 0, False))
c.add("imtranslate", "volume", [V, [0.5, 1.25, -0.75]], translate(vol, [0.5, 1.25, -0.75], 1, 0,
                                                                  False))
cubic = img
for axis, by in ((0, -0.6), (1, 1.3)):
    n = cubic.shape[axis]
    m = keys(np.arange(n)[:, None] - by - np.arange(n)[None, :])
    cubic = np.moveaxis(np.tensordot(m, cubic, (1, axis)), 0, axis)
c.add("imtranslate", "cubic", [I, [1.3, -0.6], {"method": "cubic"}], cubic)


# --- imrotate3: x along the columns, y down the rows, so a positive angle is negative there ---
def rotate3(a, angle, axis, order, crop, cval):
    w = np.array(axis, float) / np.linalg.norm(axis)
    m = Rotation.from_rotvec(-math.radians(angle) * w).as_matrix()  # in x, y, z
    m = m[np.ix_([1, 0, 2], [1, 0, 2])]  # in row, column, plane
    side = np.array(a.shape)
    out = side if crop else np.round(np.abs(m) @ (side - 1)).astype(int) + 1
    grid = np.indices(out).reshape(3, -1) - ((out - 1) / 2)[:, None]
    at = m.T @ grid + ((side - 1) / 2)[:, None]
    outside = ((at < -1e-9) | (at > (side - 1)[:, None] + 1e-9)).any(0)
    if order == 0:
        at = np.floor(at + 0.5)
    v = ndi.map_coordinates(a, at, order=order, mode="nearest", prefilter=False)
    return np.where(outside, cval, v).reshape(out)


for angle, axis in ((25, [0, 0, 1]), (-40, [1, 0, 0]), (70, [0, 1, 0]), (33, [1, 2, -1.5])):
    for method, order in (("nearest", 0), ("linear", 1)):
        for bbox in ("loose", "crop"):
            c.add("imrotate3", f"{angle} {axis} {method} {bbox}",
                  [V, angle, axis, {"method": method, "bbox": bbox, "fillValues": -1}],
                  rotate3(vol, angle, axis, order, bbox == "crop", -1), 1e-11)
c.add("imrotate3", "quarter turn", [V, 90, [0, 0, 5]], np.rot90(vol))

# --- bwskel, bwmorph3, branchpoints -----------------------------------------------------------
for i in range(8):
    shape = (int(rng.integers(5, 14)), int(rng.integers(5, 14)))
    a = rng.random(shape) < 0.8
    c.add("bwskel", f"2-D {i}", [a], skeletonize(a, method="lee") > 0)
for i in range(6):
    a = rng.random((6, 7, 6)) < 0.75
    c.add("bwskel", f"3-D {i}", [a], skeletonize(a, method="lee") > 0)
b3 = rng.random((5, 6, 5)) < 0.55
thin3 = rng.random((6, 6, 6)) < 0.1
cube, cross = np.ones((3, 3, 3), int), ndi.generate_binary_structure(3, 1).astype(int)
for name, a in (("dense", b3), ("thin", thin3)):
    n26 = ndi.convolve(a.astype(int), cube, mode="constant") - a
    n6 = ndi.convolve(a.astype(int), cross, mode="constant") - a
    for op, v in {"branchpoints": a & (n26 >= 3), "clean": a & (n26 > 0),
                  "endpoints": a & (n26 == 1), "fill": a | (n6 == 6),
                  "majority": n26 + a >= 14, "remove": a & (n6 < 6)}.items():
        c.add("bwmorph3", f"{name} {op}", [a, op], v)
b2 = rng.random((10, 12)) < 0.45
ring = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
around = np.array([np.roll(np.pad(b2, 1), (-dr, -dc), (0, 1))[1:-1, 1:-1] for dr, dc in ring])
c.add("bwmorph", "branchpoints", [b2, "branchpoints"],
      b2 & ((~around & np.roll(around, -1, 0)).sum(0) >= 3))


# --- Structuring elements ---------------------------------------------------------------------
def element(a, heights=None):
    return {"neighborhood": a} if heights is None else {"neighborhood": a, "height": heights}


def periodic(a, v, reach):
    s = np.zeros((2 * reach * abs(v[0]) + 1, 2 * reach * abs(v[1]) + 1), int)
    for i in range(-reach, reach + 1):
        s[reach * abs(v[0]) + i * v[0], reach * abs(v[1]) + i * v[1]] = 1
    return ndi.binary_dilation(a, s)


LINES = {4: [(1, 0), (1, 1), (0, 1), (-1, 1)],
         6: [(1, 0), (1, 2), (2, 1), (0, 1), (-1, 2), (-2, 1)],
         8: [(1, 0), (2, 1), (1, 1), (1, 2), (0, 1), (-1, 2), (-1, 1), (-2, 1)]}
for n, lines in LINES.items():
    for r in (3, 5, 9, 14):
        angle = math.pi / (2 * n)
        k = 2 * r / (1 / math.tan(angle) + 1 / math.sin(angle))
        a = np.zeros((6 * r + 1, 6 * r + 1), bool)
        a[3 * r, 3 * r] = True
        for v in lines:
            a = periodic(a, v, int(k / math.hypot(*v)))
        gap = r - (np.nonzero(a)[0].max() - 3 * r)
        if gap > 1:
            a = periodic(periodic(a, (0, 1), gap - 1), (1, 0), gap - 1)
        m = np.nonzero(a)[0].max() - 3 * r
        inner = slice(3 * r - m, 3 * r + m + 1)
        if (n, r) in ((4, 5), (4, 3)):  # sizes printed by MATLAB
            assert a.sum() == {5: 69, 3: 25}[r]
        c.add("strel", f"disk {r} {n}", ["disk", r, n], element(a[inner, inner]))
for r in (0, 2, 3):
    g = np.mgrid[-r:r + 1, -r:r + 1, -r:r + 1]
    c.add("strel", f"sphere {r}", ["sphere", r], element((g**2).sum(0) <= r * r))
c.add("strel", "cube", ["cube", 2], element(np.ones((2, 2, 2))))
c.add("strel", "cuboid", ["cuboid", [2, 1, 3]], element(np.ones((2, 1, 3))))
g = np.mgrid[-4:5, -4:5]
inside = (g**2).sum(0) <= 16
c.add("offsetstrel", "ball", ["ball", 4, 2.5],
      element(inside, 2.5 * np.sqrt(np.maximum(0, 1 - (g**2).sum(0) / 16))))
c.add("offsetstrel", "arbitrary", [[[1, 0, 2]], [[3, 4, 5]]], element([[1, 0, 1]], [[3, 4, 5]]))

c.write(Path(__file__).with_name("image-geometry-ref.json"))
