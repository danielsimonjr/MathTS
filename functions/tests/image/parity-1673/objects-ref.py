#!/usr/bin/env python3
"""Pinned oracle values for the Wolfram image-object rows of issues #1672 and #1673.

Wolfram Language cannot run here. The oracles are NumPy, SciPy, scikit-image and Pillow, each
on the definition that the MathTS documentation states.

Run (SciPy 1.18.1, NumPy 2.5.5, scikit-image 0.26.0, Pillow 13):
    python3 functions/tests/image/parity-1673/objects-ref.py
"""
import json
from pathlib import Path

import numpy as np
import PIL
import scipy
import skimage
from PIL import Image
from scipy import fft, optimize, stats
from scipy import ndimage as ndi
from scipy.spatial import distance
from skimage import exposure, measure, metrics

rng = np.random.default_rng(16732)
A = np.round(rng.uniform(0, 1, (9, 11)), 3)
B = np.round(rng.uniform(0, 1, (9, 11)), 3)
RGB = np.round(rng.uniform(0, 1, (6, 7, 3)), 3)
RGB2 = np.round(rng.uniform(0, 1, (6, 7, 3)), 3)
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


def per_channel(f, im):
    return f(im) if im.ndim == 2 else np.stack([f(im[..., k]) for k in range(im.shape[2])], -1)


# Smoothing and sharpening: sigma = r / 2, radius r, edge pixels repeated
def gauss(im, r, order=0):
    return ndi.gaussian_filter(im, r / 2, order=order, radius=r, mode="nearest")


for im in (A, RGB):
    case("1672-5", "blur", [im], per_channel(lambda p: gauss(p, 2), im))
    case("1672-5", "blur", [im, 3], per_channel(lambda p: gauss(p, 3), im))
    case("1672-5", "blur", [im, 1, {"method": "box"}], per_channel(lambda p: ndi.uniform_filter(p, 3, mode="nearest"), im))
    case("1673-68", "sharpen", [im], per_channel(lambda p: 2 * p - gauss(p, 2), im))
    case("1673-68", "sharpen", [im, 3, 0.5], per_channel(lambda p: 1.5 * p - 0.5 * gauss(p, 3), im))
    case("1673-17", "laplacianGaussianFilter", [im, 3],
         per_channel(lambda p: ndi.gaussian_laplace(p, 1.5, radius=3, mode="nearest"), im))
y, x = np.mgrid[-3:4, -3:4]
env = np.exp(-(x**2 + y**2) / (2 * 1.5**2))
k = env * np.cos(0.8 * y - 1.1 * x - 0.4) / env.sum()
case("1672-38", "gaborFilter", [A, 3, [0.8, -1.1], 0.4], ndi.convolve(A, k, mode="nearest"))
gy, gx = gauss(A, 2, (1, 0)), gauss(A, 2, (0, 1))
case("1672-46", "gradientOrientationFilter", [A], np.arctan(-gy / gx))


def curvature(u, t, k=np.inf):
    n = int(np.ceil(t / 0.1 - 1e-9))
    for _ in range(n):
        p = np.pad(u, 1, mode="edge")
        c = p[1:-1, 1:-1]
        ux, uy = (p[1:-1, 2:] - p[1:-1, :-2]) / 2, (p[2:, 1:-1] - p[:-2, 1:-1]) / 2
        uxx, uyy = p[1:-1, 2:] - 2 * c + p[1:-1, :-2], p[2:, 1:-1] - 2 * c + p[:-2, 1:-1]
        uxy = (p[2:, 2:] - p[2:, :-2] - p[:-2, 2:] + p[:-2, :-2]) / 4
        g2 = ux**2 + uy**2
        u = u + t / n * np.exp(-g2 / k**2) * (uxx * uy**2 - 2 * ux * uy * uxy + uyy * ux**2) / g2
    return u


