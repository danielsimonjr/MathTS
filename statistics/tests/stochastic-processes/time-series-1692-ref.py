"""Reference values for time-series-1692.test.ts (issue #1692).

Run: python3 statistics/tests/stochastic-processes/time-series-1692-ref.py
Writes time-series-1692-ref.json next to this file. The engine versions are in `engines`.

There is no Wolfram kernel here, so every value comes from an independent definition of the same
operation: pandas / SciPy for the series operations, statsmodels for ARMA, and mpmath for the
variance-gamma cluster process (gamma mixture of chi-square laws, not the Bessel form of the code).
"""

import json
import math
import pathlib

import mpmath as mp
import numpy as np
import pandas as pd
import scipy
import statsmodels
from scipy import stats
from pandas.tseries.holiday import USFederalHolidayCalendar
from scipy.interpolate import CubicSpline, interp1d
from statsmodels.tsa.arima_process import ArmaProcess, arma_acovf

mp.mp.dps = 30
out = {
    "engines": {
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "pandas": pd.__version__,
        "statsmodels": statsmodels.__version__,
        "mpmath": mp.__version__,
    }
}


def lst(x):
    return [None if isinstance(v, float) and math.isnan(v) else v for v in np.asarray(x).tolist()]


# --- series operations ------------------------------------------------------------------------
t1, x1 = [0.0, 1.0, 2.5, 4.0, 7.0], [1.0, -2.0, 0.5, 3.0, 4.0]
t2, x2 = [0.5, 1.0, 3.0, 6.5], [2.0, 5.0, -1.0, 0.25]
union = sorted(set(t1) | set(t2))
lin = lambda t, x: interp1d(t, x, fill_value="extrapolate")(union)
prev2 = pd.Series(x2, t2).reindex(union).ffill().bfill().to_numpy()
prev1 = pd.Series(x1, t1).reindex(union).ffill().to_numpy()
s1 = pd.Series(x1, t1)
out["series"] = {
    "t1": t1, "x1": x1, "t2": t2, "x2": x2,
    "map": np.exp(x1).tolist(),
    "mapThread": (np.array(t1) * np.array(x1) + np.array([1, 2, 3, 4, 5.0])).tolist(),
    "threadTimes": union,
    "threadLinear": (lin(t1, x1) - 2 * lin(t2, x2)).tolist(),
    "threadPrevious": (prev1 - 2 * prev2).tolist(),
    "threadEvents": lst((s1 - 2 * pd.Series(x2, t2)).to_numpy()),
    "rescale": np.interp(t1, [t1[0], t1[-1]], [-3.0, 11.0]).tolist(),
    "window": [s1.loc[1:4].index.tolist(), s1.loc[1:4].tolist()],
    "windowEnds": [[0.7, 1.0, 2.5, 4.0, 5.2], interp1d(t1, x1)([0.7, 1.0, 2.5, 4.0, 5.2]).tolist()],
}
days = pd.date_range("2024-05-20", "2024-07-10", freq="D", tz="UTC")
ms = [int(d.timestamp() * 1000) for d in days]
holiday = USFederalHolidayCalendar().holidays("2024-05-01", "2024-08-01")
naive = days.tz_localize(None)
business = (naive.day_of_week < 5) & ~naive.isin(holiday)
out["calendar"] = {
    "days": ms,
    "weekday": [m for m, d in zip(ms, naive) if d.day_of_week < 5],
    "weekend": [m for m, d in zip(ms, naive) if d.day_of_week >= 5],
    "business": [m for m, b in zip(ms, business) if b],
}

