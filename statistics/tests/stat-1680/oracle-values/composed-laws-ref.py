"""Reference values for the laws of #1680 and #1681 that are made from other laws.

Order statistics, spliced laws, parameter mixtures, standby systems and user densities, all as
integrals or sums of the defining formulas in mpmath (30 digits). `composed-laws.test.ts` builds the
law of the same id with MathTS.

Run: python composed-laws-ref.py > composed-laws-ref.json
"""
import itertools
import json
import sys

import mpmath as mp
from mpmath import mpf

mp.mp.dps = 30
inf = mp.inf
LAWS = {}

phi = lambda x: mp.exp(-x * x / 2) / mp.sqrt(2 * mp.pi)
Phi = mp.ncdf


def law(key, f, S, xs, pts, moments=4, discrete=None):
    """Density `f`, survival function `S`; raw moments over the panels `pts`, or a discrete range."""
    rows = [[float(x), float(f(mpf(x))), float(1 - S(mpf(x))), float(S(mpf(x)))] for x in xs]
    if discrete is None:
        total = lambda n: mp.fsum(mp.quad(lambda x: x**n * f(x), [a, b]) for a, b in zip(pts, pts[1:]))
    else:
        total = lambda n: mp.fsum(mpf(x) ** n * f(mpf(x)) for x in discrete)
    if abs(total(0) - 1) > mpf(10) ** -15:
        raise ValueError(f"{key}: total {total(0)}")
    raw = [total(n) for n in range(1, moments + 1)]
    m, v = raw[0], raw[1] - raw[0] ** 2
    out = {"rows": rows, "mean": float(m), "variance": float(v)}
    if moments == 4:
        out["skewness"] = float((raw[2] - 3 * m * raw[1] + 2 * m**3) / v ** mpf(1.5))
        out["kurtosis"] = float((raw[3] - 4 * m * raw[2] + 6 * m * m * raw[1] - 3 * m**4) / v**2 - 3)
    LAWS[key] = out
    print(key, file=sys.stderr, flush=True)


# --- order statistics -------------------------------------------------------------------------------
def rank(laws, k):
    """The k-th smallest of independent laws `(pdf, cdf)`, by all subsets of the ones below x."""
    n = len(laws)

    def sf(x):
        F = [c(x) for _, c in laws]
        return mp.fsum(mp.fprod(F[i] if i in below else 1 - F[i] for i in range(n))
                       for size in range(k) for below in map(set, itertools.combinations(range(n), size)))

    def pdf(x):
        F = [c(x) for _, c in laws]
        return mp.fsum(laws[j][0](x) * mp.fprod(F[i] if i in below else 1 - F[i] for i in range(n) if i != j)
                       for j in range(n)
                       for below in map(set, itertools.combinations([i for i in range(n) if i != j], k - 1)))

    return pdf, sf


normal = (phi, Phi)
expon = (lambda x: mp.exp(-x) if x >= 0 else mpf(0), lambda x: 1 - mp.exp(-x) if x >= 0 else mpf(0))
unif2 = (lambda x: mpf(1) / 2 if 0 <= x <= 2 else mpf(0), lambda x: min(max(x / 2, mpf(0)), mpf(1)))
law("order-uniform", lambda x: 20 * x * (1 - x) ** 3, lambda x: mp.betainc(2, 4, x, 1, regularized=True),
    [0.1, 0.3, 0.8], [0, 1])
law("order-normal-max", lambda x: 10 * phi(x) * Phi(x) ** 9, lambda x: 1 - Phi(x) ** 10, [-1, 1, 3.5],
    [-12, -4, -1, 1, 3, 6, 14])
law("order-mixed", *rank([normal, expon, unif2], 2), [-0.5, 0.4, 1, 3], [-14, -6, -2, 0, 1, 2, 5, 14])
poisson = lambda k, m=3: mp.exp(-m) * mpf(m) ** k / mp.factorial(k)
poisson_sf = lambda k: 1 - mp.fsum(poisson(j) for j in range(int(k) + 1))
law("order-poisson-min", lambda k: poisson_sf(k - 1) ** 4 - poisson_sf(k) ** 4, lambda k: poisson_sf(k) ** 4,
    [0, 1, 4], None, discrete=range(0, 60))

