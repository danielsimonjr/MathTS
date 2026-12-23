"""Reference values for the laws on integers of #1680 and #1681.

The mass functions are written from the documentation of SciPy and of the Wolfram Language in mpmath
(36 digits). The distribution function, the survival function, the moments and the entropy are sums
of them. A law with a power tail has closed forms instead (zeta functions, and the factorial moments
of the beta mixture of geometric laws). Where SciPy has the law, its mass, distribution function and
moments must agree, so the parameter order is checked as well.

Run: python counting-laws-ref.py > counting-laws-ref.json
"""
import json
import sys
from functools import lru_cache

import mpmath as mp
import numpy
import scipy
from mpmath import mpf
from scipy import stats

mp.mp.dps = 36
LAWS = []
exp, log, fac, binom, rf = mp.exp, mp.log, mp.factorial, mp.binomial, mp.rf


def num(v):
    v = mpf(v)
    return "NaN" if mp.isnan(v) else ("Infinity" if v > 0 else "-Infinity") if mp.isinf(v) else float(v)


def check(label, a, b, tol):
    if abs(mpf(a) - mpf(float(b))) > tol * max(abs(mpf(a)), mpf(10) ** -4):
        raise ValueError(f"{label}: {mp.nstr(a, 17)} against {b}")


def shape(raw):
    """Mean, variance, skewness and excess kurtosis from raw moments; missing ones do not exist."""
    m = raw[0]
    out = {"mean": num(m)}
    if len(raw) > 1:
        v = raw[1] - m**2
        out["variance"] = num(v)
    if len(raw) > 2:
        out["skewness"] = num((raw[2] - 3 * m * raw[1] + 2 * m**3) / v**mpf(1.5))
    if len(raw) > 3:
        out["kurtosis"] = num((raw[3] - 4 * m * raw[2] + 6 * m * m * raw[1] - 3 * m**4) / v**2 - 3)
    return out


def record(name, args, rows, raw, entropy, sp, tol):
    entry = {"name": name, "args": args, "rows": [[k, num(log(f)), num(F), num(S)] for k, f, F, S in rows]}
    entry.update(shape(raw))
    if entropy is not None:
        entry["entropy"] = num(entropy)
    if sp is not None:
        for k, f, F, S in rows:
            check(f"{name}{args} pmf({k})", f, sp.pmf(k), tol)
            check(f"{name}{args} cdf({k})", F, sp.cdf(k), tol)
        for key, value in zip(["mean", "variance"], sp.stats("mv")):
            check(f"{name}{args} {key}", entry[key], value, tol)
    LAWS.append(entry)
    print(name, args, file=sys.stderr, flush=True)


def summed(name, args, pmf, lo, hi, ks, sp=None, tol=1e-9):
    """A law whose mass outside `lo..hi` is below 1e-30."""
    p = {k: pmf(k) for k in range(lo, hi + 1)}
    total = mp.fsum(p.values())
    if abs(total - 1) > mpf(10) ** -25:
        raise ValueError(f"{name}{args}: the total is {total}")
    rows = [(k, p[k], mp.fsum(p[j] for j in range(lo, k + 1)),
             mp.fsum(p[j] for j in range(k + 1, hi + 1))) for k in ks]
    raw = [mp.fsum(mpf(k) ** n * q for k, q in p.items()) for n in range(1, 5)]
    record(name, args, rows, raw, -mp.fsum(q * log(q) for q in p.values() if q > 0), sp, tol)


def from_factorial(f):
    """Raw moments from the factorial moments."""
    stirling = [[1], [1, 1], [1, 3, 1], [1, 7, 6, 1]]
    return [mp.fsum(c * v for c, v in zip(row, f)) for row in stirling[: len(f)]]


# --- logarithmic series, Planck, Zipf --------------------------------------------------------
for p, hi in [(mpf("0.6"), 200), (mpf(0.99), 9000), (mpf(0.01), 40)]:
    summed("logSeriesDist", [float(p)], lambda k: -(mpf(float(p)) ** k) / (k * mp.log1p(-mpf(float(p)))), 1, hi,
           [1, 2, 7, 15], stats.logser(float(p)))
