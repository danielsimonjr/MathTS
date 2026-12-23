#!/usr/bin/env python3
"""Reference values for the differential tests of the wavelet rows of #1699.

Run: python signal-wavelets-1699-ref.py   (writes signal-wavelets-1699-ref.json next to this file)

Engines (recorded in the JSON): PyWavelets, mpmath, NumPy, and GNU Octave (`meyeraux`).

* Filters: PyWavelets `sym*`, `coif*`, `bior*`, `rbio*`. The Battle-Lemarie, Meyer and Shannon
  filters are Fourier integrals of the published definitions, evaluated by mpmath with 30 digits.
* Scaling functions and wavelets: `Wavelet.wavefun` (the cascade algorithm, exact at its dyadic grid
  only in the limit) is not precise enough, so the refinement equation is solved with NumPy at the
  dyadic points of level 6: the values at the integers are the eigenvector for the eigenvalue 1, and
  each finer level follows from the coarser one.
* Closed forms: mpmath, with the derivatives of the Gaussian by `mpmath.diff`.
* Transforms: `pywt.dwt` with periodization, `pywt.swt`, and direct sums.
* Thresholds, best basis and integer lifting: the published definitions in plain Python.
"""
from __future__ import annotations

import itertools
import json
import math
import pathlib
import subprocess

import mpmath as mp
import numpy as np
import pywt

mp.mp.dps = 30
rng = np.random.default_rng(1699)
out: dict = {}
real = lambda a: np.asarray(a, dtype=float).tolist()

# ---------------------------------------------------------------- filters
out["orthogonal"] = {
    n: real(np.array(pywt.Wavelet(n).rec_lo) / math.sqrt(2))
    for n in ["sym4", "sym7", "sym20", "coif1", "coif2", "coif5"]
}
bi = {}
for name in ["bior1.3", "bior2.2", "bior2.4", "bior3.1", "bior3.5", "bior2.8", "bior3.9", "bior4.4"]:
    w = pywt.Wavelet(name)
    trim = lambda v: [float(c) / math.sqrt(2) for c in np.trim_zeros(np.array(v))]
    bi[name] = {"primal": trim(w.rec_lo), "dual": trim(w.dec_lo)}
out["biorthogonal"] = bi


def gram(p, w):
    """sum_k |B^(w + 2 pi k)|^2 for the B-spline of order p, as two Hurwitz zeta values."""
    u = (w / (2 * mp.pi)) % 1
    if min(u, 1 - u) < mp.mpf(10) ** -12:
        return mp.mpf(1)
    s = mp.zeta(2 * p, u) + mp.zeta(2 * p, 1 - u)
    return (mp.sin(mp.pi * u) / mp.pi) ** (2 * p) * s


def battle(degree, k):
    p = degree + 1
    f = lambda w: mp.cos(w / 2) ** p * mp.sqrt(gram(p, w) / gram(p, 2 * w)) * mp.cos(w * (k - mp.mpf(p % 2) / 2))
    return float(mp.quad(f, mp.linspace(0, mp.pi, 5)) / mp.pi)


mp.mp.dps = 18
out["battle"] = {str(d): [[k, battle(d, k)] for k in (0, 1, 2, 5)] for d in (1, 2, 3)}
mp.mp.dps = 30


def nu(n, x):
    return mp.betainc(n + 1, n + 1, 0, x, regularized=True)


def meyer_phi(n, x):
    a = 2 * mp.pi / 3
    g = lambda w: (1 if w <= a else mp.cos(mp.pi / 2 * nu(n, w / a - 1))) * mp.cos(w * x)
    return float(mp.quad(g, [0, a, 1.5 * a, 2 * a]) / mp.pi)


def meyer_psi(n, x):
    """psi^(w) = -exp(-i w / 2) (phi^(w - 2 pi) + phi^(w + 2 pi)) phi^(w / 2)."""
    a = 2 * mp.pi / 3
    hat = lambda w: (1 if abs(w) <= a else 0 if abs(w) >= 2 * a else mp.cos(mp.pi / 2 * nu(n, abs(w) / a - 1)))
    g = lambda w: (hat(w - 2 * mp.pi) + hat(w + 2 * mp.pi)) * hat(w / 2) * mp.cos(w * (x - mp.mpf(1) / 2))
    return float(-mp.quad(g, [a, 1.5 * a, 2 * a, 3 * a, 4 * a]) / mp.pi)


