"""Reference values for the laws of #1680 and #1681 that are not integrals of a closed-form density.

* Kolmogorov-Smirnov: the exact sum of Birnbaum and Tingey (one-sided) and the matrix formula of
  Durbin in the form of Marsaglia, Tsang and Wang (two-sided), in 110-digit arithmetic. The densities
  are derivatives of these piecewise polynomials, and the moments integrate the survival function
  over the pieces.
* Tracy-Widom: the Hastings-McLeod solution of the Painleve II equation, by Taylor steps in 40
  digits. MathTS computes Fredholm determinants, so the methods are independent.
* Studentized range: the double integral over the normal range and the chi law.
* Marchenko-Pastur with an atom: integrals of the density of the Wolfram documentation.
* Pearson laws from their coefficients: the differential equation, integrated numerically.

Run: python special-laws-ref.py > special-laws-ref.json
"""
import json
import sys

import mpmath as mp
import numpy as np
import scipy
from mpmath import mpf
from scipy import special, stats

mp.mp.dps = 40
LAWS = []
inf = mp.inf


def check(label, a, b, tol):
    if abs(mpf(a) - mpf(float(b))) > tol * abs(mpf(a)):
        raise ValueError(f"{label}: {mp.nstr(a, 17)} against {b}")


def record(name, args, rows, raw=(), **extra):
    """`rows` holds `[x, pdf, cdf, sf]` and `raw` the raw moments from the first one on."""
    entry = {"name": name, "args": args,
             "rows": [[float(x), float(mp.log(f)) if f else "-Infinity", float(F), float(q)] for x, f, F, q in rows]}
    if raw:
        m, v = raw[0], raw[1] - raw[0] ** 2
        entry.update(mean=float(m), variance=float(v))
        if len(raw) > 2:
            entry["skewness"] = float((raw[2] - 3 * m * raw[1] + 2 * m**3) / v ** mpf(1.5))
            entry["kurtosis"] = float((raw[3] - 4 * m * raw[2] + 6 * m * m * raw[1] - 3 * m**4) / v**2 - 3)
    entry.update(extra)
    LAWS.append(entry)
    print(name, args, file=sys.stderr, flush=True)


# --- Kolmogorov-Smirnov --------------------------------------------------------------------------
def one_sided_sf(n, x):
    return x * mp.fsum(mp.binomial(n, j) * (x + mpf(j) / n) ** (j - 1) * (1 - x - mpf(j) / n) ** (n - j)
                       for j in range(int(mp.floor(n * (1 - x))) + 1))


def two_sided_cdf(n, x):
    k = int(mp.floor(n * x)) + 1
    m, h = 2 * k - 1, k - n * x
    H = mp.matrix(m, m)
    for i in range(m):
        for j in range(m):
            H[i, j] = mpf(1 if i - j + 1 >= 0 else 0)
    for i in range(m):
        H[i, 0] -= h ** (i + 1)
        H[m - 1, i] -= h ** (m - i)
    H[m - 1, 0] += (2 * h - 1) ** m if 2 * h - 1 > 0 else 0
    for i in range(m):
        for j in range(m):
            if i - j + 1 > 0:
                H[i, j] /= mp.factorial(i - j + 1)
    return (H**n)[k - 1, k - 1] * mp.factorial(n) / mpf(n) ** n


def ks_law(name, n, F, S, xs, pieces, sp, moments=True, tol=1e-9):
    d = mpf(10) ** -25
    rows = []
    for x in map(mpf, xs):
        rows.append((x, (S(x - d) - S(x + d)) / (2 * d), F(x), S(x)))
        check(f"{name} {n} sf({x})", rows[-1][3], sp.sf(float(x)), tol)
    raw = [mp.fsum(mp.quad(lambda t: r * t ** (r - 1) * S(t), [a, b]) for a, b in zip(pieces, pieces[1:]))
           for r in range(1, 5)] if moments else []
    record(name, [n], rows, raw)


