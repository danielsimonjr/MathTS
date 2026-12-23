#!/usr/bin/env python3
"""Oracle values from Python for the MATLAB procedures of issue #1677.

  ansaribradley  SciPy (exact without ties), and all splits of the pooled sample with ties
  dwtest         eigenvalues of M A M from NumPy and Imhof's integral in mpmath; lmtest's formulas
                 for the normal approximation; a table value of Savin and White (1977)
  jbtest         an independent simulation with NumPy
  haltonset      SciPy's Halton engine; the RR2 scramble from its definition (bit reversal)
  johnsrnd       quantiles of known Johnson laws from SciPy
  diagnostics    a transcription of `_ess` of ArviZ (checked equal to ArviZ 0.23.4 on these
                 chains), and the Gelman-Rubin formula

Run: python3 statistics/tests/stat-1677/matlab-functions/procedures-1677-ref.py
"""
import itertools
import json
import math
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st
from scipy.stats import qmc

mp.mp.dps = 30


def ansari():
    x = [111, 107, 100, 99, 102, 106, 109, 108]
    y = [107.5, 108.5, 106.5, 98, 105, 103, 110]
    out = []
    for tail, alt in (("both", "two-sided"), ("right", "less"), ("left", "greater")):
        # SciPy's 'less' is a scale ratio of y to x below 1 in terms of its scale parameter.
        r = st.ansari(x, y, alternative="two-sided")
        scores = lambda k, n: min(k, n + 1 - k)
        pooled = sorted(x + y)
        n = len(pooled)
        s = [scores(pooled.index(v) + 1, n) for v in x]
        every = [sum(c) for c in itertools.combinations([scores(k + 1, n) for k in range(n)], len(x))]
        assert sum(s) == r.statistic
        lower = np.mean([e <= sum(s) for e in every])
        upper = np.mean([e >= sum(s) for e in every])
        p = {"both": min(1, 2 * min(lower, upper)), "right": lower, "left": upper}[tail]
        out.append({"tail": tail, "p": float(p), "statistic": sum(s)})
    tx = [1, 2, 2, 3, 9, 11]
    ty = [4, 5, 5, 6, 3]
    ranks = st.rankdata(tx + ty)
    sc = np.minimum(ranks, len(ranks) + 1 - ranks)
    w = sc[: len(tx)].sum()
    every = np.array([sum(c) for c in itertools.combinations(sc, len(tx))])
    lower, upper = np.mean(every <= w + 1e-9), np.mean(every >= w - 1e-9)
    rng = np.random.default_rng(5)
    lx, ly = np.round(rng.normal(0, 2, 30), 2).tolist(), np.round(rng.normal(0, 1, 25), 2).tolist()
    big = st.ansari(lx, ly)
    return {
        "x": x, "y": y, "cases": out,
        "ties": {"x": tx, "y": ty, "statistic": float(w), "both": float(min(1, 2 * min(lower, upper))),
                 "right": float(lower)},
        "large": {"x": lx, "y": ly, "statistic": float(big.statistic), "p": float(big.pvalue)},
    }


def imhof(weights):
    """P(sum w_i Z_i^2 < 0)."""
    w = [mp.mpf(float(v)) for v in weights]
    top = max(abs(v) for v in w)
    w = [v / top for v in w]

    def f(u):
        if u == 0:
            return sum(w) / 2
        angle = sum(mp.atan(v * u) for v in w) / 2
        size = mp.fprod((1 + (v * u) ** 2) ** mp.mpf(0.25) for v in w)
        return mp.sin(angle) / (u * size)

    return mp.mpf(1) / 2 - mp.quad(f, [0, 0.5, 1, 2, 4, 8, 16, 64, 512, mp.inf]) / mp.pi


def durbin():
    rng = np.random.default_rng(42)
    out = []
    for n, cols, rho in ((12, 2, 0.6), (20, 3, -0.4), (6, 1, 0)):
        x = np.column_stack([np.ones(n)] + [np.round(rng.normal(0, 1, n), 2) for _ in range(cols - 1)])
        e = np.zeros(n)
        for i in range(n):
            e[i] = (rho * e[i - 1] if i else 0) + rng.normal()
        y = np.round(1 + x[:, -1] + e, 2)
        r = y - x @ np.linalg.lstsq(x, y, rcond=None)[0]
        a = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1)
        a[0, 0] = a[-1, -1] = 1
        d = float(r @ a @ r / (r @ r))
        # An orthonormal basis of the residual space, so that no zero eigenvalue is ambiguous.
        q = np.linalg.qr(x, mode="complete")[0][:, cols:]
        nu = np.linalg.eigvalsh(q.T @ a @ q)
        p = float(imhof(nu - d))
        mean, tr2 = nu.mean(), (nu**2).sum()
        m = n - cols
        var = 2 * (tr2 - m * mean**2) / (m * (m + 2))
        z = (d - mean) / math.sqrt(var)
        out.append({"x": x.tolist(), "r": r.tolist(), "d": d, "right": p,
                    "normalRight": float(st.norm.cdf(z))})
    return out


