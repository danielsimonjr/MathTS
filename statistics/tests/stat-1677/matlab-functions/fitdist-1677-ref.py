#!/usr/bin/env python3
"""Maximum-likelihood oracles for `fitdist` (issue #1677).

Each log-likelihood is written out in mpmath (40 digits). SciPy's simplex finds the neighborhood of
the maximum, a Newton iteration on the gradient polishes it, and the covariance is the inverse of
the Hessian there. The limits come from the formulas that the MATLAB documentation gives (t,
chi-square, Clopper-Pearson, otherwise normal limits on the natural or the logarithmic scale).

Run: python3 statistics/tests/stat-1677/matlab-functions/fitdist-1677-ref.py
"""
import json
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.optimize as opt
import scipy.stats as st

mp.mp.dps = 40
ln = mp.log


def log_ndtr(z):
    return ln(mp.erfc(-z / mp.sqrt(2)) / 2)


def gev(x, k, s, m):
    t = 1 + k * (x - m) / s
    return -ln(s) - (1 + 1 / k) * ln(t) - t ** (-1 / k)


def gev_sf(x, k, s, m):
    return ln(-mp.expm1(-((1 + k * (x - m) / s) ** (-1 / k))))


# name: (log density, log survivor function, Wald scale of each parameter)
MODELS = {
    "Normal": (lambda x, m, s: -((x - m) / s) ** 2 / 2 - ln(s) - ln(2 * mp.pi) / 2,
               lambda x, m, s: log_ndtr(-(x - m) / s), ["real", "log"]),
    "Lognormal": (lambda x, m, s: -((ln(x) - m) / s) ** 2 / 2 - ln(s * x) - ln(2 * mp.pi) / 2,
                  lambda x, m, s: log_ndtr(-(ln(x) - m) / s), ["real", "log"]),
    "Exponential": (lambda x, m: -ln(m) - x / m, lambda x, m: -x / m, ["log"]),
    "Gamma": (lambda x, a, b: (a - 1) * ln(x) - x / b - a * ln(b) - mp.loggamma(a),
              lambda x, a, b: ln(mp.gammainc(a, x / b, regularized=True)), ["log", "log"]),
    "Weibull": (lambda x, a, b: ln(b / a) + (b - 1) * ln(x / a) - (x / a) ** b,
                lambda x, a, b: -((x / a) ** b), ["log", "log"]),
    "ExtremeValue": (lambda x, m, s: -ln(s) + (x - m) / s - mp.exp((x - m) / s),
                     lambda x, m, s: -mp.exp((x - m) / s), ["real", "log"]),
    "Rayleigh": (lambda x, b: ln(x / b**2) - (x / b) ** 2 / 2, lambda x, b: -((x / b) ** 2) / 2,
                 ["log"]),
    "BirnbaumSaunders": (
        lambda x, b, g: -((mp.sqrt(x / b) - mp.sqrt(b / x)) / g) ** 2 / 2
        + ln((mp.sqrt(x / b) + mp.sqrt(b / x)) / (2 * g * x)) - ln(2 * mp.pi) / 2,
        lambda x, b, g: log_ndtr(-(mp.sqrt(x / b) - mp.sqrt(b / x)) / g), ["log", "log"]),
    "Burr": (lambda x, a, c, k: ln(k * c / a) + (c - 1) * ln(x / a) - (k + 1) * ln(1 + (x / a) ** c),
             lambda x, a, c, k: -k * ln(1 + (x / a) ** c), ["log"] * 3),
    "F": (lambda x, a, b: (a * ln(a / b) + (a - 2) * ln(x) - (a + b) * ln(1 + a * x / b)) / 2
          + mp.loggamma((a + b) / 2) - mp.loggamma(a / 2) - mp.loggamma(b / 2), None,
          ["log", "log"]),
    "Beta": (lambda x, a, b: (a - 1) * ln(x) + (b - 1) * ln(1 - x) + mp.loggamma(a + b)
             - mp.loggamma(a) - mp.loggamma(b), None, ["log", "log"]),
    "InverseGaussian": (
        lambda x, m, l: (ln(l / (2 * mp.pi * x**3)) - l * (x - m) ** 2 / (m * m * x)) / 2,
        None, ["real", "real"]),
    "GeneralizedExtremeValue": (gev, gev_sf, ["real", "log", "real"]),
    "GeneralizedPareto": (lambda x, k, s: -ln(s) - (1 + 1 / k) * ln(1 + k * x / s),
                          lambda x, k, s: -ln(1 + k * x / s) / k, ["real", "log"]),
    "Geometric": (lambda x, p: ln(p) + x * ln(1 - p), None, ["real"]),
}