mp.mp.dps = 110
for n in (1, 5, 40):
    ks_law("ksOneSidedDist", n, lambda x: 1 - one_sided_sf(n, x), lambda x: one_sided_sf(n, x),
           [0.03, 0.21, 0.62, 0.93], [mpf(j) / n for j in range(n + 1)], stats.ksone(n), n < 40)
    lo = [mpf(1) / (2 * n) + mpf("0.002")]
    ks_law("ksTwoSidedDist", n, lambda x: two_sided_cdf(n, x), lambda x: 1 - two_sided_cdf(n, x),
           lo + [mpf("0.13"), mpf("0.31"), mpf("0.77")][0 if n > 5 else 1:],
           [mpf(0)] + [mpf(j) / (2 * n) for j in range(1, 2 * n + 1)], stats.kstwo(n), n < 40)
# SciPy takes the Pelz-Good expansion here, which has an error of about 1e-6.
ks_law("ksTwoSidedDist", 300, lambda x: two_sided_cdf(300, x), lambda x: 1 - two_sided_cdf(300, x),
       [0.02, 0.05], [], stats.kstwo(300), False, 2e-6)
mp.mp.dps = 40


def kolmogorov(x):
    """The theta-function form, whose terms are all positive."""
    c = mp.sqrt(2 * mp.pi) / x
    return c * mp.fsum(mp.exp(-((2 * k - 1) ** 2) * mp.pi**2 / (8 * x * x)) for k in range(1, 60))


ksf = lambda x: 2 * mp.fsum((-1) ** (k - 1) * mp.exp(-2 * k * k * x * x) for k in range(1, 400))
rows = [(x, mp.diff(kolmogorov, x) if x < 1 else -mp.diff(ksf, x), kolmogorov(x), ksf(x)) for x in map(mpf, (0.12, 0.5, 1.2, 3, 9))]
for r in rows:
    check("kolmogorov", r[3], stats.kstwobign.sf(float(r[0])), 1e-12)
# E[K^s] = s 2^(-s/2) Gamma(s/2) eta(s).
record("kolmogorovDist", [], rows,
       [s * mpf(2) ** (-mpf(s) / 2) * mp.gamma(mpf(s) / 2) * mp.altzeta(s) for s in range(1, 5)])

# --- Tracy-Widom ----------------------------------------------------------------------------------
# State [q, q', A, A', B] with A'' = q^2 (ln F2 = -A) and B' = -q, integrated from t = -s.
start = mpf(14)
tail = lambda g: mp.quad(g, [start, start + 1, start + 3, start + 8])
flow = mp.odefun(
    lambda t, y: [-y[1], -(-t * y[0] + 2 * y[0] ** 3), -y[3], -(y[0] ** 2), y[0]],
    -start,
    [mp.airyai(start), mp.airyai(start, derivative=1), tail(lambda x: (x - start) * mp.airyai(x) ** 2),
     -tail(lambda x: mp.airyai(x) ** 2), tail(mp.airyai)],
    tol=mpf(10) ** -30)


def tracy_widom(beta, x):
    s = mpf(x) * (mp.sqrt(2) if beta == 4 else 1)
    q, _, A, dA, B = flow(-s)
    # dA is d/ds of A, the negative integral of q^2.
    if beta == 2:
        return -A, -dA
    if beta == 1:
        return (-A - B) / 2, (-dA + q) / 2
    return -A / 2 + mp.log(mp.cosh(B / 2)), mp.sqrt(2) * (-dA / 2 - q / 2 * mp.tanh(B / 2))


# The moments are the published ones (Bornemann 2010, table 9; Prahofer's tables for beta = 4).
MOMENTS = {1: (-1.2065335745820, 1.607781034581, 0.29346452408, 0.1652429384),
           2: (-1.771086807411, 0.8131947928329, 0.224084203610, 0.0934480876),
           4: (-2.306884893241, 0.5177237207726, 0.16550949435, 0.0491951565)}