xm = [0.0, 0.3, -1.25, 2.5, 7.1]
out["meyer"] = {
    "x": xm,
    "phi": {str(n): [meyer_phi(n, mp.mpf(v)) for v in xm] for n in (1, 3)},
    "psi": {str(n): [meyer_psi(n, mp.mpf(v)) for v in xm] for n in (1, 3)},
    # a_k = phi(k / 2) / 2
    "filter": [[k, meyer_phi(3, mp.mpf(k) / 2) / 2] for k in (0, 1, 2, 5, 8)],
}
run = subprocess.run(["octave-cli", "--quiet", "--eval",
                      "pkg load signal; printf('%.17g ', meyeraux([0.1 0.35 0.8])); printf('%s', version);"],
                     capture_output=True, text=True, check=True).stdout.split()
out["meyer"]["octaveAux"] = [float(v) for v in run[:3]]
out["meyer"]["betaAux"] = [float(nu(3, v)) for v in (0.1, 0.35, 0.8)]
assert np.allclose(out["meyer"]["octaveAux"], out["meyer"]["betaAux"], rtol=1e-13)

# ---------------------------------------------------------------- refinement at dyadic points


def cascade(h, start, level):
    """phi at the points (start + k / 2^level) from the refinement equation; h sums to 1."""
    h = np.asarray(h)
    n = len(h) - 1
    T = np.array([[2 * h[2 * i - j] if 0 <= 2 * i - j <= n else 0 for j in range(n)] for i in range(n)])
    val, vec = np.linalg.eig(T)
    v = vec[:, np.argmin(abs(val - 1))].real
    v = np.append(v / v.sum(), 0.0)
    for _ in range(level):
        size = (len(v) - 1) * 2 + 1
        step = (size - 1) // n
        fine = np.zeros(size)
        for i in range(size):          # x = i / step; phi(x) = 2 sum h_k phi(2 x - k)
            for k in range(n + 1):
                pos = 2 * i - k * step
                if 0 <= pos < size and pos % 2 == 0:
                    fine[i] += 2 * h[k] * v[pos // 2]
        v = fine
    return v


def at(v, n, start, x, level):
    k = (x - start) * 2 ** level
    return float(v[int(k)]) if 0 <= k < len(v) and k == int(k) else 0.0


ref = {}
points = [-3.5, -1.25, -0.5, 0.0, 0.25, 0.5, 1.0, 1.375, 2.0, 2.71875, 3.25, 5.5]


def flip(h, start):
    """b_n = (-1)^n h_(1 - n)."""
    return {1 - (start + i): (-1) ** ((1 - start - i) % 2) * c for i, c in enumerate(h)}


def both(primal, ps, dual, ds):
    level = 7
    v = cascade(primal, ps, level)
    phi = lambda x: at(v, None, ps, x, level)
    b = flip(dual, ds)
    return {"phi": [phi(x) for x in points], "psi": [2 * sum(c * phi(2 * x - n) for n, c in b.items()) for x in points]}


for name, start in [("db2", 0), ("sym4", 0), ("coif2", -4)]:
    h = np.array(pywt.Wavelet(name).rec_lo) / math.sqrt(2)
    ref[name] = both(h, start, h, start)
for name, ps, ds in [("bior2.2", -1, -2), ("bior3.5", -1, -5), ("bior2.4", -1, -4), ("bior4.4", -3, -4)]:
    f = bi[name]
    ref[name] = both(f["primal"], ps, f["dual"], ds)
    ref["r" + name] = both(f["dual"], ds, f["primal"], ps)
out["functions"] = {"x": points, **ref}

# Battle-Lemarie scaling function: phi^(w) = B^(w) / sqrt(gram), inverted by quadrature.
mp.mp.dps = 18


def battle_phi(degree, x):
    p = degree + 1
    sinc = lambda w: mp.mpf(1) if w == 0 else mp.sin(w / 2) / (w / 2)
    f = lambda w: sinc(w) ** p / mp.sqrt(gram(p, w)) * mp.cos(w * (x - mp.mpf(p % 2) / 2))
    return float(mp.quad(f, mp.linspace(0, 40 * mp.pi, 41)) / mp.pi)


xb = [0.0, 0.5, 1.25, -2.4]
out["battlePhi"] = {"x": xb, "3": [battle_phi(3, mp.mpf(v)) for v in xb]}
mp.mp.dps = 30

# ---------------------------------------------------------------- closed forms
xc = [-2.3, -0.4, 0.0, 0.7, 1.9]
gauss = lambda u: mp.exp(-u * u / 2)
cx = lambda z: {"re": float(mp.re(z)), "im": float(mp.im(z))}
q = mp.pi ** (-mp.mpf(1) / 4)
out["closed"] = {
    "x": xc,
    "dgauss": {str(n): [float((-1) ** (n + 1) / mp.sqrt(mp.gamma(n + mp.mpf(1) / 2)) * mp.diff(gauss, mp.mpf(v), n))
                        for v in xc] for n in (1, 2, 5)},
    "gabor": [cx(q * mp.exp(1j * 6 * mp.mpf(v)) * gauss(mp.mpf(v))) for v in xc],
    "mexican": [float(2 / mp.sqrt(3 * mp.mpf(1.5)) * q * (1 - (v / mp.mpf(1.5)) ** 2) * gauss(v / mp.mpf(1.5))) for v in xc],
    "morlet": [float(q * mp.cos(mp.pi * mp.sqrt(2 / mp.log(2)) * v) * gauss(mp.mpf(v))) for v in xc],
    "paul": {str(n): [cx(mp.mpf(2) ** n * mp.mpc(0, 1) ** n * mp.factorial(n) / mp.sqrt(mp.pi * mp.factorial(2 * n))
                         * (1 - 1j * mp.mpf(v)) ** (-(n + 1))) for v in xc] for n in (1, 4)},
    # Shannon: the band [pi, 2 pi] with the phase -exp(-i w / 2).
    "shannonPhi": [float(mp.sincpi(v)) for v in xc],
    "shannonPsi": [float(-mp.quad(lambda w: mp.cos(w * (v - mp.mpf(1) / 2)), [mp.pi, 2 * mp.pi]) / mp.pi) for v in xc],
}

# ---------------------------------------------------------------- transforms
x = np.round(np.sin(np.arange(32) * 0.4) + 0.3 * rng.standard_normal(32), 5)
x24 = x[:24]
grid = np.round(rng.standard_normal((8, 12)), 4)


def split(v, low, ls, high, hs, step, jump):
    n = len(v)
    pick = lambda h, s: [math.sqrt(2) * sum(c * v[(jump * k + step * (s + i)) % n] for i, c in enumerate(h))
                         for k in range(n // jump)]
    return pick(low, ls), pick(high, hs)


def highpass(h, s):
    d = flip(h, s)
    lo = min(d)
    return [d[lo + i] for i in range(len(d))], lo


tr = {"x": real(x), "grid": real(grid)}
db2 = np.array(pywt.Wavelet("db2").rec_lo) / math.sqrt(2)
hp = highpass(db2, 0)
f = bi["bior2.2"]
bh = highpass(f["primal"], -1)
levels, c = [], list(x)
for _ in range(3):
    c, d = split(c, db2, 0, *hp, 1, 2)
    levels += [c, d]
tr["db2"] = levels
tr["cdf53"] = list(split(list(x), f["dual"], -2, *bh, 1, 2))
swt, c = [], list(x24)
for j in range(3):
    c, d = split(c, db2, 0, *hp, 2 ** j, 1)
    swt += [c, d]
tr["swt"] = swt
ll = split(list(x24), db2, 0, *hp, 1, 1)
tr["swpt"] = [*ll, *split(ll[0], db2, 0, *hp, 2, 1), *split(ll[1], db2, 0, *hp, 2, 1)]
hl = split(list(x), db2, 0, *hp, 1, 2)
tr["dwpt"] = [*hl, *split(hl[0], db2, 0, *hp, 1, 2), *split(hl[1], db2, 0, *hp, 1, 2)]
# The same bands by PyWavelets, up to a rotation of each band and the sign of the details.
# For 4 taps the decimated samples of pywt.dwt have the other parity, so x moves by one sample.
a, d = pywt.dwt(np.roll(x, 1), "db2", "periodization")
tr["pywt"] = {"a": real(a), "d": real(d)}
a, d = pywt.swt(x24, "db2", level=1)[0]
tr["pywtSwt"] = {"a": real(a), "d": real(d)}
# Two dimensions with Haar: sums and differences of 2 x 2 blocks.
g = grid.reshape(4, 2, 6, 2)
tr["haar2d"] = [real((g[:, 0, :, 0] + sc * g[:, 0, :, 1] + sr * (g[:, 1, :, 0] + sc * g[:, 1, :, 1])) / 2)
                for sr in (1, -1) for sc in (1, -1)]
# Integer lifting. The highpass b_n = (-1)^n h_(1-n) gives details of the sign (even - odd).
z = rng.integers(-50, 200, 16)
half = lambda v: math.floor(v + 0.5)
e, o = z[0::2], z[1::2]
d1 = [int(b - a) for a, b in zip(e, o)]
haar = ([int(a + half(b / 2)) for a, b in zip(e, d1)], [-v for v in d1])
n = 8
d2 = [int(o[k] + half(-(e[k] + e[(k + 1) % n]) / 2)) for k in range(n)]
s2 = [int(e[k] + half((d2[k - 1] + d2[k]) / 4)) for k in range(n)]
tr["integer"] = {"z": z.tolist(), "haar": haar, "jpeg53": [s2, [-v for v in d2]]}
out["transforms"] = tr

# ---------------------------------------------------------------- thresholds and best basis
w = pywt.wavedec(x, "haar", mode="periodization")      # [cA, cD_coarse, ..., cD_fine]
details = np.concatenate(w[1:])
sigma = float(np.median(np.abs(w[-1])) / 0.6745)
uni = sigma * math.sqrt(2 * math.log(len(x)))


def sure(v, s):
    v = np.abs(v)
    risk = lambda T: v.size * s * s - 2 * s * s * np.sum(v <= T) + np.sum(np.minimum(v, T) ** 2)
    return float(min([0.0, *v], key=risk))


def gcv(v):
    v = np.abs(v)
    def g(T):
        zeros = np.sum(v <= T)
        return (np.sum(np.minimum(v, T) ** 2) / v.size) / (zeros / v.size) ** 2
    return float(min(v, key=g))


sizes = [-3.0, -1.2, -1.0, -0.4, 0.0, 0.9, 1.0, 1.01, 1.5, 2.5, 4.0]


def firm(v, d, r, p):
    lo, hi = d - p * d * r, d + d * r - p * d * r
    a = abs(v)
    return 0.0 if a <= lo else v if a > hi else math.copysign(hi * (a - lo) / (hi - lo), v)


out["thresholds"] = {
    "sigma": sigma, "universal": uni, "sure": sure(details, sigma), "gcv": gcv(details),
    "levels": [{"universal": float(np.median(np.abs(c)) / 0.6745 * math.sqrt(2 * math.log(32))),
                "sure": sure(c, float(np.median(np.abs(c)) / 0.6745)), "gcv": gcv(c)} for c in w[:0:-1]],
    "x": sizes,
    "hard": [v if abs(v) > 1 else 0.0 for v in sizes],
    "soft": [math.copysign(max(abs(v) - 1, 0), v) for v in sizes],
    "piecewise": [v - 1 / v if abs(v) > 1 else 0.0 for v in sizes],
    "smooth": [v ** 5 / (v ** 4 + 1) for v in sizes],
    "firm": [firm(v, 1.0, 1.5, 0.4) for v in sizes],
}


def tree(v, depth, index=()):
    """Haar packets, every node by its index."""
    nodes = {index: v}
    if len(index) < depth:
        a, b = (v[0::2] + v[1::2]) / math.sqrt(2), (v[0::2] - v[1::2]) / math.sqrt(2)
        nodes |= tree(a, depth, index + (0,)) | tree(b, depth, index + (1,))
    return nodes


def bases(depth, index=()):
    if len(index) > 0:
        yield [index]
    if len(index) < depth:
        for a, b in itertools.product(bases(depth, index + (0,)), bases(depth, index + (1,))):
            yield a + b


sm = np.round(np.concatenate([np.sin(np.arange(16) * 2.2), 0.1 * rng.standard_normal(16)]), 5)
nodes = tree(sm, 3)
cost = {
    "entropy": lambda v: float(-np.sum([a * a * math.log(a * a) for a in v if a != 0])),
    "log": lambda v: float(np.sum([math.log(a * a) for a in v if a != 0])),
    "norm": lambda v: float(np.sum(np.abs(v))),
    "threshold": lambda v: float(np.sum(np.abs(v) > 0.3)),
}
best = {}
for name, fn in cost.items():
    table = {k: fn(v) for k, v in nodes.items()}
    b = min(bases(3), key=lambda s: round(sum(table[k] for k in s), 10))
    best[name] = {"basis": [list(k) for k in b], "cost": sum(table[k] for k in b)}
out["best"] = {"x": real(sm), **best}

out["versions"] = {"pywavelets": pywt.__version__, "mpmath": mp.__version__, "numpy": np.__version__,
                   "octave": run[3]}


def short(v):
    """Round to 14 digits (5e-15 relative) to keep the file small."""
    if isinstance(v, dict):
        return {k: short(e) for k, e in v.items()}
    if isinstance(v, (list, tuple)):
        return [short(e) for e in v]
    return float(f"{v:.14g}") if isinstance(v, float) else v


target = pathlib.Path(__file__).with_suffix(".json")
target.write_text(json.dumps(short(out), separators=(",", ":"), allow_nan=False, default=lambda v: v.item()) + "\n")
print(target.name, target.stat().st_size)