summed("logSeriesDist", [0.6, 3], lambda k: -(mpf(0.6) ** (k - 3)) / ((k - 3) * mp.log1p(-mpf(0.6))), 4, 203,
       [4, 5, 9], stats.logser(0.6, 3))
for lam, hi in [(0.51, 200), (5, 60), (0.02, 5000)]:
    summed("planckDist", [lam], lambda k: -mp.expm1(-mpf(lam)) * exp(-mpf(lam) * k), 0, hi, [0, 1, 6, 20],
           stats.planck(lam))
for a in [6.5, 2.2, 1.3]:
    b = mpf(a)
    z = mp.zeta(b)
    rows = [(k, mpf(k) ** -b / z, 1 - mp.zeta(b, k + 1) / z, mp.zeta(b, k + 1) / z) for k in (1, 2, 30, 100000)]
    raw = [mp.zeta(b - n) / z if b - n > 1 else mp.inf for n in range(1, 5)]
    raw = raw[: sum(1 for r in raw if mp.isfinite(r)) or 1]
    record("zipfDist", [a], rows, raw, log(z) - b * mp.zeta(b, derivative=1) / z, stats.zipf(a) if a > 3 else None, 1e-8)
for a, n in [(1.25, 10), (0, 7), (0.5, 3000), (4, 50)]:
    h = mp.fsum(mpf(k) ** -mpf(a) for k in range(1, n + 1))
    summed("zipfianDist", [a, n], lambda k: mpf(k) ** -mpf(a) / h, 1, n, [1, 3, n - 1], stats.zipfian(a, n))


# --- beta mixtures of geometric laws -----------------------------------------------------------
def waring(name, args, alpha, beta, shift, ks, sp=None):
    alpha, beta = mpf(alpha), mpf(beta)
    pmf = lambda k: alpha * rf(beta, k) / rf(alpha + beta, k + 1)
    sf = lambda k: rf(beta, k + 1) / rf(alpha + beta, k + 1)
    # E[X (X-1) ... (X-r+1)] = r! E[((1-P)/P)^r] for the Beta(alpha, beta) law of P.
    f = [fac(r) * mp.beta(alpha - r, beta + r) / mp.beta(alpha, beta) for r in range(1, 5) if alpha > r]
    raw = from_factorial(f) or [mp.inf]
    if shift:
        full = [mpf(1)] + raw
        raw = [mp.fsum(binom(n, j) * full[j] for j in range(n + 1)) for n in range(1, len(full))] if f else raw
    # The entropy by Richardson-free Euler-Maclaurin summation of -f ln f.
    h = mp.nsum(lambda k: -pmf(k) * log(pmf(k)), [0, mp.inf], method="e") if alpha > 2 else None
    record(name, args, [(k + shift, pmf(k), 1 - sf(k), sf(k)) for k in ks], raw, h, sp, 1e-8)


waring("waringYuleDist", [5.5, 2], 5.5, 2, 0, [0, 1, 9, 5000])
waring("waringYuleDist", [3], 3, 1, 0, [0, 2, 40])
waring("waringYuleDist", [0.8, 0.5], 0.8, 0.5, 0, [0, 3, 1000000])
waring("yuleSimonDist", [11], 11, 1, 1, [0, 1, 6], stats.yulesimon(11))
waring("yuleSimonDist", [1.5], 1.5, 1, 1, [0, 1, 999])

# --- differences and compounds -------------------------------------------------------------------
for m1, m2, lo, hi, ks in [(15, 8, -60, 130, [-20, 0, 7, 40]), (0.02, 3, -45, 20, [-9, -3, 0, 4]),
                           (1500, 0.8, 900, 2200, [1300, 1500, 1700])]:
    a, b = mpf(m1), mpf(m2)
    summed("skellamDist", [m1, m2],
           lambda k: exp(-a - b) * (a / b) ** (mpf(k) / 2) * mp.besseli(abs(k), 2 * mp.sqrt(a * b)), lo, hi, ks,
           stats.skellam(m1, m2), tol=1e-5)  # SciPy approximates the distribution function