for beta, xs in ((1, (-5, -2.5, -1.2, 1, 6)), (2, (-5, -3, -1.75, 0, 4)), (4, (-4.5, -3, -2, 0, 3))):
    rows = []
    for x in xs:
        value, slope = tracy_widom(beta, x)
        rows.append((x, mp.exp(value) * slope, mp.exp(value), -mp.expm1(value)))
    record("tracyWidomDist", [beta], rows, **dict(zip(("mean", "variance", "skewness", "kurtosis"), MOMENTS[beta])))

# --- studentized range ----------------------------------------------------------------------------
# Composite Gauss-Legendre rules in double precision: every integrand is entire and the rule is exact
# to rounding, about 1e-14 in the probabilities.
NODES, WEIGHTS = np.polynomial.legendre.leggauss(24)


def rule(a, b, step):
    """Nodes and weights on panels of at most `step`."""
    edges = np.linspace(a, b, int(np.ceil((b - a) / step)) + 1)
    half, mid = np.diff(edges)[:, None] / 2, (edges[1:] + edges[:-1])[:, None] / 2
    return (mid + half * NODES).ravel(), (half * WEIGHTS).ravel()


def normal_range(k, w):
    """`[P(range > w), density]` of `k` standard normal variables, as `1 - P` for the tail."""
    z, h = rule(-10, 10 + w, 0.5)
    inner = special.ndtr(z) - special.ndtr(z - w)
    f = np.exp(-z * z / 2) / np.sqrt(2 * np.pi)
    g = np.exp(-((z - w) ** 2) / 2) / np.sqrt(2 * np.pi)
    # 1 - P = int k phi(z) (Phi(z)^(k-1) - (Phi(z) - Phi(z-w))^(k-1)) dz keeps the upper tail.
    tail = h @ (k * f * (special.ndtr(z) ** (k - 1) - inner ** (k - 1)))
    return tail, h @ (k * (k - 1) * f * g * inner ** (k - 2))


def studentized(k, df, q):
    s, h = rule(0, 1 + 12 / np.sqrt(df), 0.25)
    log_c = np.log(2) + df / 2 * np.log(df / 2) - special.gammaln(df / 2)
    weight = h * np.exp(log_c + (df - 1) * np.log(s) - df * s * s / 2)
    parts = np.array([normal_range(k, q * t) for t in s])
    return float(weight @ parts[:, 0]), float(weight @ (s * parts[:, 1]))


for k, df, qs in ((3, 10, (0.5, 3.8776, 9)), (12, 40, (2, 5))):
    rows = []
    for q in qs:
        tail, f = studentized(k, df, q)
        F = 1 - tail
        check(f"range pdf {k} {df} {q}", f, stats.studentized_range(k, df).pdf(q), 1e-9)
        check(f"range cdf {k} {df} {q}", F, stats.studentized_range(k, df).cdf(q), 1e-9)
        rows.append((q, f, F, tail))
    record("studentizedRangeDist", [k, df], rows)
# For k = 2 the range is sqrt(2) |T|.
rows = []
for q in (0.01, 1, 4, 300):
    v, t = mpf(5), mpf(q) / mp.sqrt(2)
    x = v / (v + t * t)
    S = mp.betainc(v / 2, 0.5, 0, x, regularized=True)
    f = mp.sqrt(2) * mp.gamma(3) / mp.gamma(2.5) / mp.sqrt(v * mp.pi) * (1 + t * t / v) ** -3
    rows.append((q, f, mp.betainc(0.5, v / 2, 0, 1 - x, regularized=True), S))
record("studentizedRangeDist", [2, 5], rows)


# --- Marchenko-Pastur with an atom -----------------------------------------------------------------
def marchenko(lam, sigma, xs):
    lam, s2 = mpf(lam), mpf(sigma) ** 2
    a, b = s2 * (1 - mp.sqrt(lam)) ** 2, s2 * (1 + mp.sqrt(lam)) ** 2
    f = lambda x: mp.sqrt((x - a) * (b - x)) / (2 * mp.pi * lam * s2 * x)
    part = lambda p, q: mp.quad(f, [p, (p + q) / 2, q])
    atom = 1 - 1 / lam
    check("mass", part(a, b), 1 / lam, 1e-15)
    raw = [mp.quad(lambda x: x**n * f(x), [a, (a + b) / 2, b]) for n in range(1, 5)]
    record("marchenkoPasturDist", [float(lam), float(sigma)],
           [(x, f(x), atom + part(a, x), part(x, b)) for x in map(mpf, xs)], raw, atom=float(atom))