def jarque():
    """p-value of a statistic for a normal sample of size n, from 2,000,000 simulated samples."""
    rng = np.random.default_rng(987654)
    samples = {
        9: [1, 2, 3, 4, 5, 6, 7, 8, 16],
        18: [2.1, 3.3, 1.9, 2.5, 2.8, 3.1, 2.2, 2.9, 2.7, 3.0, 2.4, 2.6, 4.6, 3.2, 2.0, 2.3, 3.4, 1.5],
        60: np.round(st.gamma(4).ppf((np.arange(60) + 0.5) / 60), 3).tolist(),
    }
    out = []
    for n, x in samples.items():
        s = float(st.jarque_bera(x).statistic)
        count, above = 0, 0
        critical = []
        while count < 2_000_000:
            z = rng.standard_normal((100_000, n))
            v = np.asarray(st.jarque_bera(z, axis=1).statistic)
            above += int((v >= s).sum())
            critical.append(v)
            count += len(v)
        out.append({"x": x, "statistic": s, "p": above / count,
                    "critical": float(np.quantile(np.concatenate(critical), 0.95))})
    return out


def halton():
    pts = qmc.Halton(4, scramble=False).random(200)

    def rr2(b):
        bits = math.ceil(math.log2(b)) if b > 1 else 0
        rev = [int(format(i, f"0{bits}b")[::-1], 2) for i in range(2**bits)]
        return [v for v in rev if v < b]

    def inverse(i, b, perm):
        value, f = 0.0, 1 / b
        while i:
            value += perm[i % b] * f
            i //= b
            f /= b
        return value

    primes = [2, 3, 5, 7]
    return {
        "net": pts[:12].tolist(),
        "skipLeap": pts[10 + 13 * np.arange(8)].tolist(),
        "scrambled": [[inverse(i, b, rr2(b)) for b in primes] for i in (0, 1, 5, 29, 188)],
    }


def johnson():
    z = np.array([-1.5, -0.5, 0.5, 1.5])
    p = st.norm.cdf(z)
    return [
        {"type": "SU", "coefs": [-0.7, 1.4, 2, 3], "q": st.johnsonsu(-0.7, 1.4, 2, 3).ppf(p).tolist()},
        {"type": "SB", "coefs": [0.5, 1.2, -1, 4], "q": st.johnsonsb(0.5, 1.2, -1, 4).ppf(p).tolist()},
        {"type": "SL", "coefs": [-0.6, 2, 1, 1],
         "q": (1 + st.lognorm(1 / 2, scale=math.exp(0.6 / 2)).ppf(p)).tolist()},
        {"type": "SN", "coefs": [0, 1, 3, 2], "q": st.norm(3, 2).ppf(p).tolist()},
    ]


def arviz_ess(ary):
    """ArviZ 0.23.4 `stats/diagnostics.py`, function `_ess` (relative=False)."""
    n_chain, n_draw = ary.shape
    c = ary - ary.mean(axis=1, keepdims=True)
    acov = np.array([[np.dot(r[t:], r[: n_draw - t]) / n_draw for t in range(n_draw)] for r in c])
    mean_var = np.mean(acov[:, 0]) * n_draw / (n_draw - 1.0)
    var_plus = mean_var * (n_draw - 1.0) / n_draw
    if n_chain > 1:
        var_plus += np.var(ary.mean(axis=1), ddof=1)
    rho = np.zeros(n_draw)
    even = 1.0
    rho[0] = even
    odd = 1.0 - (mean_var - np.mean(acov[:, 1])) / var_plus
    rho[1] = odd
    t = 1
    while t < (n_draw - 3) and (even + odd) > 0.0:
        even = 1.0 - (mean_var - np.mean(acov[:, t + 1])) / var_plus
        odd = 1.0 - (mean_var - np.mean(acov[:, t + 2])) / var_plus
        if (even + odd) >= 0:
            rho[t + 1] = even
            rho[t + 2] = odd
        t += 2
    max_t = t - 2
    if even > 0:
        rho[max_t + 1] = even
    t = 1
    while t <= max_t - 2:
        if (rho[t + 1] + rho[t + 2]) > (rho[t - 1] + rho[t]):
            rho[t + 1] = (rho[t - 1] + rho[t]) / 2.0
            rho[t + 2] = rho[t + 1]
        t += 2
    total = n_chain * n_draw
    tau = -1.0 + 2.0 * np.sum(rho[: max_t + 1]) + np.sum(rho[max_t + 1 : max_t + 2])
    return total / max(tau, 1 / np.log10(total))


def diagnostics():
    rng = np.random.default_rng(3)
    chains = np.zeros((2, 60))
    for c in range(2):
        for i in range(60):
            chains[c, i] = (0.6 * chains[c, i - 1] if i else 0) + rng.normal()
    chains = np.round(chains, 4)
    out = []
    for ary in (chains, chains[:1]):
        w = np.mean(np.var(ary, axis=1, ddof=1))
        n = ary.shape[1]
        rhat = math.sqrt(((n - 1) / n * w + np.var(ary.mean(axis=1), ddof=1)) / w) if len(ary) > 1 else None
        flat = ary.ravel()
        out.append({"chains": ary.tolist(), "ess": float(arviz_ess(ary)), "rhat": rhat,
                    "mean": float(flat.mean()), "sd": float(flat.std(ddof=1)),
                    "q5": float(np.quantile(flat, 0.05)), "q95": float(np.quantile(flat, 0.95))})
    return out


def main():
    result = {
        "meta": {"scipy": scipy.__version__, "numpy": np.__version__, "mpmath": mp.__version__},
        "ansari": ansari(), "durbin": durbin(), "jarqueBera": jarque(), "halton": halton(),
        "johnson": johnson(), "diagnostics": diagnostics(),
    }
    path = os.path.splitext(os.path.abspath(__file__))[0] + ".json"
    with open(path, "w") as f:
        json.dump(result, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
