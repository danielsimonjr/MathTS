#!/usr/bin/env python3
"""Pinned oracle values for the PTC Mathcad image rows of issues #1672 and #1673.

Mathcad itself cannot run here. The oracles are SciPy (template correlation, convolution),
NumPy (histograms, blends, FFT deconvolution), Python colorsys (HSV, HLS) and scikit-image
(YCbCr, YIQ, Canny, Roberts, convex hull).

Run (SciPy 1.18.1, NumPy 2.5.5, scikit-image 0.26.0):
    python3 functions/tests/image/parity-1672/mathcad-ref.py
"""
import colorsys
import json
from pathlib import Path

import numpy as np
import scipy
import skimage
from scipy import ndimage as ndi
from scipy import signal
from skimage import color, feature, morphology

rng = np.random.default_rng(1673)
A = rng.integers(0, 256, (8, 9))
B = rng.integers(0, 256, (8, 9))
F = np.round(rng.uniform(0, 1, (7, 8)), 3)
RGB = np.round(rng.uniform(0, 1, (4, 5, 3)), 3)
RGB[0, :4] = [[0, 0, 0], [1, 1, 1], [1, 0, 0], [0.5, 0.5, 0.5]]
cases = []


def plain(x):
    if isinstance(x, (list, tuple)):
        return [plain(v) for v in x]
    if isinstance(x, dict):
        return {k: plain(v) for k, v in x.items()}
    return np.asarray(x).tolist() if isinstance(x, (np.ndarray, np.generic)) else x


def case(row, fn, args, expected, tol=None):
    c = {"row": row, "fn": fn, "args": plain(args), "expected": plain(expected)}
    cases.append(c if tol is None else {**c, "tol": tol})


def px(f, im):
    return np.apply_along_axis(lambda v: f(*v), -1, im)


# Colour spaces
hsv, hls = px(colorsys.rgb_to_hsv, RGB), px(colorsys.rgb_to_hls, RGB)
case("1673-59", "rgbToHsv", [RGB], hsv)
case("1672-53", "hsvToRgb", [hsv], px(colorsys.hsv_to_rgb, hsv))
case("1673-58", "rgbToHls", [RGB], hls)
case("1672-52", "hlsToRgb", [hls], px(colorsys.hls_to_rgb, hls))
yiq = color.rgb2yiq(RGB)
# scikit-image rounds the studio matrix to three decimals of 255 (24.966, 112.439, ...), so it
# can only confirm six digits. The exact values below come from the definition.
case("1673-60", "rgbToYcbcr", [RGB, {"range": "studio"}], color.rgb2ycbcr(RGB) / 255, 3e-6)
# Full-range BT.601 from its definition: Kr = 0.299, Kb = 0.114.
r, g, b = np.moveaxis(RGB, -1, 0)
y = 0.299 * r + 0.587 * g + 0.114 * b
full = np.stack([y, 0.5 + (b - y) / 1.772, 0.5 + (r - y) / 1.402], -1)
case("1673-60", "rgbToYcbcr", [RGB], full)
case("1673-82", "ycbcrToRgb", [full], RGB)
studio = np.stack([16 + 219 * y, 128 + 224 * (b - y) / 1.772, 128 + 224 * (r - y) / 1.402], -1) / 255
case("1673-60", "rgbToYcbcr", [RGB, {"range": "studio"}], studio)
case("1673-82", "ycbcrToRgb", [studio, {"range": "studio"}], RGB)
case("1673-61", "rgbToYiq", [RGB], yiq)
case("1673-83", "yiqToRgb", [yiq], RGB)

# Edge templates: maximum of eight correlations, or the root of two squares.
RING = [(0, 0), (0, 1), (0, 2), (1, 2), (2, 2), (2, 1), (2, 0), (1, 0)]


def compass(mask, im, mode):
    out = []
    for k in range(8):
        m = np.array(mask, float)
        for j, p in enumerate(RING):
            m[RING[(j + k) % 8]] = np.array(mask)[p]
        out.append(ndi.correlate(im, m, mode=mode))
    return np.max(out, 0)


