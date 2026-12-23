#!/usr/bin/env python3
"""Reference values for the differential tests of #1698 and #1699 (spectra, linear prediction,
measurements; the wavelet rows are in ../signal-wavelets-1699).

Run: python signal-spectral-1698-ref.py   (writes signal-spectral-1698-ref.json next to this file)

Engines (recorded in the JSON): NumPy, SciPy, and GNU Octave with the signal package.

* SciPy rows: the SciPy function of the same name.
* MATLAB rows that Octave has (`levinson`, `aryule`, `arburg`, `lpc`, `pburg`, `pyulear`,
  `invfreqz`, `invfreqs`, `statelevels`, `pow2db`, `db2pow`, `rssq`, `peak2rms`): Octave.
* The other MATLAB and Mathcad rows have no engine on the build machine. Their documented definition
  is written out again here with NumPy and SciPy primitives (normal equations, brute-force search,
  crossing times by inversion of the known waveform). This code shares nothing with the package.
"""
from __future__ import annotations

import itertools
import json
import pathlib
import re
import subprocess
import warnings

import numpy as np
import scipy
import scipy.linalg as la
import scipy.optimize as opt
import scipy.signal as sig

warnings.simplefilter("ignore")
rng = np.random.default_rng(1698)


def cplx(arr):
    a = np.asarray(arr)
    if a.ndim == 0:
        return {"re": float(a.real), "im": float(a.imag)}
    return [cplx(v) for v in a]


def real(arr):
    return np.asarray(arr, dtype=float).tolist()


def ints(arr):
    return np.asarray(arr).astype(int).tolist()


def octave(script: str) -> dict[str, np.ndarray]:
    """Run Octave; `out(name, value)` prints a value with 17 digits."""
    prelude = """
    pkg load signal; warning('off', 'all');
    function out(name, v)
      printf('%s %d %d', name, rows(v), columns(v));
      printf(' %.17g', real(v(:)));
      if (iscomplex(v)) printf(' i'); printf(' %.17g', imag(v(:))); end
      printf('\\n');
    end
    """
    run = subprocess.run(
        ["octave-cli", "--no-gui", "--quiet", "--eval", prelude + script],
        capture_output=True, text=True, check=True,
    )
    values = {}
    for line in run.stdout.splitlines():
        parts = line.split(" ")
        name, r, c = parts[0], int(parts[1]), int(parts[2])
        rest = parts[3:]
        if "i" in rest:
            k = rest.index("i")
            v = np.array(rest[:k], float) + 1j * np.array(rest[k + 1:], float)
        else:
            v = np.array(rest, float)
        values[name] = v.reshape((c, r)).T
    return values


def mat(v) -> str:
    v = np.atleast_1d(np.asarray(v))
    if np.iscomplexobj(v):
        return "[" + " ".join(f"complex({a.real!r},{a.imag!r})".replace("np.float64", "") for a in v.tolist()) + "]"
    return "[" + " ".join(repr(float(a)) for a in v) + "]"


out: dict = {}

# ---------------------------------------------------------------- shared signals
N = 180
t = np.arange(N)
x = np.round(np.sin(2 * np.pi * 0.11 * t) + 0.5 * np.cos(2 * np.pi * 0.27 * t + 0.4)
             + 0.3 * rng.standard_normal(N) + 0.01 * t, 6)
y = np.round(sig.lfilter([0.5, 0.3, -0.2], [1, -0.4], x) + 0.1 * rng.standard_normal(N), 6)
out["signals"] = {"x": real(x), "y": real(y)}

# ---------------------------------------------------------------- rows 2, 3, 4, 13, 85, 88
per = {}
for name, kw in {
    "fs": dict(fs=2.0),
    "spectrum": dict(fs=50.0, scaling="spectrum", window="hann"),
    "linear": dict(fs=3.0, detrend="linear", window="hamming", nfft=256),
    "twosided": dict(fs=8.0, return_onesided=False, window=("kaiser", 5.0), detrend=False),
}.items():
    f, p = sig.periodogram(x, **kw)
    per[name] = {"f": real(f), "p": real(p)}
out["periodogram"] = per

wel = {}
for name, kw in {
    "fs": dict(fs=100.0, nperseg=64),
    "median": dict(fs=100.0, nperseg=32, noverlap=20, average="median", nfft=50),
    "spectrum": dict(fs=10.0, nperseg=40, scaling="spectrum", detrend="linear", window=("tukey", 0.3)),
    "twosided": dict(fs=10.0, nperseg=41, return_onesided=False, detrend=False, window="blackman"),
}.items():
    f, p = sig.welch(x, **kw)
    wel[name] = {"f": real(f), "p": real(p)}
out["welch"] = wel