# --- missing data -----------------------------------------------------------------------------
nan = math.nan
mt = [0.0, 1.0, 3.0, 4.0, 6.5, 7.0, 9.0, 12.0]
mx = [nan, 2.0, 5.0, nan, 1.0, nan, 4.0, nan]
s = pd.Series(mx, mt)
ok = s.dropna()
kt, kx = ok.index.to_numpy(), ok.to_numpy()
fill = lambda v: np.where(np.isnan(mx), v, mx).tolist()
out["missing"] = {
    "t": mt, "x": lst(mx),
    "mean": s.fillna(s.mean()).tolist(),
    "median": s.fillna(s.median()).tolist(),
    "next": lst(s.bfill()),
    "previous": lst(s.ffill()),
    "nearest": fill(interp1d(kt, kx, kind="nearest", fill_value="extrapolate")(mt)),
    "linear": fill(interp1d(kt, kx, fill_value="extrapolate")(mt)),
    "spline": fill(CubicSpline(kt, kx, bc_type="not-a-knot")(mt)),
}

# --- anomalies --------------------------------------------------------------------------------
ax = [2.1, 1.9, 2.4, 2.2, 9.5, 2.0, 1.7, 2.3, -4.0, 2.05, 1.95, 2.6]
a = np.array(ax)
q1, q3 = np.quantile(a, [0.25, 0.75], method="hazen")  # Wolfram Quartiles: {{1/2, 0}, {0, 1}}
mz = stats.norm.ppf(0.75) * np.abs(a - np.median(a)) / stats.median_abs_deviation(a)
z = stats.zscore(a, ddof=1)


def clip(mask):
    good = a[~mask]
    return [float(good[np.argmin(np.abs(good - v))]) if m else float(v) for v, m in zip(a, mask)]


iqr_mask = (a < q1 - 1.5 * (q3 - q1)) | (a > q3 + 1.5 * (q3 - q1))
order = np.argsort(a, kind="stable")
k = int(0.2 * len(a))
scaled = np.zeros(len(a), bool)
scaled[order[:k]] = scaled[order[-k:]] = True
masks = {
    "modified": mz > 3.5,
    "iqr": iqr_mask,
    "z2": np.abs(z) > 2,
    "z": np.abs(z) > 3,
    "asym": (z < -1) | (z > 100),
    "scaled": scaled,
}
idx = np.arange(len(a))
g = ~masks["modified"]
out["anomalies"] = {
    "x": ax,
    "masks": {n: m.tolist() for n, m in masks.items()},
    "clip": {n: clip(m) for n, m in masks.items()},
    "replaceMean": np.where(g, a, a[g].mean()).tolist(),
    "replaceLinear": np.where(g, a, np.interp(idx, idx[g], a[g])).tolist(),
}

# --- invertible form --------------------------------------------------------------------------
# statsmodels gives the polynomial with the inverted roots, and the innovation variance follows
# from the variance of the process at lag 0.
inv = []
for ar, ma, v in [
    ([], [2.0], 1.0),
    ([], [-2.5, 1.0], 2.0),
    ([0.5], [3.0, 0.7], 1.5),
    ([0.3, -0.2], [0.4, 2.0, 1.1], 0.7),
    ([], [1.0, 4.0], 1.0),  # complex pair inside the unit circle
]:
    p = ArmaProcess(np.r_[1, -np.array(ar)], np.r_[1, ma])
    q = p.invertroots()
    if isinstance(q, tuple):  # older statsmodels
        q = ArmaProcess(p.ar, q[0])
    ma2 = np.real(q.ma) / np.real(q.ma)[0]
    v2 = v * arma_acovf(p.ar, p.ma, 6)[0] / arma_acovf(p.ar, ma2, 6)[0]
    inv.append({
        "ar": ar, "ma": ma, "v": v,
        "b": ma2[1:].tolist(), "v2": float(v2),
        "acov": (v * arma_acovf(p.ar, p.ma, 6)).tolist(),
    })
out["invertible"] = inv


# --- weak stationarity of chains: the moments themselves, over 60 steps ----------------------------
def chain_stationary(pi, P, x, second=None):
    pi, P, x = np.array(pi, float), np.array(P, float), np.array(x, float)
    second = x**2 if second is None else np.array(second, float)
    rows = []
    for t in range(60):
        pt = pi @ np.linalg.matrix_power(P, t)
        mean = pt @ x
        cov = [pt @ second - mean**2]
        cov += [
            (pt * x) @ np.linalg.matrix_power(P, h) @ x - mean * (pt @ np.linalg.matrix_power(P, h) @ x)
            for h in range(1, 8)
        ]
        rows.append([mean, *cov])
    return bool(np.ptp(np.array(rows), axis=0).max() < 1e-9)