LIFE = [2.3, 0.7, 4.1, 1.9, 3.3, 5.8, 2.7, 1.2, 3.9, 2.1, 7.4, 3.0]
CENSORED = [0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0]
FREQUENCY = [1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 1, 2]
UNIT = [0.31, 0.62, 0.45, 0.78, 0.55, 0.22, 0.67, 0.41]
HEAVY = [0.2, 0.5, 0.9, 1.4, 1.1, 2.6, 7.8, 0.4, 3.1, 1.7, 15.0, 0.7, 4.4, 0.1, 2.2, 0.3]
COUNTS = [0, 3, 1, 0, 2, 5, 1, 0, 0, 4]


def solve(name, data, start, cens=None, freq=None):
    pdf, sf, scales = MODELS[name]
    cens = cens or [0] * len(data)
    freq = freq or [1] * len(data)
    xs = [mp.mpf(str(v)) for v in data]

    def nll(*theta):
        return -sum(w * (sf if c else pdf)(x, *theta) for x, c, w in zip(xs, cens, freq))

    def plain(theta):
        try:
            v = nll(*[mp.mpf(float(t)) for t in theta])
            return float(v) if mp.im(v) == 0 and mp.isfinite(v) else 1e10
        except (ValueError, ZeroDivisionError):
            return 1e10

    with mp.workdps(20):
        rough = opt.minimize(plain, start, method="Nelder-Mead",
                             options={"xatol": 1e-9, "fatol": 1e-12, "maxiter": 4000}).x
    d = len(start)
    unit = lambda i: tuple(int(i == j) for j in range(d))
    theta = mp.matrix([mp.mpf(float(v)) for v in rough])
    hessian = lambda t: mp.matrix(
        [[mp.diff(nll, tuple(t), tuple(a + b for a, b in zip(unit(i), unit(j)))) for j in range(d)]
         for i in range(d)])
    for _ in range(6):
        gradient = mp.matrix([mp.diff(nll, tuple(theta), unit(i)) for i in range(d)])
        theta -= mp.lu_solve(hessian(theta), gradient)
    gradient = max(abs(mp.diff(nll, tuple(theta), unit(i))) for i in range(d))
    assert gradient < 1e-12, (name, gradient)
    cov = mp.inverse(hessian(theta))
    return list(theta), cov, nll(*theta), scales


def wald(theta, cov, scales, alpha=0.05):
    z = mp.sqrt(2) * mp.erfinv(1 - mp.mpf(alpha))
    lower, upper = [], []
    for i, (t, s) in enumerate(zip(theta, scales)):
        se = mp.sqrt(cov[i, i])
        if s == "real":
            lower.append(t - z * se)
            upper.append(t + z * se)
        else:
            f = mp.exp(z * se / t)
            lower.append(t / f)
            upper.append(t * f)
    return [list(map(float, lower)), list(map(float, upper))]


def chi2_scale(value, df, root, alpha=0.05):
    return [value * (df / st.chi2.isf(alpha / 2, df)) ** root,
            value * (df / st.chi2.ppf(alpha / 2, df)) ** root]


def entry(name, data, start, cens=None, freq=None, limits=None, options=None):
    theta, cov, nll, scales = solve(name, data, start, cens, freq)
    d = len(theta)
    opts = dict(options or {})
    if cens:
        opts["censoring"] = cens
    if freq:
        opts["frequency"] = freq
    return {
        "name": name, "data": data, "options": opts,
        "values": [float(v) for v in theta],
        "cov": [[float(cov[i, j]) for j in range(d)] for i in range(d)],
        "negloglik": float(nll),
        "paramci": limits(theta) if limits else wald(theta, cov, scales),
    }