# MATLAB pwelch: 8 segments with 50 % overlap, symmetric Hamming window, no detrending,
# nfft = max(256, 2^nextpow2(segment)).
seg = int(N / 4.5)
ham = sig.get_window("hamming", seg, fftbins=False)
kw = dict(fs=1.0, window=ham, noverlap=seg // 2, nfft=256, detrend=False)
f, p = sig.welch(x, **kw)
fc, pxy = sig.csd(x, y, **kw)
_, pyy = sig.welch(y, **kw)
out["pwelch"] = {
    "f": real(f), "p": real(p),
    "cpsd": cplx(np.conj(pxy)),              # MATLAB: X conj(Y); SciPy: conj(X) Y
    "h1": cplx(pxy / p), "h2": cplx(pyy / np.conj(pxy)),
}

spec = {}
for mode in ["psd", "complex", "magnitude", "angle", "phase"]:
    f, tt, s = sig.spectrogram(x, fs=20.0, nperseg=32, noverlap=20, mode=mode)
    spec[mode] = cplx(s.T) if mode == "complex" else real(s.T)
spec["f"], spec["t"] = real(f), real(tt)
f, tt, s = sig.spectrogram(x, fs=20.0, nperseg=30, noverlap=10, nfft=48, window="hann",
                           detrend="linear", scaling="spectrum")
spec["spectrum"] = real(s.T)
out["spectrogram"] = spec

# ---------------------------------------------------------------- rows 1, 45 and 1699: 3, 4, 5, 13
flat = np.round(x, 1)     # equal neighbours: plateaus
flat[40:43] = 3.0
pk = {"input": real(flat)}
for name, kw in {
    "plain": dict(),
    "all": dict(height=0.2, threshold=0.0, distance=3, prominence=0.4, width=1.0, plateau_size=1),
    "ranges": dict(height=(0.0, 1.5), prominence=(0.3, 2.0), wlen=25, width=(None, 4), rel_height=0.7),
    "distance": dict(distance=7),
    "plateau": dict(plateau_size=2),
}.items():
    peaks, props = sig.find_peaks(flat, **kw)
    pk[name] = {"peaks": ints(peaks), "props": {k: real(v) for k, v in props.items()}}
peaks = sig.find_peaks(flat)[0]
for wlen in [None, 15]:
    p, lb, rb = sig.peak_prominences(flat, peaks, wlen=wlen)
    pk[f"prominences{wlen or ''}"] = {"p": real(p), "l": ints(lb), "r": ints(rb)}
pk["argrelmax"] = [ints(sig.argrelmax(flat, order=o, mode=m)[0]) for o in (1, 3) for m in ("clip", "wrap")]
pk["argrelmin"] = [ints(sig.argrelmin(flat, order=o, mode=m)[0]) for o in (1, 3) for m in ("clip", "wrap")]
pk["argrelextrema"] = [ints(sig.argrelextrema(flat, np.greater_equal, order=2)[0]),
                       ints(sig.argrelextrema(flat, np.less_equal, order=2, mode="wrap")[0])]
grid = np.round(rng.standard_normal((6, 7)), 2)
pk["grid"] = real(grid)
pk["gridMax"] = [[ints(a) for a in sig.argrelmax(grid, axis=ax)] for ax in (0, 1)]
bumps = np.sin(np.arange(0, np.pi * 6, 0.05)) + 0.15 * np.sin(np.arange(0, np.pi * 6, 0.05) * 13)
bumps = np.round(bumps + 0.05 * rng.standard_normal(bumps.size), 5)
pk["bumps"] = real(bumps)
pk["cwt"] = [ints(sig.find_peaks_cwt(bumps, np.arange(1, 30))),
             ints(sig.find_peaks_cwt(bumps, np.arange(2, 20), min_snr=2, noise_perc=20, window_size=40)),
             ints(sig.find_peaks_cwt(bumps, np.arange(1, 25), gap_thresh=3, min_length=8))]
out["peaks"] = pk

# refinepeaks: QLS is the vertex of the parabola through three points. NLS fits a sinc^2 lobe; the
# data are samples of one lobe with a known centre, so the truth is known.
v = np.array([0.0, 1.0, 3.5, 3.0, 0.5, 0.2, 2.0, 2.2, 0.1])
refine = []
for i in (2, 7):
    c = np.polyfit([-1, 0, 1], v[i - 1:i + 2], 2)
    at = -c[1] / (2 * c[0])
    refine.append([i + at, float(np.polyval(c, at))])
c = np.polyfit([-1, 0, 1], np.log(v[1:4]), 2)
at = -c[1] / (2 * c[0])
logref = [2 + at, float(np.exp(np.polyval(c, at)))]
out["refinepeaks"] = {"y": real(v), "qls": refine, "log": logref}

# ---------------------------------------------------------------- rows 17, 18, 66, 67
out["decimate"] = {
    "iir4": real(sig.decimate(x, 4)),
    "iirOneWay": real(sig.decimate(x, 3, n=5, zero_phase=False)),
    "fir": real(sig.decimate(x, 4, ftype="fir")),
    "firOneWay": real(sig.decimate(x, 3, n=21, ftype="fir", zero_phase=False)),
}
two = np.round(x[:60].reshape(5, 12), 4)
# SciPy ignores bp for type="constant"; MATLAB detrend(x, 0, bp) removes the mean of each part.
parts = lambda v, bp: np.concatenate([p - p.mean(0) for p in np.split(v, bp)])
out["detrend"] = {
    "grid": real(two),
    "bp": real(sig.detrend(x, bp=[40, 100])),
    "bpLast": real(sig.detrend(x[:20], bp=[10, 19])),
    "constantBp": real(parts(x, [7, 60])),
    "rows": real(sig.detrend(two)),
    "columns": real(sig.detrend(two, axis=0)),
    "columnsConstantBp": real(parts(two, [2])),
}
pads = {p: real(sig.resample_poly(x[:50], 3, 2, padtype=p))
        for p in ["constant", "line", "mean", "median", "maximum", "minimum", "symmetric",
                  "reflect", "edge", "wrap", "smooth", "antisymmetric", "antireflect"]}
out["resample"] = {
    "poly": pads,
    "down": real(sig.resample_poly(x, 2, 5)),
    "window": real(sig.resample_poly(x, 5, 3, window=("kaiser", 8.0))),
    "coefficients": real(sig.resample_poly(x, 2, 1, window=[0.25, 0.5, 0.25])),
    "fourier": real(sig.resample(x, 75)),
    "fourierUp": real(sig.resample(x[:31], 50)),
    "fourierWindow": real(sig.resample(x, 60, window="hamming")),
}

# ---------------------------------------------------------------- linear prediction
r = np.correlate(x, x, "full")[N - 1:N + 8] / N
o = octave(f"""
x = {mat(x)}'; r = {mat(r)};
[a, e, k] = levinson(r, 6); out('lev_a', a); out('lev_e', e); out('lev_k', k(:));
[a, e, k] = aryule(x, 5); out('yule_a', a); out('yule_e', e); out('yule_k', k(:));
[a, e, k] = arburg(x', 5); out('burg_a', a); out('burg_e', e); out('burg_k', k(:));
[a, g] = lpc(x, 4); out('lpc_a', a); out('lpc_g', g);
[p, w] = pburg(x, 5, 128, 10); out('pburg', p); out('pburg_f', w);
[p, w] = pyulear(x, 5, 128, 10); out('pyulear', p);
""")
lp = {k: real(v.ravel()) for k, v in o.items()}
lp["r"] = real(r)


def least_squares_ar(x, p, both):
    """Covariance (forward) or modified covariance (forward and backward) AR model."""
    n = len(x)
    A = np.array([[x[i - j] for j in range(1, p + 1)] for i in range(p, n)])
    b = x[p:n]
    if both:
        B = np.array([[x[i + j] for j in range(1, p + 1)] for i in range(0, n - p)])
        A = np.vstack([A, B])
        b = np.concatenate([b, x[:n - p]])
    c = np.linalg.lstsq(A, -b, rcond=None)[0]
    res = b + A @ c
    return np.concatenate([[1.0], c]), float(np.mean(res ** 2))


def ar_density(a, e, nfft, fs):
    w, h = sig.freqz([1.0], a, worN=nfft, whole=True)
    k = np.arange(nfft // 2 + 1)
    side = np.where((k == 0) | (2 * k == nfft), 1.0, 2.0)
    return side * e * np.abs(h[: k.size]) ** 2 / fs


for name, both in (("cov", False), ("mcov", True)):
    a, e = least_squares_ar(x, 4, both)
    lp[f"{name}_a"], lp[f"{name}_e"] = real(a), e
    lp[f"p{name}"] = real(ar_density(a, e, 128, 10.0))

# Conversions: the polynomial and the autocorrelation are tied by the Toeplitz normal equations.
k = np.array([0.3, -0.5, 0.2, 0.7])
a = np.array([1.0])
for kk in k:
    ext = np.append(a, 0.0)
    a = ext + kk * ext[::-1]
r0 = 2.0
e = r0 * np.prod(1 - k ** 2)
# Unknown r[1..p] from  sum_j a_j r[|i-j|] = e delta_i  with r[0] known.
p = len(k)
M = np.zeros((p, p))
b = np.zeros(p)
for i in range(1, p + 1):
    for j in range(p + 1):
        lag = abs(i - j)
        if lag == 0:
            b[i - 1] -= a[j] * r0
        else:
            M[i - 1, lag - 1] += a[j]
r_of_k = np.concatenate([[r0], np.linalg.solve(M, b)])
P = np.append(a, 0) + np.append(0, a[::-1])
Q = np.append(a, 0) - np.append(0, a[::-1])
ang = np.angle(np.concatenate([np.roots(P), np.roots(Q)]))
lsf = np.sort(ang[(ang > 1e-9) & (ang < np.pi - 1e-9)])
ap = np.array([1.0])
ladder = [ap]
for kk in k:
    ext = np.append(ap, 0.0)
    ap = ext + kk * ext[::-1]
    ladder.append(ap)
lp["conversions"] = {
    "k": real(k), "r0": r0, "a": real(a), "e": float(e), "r": real(r_of_k), "lsf": real(lsf),
    "is": real(2 / np.pi * np.arcsin(k)), "lar": real(-2 * np.arctanh(-k)),
    "ladder": [real(v) for v in ladder],
    "errors": real(r0 * np.concatenate([[1.0], np.cumprod(1 - k ** 2)])),
}
out["prediction"] = lp

# ---------------------------------------------------------------- rows 30, 31, 57, 87
b0, a0 = np.array([0.4, -0.1, 0.25]), np.array([1.0, -0.9, 0.5])
h = sig.lfilter(b0, a0, np.eye(1, 40)[0])
noisy = np.round(h + 0.02 * rng.standard_normal(h.size), 8)
nb, na = 2, 2
H = la.toeplitz(noisy, np.concatenate([[noisy[0]], np.zeros(na)]))
ap = np.concatenate([[1.0], np.linalg.lstsq(H[nb + 1:, 1:], -H[nb + 1:, 0], rcond=None)[0]])
bp = H[:nb + 1] @ ap


def steiglitz(y, u, nb, na, iterations, a):
    for _ in range(iterations):
        yf, uf = sig.lfilter([1.0], a, y), sig.lfilter([1.0], a, u)
        cols = [-np.concatenate([np.zeros(j), yf[: len(y) - j]]) for j in range(1, na + 1)]
        cols += [np.concatenate([np.zeros(j), uf[: len(y) - j]]) for j in range(nb + 1)]
        c = np.linalg.lstsq(np.stack(cols, 1), yf, rcond=None)[0]
        a, b = np.concatenate([[1.0], c[:na]]), c[na:]
    return b, a


unit = np.eye(1, 40)[0]
bs, as_ = steiglitz(noisy, unit, nb, na, 5, ap)
u = np.round(rng.standard_normal(60), 5)
yio = np.round(sig.lfilter(b0, a0, u) + 0.01 * rng.standard_normal(60), 8)
bu, au = steiglitz(yio, u, nb, na, 3, np.array([1.0, -0.5, 0.2]))
w = np.linspace(0.05, 3.0, 40)
hz = sig.freqz(b0, a0, w)[1] + 0.01 * (rng.standard_normal(40) + 1j * rng.standard_normal(40))
hz = np.round(hz.real, 8) + 1j * np.round(hz.imag, 8)
weight = np.round(1 + rng.random(40), 4)


def equation_error(h, w, wt, nb, na, basis, lead):
    """min sum wt |B - A H|^2 with one coefficient of A fixed at 1."""
    zb = np.stack([basis(w, nb - j if lead == "s" else j) for j in range(nb + 1)], 1)
    za = np.stack([basis(w, na - j if lead == "s" else j) for j in range(na + 1)], 1)
    A = np.hstack([zb, -(za[:, 1:].T * h).T])
    rhs = za[:, 0] * h
    s = np.sqrt(wt)[:, None]
    Ar = np.vstack([(A * s).real, (A * s).imag])
    br = np.concatenate([(rhs * s[:, 0]).real, (rhs * s[:, 0]).imag])
    c = np.linalg.lstsq(Ar, br, rcond=None)[0]
    return c[: nb + 1], np.concatenate([[1.0], c[nb + 1:]])


def output_error(h, w, wt, start, resp, nb):
    f = lambda c: np.sqrt(np.concatenate([wt, wt])) * np.concatenate(
        [(resp(c, w) - h).real, (resp(c, w) - h).imag])
    s = opt.least_squares(f, start, method="lm", xtol=1e-15, ftol=1e-15, gtol=1e-15)
    return s.x


zpow = lambda w, k: np.exp(-1j * w * k)
spow = lambda w, k: (1j * w) ** k
bz, az = equation_error(hz, w, weight, 2, 2, zpow, "z")
cz = output_error(hz, w, weight, np.concatenate([bz, az[1:]]),
                  lambda c, w: sig.freqz(c[:3], np.concatenate([[1], c[3:]]), w)[1], 2)
bs0, as0 = np.array([1.0, 2.0]), np.array([1.0, 0.8, 4.0])
ws = np.linspace(0.1, 6, 40)
hs = sig.freqs(bs0, as0, ws)[1] + 0.005 * (rng.standard_normal(40) + 1j * rng.standard_normal(40))
hs = np.round(hs.real, 8) + 1j * np.round(hs.imag, 8)
bq, aq = equation_error(hs, ws, np.ones(40), 1, 2, spow, "s")
cs = output_error(hs, ws, np.ones(40), np.concatenate([bq, aq[1:]]),
                  lambda c, w: sig.freqs(c[:2], np.concatenate([[1], c[2:]]), w)[1], 1)
out["rational"] = {
    "h": real(noisy), "prony": {"b": real(bp), "a": real(ap)},
    "stmcb": {"b": real(bs), "a": real(as_)},
    "u": real(u), "y": real(yio), "stmcbInput": {"b": real(bu), "a": real(au)},
    "wz": real(w), "hz": cplx(hz), "weight": real(weight),
    "invfreqz": {"b": real(bz), "a": real(az)},
    "invfreqzBest": {"b": real(cz[:3]), "a": real(np.concatenate([[1], cz[3:]]))},
    "ws": real(ws), "hs": cplx(hs), "invfreqs": {"b": real(bq), "a": real(aq)},
    "invfreqsBest": {"b": real(cs[:2]), "a": real(np.concatenate([[1], cs[2:]]))},
}

# ---------------------------------------------------------------- rows 46, 50, 70, 71 and 1699: 21
ts = np.arange(60)
z = np.round(np.exp(2j * np.pi * 0.1 * ts) + 0.7 * np.exp(1j * (2 * np.pi * 0.23 * ts + 1))
             + 0.05 * (rng.standard_normal(60) + 1j * rng.standard_normal(60)), 6)


def noise_space(data, p, m, corr=None):
    if corr is None:
        X = np.lib.stride_tricks.sliding_window_view(data, m)
        corr = X.T @ X.conj() / X.shape[0]
    val, vec = np.linalg.eigh(corr)
    order = np.argsort(val)[::-1]
    return corr, val[order], vec[:, order[p:]]


def pseudo(val, V, p, nfft, weighted):
    e = np.exp(2j * np.pi * np.outer(np.arange(nfft) / nfft, np.arange(V.shape[0])))
    w = 1 / val[p:] if weighted else np.ones(val.size - p)
    return 1 / (np.abs(e.conj() @ V) ** 2 @ w)


def rooted(corr, val, V, p, weighted):
    w = 1 / val[p:] if weighted else np.ones(val.size - p)
    C = (V * w) @ V.conj().T
    m = C.shape[0]
    # e(z)^H C e(z) with e = [1, z, z^2, ...]: the coefficient of z^(j-i) is C[i, j].
    c = np.array([np.trace(C, offset=d) for d in range(m - 1, -m, -1)])
    roots = np.roots(c)
    inside = roots[np.abs(roots) < 1]
    best = inside[np.argsort(1 - np.abs(inside))][:p]
    f = np.angle(best) / (2 * np.pi)
    noise = np.mean(val[p:])
    # Powers: v_i^H R v_i = lambda_i = sum_k P_k |e_k^H v_i|^2 + noise, for the signal vectors.
    vs = np.linalg.eigh(corr)[1][:, ::-1][:, :p]
    E = np.exp(2j * np.pi * np.outer(np.arange(m), f))
    A = np.abs(vs.conj().T @ E) ** 2
    # For real data the columns of f and -f are equal: the minimum-norm solution splits the power.
    P = np.linalg.lstsq(A, val[:p] - noise, rcond=1e-6)[0]
    return f, P


sub = {"z": cplx(z)}
for name, data, p, m in (("complex", z, 2, 8), ("real", x - x.mean(), 4, 12)):
    corr, val, V = noise_space(data, p, m)
    nfft = 64
    keep = nfft if name == "complex" else nfft // 2 + 1
    fm, Pm = rooted(corr, val, V, p, False)
    fe, Pe = rooted(corr, val, V, p, True)
    sub[name] = {
        "p": p, "m": m, "values": real(val),
        "music": real(pseudo(val, V, p, nfft, False)[:keep]),
        "eig": real(pseudo(val, V, p, nfft, True)[:keep]),
        "rootmusic": [real(fm[np.argsort(fm)]), real(Pm[np.argsort(fm)])],
        "rooteig": [real(fe[np.argsort(fe)]), real(Pe[np.argsort(fe)])],
    }
out["subspace"] = sub

# ---------------------------------------------------------------- rows 47, 49, 51 and 1699: 14
tu = np.sort(np.round(rng.random(50) * 40, 4))
yu = np.round(np.sin(2 * np.pi * 0.6 * tu) + 0.4 * rng.standard_normal(50), 5)


def lomb(tt, yy, f):
    """Least-squares fit of a sinusoid: the drop in the residual sum of squares."""
    A = np.stack([np.cos(2 * np.pi * f * tt), np.sin(2 * np.pi * f * tt)], 1)
    c = np.linalg.lstsq(A, yy, rcond=1e-10)[0]
    return yy @ yy - np.sum((yy - A @ c) ** 2)


yc = yu - yu.mean()
ts_mean = (tu[-1] - tu[0]) / 49
step = 1 / (4 * 50 * ts_mean)
fl = np.arange(1, int(np.floor(1 / (2 * ts_mean) / step * (1 + 1e-15))) + 1) * step
raw = np.array([lomb(tu, yc, f) for f in fl])
var = np.var(yu, ddof=1)
M = 2 * fl.size / 4
out["plomb"] = {
    "t": real(tu), "y": real(yu), "f": real(fl), "psd": real(raw * ts_mean), "power": real(raw / 50),
    "normalized": real(raw / (2 * var)),
    "levels": real(-np.log(1 - np.array([0.5, 0.95]) ** (1 / M))),
}


def thomson(x, nw, k, nfft, fs, method):
    n = len(x)
    w, lam = sig.windows.dpss(n, nw, k, return_ratios=True)
    S = np.abs(np.fft.fft(w * x, nfft)) ** 2
    S = S[:, : nfft // 2 + 1]
    if method == "unity":
        P = S.mean(0)
    elif method == "eigen":
        P = (lam[:, None] * S).sum(0) / k
    else:
        s2 = x @ x / n
        P = np.empty(S.shape[1])
        for i in range(S.shape[1]):
            def g(q):
                b = q / (q * lam + s2 * (1 - lam))
                return np.sum(b ** 2 * lam * S[:, i]) / np.sum(b ** 2 * lam) - q
            lo, hi = S[:, i].min() * (1 - 1e-12), S[:, i].max() * (1 + 1e-12)
            P[i] = opt.brentq(g, lo, hi, xtol=1e-300, rtol=1e-14)
    idx = np.arange(P.size)
    return P * np.where((idx == 0) | (2 * idx == nfft), 1, 2) / fs


out["pmtm"] = {m: real(thomson(x, 3.5, 6, 200, 5.0, m)) for m in ("adapt", "eigen", "unity")}

G = 10 ** 0.3
fs = 48000.0
xo = np.round(rng.standard_normal(1200), 3)
centers = 1000 * G ** (np.arange(-2, 4) / 1)
edges = np.stack([centers / G ** 0.5, centers * G ** 0.5], 1)
band = [float(np.mean(sig.sosfilt(sig.butter(3, 2 * e / fs, "bandpass", output="sos"), xo) ** 2)) for e in edges]
fg = np.linspace(0, 24000, 241)
pg = np.round(1e-3 / (1 + (fg / 3000) ** 2), 9)
half = 50.0
cum_f = np.concatenate([[0], fg[:-1] + half, [24000]])
cum = np.concatenate([[0], np.cumsum(pg * np.diff(cum_f))])


def a_weight(f):
    """IEC 61672-1 from its pole frequencies."""
    f1, f2, f3, f4 = 20.6, 107.7, 737.9, 12194.0
    ra = f4 ** 2 * f ** 4 / ((f ** 2 + f1 ** 2) * np.sqrt((f ** 2 + f2 ** 2) * (f ** 2 + f3 ** 2)) * (f ** 2 + f4 ** 2))
    return ra


ga = (a_weight(fg) / a_weight(1000.0)) ** 2
cum_a = np.concatenate([[0], np.cumsum(pg * ga * np.diff(cum_f))])
third = 1000 * G ** (np.arange(-3, 4) / 3)
sixth = 1000 * 2 ** ((np.arange(-3, 3) * 2 + 1) / 12)
out["octave"] = {
    "x": real(xo), "centers": real(centers), "edges": real(edges), "power": band,
    "psd": real(pg), "f": real(fg),
    "psdPower": real([np.interp(e[1], cum_f, cum) - np.interp(e[0], cum_f, cum) for e in edges]),
    "psdA": real([np.interp(e[1], cum_f, cum_a) - np.interp(e[0], cum_f, cum_a) for e in edges]),
    "third": real(third), "sixthBase2": real(sixth),
}

# ---------------------------------------------------------------- rows 7, 14, 19, 21, 25, 26, 27, 74
p1 = np.array([1.0, 3, 4, 2, 0, 1, 5, 2])
p2 = np.array([1.0, 1, 3, 4, 2, 2, 1, 5, 3])


def paths(n, m):
    """Every monotone alignment path from (0, 0) to (n - 1, m - 1)."""
    def grow(i, j):
        if i == n - 1 and j == m - 1:
            yield [(i, j)]
            return
        for di, dj in ((1, 1), (1, 0), (0, 1)):
            if i + di < n and j + dj < m:
                for rest in grow(i + di, j + dj):
                    yield [(i, j)] + rest
    return grow(0, 0)


sq = lambda a, b: (a - b) ** 2
ab = lambda a, b: abs(a - b)
kl = lambda a, b: (a - b) * (np.log(a) - np.log(b))
short1, short2 = p1[:6], p2[:7]
all_paths = list(paths(6, 7))
best = lambda f, a, b, ps: float(min(sum(f(a[i], b[j]) for i, j in q) for q in ps))
slope = 6 / 5
near = [q for q in all_paths if all(min(abs(j - i * slope), abs(j - i * slope) / slope) <= 1 for i, j in q)]
two1 = np.array([[1.0, 2, 4, 3, 1], [0, 1, 1, 5, 2]])
two2 = np.array([[1.0, 3, 4, 1, 1], [1, 1, 2, 4, 2]])
multi = float(min(sum(np.sqrt(np.sum((two1[:, i] - two2[:, j]) ** 2)) for i, j in q) for q in paths(5, 5)))


def edit(a, b, tol):
    from functools import lru_cache

    @lru_cache(None)
    def d(i, j):
        if i == 0 or j == 0:
            return i + j
        return min(d(i - 1, j - 1) + (abs(a[i - 1] - b[j - 1]) > tol), d(i - 1, j) + 1, d(i, j - 1) + 1)
    return d(len(a), len(b))


def changes(x, cost, k, gap):
    n = len(x)
    best = (np.inf, None)
    for cut in itertools.combinations(range(gap, n - gap + 1), k):
        c = (0,) + cut + (n,)
        if min(np.diff(c)) < gap:
            continue
        v = sum(cost(x[i:j]) for i, j in zip(c, c[1:]))
        if v < best[0] - 1e-12:
            best = (v, list(cut))
    return best


step_x = np.round(np.concatenate([rng.normal(0, 1, 9), rng.normal(4, 1, 8), rng.normal(1, 3, 9)]), 4)
costs = {
    "mean": lambda s: float(np.sum((s - s.mean()) ** 2)),
    "rms": lambda s: float(s.size * np.log(np.mean(s ** 2))),
    "std": lambda s: float(s.size * np.log(np.var(s))) if np.var(s) > 0 else -np.inf,
    "linear": lambda s: float(np.sum((s - np.polyval(np.polyfit(np.arange(s.size), s, 1), np.arange(s.size))) ** 2)),
}
cp = {}
for name, f in costs.items():
    gap = 1 if name == "mean" else 3
    v, pts = changes(step_x, f, 2, gap)
    cp[name] = {"points": pts, "residual": v, "gap": gap}
penal = min(((changes(step_x, costs["mean"], k, 1)[0] + 12.0 * k, k) for k in range(5)))
v, pts = changes(step_x, costs["mean"], penal[1], 1) if penal[1] else (costs["mean"](step_x), [])
cp["threshold"] = {"points": pts, "residual": v}
data = np.round(np.concatenate([x[:20], x[60:75] * 1.0, x[20:40]]), 6)
pattern = x[60:75]
dist = np.array([np.sum((data[i:i + 15] - pattern) ** 2) for i in range(len(data) - 14)])
dist_abs = np.array([np.sum(np.abs(data[i:i + 15] - pattern)) for i in range(len(data) - 14)])
minima = [i for i in range(dist_abs.size) if (i == 0 or dist_abs[i - 1] > dist_abs[i])
          and (i == dist_abs.size - 1 or dist_abs[i + 1] > dist_abs[i])]
minima.sort(key=lambda i: dist_abs[i])
query = np.array([1.0, 4, 2])
text = np.array([0.0, 1, 1, 4, 3, 0, 1, 5, 2, 0])
warp = {}
for stop in range(len(text)):
    v = [(best(sq, text[s:stop + 1], query, paths(stop + 1 - s, 3)), s) for s in range(stop + 1)]
    warp[stop] = min(v)[0]
cs_x = np.round(np.concatenate([rng.normal(2, 1, 40), rng.normal(3.5, 1, 40)]), 5)
m0, s0 = cs_x[:25].mean(), cs_x[:25].std(ddof=1)
up, lo = [0.0], [0.0]
for vv in cs_x[1:]:
    up.append(max(0, up[-1] + vv - m0 - s0 / 2))
    lo.append(min(0, lo[-1] + vv - m0 + s0 / 2))
up, lo = np.array(up), np.array(lo)
out["alignment"] = {
    "p1": real(short1), "p2": real(short2),
    "dtw": {"squared": best(sq, short1, short2, all_paths), "absolute": best(ab, short1, short2, all_paths),
            "symmkl": best(kl, short1 + 1, short2 + 1, all_paths), "band": best(ab, short1, short2, near),
            "twoChannels": multi},
    "two1": real(two1), "two2": real(two2),
    "edr": [edit(p1, p2, tol) for tol in (0.0, 0.5, 1.0, 2.0)], "e1": real(p1), "e2": real(p2),
    "steps": real(step_x), "changes": cp,
    "data": real(data), "pattern": real(pattern), "distance": float(dist.min()), "start": int(dist.argmin()),
    "top3": {"start": minima[:3], "distance": real(dist_abs[minima[:3]])},
    "text": real(text), "query": real(query), "warp": [float(warp[s]) for s in range(len(text))],
    "cusum": {"x": real(cs_x), "upper": real(up), "lower": real(lo),
              "first": int(np.argmax(up > 5 * s0)), "all": ints(np.flatnonzero(up > 3 * s0))},
}

# ---------------------------------------------------------------- rows 15, 16, 22, 23, 44, 55, 72, 86
clean = np.repeat([0.0, 5.0, 0.0, 5.0], 25) + np.round(0.1 * rng.standard_normal(100), 4)
o = octave(f"""
v = [0.001 0.5 1 20 1e6]; out('pow2db', pow2db(v)); out('db2pow', db2pow([-30 0 3 47]));
x = {mat(x)}; out('rssq', rssq(x)); out('peak2rms', peak2rms(x));
c = {mat(clean)}; [l, h, b] = statelevels(c); out('levels', l(:)'); out('hist', h(:)'); out('bins', b(:)');
[l] = statelevels(c, 40, 'mean'); out('levels_mean', l(:)');
[l] = statelevels(c, 50, 'mode', [-1 6]); out('levels_bounds', l(:)');
""")
xc = x - x.mean()
amp = np.abs(sig.hilbert(xc))
rms = np.array([np.sqrt(np.mean(xc[max(0, i - 4):i + 4] ** 2)) for i in range(N)])
fl_n = 31
tk = ((1 - fl_n) / 2 + np.arange(fl_n)) / 2
hk = np.sinc(tk) * np.exp(1j * np.pi * tk) * np.kaiser(fl_n, 8)
hk = hk / hk.real.sum()
fir = np.abs(np.convolve(xc, hk)[(fl_n - 1) // 2:][:N])
# MATLAB drops the peaks within np = 11 samples of a larger one.
pks = sig.find_peaks(x, distance=12)[0]
low = sig.find_peaks(-x, distance=12)[0]
from scipy.interpolate import CubicSpline
envs = {}
zc = z - 0.3
for name, (sgn, kw) in {
    "default": (x, dict()),
    "band": (x, dict(bp_in=(5, 22), residual="all")),
    "resampled": (x, dict(bp_in=(3, 25), n_out=80, residual="lowpass")),
    "shorter": (x, dict(bp_in=(3, 17), n_out=40, residual="all")),
    "squared": (x, dict(bp_in=(4, 20), squared=True, residual=None)),
    "complex": (zc, dict(bp_in=(-10, 12), residual="all")),
    "complexUp": (zc, dict(bp_in=(-20, None), n_out=90, residual="lowpass")),
}.items():
    sgn = sgn[:60]
    e = sig.envelope(sgn, **kw)
    if kw.get("residual", "lowpass") is None:
        envs[name] = {"envelope": real(e)}
    else:
        envs[name] = {"envelope": real(e[0]), "residual": cplx(e[1]) if np.iscomplexobj(sgn) else real(e[1])}
gw = sig.windows.hamming(33)
out["levels"] = {
    **{k: real(v.ravel()) for k, v in o.items()}, "clean": real(clean),
    "enbw": [float(33 * np.sum(gw ** 2) / gw.sum() ** 2), float(1000 * np.sum(gw ** 2) / gw.sum() ** 2)],
    "envelope": {"mean": float(x.mean()), "analytic": real(amp), "rms": real(rms), "fir": real(fir),
                 "upper": real(CubicSpline(pks, x[pks])(t)), "lower": real(CubicSpline(low, x[low])(t))},
    "bandpass": envs,
}
ev = np.round(np.cumsum(rng.random(30) + 0.6), 5)
s1, p1_ = sig.vectorstrength(ev, 1.1)
s2, p2_ = sig.vectorstrength(ev, [1.1, 0.7, 2.0])
out["vectorstrength"] = {"events": real(ev), "one": [float(s1), float(p1_)], "many": [real(s2), real(p2_)]}

# ---------------------------------------------------------------- rows 12, 37, 38, 40, 56
f, p = sig.periodogram(x, fs=100.0, window=sig.get_window("hamming", N, fftbins=False), detrend=False)
sel = (f >= f[f <= 10].max()) & (f <= f[f >= 25].min())
f, q = sig.periodogram(x, fs=100.0, window="boxcar", detrend=False)
width = np.full(f.size, f[1])
pw = q * width
edge = np.concatenate([[f[0]], (f[1:] + f[:-1]) / 2, [f[-1]]])
cum = np.concatenate([[0], np.cumsum(pw)])
inv = lambda target: float(np.interp(target, cum, edge))
insel = (f >= f[f <= 10].max()) & (f <= f[f >= 25].min())
lo10, hi25 = np.interp([10, 25], edge, cum)
smooth_f = np.linspace(0, 50, 251)
smooth_p = np.exp(-((smooth_f - 20) / 4) ** 2 / 2)
out["bands"] = {
    "power": float(np.mean(x ** 2)), "bandpower": float(np.sum(p[sel]) * f[1]),
    "meanfreq": float(np.sum(f * pw) / pw.sum()), "total": float(pw.sum()),
    "meanfreqBand": float(np.sum((f * pw)[insel]) / pw[insel].sum()),
    "medfreq": inv(cum[-1] / 2), "medfreqBand": inv((lo10 + hi25) / 2),
    "obw": [inv(cum[-1] * 0.005), inv(cum[-1] * 0.995)],
    "obw80": [inv(cum[-1] * 0.1), inv(cum[-1] * 0.9)],
    # A Gaussian density: the half-power points are known in closed form.
    "gaussF": real(smooth_f), "gaussP": real(smooth_p),
    "gauss3dB": float(2 * 4 * np.sqrt(2 * np.log(2))), "gauss10dB": float(2 * 4 * np.sqrt(2 * np.log(10))),
}

# ---------------------------------------------------------------- rows 80-84, 28, 29
fsr = 1000.0
frames = []
wh = sig.get_window("hamming", 30, fftbins=True)
for s in range(0, N - 30 + 1, 10):
    frames.append(np.abs(np.fft.rfft(x[s:s + 30] * wh)) ** 2)
F = np.array(frames)
ff = np.fft.rfftfreq(30, 1 / fsr)
prob = F / F.sum(1, keepdims=True)
mu = prob @ ff
sd = np.sqrt((prob * (ff - mu[:, None]) ** 2).sum(1))
zz = (ff - mu[:, None]) / sd[:, None]
ph = np.unwrap(np.angle(sig.hilbert(x)))
P2 = rng.random((4, 6)) + 0.1
f6 = np.array([0.0, 1, 2, 4, 5, 7])
q2 = P2 / P2.sum(1, keepdims=True)
m2 = q2 @ f6
out["shape"] = {
    "crest": real(F.max(1) / F.mean(1)),
    "entropy": real(-(prob * np.log(prob)).sum(1) / np.log(ff.size)),
    "flatness": real(np.exp(np.log(F).mean(1)) / F.mean(1)),
    "kurtosis": real((prob * zz ** 4).sum(1)), "skewness": real((prob * zz ** 3).sum(1)),
    "centroid": real(mu), "spread": real(sd),
    "hilbert": real(np.diff(ph) * 100 / (2 * np.pi)),
    "tf": real(P2), "tfF": real(f6), "tfMean": real(m2),
    "tfWidth": real(np.sqrt((q2 * (f6 - m2[:, None]) ** 2).sum(1))),
}

# ---------------------------------------------------------------- 1699: 10, 27, 23
fft = {}
win = sig.windows.gaussian(24, 5.0)
cwin = win * np.exp(1j * np.arange(24) * 0.2)
for name, (wn, hop, kw, data) in {
    "onesided": (win, 6, dict(), x), "scaled": (win, 7, dict(fft_mode="onesided2X", scale_to="psd", mfft=32), x),
    "magnitude": (win, 5, dict(fft_mode="onesided2X", scale_to="magnitude", phase_shift=None, mfft=27), x),
    "centered": (cwin, 6, dict(fft_mode="centered", phase_shift=3), z),
    "twosided": (cwin, 5, dict(fft_mode="twosided", mfft=31, scale_to="psd"), z),
    "zeroEnds": (np.concatenate([np.zeros(5), win, np.zeros(9)]), 4, dict(), x),
}.items():
    ob = sig.ShortTimeFFT(wn.copy(), hop, 20.0, **kw)
    data = data[:36]
    n = len(data)
    entry = {
        "S": cplx(ob.stft(data)), "f": real(ob.f), "t": real(ob.t(n)), "dual": cplx(ob.dual_win),
        "win": cplx(ob.win),
        "ints": [ob.p_min, ob.p_max(n), ob.k_min, ob.k_max(n), ob.p_num(n), ob.f_pts,
                 *ob.lower_border_end, *ob.upper_border_begin(n)],
        "facs": [float(ob.fac_magnitude), float(ob.fac_psd)],
        "linear": real(ob.spectrogram(data, detr="linear")),
        # SciPy 1.18.1 raises a broadcast error for istft(k0=3, k1=30) of some windows, so cut here.
        "part": cplx(ob.istft(ob.stft(data), k0=0, k1=n)[3:30]),
    }
    for pad in ("edge", "even", "odd"):
        entry[pad] = cplx(ob.stft(data, padding=pad)[:, [0, 1, -1]])
    if name != "twosided":
        entry["extent"] = real([ob.extent(n), ob.extent(n, "ft", True)])
    fft[name] = entry
ob = sig.ShortTimeFFT(win.copy(), 6, 20.0)
fft["cross"] = cplx(ob.spectrogram(x[:36], y[:36]))
fft["range"] = cplx(ob.stft(x[:36], 1, 6, k_offset=4))
eq = sig.ShortTimeFFT.from_win_equals_dual(win, 6, 20.0, fft_mode="twosided", scale_to="unitary")
fft["equal"] = {"win": real(eq.win), "dual": real(eq.dual_win)}
fd = sig.ShortTimeFFT.from_dual(win.copy(), 6, 20.0)
fft["fromDual"] = real(fd.win)
fw = sig.ShortTimeFFT.from_window(("gaussian", 4.0), 20.0, 21, 15, scale_to="magnitude")
fft["fromWindow"] = real(fw.win)
fft["gauss"], fft["cwin"] = real(win), cplx(cwin)
d1, a1 = sig.closest_STFT_dual_window(win, 6)
d2, a2 = sig.closest_STFT_dual_window(win, 6, sig.windows.hann(24), scaled=False)
d3, a3 = sig.closest_STFT_dual_window(cwin, 5, sig.windows.hann(24) + 0j)
fft["closest"] = {"d1": real(d1), "a1": float(a1), "d2": real(d2), "d3": cplx(d3), "a3": cplx(a3)}
out["shortTime"] = fft
out["periodogramArray"] = {
    "plain": real(np.abs(np.fft.fft(x)) ** 2 / N),
    # Partition into blocks of 40 with offset 20, a rectangular window, mean of the |DFT|^2 / n.
    "parts": real(np.mean([np.abs(np.fft.fft(x[s:s + 40])) ** 2 / 40 for s in range(0, N - 39, 20)], 0)),
}

# ---------------------------------------------------------------- versions and output
version = subprocess.run(
    ["octave-cli", "--quiet", "--eval", "printf('%s %s', version, pkg('list','signal'){1}.version)"],
    capture_output=True, text=True, check=True).stdout.split()
out["versions"] = {"numpy": np.__version__, "scipy": scipy.__version__,
                   "octave": version[0], "octave-signal": version[1]}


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