P2 = [[0.9, 0.1], [0.4, 0.6]]
P3 = [[0.5, 0.25, 0.25], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]]
chains = [
    {"pi": [0.8, 0.2], "P": P2, "x": [0, 1]},
    {"pi": [0.5, 0.5], "P": P2, "x": [0, 1]},
    {"pi": [0.5, 0.5], "P": P2, "x": [3, 3]},
    # States 1 and 2 have the same value, and the law of the value (not of the state) is constant.
    {"pi": [2 / 7, 5 / 7, 0], "P": P3, "x": [1, 4, 4]},
    {"pi": [2 / 7, 5 / 7, 0], "P": P3, "x": [1, 4, 5]},
    # The mean is constant, but the variance is not.
    {"pi": [0, 1, 0], "P": [[0.5, 0.0, 0.5], [0.25, 0.5, 0.25], [0.5, 0.0, 0.5]], "x": [-1, 0, 1]},
]
for c in chains:
    c["stationary"] = chain_stationary(c["pi"], c["P"], c["x"])
out["chains"] = chains


# --- variance-gamma cluster process -----------------------------------------------------------------
def pair_cdf(r, alpha, beta, d):
    """P(|X1 - X2| <= r): X1 - X2 | G ~ N(0, G I), G ~ Gamma(2 alpha, rate beta^2 / 2)."""
    a, rate = 2 * mp.mpf(alpha), mp.mpf(beta) ** 2 / 2
    r, h = mp.mpf(r), mp.mpf(d) / 2

    def f(u):  # g = exp(u)
        gg = mp.exp(u)
        chi = mp.gammainc(h, 0, r * r / (2 * gg), regularized=True)
        return chi * mp.exp(a * (mp.log(rate) + u) - rate * gg - mp.loggamma(a))

    mid = mp.log(a / rate)
    lo = mid - 60 / min(a, mp.mpf(1)) - 5
    knots = [lo + (mid - lo) * i / 12 for i in range(13)] + [mid + i for i in (1, 2, 3, 4, 6)]
    return mp.quad(f, knots)


vg = []
for alpha, beta, d, rs in [
    (1.5, 20, 2, [1e-4, 0.01, 0.05, 0.2, 1.5]),
    (0.5, 3, 2, [1e-3, 0.1, 1, 4]),
    (0.1, 2, 2, [1e-3, 0.5, 3]),
    (2.25, 5, 1, [1e-3, 0.3, 2]),
    (0.75, 4, 3, [1e-3, 0.2, 1, 5]),
    (12, 7, 4, [0.05, 1, 3]),
    (30, 2.5, 2, [0.2, 4, 12]),
    (0.4, 1, 5, [0.01, 1, 6]),
]:
    mu = 7
    ball = mp.pi ** (mp.mpf(d) / 2) / mp.gamma(mp.mpf(d) / 2 + 1)
    vg.append({
        "mu": mu, "alpha": alpha, "beta": beta, "d": d, "r": rs,
        "K": [float(ball * mp.mpf(r) ** d + pair_cdf(r, alpha, beta, d) / mu) for r in rs],
    })
out["varianceGamma"] = vg

# --- white noise -----------------------------------------------------------------------------------
wx = [0.3, -1.2, 0.8, 2.1, -0.4]
sigma = math.sqrt(np.mean(np.square(wx)))
out["whiteNoise"] = {
    "x": wx, "sigma": sigma,
    "logLik": float(stats.norm.logpdf(wx, scale=sigma).sum()),
    "kalmanLogLik": float(stats.norm.logpdf(wx, scale=1.7).sum()),
}

path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(out, indent=1, allow_nan=False) + "\n")
print(path)