case("1672-25", "curvatureFlowFilter", [A, 1], curvature(A, 1), 1e-9)
case("1672-25", "curvatureFlowFilter", [A, 0.35, 0.2], curvature(A, 0.35, 0.2), 1e-9)


def perona(u, n, k):
    for _ in range(n):
        p = np.pad(u, 1, mode="edge")
        c = p[1:-1, 1:-1]
        u = u + 0.25 * sum(np.exp(-((q - c) / k) ** 2) * (q - c) for q in (p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]))
    return u


for im in (A, RGB):
    case("1673-42", "peronaMalikFilter", [im], per_channel(lambda p: perona(p, 20, 0.05), im), 1e-9)
    case("1673-42", "peronaMalikFilter", [im, 1.5, 0.3], per_channel(lambda p: perona(p, 6, 0.3), im), 1e-9)


def nlm(u, r, h, s):
    """Mean over the search window; the centre weight is the largest other weight."""
    p = np.pad(u, s + r, mode="symmetric")
    out = np.zeros(u.shape)
    diff = {}
    for (i, j), v in np.ndenumerate(u):
        total = weight = top = 0.0
        for a in range(-s, s + 1):
            for b in range(-s, s + 1):
                if a == b == 0:
                    continue
                if (a, b) not in diff:
                    m, n = u.shape
                    ii, jj = np.mgrid[a : m + a, b : n + b]
                    d = (u - p[ii + s + r, jj + s + r]) ** 2
                    diff[a, b] = ndi.uniform_filter(d, 2 * r + 1, mode="reflect")
                w = np.exp(-diff[a, b][i, j] / h**2)
                top = max(top, w)
                total += w * p[i + a + s + r, j + b + s + r]
                weight += w
        out[i, j] = (total + top * v) / (weight + top)
    return out


case("1673-39", "nonlocalMeansFilter", [A, 1, 0.3, {"searchRadius": 3}], nlm(A, 1, 0.3, 3), 1e-9)


def dct_denoise(u, sigma, n):
    acc, cnt = np.zeros(u.shape), np.zeros(u.shape)
    for i in range(u.shape[0] - n + 1):
        for j in range(u.shape[1] - n + 1):
            c = fft.dctn(u[i : i + n, j : j + n], norm="ortho")
            keep = abs(c) >= 3 * sigma
            keep[0, 0] = True
            acc[i : i + n, j : j + n] += fft.idctn(c * keep, norm="ortho")
            cnt[i : i + n, j : j + n] += 1
    return acc / cnt


case("1672-33", "fourierDCTFilter", [A, 0.1], dct_denoise(A, 0.1, 8), 1e-9)
case("1672-33", "fourierDCTFilter", [A, 0.2, 4], dct_denoise(A, 0.2, 4), 1e-9)

# Truncated neighbourhood statistics
nan = np.nan


def window(f, im, r):
    return ndi.generic_filter(im, lambda v: f(v[~np.isnan(v)]), size=2 * r + 1, mode="constant", cval=nan)


VEC = np.round(rng.uniform(0.1, 5, 12), 2)
for im in (A + 0.1, VEC):
    case("1672-47", "harmonicMeanFilter", [im, 2], window(stats.hmean, im, 2))
    case("1673-50", "rangeFilter", [im, 1], window(np.ptp, im, 1))
    case("1673-71", "standardDeviationFilter", [im, 2], window(lambda v: v.std(ddof=1), im, 2))
D = rng.integers(0, 4, (10, 11))


def commonest(im, r):
    out = np.zeros(im.shape, int)
    for (i, j), c in np.ndenumerate(im):
        v, n = np.unique(im[max(0, i - r) : i + r + 1, max(0, j - r) : j + r + 1], return_counts=True)
        out[i, j] = min(v[n == n.max()], key=lambda t: (abs(t - c), t))
    return out


case("1672-19", "commonestFilter", [D, 1], commonest(D, 1))
case("1672-19", "commonestFilter", [D, 2], commonest(D, 2))