# --- spliced, mixtures ------------------------------------------------------------------------------
law("spliced", lambda x: mpf("0.9") * phi(x) / Phi(1) if x < 1 else mpf("0.1") * 2 * mp.exp(-2 * (x - 1)),
    lambda x: 1 - mpf("0.9") * Phi(x) / Phi(1) if x < 1 else mpf("0.1") * mp.exp(-2 * (x - 1)),
    [-2, 0.3, 1.5, 9], [-15, -5, 0, 1, 3, 10, 40])
negbin = lambda k: mp.binomial(k + 2, 2) * mpf(2) ** (-k - 3)
law("mixture-poisson-gamma", negbin, lambda k: 1 - mp.fsum(negbin(j) for j in range(int(k) + 1)), [0, 2, 9], None,
    discrete=range(0, 160))
t5 = lambda x: 8 / (3 * mp.pi * mp.sqrt(5)) * (1 + x * x / 5) ** -3
law("mixture-normal-gamma", t5, lambda x: mp.quad(t5, [x, x + 5, x + 100, inf]), [-2, 1.2, 8],
    [-inf, -20, -3, 0, 3, 20, inf])
two = lambda k: poisson(k, 2)
law("mixture-normal-poisson", lambda x: mp.fsum(two(k) * phi(x - k) for k in range(60)),
    lambda x: mp.fsum(two(k) * Phi(k - x) for k in range(60)), [-2, 1.5, 9], [-14, -4, 0, 3, 6, 12, 40])

# --- user densities ---------------------------------------------------------------------------------
law("user-pdf", lambda x: 3 * x * x, lambda x: 1 - x**3, [0.1, 0.5, 0.9], [0, 1])
law("user-weibull", lambda x: 2 * x * mp.exp(-x * x), lambda x: mp.exp(-x * x), [0.1, 0.5, 2], [0, 1, 3, 12])
law("user-lattice", lambda x: mpf(2) ** (-2 * x), lambda x: mpf(2) ** (-2 * x), [0.5, 1, 4], None,
    discrete=[mpf(k) / 2 for k in range(1, 140)])

# --- standby systems --------------------------------------------------------------------------------
law("standby-gamma", lambda x: x * mp.exp(-x), lambda x: (1 + x) * mp.exp(-x), [0.2, 2, 12], [0, 2, 10, 40, 90])


def pieces(x):
    return [0, x / 4, x / 2, 3 * x / 4, x]


# exp(1), then exp(2) with the probability 0.9, then gamma(2, 3) with 0.9 again.
f1 = lambda x: mp.exp(-x)
f2 = lambda x: 2 * (mp.exp(-x) - mp.exp(-2 * x))
g3 = lambda x: 9 * x * mp.exp(-3 * x)
f3 = lambda x: mp.quad(lambda u: f2(u) * g3(x - u), [0, x / 2, x])
s2 = lambda x: 2 * mp.exp(-x) - mp.exp(-2 * x)
s3 = lambda x: s2(x) + mp.quad(lambda u: f2(u) * mp.exp(-3 * (x - u)) * (1 + 3 * (x - u)), [0, x / 2, x])
w = mpf(0.9)
mix = lambda a, b, c: (1 - w) * a + w * (1 - w) * b + w * w * c
law("standby-switch-probability", lambda x: mix(f1(x), f2(x), f3(x)), lambda x: mix(mp.exp(-x), s2(x), s3(x)),
    [0.2, 2, 8], [0, 1, 4, 12, 40, 80])
# exp(1) twice with a switch that lives exp(0.1): the second one runs if the switch outlives the first.
r = mpf(0.1)
q2 = lambda x: mp.exp(-x) * (1 - mp.exp(-r * x)) / r
law("standby-switch-lifetime", lambda x: mp.exp(-x) * (1 - mp.exp(-r * x)) + q2(x),
    lambda x: mp.exp(-x) + mp.quad(lambda u: mp.exp(-(1 + r) * u) * mp.exp(-(x - u)), pieces(x)),
    [0.2, 2, 12], [0, 2, 10, 40, 90])

json.dump({"engine": f"mpmath {mp.__version__}", "laws": LAWS}, sys.stdout, indent=1)
