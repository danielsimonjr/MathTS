"""Reference values for the time-scale rows of #1701: PyWavelets, ssqueezepy and ewtpy where they
have the transform, and NumPy transcriptions of the published formulas elsewhere.

Run: python signal-time-scale-1701-ref.py  (writes signal-time-scale-1701-ref.json)
"""
import itertools
import json
import os
import pathlib
import platform

os.environ["SSQ_PARALLEL"] = "0"
import ewtpy
import numpy as np
import pywt
import ssqueezepy
from ssqueezepy import cwt as ssq_cwt

rng = np.random.default_rng(1701)
real = lambda v: np.asarray(v, float).tolist()
parts = lambda v: {"re": real(np.real(v)), "im": real(np.imag(v))}
out = {}

# ---------------------------------------------------------------- modwt, modwpt
FK6 = [
    0.4279150324223103, 0.8129196431369074, 0.3563695110701871,
    -0.1464386812725773, -0.07717775740697006, 0.04062581442323794,
]  # Nielsen (2001), as tabulated in the R packages waveslim and wmtsa


def response(taps, f):
    """Transfer function at f cycles per sample, divided by sqrt(2) (Percival and Walden, ch. 5)."""
    return sum(t * np.exp(-2j * np.pi * f * k) for k, t in enumerate(taps)) / np.sqrt(2)


def filters(name):
    if name == "fk6":
        return FK6, [(-1) ** k * FK6[5 - k] for k in range(6)]
    w = pywt.Wavelet(name)
    return w.rec_lo, w.rec_hi


def modwt(x, name, level):
    lo, hi = filters(name)
    f = np.arange(len(x)) / len(x)
    v, rows = np.fft.fft(x), []
    for j in range(level):
        rows.append(np.real(np.fft.ifft(v * response(hi, 2**j * f))))
        v = v * response(lo, 2**j * f)
    return rows + [np.real(np.fft.ifft(v))]


def check_swt(x, name, level):
    """PyWavelets has the same coefficients up to a circular shift of each row. It filters with the
    time-reversed (decomposition) filters, so the signal and the rows are reversed."""
    swt = pywt.swt(x[::-1], name, level, norm=True, trim_approx=True)
    for row, other in zip(modwt(x, name, level), [*swt[:0:-1], swt[0]]):
        assert min(np.max(np.abs(np.roll(other[::-1], s) - row)) for s in range(len(x))) < 1e-12


def modwpt(x, name, level):
    """Packets by frequency: the filter path of packet n is the Gray code of n."""
    lo, hi = filters(name)
    f = np.arange(len(x)) / len(x)
    rows = []
    for n in range(2**level):
        gray = n ^ (n >> 1)
        v = np.fft.fft(x)
        for j in range(level):
            v = v * response(hi if (gray >> (level - 1 - j)) & 1 else lo, 2**j * f)
        rows.append(np.real(np.fft.ifft(v)))
    return rows


x48, x37 = np.round(rng.standard_normal(48), 6), np.round(rng.standard_normal(37), 6)
for name in ["sym4", "db3", "haar", "coif2"]:
    check_swt(x48, name, 4)
out["modwt"] = {
    "x48": real(x48), "x37": real(x37),
    "cases": [{"x": k, "wavelet": n, "level": l, "rows": real(modwt(x, n, l))}
              for k, x, n, l in [("x48", x48, "sym4", 5), ("x37", x37, "db3", 3), ("x37", x37, "haar", 5), ("x37", x37, "coif2", 2), ("x48", x48, "fk6", 3)]],
    "packets": [{"x": k, "wavelet": n, "level": l, "rows": real(modwpt(x, n, l))}
                for k, x, n, l in [("x48", x48, "sym4", 3), ("x37", x37, "db3", 2), ("x48", x48, "fk6", 4)]],
}

# ---------------------------------------------------------------- continuous wavelet transform
n = 64
t = np.arange(n)
xc = np.round(np.cos(0.6 * t) + 0.5 * np.cos(1.9 * t + 0.01 * t * t) + 0.3 * rng.standard_normal(n), 6)


