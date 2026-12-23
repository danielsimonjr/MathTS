"""Reference values of the incomplete gamma and beta functions for large parameters.

Run:  python large-parameter-tails-ref.py   (writes large-parameter-tails-ref.json here, and
      statistics/tests/probability-laws/large-parameter-cdf-ref.json for the distributions)

mpmath's own `gammainc` and `betainc` do not converge for these parameters, so every value is the
integral of the density over the tail that does not hold the mode, by mpmath's quadrature at 50
digits, with panels of the decay length. No value comes from MathTS. SciPy checks the incomplete
gamma function, and mpmath's `gammainc` and `betainc` check both quadratures at small parameters.
"""

import json
import platform
from pathlib import Path

import mpmath as mp
import scipy
import scipy.special as sp
from mpmath import mpf

mp.mp.dps = 50


def panels(f, width):
    ends = [mpf(0), width]
    while f(ends[-1]) > mpf(10) ** -45:
        ends.append(2 * ends[-1])
    return mp.quad(f, ends)


def gamma_tails(a, x):
    """(P(a, x), Q(a, x))"""
    a, x = mpf(a), mpf(x)
    front = a * mp.log(x) - x - mp.loggamma(a)
    if x < a:
        # t = x exp(-s)
        f = lambda s: mp.exp(-a * s - x * mp.expm1(-s))
        p = mp.exp(front) * panels(f, 1 / max(a - x, mp.sqrt(x)))
        return p, 1 - p
    # t = x + s
    f = lambda s: mp.exp((a - 1) * mp.log1p(s / x) - s)
    q = mp.exp(front) / x * panels(f, 1 / max(1 - (a - 1) / x, 1 / mp.sqrt(x)))
    return 1 - q, q


def beta_tails(a, b, x):
    """(I_x(a, b), 1 - I_x(a, b))"""
    a, b, x = mpf(a), mpf(b), mpf(x)
    if x > a / (a + b):
        lower, upper = beta_tails(b, a, 1 - x)
        return upper, lower
    xc = 1 - x
    front = a * mp.log(x) + b * mp.log(xc) - mp.loggamma(a) - mp.loggamma(b) + mp.loggamma(a + b)
    r = x / xc
    # t = x exp(-s)
    f = lambda s: mp.exp(-a * s + (b - 1) * mp.log1p(-r * mp.expm1(-s)))
    width = 1 / max(abs((b - 1) * r - a), mp.sqrt(abs(b - 1) * r / xc))
    p = mp.exp(front) / xc * panels(f, width)
    return p, 1 - p


def close(got, want, tol):
    assert abs(mpf(got) - want) <= tol * abs(want), (got, want)


for a, x in [(3, 2), (3, 5), (40, 30), (40, 60)]:
    close(gamma_tails(a, x)[0], mp.gammainc(a, 0, x, regularized=True), mpf(10) ** -30)
for a, b, x in [(3, 2, 0.4), (3, 2, 0.9), (20, 30, 0.3)]:
    close(beta_tails(a, b, x)[0], mp.betainc(a, b, 0, x, regularized=True), mpf(10) ** -30)


def write(path, cases):
    data = {
        "engines": {
            "python": platform.python_version(),
            "mpmath": mp.__version__,
            "scipy": scipy.__version__,
        },
        "cases": cases,
    }
    path.write_text(json.dumps(data, indent=1) + "\n")


def row(args, tails):
    p, q = tails
    logs = [mp.log1p(-q) if q < 0.5 else mp.log(p), mp.log1p(-p) if p < 0.5 else mp.log(q)]
    return [args, [float(v) for v in (p, q, *logs)]]


SIGMAS = [-30, -8, -3, -1, -0.1, 0, 0.1, 1, 3, 8, 30]

gamma = []
for a in [100, 1e3, 1e4, 12345.678, 1e5, 5e5, 1e6, 1e7, 1e8, 1e12]:
    points = [a + z * a**0.5 for z in SIGMAS] + [0.2 * a, 0.35 * a, 2.2 * a, 2.6 * a]
    for x in [p for p in points if p > 0]:
        tails = gamma_tails(a, x)
        # SciPy loses digits in the far tail (9e-8 relative at a = 1e6, x = a - 8 sqrt(a)), so check the centre only.
        for got, want in zip((sp.gammainc(a, x), sp.gammaincc(a, x)), tails):
            if want > 1e-3:
                close(got, want, 1e-9)
        gamma.append(row([a, x], tails))
gamma.append(row([1e4, 9900], gamma_tails(1e4, 9900)))

for a, x in [(100, 1), (100, 0.05), (150, 2.5), (500, 100)]:
    gamma.append(row([a, x], gamma_tails(a, x)))

beta = []
PAIRS = [
    (50, 50), (1e3, 1e3), (30, 1000), (1e4, 2e4), (5e6, 5e6 + 1), (1e6, 3e6), (1.1e6, 1e9),
    (1e8, 1e8), (3e8, 1e7), (1e12, 1e12), (2, 1e6), (1e8, 20), (150, 0.5), (0.5, 1e8), (1e12, 3),
]
for a, b in PAIRS:
    mean = a / (a + b)
    sd = (mean * (b / (a + b)) / (a + b + 1)) ** 0.5
    for z in SIGMAS:
        x = mean + z * sd
        if 0 < x < 1:
            beta.append(row([a, b, x], beta_tails(a, b, x)))