# Brightness and histogram
FLAT = 0.5 + 0.4 * np.hypot(*np.mgrid[0:9, 0:11]) / 14
case("1672-8", "brightnessEqualize", [A, {"flatfield": FLAT}], A * FLAT.mean() / FLAT)
dk = np.full(A.shape, 0.05)
case("1672-8", "brightnessEqualize", [A, {"flatfield": FLAT, "darkfield": dk}], (A - dk) * (FLAT - dk).mean() / (FLAT - dk))
yy, xx = np.mgrid[0:6, 0:7]
M = np.stack([yy**p * xx**q for p in range(3) for q in range(3 - p)], -1).reshape(42, -1).astype(float)
fit = (M @ np.linalg.lstsq(M, RGB.mean(-1).ravel(), rcond=None)[0]).reshape(6, 7)
case("1672-8", "brightnessEqualize", [RGB], RGB * fit.mean() / fit[..., None], 1e-10)
LEV = np.round(A * 6) / 6
u, inv, n = np.unique(LEV, return_inverse=True, return_counts=True)
case("1672-50", "histogramTransform", [LEV], (np.cumsum(n) / LEV.size)[inv].reshape(LEV.shape))
case("1672-50", "histogramTransform", [LEV, B], exposure.match_histograms(LEV, B))
case("1672-50", "histogramTransform", [RGB, RGB2], exposure.match_histograms(RGB, RGB2, channel_axis=-1))

# Deconvolution on periodic borders
K = np.outer([1, 2, 1], [1, 3, 1]) / 20
pad = np.zeros(A.shape)
pad[:3, :3] = K
H = np.fft.fft2(np.roll(pad, (-1, -1), (0, 1)))
lap = np.zeros(A.shape)
lap[:3, :3] = [[0, 1, 0], [1, -4, 1], [0, 1, 0]]
Lp = np.fft.fft2(np.roll(lap, (-1, -1), (0, 1)))
BLUR = ndi.convolve(A, K, mode="wrap")
G = np.fft.fft2(BLUR)
inv_ = lambda reg: np.fft.ifft2(np.conj(H) * G / (abs(H) ** 2 + reg)).real
case("1672-67", "imageDeconvolve", [BLUR, K], inv_(0.01), 1e-9)
case("1672-67", "imageDeconvolve", [BLUR, K, {"method": "dampedLS", "lambda": 0.1}], inv_(0.1), 1e-9)

# Distances and measurements
a, b = A.ravel(), B.ravel()
q = lambda v: np.floor(255 * v + 0.5).astype(int)
vi = metrics.variation_of_information(q(A), q(B)).sum()
joint = measure.shannon_entropy(q(A) * 256 + q(B))
for name, v in (
    ("euclidean", distance.euclidean(a, b)), ("squaredEuclidean", distance.sqeuclidean(a, b)),
    ("normalizedSquaredEuclidean", 0.5 * np.var(a - b) / (np.var(a) + np.var(b))),
    ("manhattan", distance.cityblock(a, b)), ("cosine", distance.cosine(a, b)),
    ("correlation", distance.correlation(a, b)), ("meanEuclidean", abs(a - b).mean()),
    ("meanSquaredEuclidean", metrics.mean_squared_error(A, B)),
    ("rootMeanSquare", metrics.mean_squared_error(A, B) ** 0.5),
    ("mutualInformationVariation", vi), ("normalizedMutualInformationVariation", vi / joint),
    ("earthMover", stats.wasserstein_distance(a, b)),
):
    case("1672-69", "imageDistance", [A, B, name], v)
case("1672-69", "imageDistance", [RGB, RGB2, "meanEuclidean"], np.linalg.norm(RGB - RGB2, axis=-1).mean())
m = measure.moments(A, 1)
one = lambda p: dict(total=p.sum(), mean=p.mean(), median=np.median(p), min=p.min(), max=p.max(),
                     standardDeviation=p.std(ddof=1), skewness=stats.skew(p, None), kurtosis=stats.kurtosis(p, None, fisher=False),
                     entropy=measure.shannon_entropy(p), energy=(p**2).sum())