def pair(*limits):
    return [[v[0] for v in limits], [v[1] for v in limits]]


def main():
    n = len(LIFE)
    out = [
        entry("Exponential", LIFE, [3], limits=lambda t: pair(chi2_scale(float(t[0]), 2 * n, 1))),
        entry("Exponential", LIFE, [3], CENSORED, FREQUENCY,
              limits=lambda t: pair(chi2_scale(float(t[0]), 2 * 14, 1))),
        entry("Rayleigh", LIFE, [2], limits=lambda t: pair(chi2_scale(float(t[0]), 2 * n, 0.5))),
        entry("Normal", LIFE, [3, 2], CENSORED, FREQUENCY),
        entry("Lognormal", LIFE, [1, 0.6], CENSORED),
        entry("Gamma", LIFE, [2, 1.5]),
        entry("Gamma", LIFE, [2, 1.5], CENSORED, FREQUENCY),
        entry("Weibull", LIFE, [3, 2]),
        entry("Weibull", LIFE, [3, 2], CENSORED, FREQUENCY),
        entry("ExtremeValue", LIFE, [4, 2]),
        entry("ExtremeValue", LIFE, [4, 2], CENSORED),
        entry("BirnbaumSaunders", LIFE, [2.5, 0.6]),
        entry("BirnbaumSaunders", LIFE, [2.5, 0.6], CENSORED),
        entry("Burr", LIFE, [2.7, 3, 1]),
        entry("Beta", UNIT, [2, 2]),
        entry("F", HEAVY, [3, 3]),
        entry("InverseGaussian", LIFE, [3, 6]),
        entry("GeneralizedExtremeValue", LIFE, [0.1, 1.5, 2.3]),
        entry("GeneralizedPareto", HEAVY, [0.3, 1.5]),
        entry("Geometric", COUNTS, [0.4]),
    ]
    # Closed forms with the unbiased variance, as MATLAB.
    for name, sample in (("Normal", LIFE), ("Lognormal", np.log(LIFE).tolist())):
        m, s = np.mean(sample), np.std(sample, ddof=1)
        half = st.t.isf(0.025, n - 1) * s / np.sqrt(n)
        law = st.norm(m, s) if name == "Normal" else st.lognorm(s, scale=np.exp(m))
        out.append({"name": name, "data": LIFE, "options": {}, "values": [m, s], "cov": None,
                    "negloglik": -law.logpdf(LIFE).sum(),
                    "paramci": pair([m - half, m + half], chi2_scale(s, n - 1, 0.5))})
    lam = np.mean(COUNTS)
    total = sum(COUNTS)
    k = len(COUNTS)
    out.append({"name": "Poisson", "data": COUNTS, "options": {}, "values": [lam],
                "cov": [[lam / k]], "negloglik": -st.poisson(lam).logpmf(COUNTS).sum(),
                "paramci": pair([st.chi2.ppf(0.025, 2 * total) / 2 / k,
                                 st.chi2.isf(0.025, 2 * total + 2) / 2 / k])})
    p = total / (5 * k)
    ci = st.binomtest(total, 5 * k).proportion_ci(0.95, "exact")
    out.append({"name": "Binomial", "data": COUNTS, "options": {"ntrials": 5}, "values": [5, p],
                "cov": [[0, 0], [0, p * (1 - p) / (5 * k)]],
                "negloglik": -st.binom(5, p).logpmf(COUNTS).sum(),
                "paramci": pair([5, 5], [ci.low, ci.high])})
    s = np.sqrt(np.mean(np.square(LIFE)))
    out.append({"name": "HalfNormal", "data": LIFE, "options": {}, "values": [0, s],
                "cov": [[0, 0], [0, s * s / (2 * n)]],
                "negloglik": -st.halfnorm(0, s).logpdf(LIFE).sum(),
                "paramci": pair([0, 0], chi2_scale(s, n, 0.5))})
    result = {"meta": {"mpmath": mp.__version__, "scipy": scipy.__version__,
                       "numpy": np.__version__}, "cases": out}
    path = os.path.splitext(os.path.abspath(__file__))[0] + ".json"
    with open(path, "w") as f:
        json.dump(result, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