fA = A.astype(float)
q = np.sqrt(2)
for mode in ("nearest", "mirror"):
    o = {"mode": mode}
    for row, fn, m, s in (
        ("1672-20", "compgrad", [[1, 1, -1], [1, -2, -1], [1, 1, -1]], 5),
        ("1673-15", "kirsch", [[5, -3, -3], [5, 0, -3], [5, -3, -3]], 15),
        ("1673-63", "robinson3", [[1, 0, -1], [1, 0, -1], [1, 0, -1]], 3),
        ("1673-64", "robinson5", [[1, 0, -1], [2, 0, -2], [1, 0, -1]], 4),
    ):
        v = compass(m, fA, mode)
        case(row, fn, [A, o], v)
        case(row, fn, [A, {**o, "normalize": True}], v / s)
    m = np.array([[1, 0, -1], [q, 0, -q], [1, 0, -1]])
    v = np.hypot(ndi.correlate(fA, m, mode=mode), ndi.correlate(fA, m.T, mode=mode))
    case("1672-34", "freichen", [A, o], v)
    case("1672-34", "freichen", [A, {**o, "normalize": True}], v / (2 + q))
    case("1673-45", "prewitt", [A, {**o, "axis": "magnitude"}],
         np.hypot(ndi.prewitt(fA, 0, mode=mode), ndi.prewitt(fA, 1, mode=mode)))
    for row, fn, ax in (("1673-65", "rowgrad", 0), ("1672-17", "colgrad", 1)):
        case(row, fn, [A, o], ndi.correlate1d(fA, [-1, 1], ax, mode=mode))
        case(row, fn, [A, {**o, "difference": "central"}], ndi.correlate1d(fA, [-0.5, 0, 0.5], ax, mode=mode))
p = np.pad(fA, ((0, 1), (0, 1)), mode="edge")
rob = np.hypot(p[:-1, :-1] - p[1:, 1:], p[:-1, 1:] - p[1:, :-1])
case("1673-62", "roberts", [A], rob)
case("1673-62", "roberts", [A, {"normalize": True}], rob / q)
yy, xx = np.mgrid[0:24, 0:26]
SCENE = np.round(np.where((yy - 12) ** 2 + (xx - 11) ** 2 < 49, 0.9, 0.2) + 0.3 * (xx > 19) + rng.normal(0, 0.02, yy.shape), 3)
for s, lo, hi in ((1, 0.1, 0.2), (1.5, 0.3, 0.6), (0.7, 0.2, 1.5)):
    # skimage divides by nothing; its thresholds act on the Sobel magnitude like ours.
    case("1672-11", "canny", [SCENE, {"sigma": s, "low": lo, "high": hi}],
         feature.canny(SCENE, s, lo, hi, mode="nearest").astype(int))

# Point operations
case("1672-4", "blend", [A, B], A * 0.5 + B * 0.5)
case("1672-4", "blend", [A, B, {"alpha": 0.2}], A * 0.8 + B * 0.2)
case("1672-4", "blend", [A, B, {"mode": "screen"}], 255 - (255 - A) * (255 - B) / 255)
case("1672-4", "blend", [A, B, {"mode": "multiply"}], A * B / 255)
case("1673-21", "mask", [A, (B > 128).astype(int)], np.where(B > 128, A, 0))
case("1673-13", "invertimage", [A], 255 - A)
case("1673-13", "invertimage", [F, 1], 1 - F)
lut = rng.integers(0, 256, 256)
case("1673-18", "levelmap", [A, lut], lut[A])
case("1673-55", "replaceGray", [A, 50, 120, 7], np.where((A >= 50) & (A <= 120), 7, A))
sub = RGB.copy()
sub[..., 1] = F[:4, :5]
case("1673-72", "subcolor", [RGB, F[:4, :5], 1], sub)
case("1672-14", "clip", [A, 40, 200], np.clip(A, 40, 200))

