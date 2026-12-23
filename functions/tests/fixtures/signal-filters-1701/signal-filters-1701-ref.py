#!/usr/bin/env python3
"""Reference values for the filter and multirate rows of #1701 and #1702.

Run: python signal-filters-1701-ref.py   (writes signal-filters-1701-ref.json next to this file)

Engines (recorded in the JSON): SciPy, NumPy, and GNU Octave with the `signal` package.

* SciPy: `upfirdn`, `CZT`, `ZoomFFT`, the spline filters, `firwin`, `kaiserord`, `firls`, `butter`,
  `cheby1`, `cheby2`, `ellip`, `iirnotch`, `iirpeak`.
* Octave: `decimate`, `downsample`, `upsample`, `kaiserord` with `fir1`.
* Frequency transformations: SciPy designs Butterworth and Chebyshev filters of all band types with
  one bilinear transform, so a mapped lowpass filter must be the filter that SciPy designs directly.
* Equiripple filters: the minimax problem on a dense frequency grid as a linear program, which HiGHS
  solves (`scipy.optimize.linprog`). A grid gives a ripple that is too small by the order of the
  squared grid step, so the tests compare ripples to 1e-5 relative and not filters.
* Least p-th filters: `scipy.optimize.minimize` on the published objective, from several starts.
* `interp`, resampling and Nyquist filters with Kaiser windows: the published formulas in NumPy.
"""
from __future__ import annotations

import json
import pathlib
import platform
import subprocess

import numpy as np
import scipy
import scipy.linalg
import scipy.optimize as opt
import scipy.signal as ss

rng = np.random.default_rng(1701)
out: dict = {}


def real(a):
    return np.asarray(a, dtype=float).tolist()


def cplx(a):
    a = np.atleast_1d(np.asarray(a, dtype=complex))
    return [[float(v.real), float(v.imag)] for v in a]


def octave(code: str) -> list[list[float]]:
    """Run Octave; each printed line of the result is one row vector."""
    text = subprocess.run(
        ["octave", "--quiet", "--no-window-system", "--eval", "pkg load signal; p=@(v) printf('%.17g ', v); " + code],
        capture_output=True, text=True, check=True,
    ).stdout
    return [[float(v) for v in line.split()] for line in text.strip().split("\n")]


# ---------------------------------------------------------------- multirate
x = np.round(rng.standard_normal(25), 6)
h = np.round(rng.standard_normal(7), 6)
modes = ["constant", "symmetric", "reflect", "edge", "wrap", "smooth", "antisymmetric", "antireflect", "line"]
hc, xc = h[:5] + 1j * h[2:7], x[:9] + 1j * x[9:18]
x2 = x[:24].reshape(4, 6)
out["upfirdn"] = {
    "h": real(h), "x": real(x),
    "plain": [{"up": u, "down": d, "y": real(ss.upfirdn(h, x, u, d))} for u, d in [(1, 1), (3, 1), (1, 4), (3, 2), (5, 7)]],
    "modes": {m: real(ss.upfirdn(h, x, 3, 2, mode=m, cval=0.7 if m == "constant" else 0)) for m in modes},
    "hc": cplx(hc), "xc": cplx(xc), "complex": cplx(ss.upfirdn(hc, xc, 2, 3)),
    "x2": real(x2), "axis0": real(ss.upfirdn(h, x2, 2, 1, axis=0)), "axis1": real(ss.upfirdn(h, x2, 2, 1, axis=1)),
}
t = np.arange(120)
long = np.round(np.sin(0.11 * t) + 0.3 * np.cos(0.031 * t**1.2), 9)
v = octave(
    f"x=[{' '.join(repr(float(q)) for q in long)}];"
    "p(decimate(x,4)); disp(''); p(decimate(x,3,5)); disp(''); p(decimate(x,4,'fir')); disp(''); p(decimate(x,5,12,'fir')); disp('');"
    "p(downsample(x,7)); disp(''); p(downsample(x,7,3)); disp(''); p(upsample(x(1:5),3)); disp(''); p(upsample(x(1:5),3,2)); disp('');"
)
out["octave_rates"] = dict(zip(["x", "iir4", "iir3_5", "fir4", "fir5_12", "down7", "down7_3", "up3", "up3_2"], [real(long)] + v))