# Far below the mean, where 1 - x n / a rounds away the digits of x
for a, b, x in [
    (0.5, 500, 1.5715816135923606e-11), (2, 1e6, 1e-12), (0.3, 200, 1e-20), (5, 1e4, 1e-10),
    (20, 80, 1e-9), (99, 3, 1e-3), (0.05, 1e3, 0.2), (0.7, 400, 1e-150),
]:
    beta.append(row([a, b, x], beta_tails(a, b, x)))
# A small shape next to the end of the range, where one tail is about the size of that shape:
# 1 - I_x(a, b) = (1-x)^b 2F1(b, 1-a; b+1; 1-x) / (b B(a, b))
for a, b in [(1000, 1e-3), (1000, 1e-10), (1e6, 0.05), (1e8, 1e-5)]:
    for t in [1e-3, 0.9, 3, 40]:
        x = 1 - t / a
        y = 1 - mpf(x)
        A, B = mpf(a), mpf(b)
        upper = y**B * mp.hyp2f1(B, 1 - A, B + 1, y) / (B * mp.beta(A, B))
        beta.append(row([a, b, x], (1 - upper, upper)))

# MATLAB's scaled forms: Gamma(a + 1) exp(x) / x^a times P and Q
scaled = []
for a, x in [(200, 180), (200, 210), (1e4, 9900), (1e4, 10100), (1e4, 2e4), (1e6, 1e6), (1e8, 5e7)]:
    factor = mp.exp(mp.loggamma(mpf(a) + 1) + mpf(x) - mpf(a) * mp.log(mpf(x)))
    values = [float(factor * t) for t in gamma_tails(a, x)]
    scaled.append([[a, x], [v if mp.isfinite(v) else "Infinity" for v in values]])
# Gamma(a, x), finite also where Gamma(a) is not
upper_gamma = []
for a, x in [(150, 140), (150, 160), (150, 300), (200, 800), (1000, 9500)]:
    upper_gamma.append([[a, x], [float(gamma_tails(a, x)[1] * mp.gamma(a))]])
mass = []
for m, rate in [(100, 90), (1e4, 1e4), (1e8, 1e8), (1e8, 1e8 + 3e4)]:
    m_, r_ = mpf(m), mpf(rate)
    mass.append([[m, rate], [float(mp.exp(m_ * mp.log(r_) - r_ - mp.loggamma(m_ + 1)))]])

here = Path(__file__).resolve().parent
write(here / "large-parameter-tails-ref.json", {
    "gamma": gamma, "beta": beta, "scaled": scaled, "upperGamma": upper_gamma, "poissonMass": mass,
})

dist = {"chiSquared": [], "gamma": [], "poisson": [], "binomial": [], "gdtr": []}
for shape in [1e3, 1e4, 1e5, 1e6, 1e7, 1e8]:
    for z in [-20, -3, -1, 0, 1, 3, 20]:
        df = 2 * shape
        x = df + z * (2 * df) ** 0.5
        dist["chiSquared"].append(row([df, x], gamma_tails(shape, mpf(x) / 2)))
        x = (shape + z * shape**0.5) / 4
        dist["gamma"].append(row([shape, 4, x], gamma_tails(shape, 4 * mpf(x))))
        dist["gdtr"].append(row([4, shape, x], gamma_tails(shape, 4 * mpf(x))))
        k = round(shape + z * shape**0.5)
        p, q = gamma_tails(k + 1, shape)
        dist["poisson"].append(row([shape, k], (q, p)))
        n = 4 * shape
        k = round(shape + z * (0.75 * shape) ** 0.5)
        sf, cdf = beta_tails(k + 1, n - k, 0.25)
        dist["binomial"].append(row([n, 0.25, k], (cdf, sf)))
# n p = 1000 with a small p: the result depends on 1 - p beyond its rounding to a double.
for n, p in [(1e6, 1e-3), (1e9, 1e-6), (1e12, 1e-9)]:
    for k in [900, 1000, 1100]:
        sf, cdf = beta_tails(k + 1, n - k, p)
        dist["binomial"].append(row([n, p, k], (cdf, sf)))
dist["studentT"] = []
for df in [1e3, 1e5, 1e7, 1e9, 1e12]:
    for t in [0.01, 1.2, 5, 20]:
        # P(|T| > t) = I_{t^2/(df + t^2)}(1/2, df/2) complemented
        inner = beta_tails(0.5, df / 2, mpf(t) ** 2 / (mpf(df) + mpf(t) ** 2))[1]
        dist["studentT"].append(row([df, t], (1 - inner / 2, inner / 2)))


def solve(residual, start, sd):
    """The root of an increasing function by the secant method."""
    return float(mp.findroot(residual, (start, start + sd / 100), solver="secant", tol=1e-30))


# SciPy's own gammaincinv is 5e-6 off at a = 1e8, so the inverses solve the quadrature.
dist["gammaincinv"], dist["betaincinv"] = [], []
for a in [1e3, 1e5, 1e8]:
    for y, z in [(1e-10, -6.36), (0.3, -0.52), (0.9, 1.28)]:
        f = lambda x: mp.log(gamma_tails(a, x)[0]) - mp.log(mpf(y))
        dist["gammaincinv"].append([[a, y], [solve(f, a + z * a**0.5, a**0.5)]])
        sd = (2 / 9 / (3 * a)) ** 0.5
        g = lambda x: mp.log(beta_tails(a, 2 * a, x)[0]) - mp.log(mpf(y))
        dist["betaincinv"].append([[a, 2 * a, y], [solve(g, 1 / 3 + z * sd, sd)]])

target = here.parents[2] / "statistics/tests/probability-laws/large-parameter-cdf-ref.json"
write(target, dist)