marchenko(4, 1, [1.5, 4, 8.5])
marchenko(1.25, 3, [0.5, 20, 40])


# --- Pearson laws from coefficients ------------------------------------------------------------------
def pearson(args, support, xs, moments):
    a1, a0, b2, b1, b0 = map(mpf, args)
    slope = lambda x: -(a1 * x + a0) / (b2 * x * x + b1 * x + b0)
    lo, hi = map(mpf, support)
    xs = [mpf(x) for x in xs]
    anchor = xs[len(xs) // 2]
    roots = [r for r in (mp.polyroots([b2, b1, b0]) if b2 else [-b0 / b1] if b1 else [])]

    def primitive(x):
        """`ln f` from partial fractions of the right-hand side, up to a constant."""
        if not roots:
            return -(a1 * x * x / 2 + a0 * x) / b0
        if len(roots) == 1:
            r = roots[0]
            return -(a1 * x + (a0 + a1 * r) * mp.log(abs(x - r))) / b1
        r, s = roots
        if abs(r - s) < mpf(10) ** -15:
            return -(a1 * mp.log(abs(x - r)) - (a1 * r + a0) / (x - r)) / b2
        w = lambda u, v: (a1 * u + a0) / (u - v) * mp.log(mp.mpc(x) - u)
        return -mp.re(w(r, s) + w(s, r)) / b2

    for x in xs:
        check("pearson equation", mp.diff(primitive, x), slope(x), 1e-12)
    g = lambda x: mp.exp(primitive(x) - primitive(anchor))
    pts = sorted({lo, hi, *xs, *(c for c in map(mpf, (-1e4, -100, -10, 0, 10, 100, 1e4)) if lo < c < hi)})
    parts = [mp.quad(g, [p, q]) for p, q in zip(pts, pts[1:])]
    total = mp.fsum(parts)
    rows = []
    for x in xs:
        i = pts.index(x)
        rows.append((x, g(x) / total, mp.fsum(parts[:i]) / total, mp.fsum(parts[i:]) / total))
    raw = [mp.fsum(mp.quad(lambda x: x**n * g(x), [p, q]) for p, q in zip(pts, pts[1:])) / total
           for n in range(1, moments + 1)]
    record("pearsonCoefficientDist", args, rows, raw if moments > 1 else (), support=[float(lo), float(hi)]
           if mp.isfinite(lo) and mp.isfinite(hi) else None)


pearson([1, -2, 0, 0, 9], (-inf, inf), [-3, 2, 11], 4)  # normal
pearson([1, 0.5, 0, 2, 1], (-0.5, inf), [-0.4, 1, 20], 4)  # gamma
pearson([-2, 5, 0, 1, -4], (-inf, 4), [-3, 2, 3.5], 4)  # reflected gamma
pearson([7, 1, 1, 1, 2], (-inf, inf), [-3, 0, 4], 4)  # type IV
pearson([2, 0.5, 1, 1, 2], (-inf, inf), [-300, 0, 40], 1)  # type IV without a mean
pearson([2, 0, 1, 0, 1], (-inf, inf), [-5, 0, 40], 1)  # Cauchy
pearson([9, -13, 1, 2, -3], (1, inf), [1.05, 1.6, 9], 4)  # type VI
pearson([9, -7, 1, 2, -3], (1, inf), [1.05, 1.6, 9], 4)
pearson([-3.5, 5.5, 1, -3, 2], (1, 2), [1.1, 1.4, 1.9], 4)  # type I
pearson([7, -9, 1, -2, 1], (1, inf), [1.1, 1.4, 5], 4)  # type V

json.dump({"engine": f"mpmath {mp.__version__}, scipy {scipy.__version__}", "laws": LAWS}, sys.stdout, indent=1)
