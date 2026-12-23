"""Reference values for the vibration rows of #1701 and #1702: the PyPI packages rainflow and pyyeti,
SciPy, and dense linear algebra in NumPy.

Run: python signal-vibration-1701-ref.py  (writes signal-vibration-1701-ref.json)
"""
import importlib.metadata
import json
import pathlib
import platform

import numpy as np
import rainflow
import scipy
import scipy.interpolate as si
import scipy.signal as ss
from pyyeti import srs

rng = np.random.default_rng(17012)
real = lambda v: np.asarray(v, float).tolist()
pairs = lambda v: np.stack([np.real(v), np.imag(v)], -1).tolist()
out = {}

# ---------------------------------------------------------------- rainflow counting
loads = [[-2, 1, -3, 5, -1, 3, -4, 4, -2], real(np.round(rng.standard_normal(80), 3)), [0, 1, 1, 1, 2, 2, 1, 3, 3, 0, 0, 2]]
out["rainflow"] = [{"x": x, "cycles": [{"range": float(r), "mean": float(m), "count": float(c), "start": int(i), "end": int(j)} for r, m, c, i, j in rainflow.extract_cycles(x)]} for x in loads]

# ---------------------------------------------------------------- shock response spectrum
fs = 5000.0
t = np.arange(400) / fs
shock = np.round(np.where(t < 0.011, 50 * np.sin(np.pi * t / 0.011), 0) + 8 * np.sin(2 * np.pi * 180 * t) * np.exp(-60 * t), 6)
freq = np.array([15.0, 60.0, 140.0, 180.0, 330.0, 800.0])
names = {"absacce": "absolute-acceleration", "relacce": "relative-acceleration", "relvelo": "relative-velocity", "reldisp": "relative-displacement", "pvelo": "pseudo-velocity", "pacce": "pseudo-acceleration"}
cases = [(s, "abs", w, q) for s in names for w, q in [("total", 10)]]
cases += [("absacce", p, "total", 25) for p in ("pos", "neg", "rms")] + [("absacce", "abs", w, 4) for w in ("primary", "residual")]
peaks = {"abs": "abs", "pos": "positive", "neg": "negative", "rms": "rms"}
out["srs"] = {"x": real(shock), "fs": fs, "f": real(freq), "cases": [
    {"response": names[s], "peak": peaks[p], "time": w, "damping": 0.5 / q,
     "y": real(srs.srs(shock, fs, freq, q, ic="zero", stype=s, peak=p, rolloff="none", time=w, parallel="no"))}
    for s, p, w, q in cases]}

# ---------------------------------------------------------------- frequency-response functions
fs, n, size = 200.0, 512, 128
force = np.round(rng.standard_normal((n, 2)), 5)
poles = [(2 * np.pi * 22, 0.02, [1.0, 0.6]), (2 * np.pi * 51, 0.03, [0.7, -1.0])]
resp = np.zeros((n, 2))
for wn, z, shape in poles:  # acceleration, made with a digital filter; only the estimate is compared
    b, a = ss.bilinear([1, 0, 0], [1, 2 * z * wn, wn**2], fs)
    resp += np.outer(ss.lfilter(b, a, force @ shape), shape)
resp = np.round(resp + 0.05 * rng.standard_normal((n, 2)), 6)