case("1672-78", "imageMeasurements", [A],
     dict(width=11, height=9, channels=1, aspectRatio=11 / 9, **one(A), intensityCentroid=[m[1, 0] / m[0, 0], m[0, 1] / m[0, 0]]))
chans = [one(RGB[..., k]) for k in range(3)]
case("1672-78", "imageMeasurements", [RGB], dict(channels=3, **{k: [c[k] for c in chans] for k in chans[0]}))

# Resizing: Pillow stores 32-bit floats, so its results have about 7 digits.
PF = {"box": Image.BOX, "bilinear": Image.BILINEAR, "bicubic": Image.BICUBIC, "lanczos": Image.LANCZOS, "nearest": Image.NEAREST}
for name, f in PF.items():
    for size in ((5, 4), (17, 20), (11, 3)):
        got = np.asarray(Image.fromarray(A.astype(np.float32)).resize(size, f), float)
        case("1672-85", "imageResize", [A, size, {"resampling": name}], got, 1e-6)
case("1672-85", "imageResize", [RGB, [4, 9]], per_channel(lambda p: np.asarray(Image.fromarray(p.astype(np.float32)).resize((4, 9), Image.BICUBIC), float), RGB), 1e-6)
case("1673-75", "thumbnail", [A, 6], np.asarray(Image.fromarray(A.astype(np.float32)).resize((6, 5), Image.BICUBIC), float), 1e-6)

# Layout: NumPy slicing and padding
case("1672-59", "imageAssemble", [[[A, B], [B, A]]], np.block([[A, B], [B, A]]))
case("1672-59", "imageAssemble", [[[RGB], [RGB2]]], np.concatenate([RGB, RGB2]))
case("1672-81", "imagePad", [A, 2], np.pad(A, 2))
case("1672-81", "imagePad", [A, [[1, 0], [3, 2]], 0.7], np.pad(A, ((1, 0), (3, 2)), constant_values=0.7))
for mode, np_mode in (("nearest", "edge"), ("reflect", "symmetric"), ("mirror", "reflect"), ("wrap", "wrap")):
    case("1672-81", "imagePad", [A, [[1, 2], [3, 4]], mode], np.pad(A, ((1, 2), (3, 4)), mode=np_mode))
case("1672-81", "imagePad", [A, [[-1, 1], [-2, -3]]], np.pad(A[1:, 2:-3], ((0, 1), (0, 0))))
case("1672-82", "imagePartition", [A, [4, 3]], [[A[i : i + 3, j : j + 4] for j in (0, 4)] for i in (0, 3, 6)])
case("1672-82", "imagePartition", [A, 5, [3, 2]], [[A[i : i + 5, j : j + 5] for j in (0, 3, 6)] for i in (0, 2, 4)])
case("1673-2", "imageTake", [A, 3], A[:3])
case("1673-2", "imageTake", [A, -2, [1, -3]], A[-2:, 1:-2])
case("1673-4", "imageTrim", [A, [[2, 3], [5, 8]], 1], A[1:7, 2:10])
case("1673-4", "imageTrim", [A, [[1, 9]], 2], A[0:4, 7:11])
case("1673-4", "imageTrim", [A, [[1, 9]], 2, 0.5], np.pad(A, 2, constant_values=0.5)[1:6, 9:14])
for name, v in (("topBottom", A[::-1]), ("leftRight", A[:, ::-1]), ("topLeft", A.T), ("topRight", A[::-1, ::-1].T)):
    case("1672-84", "imageReflect", [A, name], v)