def morse(w, gamma, beta):
    """Generalized Morse wavelet with the peak value 2 (Olhede and Walden 2002)."""
    a = 2 * (np.e * gamma / beta) ** (beta / gamma)
    return np.where(w > 0, a * np.maximum(w, 1e-300) ** beta * np.exp(-np.maximum(w, 0) ** gamma), 0)


def morlet(w):
    return np.where(w > 0, 2 * np.exp(-((w - 6) ** 2) / 2), 0)


def bump(w):
    u = (w - 5) / 0.6
    inside = np.abs(u) < 1
    return np.where(inside, 2 * np.exp(1 - 1 / np.where(inside, 1 - u * u, 1)), 0)


def transform(x, psi, scales, extend):
    """Correlation with the wavelets by the definition: a sum over the DFT frequencies."""
    m, before = len(x), len(x) // 2 if extend else 0
    y = np.pad(x, before, mode="symmetric") if extend else x
    w = 2 * np.pi * np.arange(len(y) // 2 + 1) / len(y)
    X = np.exp(-1j * np.outer(w, np.arange(len(y)))) @ y
    e = np.exp(1j * np.outer(w, np.arange(before, before + m)))
    return np.array([(X * psi(s * w)) @ e / len(y) for s in scales])


scales = 1.3 * 2 ** (np.arange(5) * 0.8)
mine = transform(xc, lambda w: morse(w, 3, 20), scales, False)
engine, _ = ssq_cwt(xc, ("gmw", {"gamma": 3, "beta": 20}), scales=scales.astype("float64"), l1_norm=True, padtype=None, astensor=False)
assert np.max(np.abs(mine - engine)) < 1e-5  # ssqueezepy works in single precision
out["cwt"] = {
    "x": real(xc), "scales": real(scales),
    "morse": parts(mine), "morseExtended": parts(transform(xc, lambda w: morse(w, 3, 20), scales, True)),
    "morseOther": parts(transform(xc, lambda w: morse(w, 4, 6), scales, False)),
    "amor": parts(transform(xc, morlet, scales, False)), "bump": parts(transform(xc, bump, scales * 1.4, True)),
    # Peak frequencies in cycles per sample at the scale 1
    "centre": {"morse": (20 / 3) ** (1 / 3) / (2 * np.pi), "amor": 6 / (2 * np.pi), "bump": 5 / (2 * np.pi)},
    # Twice the standard deviation in time of the wavelets, from a fine numerical transform
    "spread": {},
}
grid = np.linspace(0, 12, 200001)
for name, psi in [("morse", lambda w: morse(w, 3, 20)), ("amor", morlet), ("bump", bump)]:
    p = psi(grid)
    out["cwt"]["spread"][name] = float(2 * np.sqrt(np.trapezoid(np.gradient(p, grid) ** 2, grid) / np.trapezoid(p**2, grid)))


# ---------------------------------------------------------------- wavelet coherence
def coherence(x, y, scales, width):
    """Torrence and Webster (1999): Gaussian smoothing in time by the definition, then over scales."""
    n = len(x)
    wx, wy = transform(x, morlet, scales, True), transform(y, morlet, scales, True)

    def smooth(m):
        k = np.fft.fftfreq(n) * 2 * np.pi
        rows = []
        for s, row in zip(scales, m):
            kernel = np.array([np.sum(np.exp(-(s * k) ** 2 / 4) * np.exp(1j * k * d)) for d in range(n)]) / n
            circulant = kernel[(np.arange(n)[:, None] - np.arange(n)[None, :]) % n]
            rows.append(circulant @ (row / s))
        padded = np.vstack([np.zeros(((width - 1) // 2, n)), rows, np.zeros((width - 1 - (width - 1) // 2, n))])
        return np.array([padded[i : i + width].sum(axis=0) / width for i in range(len(scales))])

    cross = smooth(wx * np.conj(wy))
    return np.abs(cross) ** 2 / np.real(smooth(np.abs(wx) ** 2) * smooth(np.abs(wy) ** 2)), np.angle(cross)


yc = np.round(np.cos(0.6 * t - 0.8) + 0.6 * rng.standard_normal(n), 6)
fs, voices, limits = 50.0, 6, (4.0, 20.0)
s0 = 6 * fs / (2 * np.pi * limits[1])
count = int(np.floor(voices * np.log2(limits[1] / limits[0]) + 1e-9)) + 1
ws = s0 * 2 ** (np.arange(count) / voices)
coh, phase = coherence(xc, yc, ws, 5)
out["wcoherence"] = {"x": real(xc), "y": real(yc), "coherence": real(coh), "phase": real(phase), "frequencies": real(6 * fs / (2 * np.pi * ws))}

# ---------------------------------------------------------------- constant-Q transform
SHAPES = {
    "hann": lambda u: 0.5 + 0.5 * np.cos(2 * np.pi * u), "hamming": lambda u: 0.54 + 0.46 * np.cos(2 * np.pi * u),
    "bartlett": lambda u: 1 - 2 * np.abs(u),
    "blackmanharris": lambda u: 0.35875 + 0.48829 * np.cos(2 * np.pi * u) + 0.14128 * np.cos(4 * np.pi * u) + 0.01168 * np.cos(6 * np.pi * u),
    "itersine": lambda u: np.sin(np.pi / 2 * np.cos(np.pi * u) ** 2),
}


def cqt(x, fs, bins, lo, hi, window, sparse):
    """Coefficients as sums over the DFT bins of each band (Velasco et al. 2011)."""
    n = len(x)
    f = [lo * 2 ** (k / bins) for k in range(1000) if lo * 2 ** (k / bins) <= hi * (1 + 1e-12) and lo * 2 ** (k / bins) < fs / 2 * (1 - 1e-12)]
    f = [0.0] + f + [fs / 2]
    X = np.fft.fft(x)
    bands = []
    for k, c in enumerate(f):
        below = f[k - 1] if k else -f[1]
        above = f[k + 1] if k + 1 < len(f) else fs - f[k - 1]
        # The band is symmetric about its center, with the distance of the two neighbours as its width.
        reach = (above - below) / 2 * n / fs
        j = np.array([i for i in range(-n, 2 * n) if abs(i - c * n / fs) < reach - 1e-9], dtype=int)
        bands.append((c, above - below, j))
    longest = max(len(j) for _, _, j in bands)
    rows = []
    for c, width, j in bands:
        m = max(1, len(j)) if sparse else longest
        g = SHAPES[window]((j * fs / n - c) / width)
        turns = np.outer(np.arange(m), j - np.floor(c * n / fs + 0.5)) / m
        rows.append(np.exp(2j * np.pi * turns) @ (g * X[j % n]) / n)
    return {"re": [real(r.real) for r in rows], "im": [real(r.imag) for r in rows], "frequencies": f, "bandwidths": [b[1] for b in bands]}


xq = np.round(rng.standard_normal(90), 6)
out["cqt"] = {"x": real(xq), "cases": [
    dict(cqt(xq, fs, b, lo, hi, w, sp), fs=fs, bins=b, limits=[lo, hi], window=w, sparse=sp)
    for fs, b, lo, hi, w, sp in [
        (1.0, 4, 1 / 90, 0.5, "hann", False), (8000.0, 6, 300.0, 3000.0, "hann", True), (1.0, 3, 0.05, 0.4, "hamming", True),
        (1.0, 3, 0.05, 0.4, "bartlett", False), (1.0, 3, 0.05, 0.4, "blackmanharris", True), (1.0, 3, 0.05, 0.4, "itersine", False)]
]}

# ---------------------------------------------------------------- empirical wavelet transform
bounds = [0.08, 0.17, 0.33]
xe = np.round(np.cos(2 * np.pi * 0.05 * np.arange(120)) + 0.8 * np.cos(2 * np.pi * 0.2 * np.arange(120)) + 0.2 * rng.standard_normal(120), 6)
bank = ewtpy.EWT_Meyer_FilterBank([2 * np.pi * b for b in bounds], 120)
gamma = (1 - 1 / 120) * min((b - a) / (b + a) for a, b in zip(bounds, bounds[1:] + [0.5]))
# ewtpy lets the last filter fall towards the Nyquist frequency, which spoils the reconstruction.
top = np.minimum(np.arange(120), 120 - np.arange(120)) / 120 > 0.5 * (1 - gamma)
bank[top, -1] = 1
sines = [np.abs(np.fft.fft((xe - xe.mean()) * np.sin(np.pi * k * np.arange(1, 121) / 121))) ** 2 for k in range(1, 6)]
power = np.sum(sines, axis=0)[:61]
peaks = [i for i in range(1, 60) if power[i - 1] < power[i] >= power[i + 1] and power[i] >= power.min() + 0.3 * np.ptp(power)]
out["ewt"] = {"x": real(xe), "boundaries": bounds, "filters": real(bank.T),
              "cfs": real([np.real(np.fft.ifft(np.fft.fft(xe) * b)) for b in bank.T]), "peaks": [i / 120 for i in peaks]}


# ---------------------------------------------------------------- tunable Q-factor transform
def tqwt(x, q, r, level):
    """Transcription of Selesnick's filter bank with full, two-sided DFT arrays."""
    beta = 2 / (q + 1)
    alpha = 1 - beta / r
    n = len(x)
    theta = lambda w: 0.5 * (1 + np.cos(w)) * np.sqrt(2 - np.cos(w))
    X, rows = np.fft.fft(x) / np.sqrt(n), []
    size = lambda v: 2 * round(v / 2)
    for j in range(1, level + 1):
        m, n0, n1 = len(X), size(alpha**j * n), size(beta * alpha ** (j - 1) * n)
        P, T = (m - n1) // 2, (n0 + n1 - m) // 2 - 1
        k = np.fft.fftfreq(m, 1 / m)
        gain = np.where(np.abs(k) <= P, 1.0, np.where(np.abs(k) <= P + T, theta(np.pi * np.clip(np.abs(k) - P, 0, T + 1) / (T + 1)), 0.0))
        other = np.sqrt(np.maximum(0, 1 - gain**2))
        low, high = np.zeros(n0, complex), np.zeros(n1, complex)
        for i, kk in enumerate(k.astype(int)):
            if abs(kk) <= P + T:
                low[kk % n0] += gain[i] * X[i]
            if abs(kk) > P:
                high[(abs(kk) - P) * (1 if kk > 0 else -1) % n1] += other[i] * X[i]
        rows.append(np.real(np.fft.ifft(high)) * np.sqrt(n1))
        X = low
    return rows + [np.real(np.fft.ifft(X)) * np.sqrt(len(X))]


xt = np.round(rng.standard_normal(128), 6)
out["tqwt"] = {"x": real(xt), "cases": [{"q": q, "r": r, "level": l, "rows": [real(v) for v in tqwt(xt, q, r, l)]} for q, r, l in [(1, 3, 6), (2.5, 4, 5), (4, 2.2, 3)]]}

# ---------------------------------------------------------------- ridges by the enumeration of all paths
ridges = []
for penalty in (0.0, 0.05, 0.4, 3.0):
    m = np.round(rng.uniform(0.05, 1, (6, 6)), 4)
    best = max(itertools.product(range(6), repeat=6), key=lambda p: sum(np.log(m[i, j]) for j, i in enumerate(p)) - penalty * sum((a - b) ** 2 for a, b in zip(p, p[1:])))
    ridges.append({"m": real(m), "penalty": penalty, "path": list(best)})
out["tfridge"] = ridges

out["engines"] = {"python": platform.python_version(), "numpy": np.__version__, "pywavelets": pywt.__version__, "ssqueezepy": ssqueezepy.__version__, "ewtpy": __import__("importlib.metadata", fromlist=["x"]).version("ewtpy")}
path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print("wrote", path)