for M, n, r, ks in [(20, 7, 12, [0, 3, 6]), (60, 30, 3, [0, 1, 12, 29]), (9, 4, 1, [0, 2])]:
    summed("negativeHypergeometricDist", [M, n, r],
           lambda k: binom(k + r - 1, k) * binom(M - r - k, n - k) / binom(M, n), 0, n, ks, stats.nhypergeom(M, n, r))
for n, p, hi in [(5, 0.4, 260), (1, 0.7, 70), (30, 0.9, 200)]:
    q = mpf(p)
    summed("pascalDist", [n, p], lambda k: binom(k - 1, n - 1) * q**n * (1 - q) ** (k - n), n, hi, [n, n + 1, n + 9],
           stats.nbinom(n, p, n))
for ps in [[0.1, 0.6, 0.7, 0.8], [0.5] * 12, [0.001, 0.999, 0.3, 0, 1]]:
    c = [mpf(1)]
    for p in ps:
        q = mpf(p)
        c = [(c[i] if i < len(c) else 0) * (1 - q) + (c[i - 1] * q if i else 0) for i in range(len(c) + 1)]
    ks = [k for k in (1, 2, 3) if c[k] > 0]
    summed("poissonBinomialDist", [ps], lambda k: c[k], 0, len(ps), ks, stats.poisson_binom(ps))
for mu, lam, hi in [(4, 0.3, 200), (0.7, 0.75, 2500), (3, 0, 60)]:
    m, l = mpf(mu), mpf(lam)
    summed("poissonConsulDist", [mu, lam], lambda k: m * (m + l * k) ** (k - 1) * exp(-m - l * k) / fac(k), 0, hi,
           [0, 1, 5, 20])
    # The mean and the variance of the generalized Poisson law (Consul and Jain 1973).
    check("consul mean", LAWS[-1]["mean"], m / (1 - l), 1e-14)
    check("consul variance", LAWS[-1]["variance"], m / (1 - l) ** 3, 1e-14)
for th, p, hi in [(2, 0.3, 110), (6, 0.6, 330)]:
    t, q = mpf(th), mpf(p)

    def aeppli(k):
        """A Poisson(theta) number of groups with geometric sizes 1, 2, ... and the mass (1-p) p^(n-1)."""
        if k == 0:
            return exp(-t)
        return mp.fsum(exp(-t) * t**j / fac(j) * binom(k - 1, j - 1) * (1 - q) ** j * q ** (k - j)
                       for j in range(1, k + 1))

    summed("polyaAeppliDist", [th, p], aeppli, 0, hi, [0, 1, 8, 30])


@lru_cache(None)
def wallenius_path(x, n, m1, m2, w):
    """P(x of the first type among n draws) by the recursion over single draws."""
    if n == 0:
        return mpf(1) if x == 0 else mpf(0)
    if x < 0 or x > n or x > m1 or n - x > m2:
        return mpf(0)
    out = mpf(0)
    if x > 0:
        a, b = m1 - (x - 1), m2 - (n - x)
        out += wallenius_path(x - 1, n - 1, m1, m2, w) * w * a / (w * a + b)
    if n - x > 0:
        a, b = m1 - x, m2 - (n - 1 - x)
        out += wallenius_path(x, n - 1, m1, m2, w) * b / (w * a + b)
    return out


for M, n, N, w, ks in [(140, 80, 60, 0.5, [15, 27, 40]), (20, 7, 12, 3, [1, 5, 7]), (30, 12, 9, 60, [6, 8, 9])]:
    summed("walleniusHypergeometricDist", [M, n, N, w], lambda k: wallenius_path(k, N, n, M - n, mpf(w)),
           max(0, N - (M - n)), min(n, N), ks, stats.nchypergeom_wallenius(M, n, N, w), tol=1e-6)

json.dump({"engine": f"mpmath {mp.__version__}, scipy {scipy.__version__}, numpy {numpy.__version__}",
           "laws": LAWS}, sys.stdout, indent=1)