# Histograms
case("1673-8", "imhist", [A], np.bincount(A.ravel(), minlength=256))
case("1673-9", "imhist2", [A, 10], np.histogram(A, 10, (0, 256))[0])
case("1673-9", "imhist2", [F, 7, [0.1, 0.8]], np.histogram(F, 7, (0.1, 0.8))[0])
for bins in (4, [3, 6]):
    h, xe, ye = np.histogram2d(A.ravel(), B.ravel(), bins)
    case("1672-48", "hist2d", [A, B, bins], {"counts": h, "xEdges": xe, "yEdges": ye})
h, xe, ye = np.histogram2d(A.ravel(), B.ravel(), 5, [[20, 200], [0, 255]])
case("1672-48", "hist2d", [A, B, 5, [[20, 200], [0, 255]]], {"counts": h, "xEdges": xe, "yEdges": ye})
cdf = np.cumsum(np.bincount(A.ravel(), minlength=256)) / A.size
case("1672-28", "equalize", [A], np.floor(255 * cdf + 0.5)[A])

# Convolution and Wiener deconvolution
K = np.round(rng.uniform(0, 1, (3, 5)), 2)
K /= K.sum()
case("1673-23", "matconv", [A, K], ndi.convolve(fA, K, mode="constant"))
case("1673-23", "matconv", [A, K, {"mode": "wrap"}], ndi.convolve(fA, K, mode="wrap"))
case("1672-12", "centsmooth", [A], ndi.correlate(fA, np.array([[1, 1, 1], [1, 2, 1], [1, 1, 1]]) / 10, mode="nearest"))


for q_, w_ in ((0.25, 3), (0.5, 5), (0.9, 3)):
    case("1673-47", "quantfilt", [A, w_, q_], ndi.generic_filter(fA, lambda v: np.quantile(v, q_), w_, mode="nearest"))
case("1673-81", "wiener2d", [A, [3, 3], 900], signal.wiener(fA, 3, 900))
case("1673-81", "wiener2d", [A, [3, 5]], signal.wiener(fA, (3, 5)))


def wiener(im, k, nsr):
    pad = np.zeros(im.shape)
    pad[: k.shape[0], : k.shape[1]] = k
    h = np.fft.fft2(np.roll(pad, (-(k.shape[0] // 2), -(k.shape[1] // 2)), (0, 1)))
    return np.fft.ifft2(np.conj(h) * np.fft.fft2(im) / (abs(h) ** 2 + nsr)).real


blurred = ndi.convolve(fA, K, mode="wrap")
case("1673-24", "matdeconv", [blurred, K, 0.05], wiener(blurred, K, 0.05), 1e-9)
i, j = np.mgrid[-2:3, -2:3]
G = np.exp(-(i**2 + 2 * j**2) / 2)
G /= G.sum()
gb = ndi.convolve(fA, G, mode="wrap")
callbacks = {
    "A": A,
    "funconv": ndi.convolve(fA, G, mode="constant"),
    "funconvWrap": gb,
    "funcdeconv": wiener(gb, G, 0.01),
    "funmap": np.sqrt(fA) + 1,
}

# Convex hull image: scikit-image with offset_coordinates=False uses the pixel centres.
for n in (4, 9):
    im = np.zeros((14, 15), int)
    im[tuple(rng.integers(1, 13, (2, n)))] = 1
    case("1672-16", "cnvxhull", [im], morphology.convex_hull_image(im, offset_coordinates=False).astype(int))

out = {
    "_meta": {"scipy": scipy.__version__, "numpy": np.__version__, "skimage": skimage.__version__, "generator": Path(__file__).name},
    "cases": cases,
    "callbacks": plain(callbacks),
}
Path(__file__).with_name("mathcad-ref.json").write_text(json.dumps(out) + "\n")
print(len(cases), "cases")