case("1672-66", "imageCrop", [np.pad(A, ((2, 1), (3, 0)), constant_values=0.25)], A)
case("1672-66", "imageCrop", [A, [5, 3]], A[3:6, 3:8])
case("1672-66", "imageCrop", [A, [13, 3], 1], np.pad(A[3:6], ((0, 0), (1, 1)), constant_values=1))
case("1672-6", "borderDimensions", [np.pad(A, ((2, 1), (3, 4)), constant_values=0.25)], [[2, 1], [3, 4]])
OV = B[:3, :5]
c = A.copy()
c[3:6, 3:8] = 0.4 * A[3:6, 3:8] + 0.6 * OV
case("1672-62", "imageCompose", [A, OV, {"opacity": 0.6}], c)
c = A.copy()
c[:2, 8:] = OV[1:, :3]
case("1672-62", "imageCompose", [A, OV, {"position": [0, 10]}], c)

# Warps: scipy.ndimage.map_coordinates and affine_transform
MTX = np.array([[0.9, 0.2, -0.5], [-0.15, 1.1, 0.7], [0.01, -0.02, 1]])
rc = np.stack([*np.mgrid[0:8, 0:12], np.ones((8, 12))]).reshape(3, -1)
src = np.linalg.inv(MTX) @ rc
src = (src[:2] / src[2]).reshape(2, 8, 12)
for name, order in (("nearest", 0), ("bilinear", 1)):
    for pad_, mode, cval in ((0, "constant", 0), (0.3, "constant", 0.3), ("nearest", "nearest", 0), ("mirror", "mirror", 0)):
        case("1672-83", "imagePerspectiveTransformation", [A, MTX, {"size": [12, 8], "resampling": name, "padding": pad_}],
             ndi.map_coordinates(A, src, order=order, mode=mode, cval=cval))
R = [[0.8, -0.6], [0.6, 0.8]]
case("1672-83", "imagePerspectiveTransformation", [A, R], ndi.affine_transform(A, np.linalg.inv(R), order=1))

# Inpainting: the harmonic membrane and the total-variation minimum
HOLE = np.zeros(A.shape, int)
HOLE[3:6, 4:8] = 1
HOLE[0, 0:2] = 1
idx = {tuple(p): i for i, p in enumerate(np.argwhere(HOLE))}
mat, rhs = np.zeros((len(idx),) * 2), np.zeros(len(idx))
for (i, j), t in idx.items():
    for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q_ = (i + di, j + dj)
        if not (0 <= q_[0] < 9 and 0 <= q_[1] < 11):
            continue
        mat[t, t] += 1
        if q_ in idx:
            mat[t, idx[q_]] -= 1
        else:
            rhs[t] += A[q_]
harm = A.copy()
harm[HOLE > 0] = np.linalg.solve(mat, rhs)
case("1673-10", "inpaint", [A, HOLE, {"method": "diffusion"}], harm, 1e-9)
eps = 0.1


def tv(v):
    u_ = A.copy()
    u_[HOLE > 0] = v
    dx = np.diff(u_, axis=1, append=u_[:, -1:])
    dy = np.diff(u_, axis=0, append=u_[-1:])
    s = np.sqrt(dx**2 + dy**2 + eps**2)
    px, py = dx / s, dy / s
    g = -(px + py)
    g[:, 1:] += px[:, :-1]
    g[1:] += py[:-1]
    return s.sum(), g[HOLE > 0]


sol = optimize.minimize(tv, harm[HOLE > 0], jac=True, method="BFGS", options={"gtol": 1e-12, "maxiter": 5000})
assert abs(tv(sol.x)[1]).max() < 1e-7
best = A.copy()
best[HOLE > 0] = sol.x
# The optimiser stops at a gradient of about 1e-8, which leaves an error near 1e-7.
case("1673-10", "inpaint", [A, HOLE, {"method": "totalVariation", "epsilon": eps}], best, 1e-6)

out = {
    "_meta": {"scipy": scipy.__version__, "numpy": np.__version__, "skimage": skimage.__version__, "pillow": PIL.__version__, "generator": Path(__file__).name},
    "cases": cases,
    "images": plain({"A": A, "B": B, "RGB": RGB}),
}
Path(__file__).with_name("objects-ref.json").write_text(json.dumps(out) + "\n")
print(len(cases), "cases")