def spectra(p, q, window, overlap):
    """conj(P) Q summed over the segments, by scipy.signal.csd."""
    return ss.csd(p, q, fs, window=window, nperseg=len(window), noverlap=overlap, detrend=False, return_onesided=False)[1][: len(window) // 2 + 1]


def frf(u, y, window, overlap, estimator, sensor):
    ni, no = u.shape[1], y.shape[1]
    G = lambda p, q: np.array([[np.conj(spectra(p[:, i], q[:, j], window, overlap)) for j in range(q.shape[1])] for i in range(p.shape[1])]).transpose(2, 0, 1)
    uu, yu, yy = G(u, u), G(y, u), G(y, y)
    h1 = yu @ np.linalg.inv(uu)
    h = h1
    if estimator == "H2":
        h = yy @ np.linalg.inv(np.conj(yu.transpose(0, 2, 1)))
    if estimator == "Hv":
        h2 = np.array([[[yy[k, o, o] / np.conj(yu[k, o, 0])] for o in range(no)] for k in range(len(yu))])
        h = np.sqrt(np.abs(h1) * np.abs(h2)) * h1 / np.abs(h1)
    coh = np.real(np.einsum("koi,koi->ko", h1, np.conj(yu))) / np.real(np.einsum("koo->ko", yy))
    w = 2 * np.pi * np.arange(len(h)) * fs / len(window)
    scale = {"dis": np.ones(len(w)), "vel": 1j * w, "acc": -(w**2)}[sensor]
    with np.errstate(all="ignore"):
        return h / scale[:, None, None], coh


box, hann = np.ones(size), ss.get_window("hann", size)
out["modalfrf"] = {"x": real(force), "y": real(resp), "fs": fs, "window": real(hann), "cases": []}
for est, sensor, one, w, ov in [("H1", "acc", False, box, 0), ("H2", "dis", False, hann, 64), ("Hv", "vel", True, hann, 32), ("H1", "vel", True, box, 0)]:
    h, c = frf(force[:, :1] if one else force, resp, w, ov, est, sensor)
    start = 0 if sensor == "dis" else 1
    out["modalfrf"]["cases"].append({"estimator": est, "sensor": sensor, "single": one, "hann": w is hann, "overlap": ov, "frf": pairs(h[start:]), "coherence": real(c)})

# ---------------------------------------------------------------- time-synchronous average
fs = 100.0
x = np.round(np.sin(0.7 * np.arange(300)) + 0.4 * rng.standard_normal(300), 6)
tp = np.array([0.113, 0.52, 0.94, 1.33, 1.76, 2.145, 2.58])
size = round((tp[-1] - tp[0]) / 6 * fs)
time = np.interp(np.arange(6 * size) / size, np.arange(7), tp)
grid = np.arange(300) / fs
mean = lambda v: real(v.reshape(6, size).mean(axis=0))
out["tsa"] = {"x": real(x), "tp": real(tp), "linear": mean(np.interp(time, grid, x)), "spline": mean(si.CubicSpline(grid, x)(time)), "pchip": mean(si.PchipInterpolator(grid, x)(time)), "rpm": 60 * 6 / (tp[-1] - tp[0])}
# Two pulses per rotation, two rotations per average, twice as many samples
size2 = round((tp[4] - tp[0]) * fs * 2)
time2 = np.interp(np.arange(size2) * 4 / size2, np.arange(7), tp)
out["tsa"]["two"] = real(np.interp(time2, grid, x))

# ---------------------------------------------------------------- envelope spectrum
fs = 1000.0
k = np.arange(500)
xe = np.round((1 + 0.6 * np.cos(2 * np.pi * 20 * k / fs)) * np.cos(2 * np.pi * 300 * k / fs) + 0.1 * rng.standard_normal(500) + 0.3, 6)
filt = lambda y, h: np.convolve(y, h)[len(h) // 2 : len(h) // 2 + len(y)]
env = np.abs(ss.hilbert(filt(xe - xe.mean(), ss.firwin(51, [250, 375], pass_zero=False, fs=fs))))
base = (xe - xe.mean()) * np.exp(-2j * np.pi * 300 * k / fs)
demod = 2 * np.abs(filt(base, ss.firwin(41, 60, fs=fs)))


def amplitude(e):
    s = np.abs(np.fft.rfft(e - e.mean())) * 2 / len(e)
    s[0] /= 2
    s[-1] /= 2
    return real(s)


out["envspectrum"] = {"x": real(xe), "envelope": real(env), "spectrum": amplitude(env), "demod": real(demod), "demodSpectrum": amplitude(demod)}

# ---------------------------------------------------------------- Vold-Kalman filter: dense least squares
fs, n = 200.0, 90
rpm = np.linspace(600, 1500, n)
angle = 2 * np.pi * scipy.integrate.cumulative_trapezoid(rpm / 60, dx=1 / fs, initial=0)
xv = np.round(np.cos(angle) + 0.5 * np.cos(2.5 * angle + 1) + 0.1 * rng.standard_normal(n), 6)


def vold_kalman(orders, bandwidth, p, together):
    """min |x - sum E_k a_k|^2 + r^2 sum |D^p a_k|^2 as one dense least-squares problem."""
    r = np.sqrt((np.sqrt(2) - 1) / (2 * np.sin(np.pi * bandwidth / (2 * fs))) ** (2 * p))
    D = r * np.diff(np.eye(n), p, axis=0)
    rows = []
    for group in [orders] if together else [[o] for o in orders]:
        E = np.hstack([np.diag(np.exp(1j * o * angle)) for o in group])
        A = np.vstack([E, np.kron(np.eye(len(group)), D)])
        a = np.linalg.lstsq(A, np.r_[xv, np.zeros(len(A) - n)], rcond=None)[0].reshape(len(group), n)
        rows += [2 * np.real(v * np.exp(1j * o * angle)) for v, o in zip(a, group)]
    return real(rows)


out["orderwaveform"] = {"x": real(xv), "rpm": real(rpm), "fs": fs, "cases": [
    {"orders": o, "bandwidth": b, "filterOrder": p, "decouple": d, "y": vold_kalman(o, b, p, d)}
    for o, b, p, d in [([1.0, 2.5], 5.0, 1, False), ([1.0, 2.5], 12.0, 2, True), ([1.0, 2.5, 3.0], 5.0, 1, True)]]}

# ---------------------------------------------------------------- tachometer
fs = 1000.0
speed = lambda v: 20 + 6 * v - 1.5 * v**2  # revolutions per second
turns = lambda v: 20 * v + 3 * v**2 - 0.5 * v**3
tt = np.arange(3000) / fs
pulse = np.where(turns(tt) % 1 < 0.3, 1.0, 0.0)
pulse[0] = 0
rise = np.flatnonzero(np.diff(pulse) > 0)
edges = tt[rise] + 0.5 / fs
at, sp = (edges[1:] + edges[:-1]) / 2, 60 / np.diff(edges)
inside = np.clip(tt, at[0], at[-1])
breaks = np.linspace(at[0], at[-1], 8)
curve = si.make_lsq_spline(at, sp, np.r_[[breaks[0]] * 3, breaks, [breaks[-1]] * 3], 3)
out["tachorpm"] = {"x": pulse.astype(int).tolist(), "tp": real(edges), "linear": real(np.interp(tt, at, sp)[::25]), "smooth": real(curve(inside)[::25])}

# ---------------------------------------------------------------- frequency map over the speed
fs = 400.0
xm = np.round(rng.standard_normal(700), 6)
rpmm = np.linspace(1000, 2000, 700)
maps = []
for name, w1000, make, res in [("hann", ss.windows.hann(1000), ss.windows.hann, 6.0), ("flattop", ss.windows.flattop(1000), ss.windows.flattop, 20.0)]:
    size = int(np.ceil(1000 * np.sum(w1000**2) / np.sum(w1000) ** 2 * fs / res))
    w = make(size)
    f, times, S = ss.spectrogram(xm, fs, window=w, noverlap=size // 2, detrend=False, scaling="spectrum", mode="psd")
    maps.append({"window": name, "resolution": res, "map": real(np.sqrt(S)), "frequencies": real(f), "time": real(times - 0.5 / fs), "rpm": real(np.interp(times - 0.5 / fs, np.arange(700) / fs, rpmm))})
out["rpmfreqmap"] = {"x": real(xm), "rpm": real(rpmm), "cases": maps}

out["engines"] = {"python": platform.python_version(), **{p: importlib.metadata.version(p) for p in ["numpy", "scipy", "rainflow", "pyyeti"]}}
path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print("wrote", path)