def resample_reference(x, p, q, n, beta):
    """MATLAB resample: 2 n max(p, q) + 1 taps of a Kaiser-windowed sinc with DC gain p."""
    m = max(p, q)
    k = np.arange(-n * m, n * m + 1)
    g = np.sinc(k / m) * np.kaiser(len(k), beta)
    g = p * g / g.sum()
    y = np.zeros(-(-len(x) * p // q))
    for i in range(len(y)):
        for j in range(len(x)):
            d = i * q - j * p + n * m
            if 0 <= d < len(g):
                y[i] += x[j] * g[d]
    return y


out["resample"] = [
    {"p": p, "q": q, "n": n, "beta": b, "y": real(resample_reference(long, p, q, n, b))}
    for p, q, n, b in [(3, 2, 10, 5), (2, 3, 10, 5), (3, 2, 4, 8), (5, 7, 6, 0)]
]


def interp_reference(x, r, l, alpha):
    """Weights that minimize the error for a flat spectrum on [-alpha, alpha], from 60-node Gauss."""
    nodes, weights = np.polynomial.legendre.leggauss(60)
    w = nodes * alpha * np.pi
    k = np.arange(-l + 1, l + 1)
    ext = np.r_[2 * x[0] - x[l:0:-1], x, 2 * x[-1] - x[-2:-l - 2:-1]]
    y = np.zeros(len(x) * r)
    for m in range(r):
        if m == 0:
            c = (k == 0).astype(float)
        else:
            E = np.exp(1j * np.outer(w, k)) * np.sqrt(weights)[:, None]
            b = np.exp(1j * w * m / r) * np.sqrt(weights)
            c = np.linalg.lstsq(np.r_[E.real, E.imag], np.r_[b.real, b.imag], rcond=None)[0]
        for i in range(len(x)):
            y[i * r + m] = sum(c[j] * ext[i + l + k[j]] for j in range(2 * l) if i + l + k[j] < len(ext))
    return y


out["interp"] = [
    {"r": r, "n": l, "cutoff": a, "y": real(interp_reference(long[:30], r, l, a))}
    for r, l, a in [(4, 4, 0.5), (3, 3, 0.7), (2, 5, 0.6)]
]


def cola(w, noverlap, power):
    hop = len(w) - noverlap
    s = np.zeros(hop)
    for i in range(len(w)):
        s[i % hop] += w[i] ** power
    m = np.median(s)
    return {"median": float(m), "deviation": float(np.max(np.abs(s - m)))}


out["cola"] = [
    {"window": real(w), "noverlap": o, "ola": cola(w, o, 1), "wola": cola(w, o, 2), "scipy": bool(ss.check_COLA(w, len(w), o))}
    for w, o in [
        (ss.get_window("hann", 16), 8), (ss.get_window("hann", 16), 12), (ss.get_window("hamming", 15), 5),
        (np.ones(10), 5), (ss.get_window("blackman", 12, False), 7),
    ]
]

# ---------------------------------------------------------------- chirp z-transform
w1, a1 = 0.97 * np.exp(-0.3j), 1.1 * np.exp(0.2j)
sig = x[:17] + 1j * np.roll(x[:17], 3)
out["czt"] = {
    "x": cplx(sig), "w": [w1.real, w1.imag], "a": [a1.real, a1.imag],
    "default": cplx(ss.czt(sig)), "general": cplx(ss.czt(sig, 23, w1, a1)),
    "points": cplx(ss.czt_points(9, w1, a1)), "pointsDefault": cplx(ss.czt_points(6)),
    "axis0": [cplx(r) for r in ss.czt(x2, 5, axis=0)],
    "zoom": cplx(ss.zoom_fft(sig, [0.2, 0.7], 31)), "zoomEnd": cplx(ss.zoom_fft(sig, [10, 35], 12, fs=100, endpoint=True)),
    "zoomOne": cplx(ss.zoom_fft(sig, 0.4)), "zoomPoints": cplx(ss.ZoomFFT(17, [0.2, 0.7], 8).points()),
}

# ---------------------------------------------------------------- spline filters
def extended(f, m, *args):
    """SciPy on the image with mirrored copies on all sides, cut back to the image.

    SciPy stops the sum for the start value at 1e-6 and sums only once over the image, so its own
    result at the borders has errors up to 1e-3 for a strong smoothing.
    """
    n = 240
    return f(np.pad(m, n, mode="symmetric"), *args)[n:-n, n:-n]


def smooth_1d(x, lamb):
    """The two-sided impulse response of SciPy on the mirrored samples.

    `cspline1d` of SciPy 1.18.1 swaps the first two samples in its second start value, so its first
    coefficients are wrong by a few percent; the others agree up to the
    neglected sum over further mirror images. For lamb < 1/24 its poles are unstable.
    """
    from scipy.signal import _spline_filters as sf

    rho, omega = sf._coeff_smooth(lamb)
    if lamb < 1 / 24:
        rho = 1 / rho  # SciPy takes the pole outside the unit circle
    z = np.roots(np.polyadd([0, 1 / 6, 4 / 6, 1 / 6, 0], lamb * np.poly([1, 1, 1, 1])))
    assert np.min(np.abs(z - rho * np.exp(1j * omega))) < 1e-12
    k = np.arange(-400, 401)
    kernel = sf._hs(k, 1 - 2 * rho * np.cos(omega) + rho * rho, rho, omega)
    y = np.pad(x, 400, mode="symmetric")
    exact = np.array([kernel @ y[i : i + 801] for i in range(len(x))])
    if 0.1 < lamb < 1:
        assert np.max(np.abs(exact - ss.cspline1d(x, lamb))[-3:]) < 1e-8
    return exact


img = np.round(rng.standard_normal((9, 12)), 6)
newx = np.array([-3.2, -0.5, 0, 0.3, 4.75, 11.5, 24, 24.6, 27.1])
third = np.array([1.0, 4.0, 1.0]) / 6
c0, q0 = ss.cspline1d(x), ss.qspline1d(x)
big = np.round(rng.standard_normal((16, 18)), 5)
out["spline"] = {
    "x": real(x), "newx": real(newx), "cspline": real(c0), "qspline": real(q0),
    "csplineSmooth": [{"lamb": l, "c": real(smooth_1d(x, l))} for l in (0.02, 0.5, 5.0, 100.0)],
    "ceval": real(ss.cspline1d_eval(c0, newx)), "qeval": real(ss.qspline1d_eval(q0, newx)),
    "cevalStep": real(ss.cspline1d_eval(c0, newx * 0.5 + 2, dx=0.5, x0=2)),
    "img": real(img), "cspline2d": real(extended(ss.cspline2d, img)), "qspline2d": real(extended(ss.qspline2d, img)),
    "big": real(big), "cspline2dSmooth": real(extended(ss.cspline2d, big, 2.0)),
    "splineFilter": real(ss.sepfir2d(extended(ss.cspline2d, big, 5.0), third, third)), "splineFilter1": real(ss.sepfir2d(extended(ss.cspline2d, big, 0.5), third, third)),
    "gauss": [{"n": n, "y": real(ss.gauss_spline(newx, n))} for n in (0, 2, 3, 7)],
}

# ---------------------------------------------------------------- frequency transformations
b4, a4 = ss.butter(4, 0.4)
c3, d3 = ss.cheby1(3, 1, 0.25)
z3, p3, k3 = ss.cheby1(3, 1, 0.25, output="zpk")


def pair(ba):
    return {"b": real(ba[0]), "a": real(ba[1])}


def zpk(r):
    return {"z": cplx(r[0]), "p": cplx(r[1]), "k": float(r[2])}


out["transforms"] = {
    "butter": pair((b4, a4)), "cheby": pair((c3, d3)), "chebyZpk": zpk((z3, p3, k3)),
    "lp2lp": pair(ss.butter(4, 0.22)), "lp2hp": pair(ss.butter(4, 0.7, "high")),
    "lp2bp": pair(ss.butter(4, [0.3, 0.65], "band")), "lp2bs": pair(ss.butter(4, [0.3, 0.65], "stop")),
    "clp": pair(ss.cheby1(3, 1, 0.6)), "chp": pair(ss.cheby1(3, 1, 0.6, "high")),
    "cbp": pair(ss.cheby1(3, 1, [0.2, 0.5], "band")), "cbs": pair(ss.cheby1(3, 1, [0.2, 0.5], "stop")),
    "zlp": zpk(ss.cheby1(3, 1, 0.6, output="zpk")), "zhp": zpk(ss.cheby1(3, 1, 0.6, "high", output="zpk")),
    "zbp": zpk(ss.cheby1(3, 1, [0.2, 0.5], "band", output="zpk")), "zbs": zpk(ss.cheby1(3, 1, [0.2, 0.5], "stop", output="zpk")),
}


def coupled(b, a):
    """The two allpass denominators of an odd classical lowpass filter have alternate poles (Gaszi)."""
    p = np.roots(a)
    p = p[np.argsort(np.angle(p))]
    d = [np.real(np.poly(p[::2])), np.real(np.poly(p[1::2]))]
    d.sort(key=len, reverse=True)
    return [real(v) for v in d]


out["coupled"] = [
    dict(pair(f), d=coupled(*f))
    for f in [ss.butter(5, 0.3), ss.cheby1(3, 1, 0.25), ss.ellip(7, 0.5, 60, 0.35)]
]

# ---------------------------------------------------------------- designs from the response
wide = [0.3, 0.45, 0.6, 0.72]
n_low, wn_low = ss.ellipord(0.3, 0.4, 1, 60)
n_band, wn_band = ss.ellipord([0.35, 0.5], [0.25, 0.6], 1, 60)
n_c2, wn_c2 = ss.cheb2ord(0.3, 0.4, 1, 60)
win = lambda *a, **k: real(ss.firwin(*a, **k))
kw = []
for bands, gains, dev in [([0.3, 0.4], [1, 0], [0.01, 0.001]), ([0.2, 0.3, 0.6, 0.7], [0, 1, 0], [0.001, 0.01, 0.001]), ([0.3, 0.4], [0, 1], [0.01, 0.01])]:
    n, beta, *cut = octave(f"[n,w,b]=kaiserord({bands},{gains},{dev}); p([n b w]); disp('');")[0]
    kw.append(win(int(n) + 1, cut, window=("kaiser", beta), pass_zero=gains[0] == 1))
out["designs"] = {
    "firLow": win(31, 0.4, window="hann"), "firHigh": win(41, 0.6, pass_zero=False),
    "firBand": win(41, [0.3, 0.6], pass_zero=False), "firStop": win(41, [0.3, 0.6], pass_zero=True),
    "firBandHz": win(51, [100, 200], pass_zero=False, fs=1000),
    "ls": real(ss.firls(41, [0, 0.3, 0.4, 0.5, 0.6, 1], [0, 0, 1, 1, 0, 0], weight=[1.0, (1e-3 / ((10 ** 0.05 - 1) / (10 ** 0.05 + 1))) ** 2, 1.0])),
    "kaiserwin": kw,
    "butterLow": pair(ss.butter(5, 0.3)), "butterHigh": pair(ss.butter(4, 0.3, "high")),
    "butterBand": pair(ss.butter(3, [100, 200], "band", fs=1000)), "butterStop": pair(ss.butter(3, [0.2, 0.5], "stop")),
    "cheby1High": pair(ss.cheby1(5, 1, 0.4, "high")), "cheby2Stop": pair(ss.cheby2(3, 60, [0.3, 0.5], "stop")),
    "ellipLow": dict(pair(ss.ellip(n_low, 1, 60, wn_low)), n=int(n_low)),
    "ellipBand": dict(pair(ss.ellip(n_band, 1, 60, wn_band, "band")), n=int(2 * n_band)),
    "cheby2Low": dict(pair(ss.cheby2(n_c2, 60, wn_c2)), n=int(n_c2)),
    "notch": pair(ss.iirnotch(0.3, 30)), "peak": pair(ss.iirpeak(0.3, 30)), "notchWide": pair(ss.iirnotch(0.3, 0.3 / 0.05)),
    "peakWide": pair(ss.iirpeak(0.3, 0.3 / 0.05)),
    "halfbandButter": pair(ss.butter(7, 0.5)),
}

# Order-4 notch and peak: the bilinear image of the Butterworth band filter with the same edges
def band_edges(w0, bw):
    """Edges with the difference `bw` whose tangents have the product tan(pi w0 / 2)^2."""
    c, t = np.cos(np.pi * w0), np.tan(np.pi * bw / 2)
    # tan(w1/2) tan(w2/2) = tan(w0/2)^2 and w2 - w1 = bw
    f = lambda w1: np.tan(np.pi * w1 / 2) * np.tan(np.pi * (w1 + bw) / 2) - np.tan(np.pi * w0 / 2) ** 2
    w1 = opt.brentq(f, max(1e-9, w0 - bw), w0, xtol=1e-16, rtol=1e-15)
    return [w1, w1 + bw]


e = band_edges(0.3, 0.05)
out["designs"]["notch4"] = pair(ss.butter(2, e, "stop"))
out["designs"]["peak4"] = pair(ss.butter(2, e, "band"))


# ---------------------------------------------------------------- equiripple designs by linear programming
def minimax(n, bands, fixed=None, odd=False, density=60, low=None):
    """Smallest delta with |A(f) - D(f)| <= delta / W(f), and |A - D| <= bound where W is None.

    `bands` holds (f1, f2, a1, a2, weight, bound). `fixed` maps the distance from the center to a tap.
    `low` asks for A >= 0 on (f1, f2). Returns delta.
    """
    m = n // 2
    dist = np.arange(0, m + 1) if n % 2 == 0 else np.arange(0, m + 1) + 0.5
    scale = np.where(dist == 0, 1.0, 2.0)
    rows, rhs = [], []
    for f1, f2, d1, d2, w, bound in bands:
        g = np.linspace(f1, f2, max(2, int(density * (n + 1) * (f2 - f1)))) if f2 > f1 else np.array([f1])
        d = d1 + (d2 - d1) * (g - f1) / (f2 - f1) if f2 > f1 else np.array([d1])
        A = (np.sin if odd else np.cos)(np.pi * np.outer(g, dist)) * scale
        slack = np.zeros(len(g)) if w is None else np.full(len(g), -1 / w)
        limit = bound if w is None else 0.0
        rows += [np.c_[A, slack], np.c_[-A, slack]]
        rhs += [d + limit, -d + limit]
    if low:
        g = np.linspace(*low, 4000)
        A = np.cos(np.pi * np.outer(g, dist)) * scale
        rows.append(np.c_[-A, np.zeros(len(g))])
        rhs.append(np.zeros(len(g)))
    bounds = [(None, None)] * len(dist) + [(0, None)]
    for k, v in (fixed or {}).items():
        bounds[int(np.where(dist == k)[0][0])] = (v, v)
    r = opt.linprog(np.r_[np.zeros(len(dist)), 1.0], A_ub=np.vstack(rows), b_ub=np.concatenate(rhs), bounds=bounds, method="highs")
    return float(r.x[-1]) if r.status == 0 else None


def smallest(least, step, target, solve, limit=200):
    for n in range(least, limit, step):
        d = solve(n)
        if d is not None and d <= target:
            return n


low = lambda w: [(0, 0.4, 1, 1, w[0], 0), (0.5, 1, 0, 0, w[1], 0)]
multi = [(0, 0.2, 0, 0, 10, 0), (0.3, 0.5, 1, 1, 1, 0), (0.6, 1, 0.5, 0.25, 5, 0)]
nyq = lambda n, l: {k: (1 / l if k == 0 else 0.0) for k in range(0, n // 2 + 1, l)}
out["equiripple"] = {
    "firgr30": minimax(30, low([1, 10])), "firgr31": minimax(31, low([1, 10])), "multi": minimax(40, multi),
    "hilbert": minimax(24, [(0.1, 0.9, 1, 1, 1, 0)], odd=True),
    "minorder": smallest(40, 1, 1, lambda n: minimax(n, low([100, 1000]), density=40)),
    "mineven": smallest(40, 2, 1, lambda n: minimax(n, low([100, 1000]), density=40)),
    "constrained": minimax(30, [(0, 0.4, 1, 1, None, 0.01), (0.55, 1, 0, 0, 1, 0)]),
    "nyquist": minimax(38, [(1.25 / 4, 1, 0, 0, 1, 0)], nyq(38, 4)),
    "nyquistPositive": minimax(38, [(1.25 / 4, 1, 0, 0, 1, 0)], nyq(38, 4), low=(0, 1)),
    "halfband": minimax(30, [(0.6, 1, 0, 0, 1, 0)], nyq(30, 2)),
    "halfbandOrder": smallest(10, 4, 1e-3, lambda n: minimax(n, [(0.6, 1, 0, 0, 1, 0)], nyq(n, 2))),
    "interpolator": minimax(35, [(0, 0.8 / 4, 4, 4, 1, 0), (1.2 / 4, 2.8 / 4, 0, 0, 1, 0), (3.2 / 4, 1, 0, 0, 1, 0)]),
}


# ---------------------------------------------------------------- minimum phase, by the roots
def min_phase(r):
    z = np.roots(r)
    z = z[np.argsort(np.abs(z))][: len(z) // 2]
    h = np.real(np.poly(z))
    return h * np.sqrt(np.sum(r) / np.sum(h) ** 2)


base = ss.firwin(9, 0.4) + 0.002 * (np.arange(9) == 4)
out["minphase"] = {"r": real(np.convolve(base, base[::-1])), "h": None, "plain": real(base)}
r = np.convolve([1, -0.5, 0.3, 0.1], [0.1, 0.3, -0.5, 1])
out["minphase"] = {"r": real(r), "h": real(min_phase(r))}

# ---------------------------------------------------------------- Kaiser-window Nyquist and delay filters
def kaiser_nyquist(l, m, p, db):
    g = np.gcd(l, m)
    r = max(l, m) // g
    k = np.arange(-p * r, p * r + 1)
    return l / g / r * np.sinc(k / r) * np.kaiser(len(k), ss.kaiser_beta(db))


out["nyquistKaiser"] = [
    {"l": l, "m": m, "p": p, "db": db, "h": real(kaiser_nyquist(l, m, p, db))}
    for l, m, p, db in [(3, 2, 12, 80), (4, 6, 5, 60), (1, 4, 3, 40)]
]


# ---------------------------------------------------------------- least p-th designs
def lp_grid(f, edges, a, w, count):
    """The frequencies of the design: linspace over each band, ends included."""
    total = sum(edges[i + 1] - edges[i] for i in range(0, len(edges), 2))
    g = np.concatenate([
        np.linspace(edges[i], edges[i + 1], max(8, int(np.ceil(count * (edges[i + 1] - edges[i]) / total - 1e-12))) + 1)
        for i in range(0, len(edges), 2)
    ])
    return g, np.interp(g, f, a), np.interp(g, f, w)


def lp_objective(e, p):
    m = np.max(np.abs(e))
    return m * np.mean(np.abs(e / m) ** p) ** (1 / p)


def lp_magnitude(n, d, f, edges, a, w, p, starts):
    """Best p-norm over the starts: scipy least squares on |e|^(p/2) for p = 2, 4, ..., then BFGS."""
    g, want, weight = lp_grid(f, edges, a, w, 20 * (n + d + 1))
    z = np.exp(-1j * np.pi * g)

    def split(x):
        num = np.array([1.0])
        den = np.array([1.0])
        q = x[1:1 + n]
        for i in range(0, n - 1, 2):
            num = np.convolve(num, [1, q[i], q[i + 1]])
        if n % 2:
            num = np.convolve(num, [1, q[-1]])
        q = x[1 + n:]
        for i in range(0, d - 1, 2):
            c2 = np.tanh(q[i])
            den = np.convolve(den, [1, (1 + c2) * np.tanh(q[i + 1]), c2])
        if d % 2:
            den = np.convolve(den, [1, np.tanh(q[-1])])
        return x[0] * num, den

    def err(x):
        num, den = split(x)
        return weight * (np.abs(np.polyval(num[::-1], z) / np.polyval(den[::-1], z)) - want)

    best = np.inf
    for s in range(starts):
        x0 = np.r_[0.1, rng.uniform(-0.7, 0.7, n + d)]
        for q in [2] if p == 2 else [2, 4, 8]:
            fun = lambda x, q=q: np.sign(err(x)) * np.abs(err(x)) ** (q / 2)
            r = opt.least_squares(fun, x0, method="trf", xtol=1e-15, ftol=1e-15, gtol=1e-15, max_nfev=400)
            x0 = r.x
        best = min(best, lp_objective(err(x0), p))
    return float(best)


spec = ([0, 0.4, 0.5, 1], [0, 0.4, 0.5, 1], [1, 1, 0, 0], [1, 1, 10, 10])
out["leastP"] = {
    "iir2": lp_magnitude(4, 4, *spec, 2, 25), "iir8": lp_magnitude(4, 4, *spec, 8, 25), "iirOdd8": lp_magnitude(3, 5, *spec, 8, 25),
}
f_, e_, a_, w_ = [0, 0.3, 0.4, 1], [0, 0.3, 0.4, 1], [1, 1, 0, 0], [1, 1, 10, 10]
out["leastP"]["fir2"] = lp_magnitude(8, 0, f_, e_, a_, w_, 2, 25)
out["leastP"]["fir8"] = lp_magnitude(8, 0, f_, e_, a_, w_, 8, 25)


def lp_delay(n, f, edges, a, p, starts):
    g, want, _ = lp_grid(f, edges, a, np.ones(len(f)), 20 * (n + 1))
    w = np.pi * g

    def err(x):
        total = np.zeros(len(g))
        for i in range(0, n, 2):
            r, th = np.tanh(abs(x[i])), x[i + 1]
            for s in (1, -1):
                total += (1 - r * r) / (1 - 2 * r * np.cos(w - s * th) + r * r)
        return total - want - x[n]

    best = np.inf
    for s in range(starts):
        x0 = np.r_[np.ravel([[rng.uniform(0.3, 1.5), rng.uniform(0, np.pi * edges[-1])] for _ in range(n // 2)]), 3.0]
        for q in [2] if p == 2 else [2, 4, 8]:
            fun = lambda x, q=q: np.sign(err(x)) * np.abs(err(x)) ** (q / 2)
            r = opt.least_squares(fun, x0, xtol=1e-15, ftol=1e-15, gtol=1e-15, max_nfev=300)
            x0 = r.x
        best = min(best, lp_objective(err(x0), p))
    return float(best)


grid11 = [i / 20 for i in range(11)]
out["leastP"]["delay"] = {"f": grid11, "a": [4 * (1 - 4 * v * v) for v in grid11]}
out["leastP"]["delay"]["best2"] = lp_delay(4, grid11, [0, 0.5], out["leastP"]["delay"]["a"], 2, 20)
out["leastP"]["delay"]["best8"] = lp_delay(4, grid11, [0, 0.5], out["leastP"]["delay"]["a"], 8, 20)

fr = np.linspace(0, 1, 41)
z = np.exp(-1j * np.pi * fr)
target = np.exp(-1j * np.pi * fr * 2.5) / (1 + 6 * fr**2)
fun = lambda x: (lambda q: np.r_[q.real, q.imag])(np.polyval(x[3::-1], z) / np.polyval(np.r_[x[4:][::-1], 1], z) - target)
best = min(
    (opt.least_squares(fun, np.r_[rng.uniform(-0.3, 0.3, 4), 0.1, 0.1], xtol=1e-15, ftol=1e-15, gtol=1e-15, max_nfev=2000) for _ in range(20)),
    key=lambda r: r.cost if np.all(np.abs(np.roots(np.r_[1, r.x[4:]])) < 1) else np.inf,
)
out["iirls"] = {"f": real(fr), "h": cplx(target), "b": real(best.x[:4]), "a": [1.0] + real(best.x[4:])}

out["engines"] = {
    "python": platform.python_version(), "numpy": np.__version__, "scipy": scipy.__version__,
    "octave": octave("p(str2double(strsplit(version, '.'))); disp('');")[0],
    "octave signal": subprocess.run(
        ["octave", "--quiet", "--eval", "printf('%s', pkg('describe','signal'){1}.version)"], capture_output=True, text=True
    ).stdout,
}
path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(out, indent=None, separators=(",", ":")) + "\n")
print("wrote", path)
