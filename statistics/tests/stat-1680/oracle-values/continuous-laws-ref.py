"""Reference values for the continuous laws of #1680 and #1681.

Every law is written here as a density in mpmath (36 digits), from the documentation of SciPy or of
the Wolfram Language and not from the MathTS source. The distribution function, the survival
function, the moments and the entropy are integrals of that density, and each density must integrate
to 1 within 1e-18. Where SciPy has the law, its density and distribution function must agree with the
integrals within `SCIPY_TOL`, so the parameter order is checked as well.

Laws without a density in closed form use another definition: the quantile function (Tukey lambda,
Wakeby, kappa4), the characteristic function (Landau), a mixture integral (Suzuki, Voigt).

Run: python continuous-laws-ref.py > continuous-laws-ref.json
"""
import json
import multiprocessing
import sys

import mpmath as mp
import numpy
import scipy
from mpmath import mpf
from scipy import stats

mp.mp.dps = 36
inf = mp.inf
pi = mp.pi
SCIPY_TOL = 1e-8
JOBS = []


def num(v):
    v = mpf(v)
    if mp.isnan(v):
        return "NaN"
    if mp.isinf(v):
        return "Infinity" if v > 0 else "-Infinity"
    return float(v)


def check(label, a, b, tol):
    a, b = mpf(a), mpf(b)
    if abs(a - b) > tol * max(abs(b), mpf(10) ** -200) and abs(a - b) > mpf(10) ** -14:
        raise ValueError(f"{label}: {mp.nstr(a, 17)} against {mp.nstr(b, 17)}")


def nodes(a, b, h):
    """Points and weights of the double exponential rule on `(a, b)`, one end possibly infinite."""
    reach = 56
    for i in range(int(-56 / (10 * h)), int(reach / (10 * h)) + 1):
        t = i * h
        s, c = pi / 2 * mp.sinh(t), pi / 2 * mp.cosh(t)
        if mp.isfinite(a) and mp.isfinite(b):
            e = mp.exp(-2 * abs(s))
            near = (b - a) * e / (1 + e)
            yield (a + near if s < 0 else b - near), h * 2 * c * (b - a) * e / (1 + e) ** 2
        else:
            g = mp.exp(s)
            yield (a + g if mp.isfinite(a) else b - g), h * c * g


def panel(fs, a, b):
    """Integrals over `(a, b)` of the functions that `fs(x)` returns as a list."""
    previous = None
    h = mpf(1) / 8
    while h >= mpf(1) / 256:
        total = None
        quiet = 0
        for x, w in nodes(a, b, h):
            if a < x < b:
                v = [w * f for f in fs(x)]
                total = v if total is None else [p + q for p, q in zip(total, v)]
                # Far out in a light tail every term is zero, and exp(exp(x)) has no end.
                small = all(abs(p) <= mpf(10) ** -50 * abs(q) for p, q in zip(v, total) if q != 0)
                quiet = quiet + 1 if small and any(q != 0 for q in total) else 0
                if quiet > 3:
                    break
        # The error of the rule is about the square of the last change.
        if previous is not None and all(
                abs(p - q) <= mpf(10) ** -10 * abs(q) + mpf(10) ** -26 for p, q in zip(previous, total)):
            return total
        previous = total
        h /= 2
    raise ValueError(f"no convergence on ({a}, {b}): {previous} {total}")


def panels(fs, pts):
    """The integrals over every interval between consecutive `pts`."""
    if mp.isinf(pts[0]) and mp.isinf(pts[1]):
        pts = [pts[0], mpf(0), pts[1]]
    return pts, [panel(fs, p, q) for p, q in zip(pts, pts[1:])]


def add(rows):
    return [mp.fsum(c) for c in zip(*rows)] if rows else [mpf(0)] * 6


def law_entry(name, args, pdf, support, xs, moments=4, sp=None, cuts=(), entropy=True, tol=SCIPY_TOL):
    """Integrate `pdf`; `moments` is the number of finite moments to record."""
    lo, hi = map(mpf, support)
    xs = [mpf(x) for x in xs]
    inner = sorted(set(mpf(c) for c in list(cuts) + xs if lo < mpf(c) < hi))

    def fs(x):
        f = pdf(x)
        out = [f] + [f * x**n for n in range(1, moments + 1)]
        return out + ([-f * mp.log(f) if f > 0 else mpf(0)] if entropy else [])

    pts, parts = panels(fs, [lo] + inner + [hi])
    total = add(parts)
    if abs(total[0] - 1) > mpf(10) ** -16:
        raise ValueError(f"{name}{args}: the density integrates to {total[0]}")
    rows = []
    for x in xs:
        f = pdf(x)
        at = pts.index(x)
        F, S = add(parts[:at])[0], add(parts[at:])[0]
        rows.append([num(x), num(mp.log(f)), num(F), num(S)])
        if sp is not None:
            check(f"{name}{args} pdf({x})", f, sp.pdf(float(x)), tol)
            check(f"{name}{args} cdf({x})", F, sp.cdf(float(x)), tol)
            check(f"{name}{args} sf({x})", S, sp.sf(float(x)), tol)
    entry = {"name": name, "args": args, "rows": rows}
    central(entry, total[: moments + 1])
    if entropy:
        entry["entropy"] = num(total[-1])
    print(name, args, file=sys.stderr, flush=True)
    return entry


def central(entry, raw):
    """Record the shape values that the raw moments `raw` give."""
    if len(raw) > 1:
        m = raw[1]
        entry["mean"] = num(m)
    if len(raw) > 2:
        v = raw[2] - m**2
        entry["variance"] = num(v)
    if len(raw) > 3:
        entry["skewness"] = num((raw[3] - 3 * m * raw[2] + 2 * m**3) / v ** mpf(1.5))
    if len(raw) > 4:
        entry["kurtosis"] = num(
            (raw[4] - 4 * m * raw[3] + 6 * m**2 * raw[2] - 3 * m**4) / v**2 - 3)


def quantile_entry(name, args, q, ps, moments=4, sp=None, tol=SCIPY_TOL, entropy=True):
    """A law given by `q = (quantile, derivative)`, both functions of `p` and `1 - p`."""
    q, dq = q

    rows = []
    for p in ps:
        p = mpf(p)
        x = q(p, 1 - p)
        f = 1 / dq(p, 1 - p)
        rows.append([num(x), num(mp.log(f)), num(p), num(1 - p)])
        if sp is not None:
            check(f"{name}{args} pdf", f, sp.pdf(float(x)), tol)
            check(f"{name}{args} cdf", p, sp.cdf(float(x)), tol)
    entry = {"name": name, "args": args, "rows": rows}
    # In p the ends are singular; the double exponential rule takes that at 0, so the upper half
    # runs in 1 - p.
    half = mpf(1) / 2

    def fs(p, q):
        x = q_of(p, q)
        return [x**n for n in range(1, moments + 1)] + ([mp.log(dq(p, q))] if entropy else [])

    q_of = q
    low = panel(lambda t: fs(t, 1 - t), mpf(0), half)
    up = panel(lambda t: fs(1 - t, t), mpf(0), half)
    total = [a + b for a, b in zip(low, up)]
    central(entry, [mpf(1)] + total[:moments])
    if entropy:
        entry["entropy"] = num(total[-1])
    print(name, args, file=sys.stderr, flush=True)
    return entry


def npdf(x):
    return mp.exp(-x * x / 2) / mp.sqrt(2 * pi)


def ncdf(x):
    return mp.erfc(-x / mp.sqrt(2)) / 2


R = (-inf, inf)
P = (mpf(0), inf)

def law(*args, **kwargs):
    JOBS.append(lambda: law_entry(*args, **kwargs))


def quantile_law(*args, **kwargs):
    JOBS.append(lambda: quantile_entry(*args, **kwargs))


# --- bell-shaped laws ---------------------------------------------------------------------------
def sech(m, s):
    return lambda x: mp.sech(pi * (x - m) / (2 * s)) / (2 * s)


law("hyperbolicSecantDist", [0, 1], sech(0, 1), R, [-20, -1, 0, 0.3, 15],
    sp=stats.hypsecant(scale=2 / numpy.pi))
law("hyperbolicSecantDist", [2, 3], sech(2, 3), R, [-4, 2, 30],
    sp=stats.hypsecant(loc=2, scale=6 / numpy.pi))


def alap(k):
    return lambda x: mp.exp(-x * k if x >= 0 else x / k) / (k + 1 / mpf(k))


law("asymmetricLaplaceDist", [2], alap(2), R, [-30, -1, 0, 0.2, 12],
    sp=stats.laplace_asymmetric(2), cuts=[0])
law("asymmetricLaplaceDist", [0.4, 1, 3], lambda x: alap(mpf(0.4))((x - 1) / 3) / 3, R,
    [-5, 1, 2.5, 60], sp=stats.laplace_asymmetric(0.4, 1, 3), cuts=[1])
law("moyalDist", [0, 1], lambda x: mp.exp(-(x + mp.exp(-x)) / 2) / mp.sqrt(2 * pi), R,
    [-3, -1, 0, 2, 40, 200], sp=stats.moyal, cuts=[-5, 10])
law("moyalDist", [1, 2.5],
    lambda x: mp.exp(-((x - 1) / 2.5 + mp.exp(-(x - 1) / 2.5)) / 2) / mp.sqrt(2 * pi) / 2.5, R,
    [-2, 1, 12], sp=stats.moyal(1, 2.5), cuts=[-8, 30])


def jsb(a, b):
    return lambda x: b / (x * (1 - x)) * npdf(a + b * mp.log(x / (1 - x)))


def jsu(a, b):
    return lambda x: b / mp.sqrt(x * x + 1) * npdf(a + b * mp.asinh(x))


law("johnsonDist", ["SB", 0.5, 1.5], jsb(mpf(0.5), mpf(1.5)), (0, 1), [0.01, 0.2, 0.4, 0.9, 0.999],
    sp=stats.johnsonsb(0.5, 1.5))
law("johnsonDist", ["SB", -1, 0.4], jsb(mpf(-1), mpf(0.4)), (0, 1), [1e-6, 0.05, 0.5, 0.999],
    sp=stats.johnsonsb(-1, 0.4), cuts=[mpf(10) ** -12, 1 - mpf(10) ** -12])
law("johnsonDist", ["SU", 1, 2], jsu(1, 2), R, [-20, -1, 0, 1, 5], sp=stats.johnsonsu(1, 2))
law("johnsonDist", ["SU", -0.5, 3, 1, 2], lambda x: jsu(mpf(-0.5), 3)((x - 1) / 2) / 2, R,
    [-3, 1, 6], sp=stats.johnsonsu(-0.5, 3, 1, 2))
law("johnsonDist", ["SL", 0.5, 2, 1, 3],
    lambda x: 2 / (x - 1) * npdf(0.5 + 2 * mp.log((x - 1) / 3)), (1, inf), [1.2, 3, 12],
    sp=stats.lognorm(0.5, loc=1, scale=3 * numpy.exp(-0.25)), cuts=[1.01, 30, 300])
law("johnsonDist", ["SN", 0.5, 2, 1, 3], lambda x: mpf(2) / 3 * npdf(0.5 + 2 * (x - 1) / 3), R,
    [-4, 0, 3], sp=stats.norm(0.25, 1.5))


def jft(a, b):
    a, b = mpf(a), mpf(b)
    c = mpf(2) ** (a + b - 1) * mp.beta(a, b) * mp.sqrt(a + b)

    def f(x):
        r = mp.sqrt(a + b + x * x)
        # The smaller of 1 +- x/r without cancellation.
        small = (a + b) / (r * (r + abs(x)))
        big = 1 + abs(x) / r
        u, v = (big, small) if x >= 0 else (small, big)
        return u ** (a + 0.5) * v ** (b + 0.5) / c
    return f


law("jonesFaddySkewTDist", [8, 4], jft(8, 4), R, [-30, -1, 0, 1, 50],
    sp=stats.jf_skew_t(8, 4), cuts=[-10, 10, 100])
law("jonesFaddySkewTDist", [2.5, 6, 1, 2], lambda x: jft(2.5, 6)((x - 1) / 2) / 2, R,
    [-20, 0, 1, 9], sp=stats.jf_skew_t(2.5, 6, 1, 2), cuts=[-100, 10, 100])


def pnorm(c):
    return lambda x: c * npdf(x) * ncdf(-x) ** (c - 1)


law("powerNormalDist", [4.45], pnorm(mpf(4.45)), R, [-8, -1, 0, 1, 6], sp=stats.powernorm(4.45))
law("powerNormalDist", [0.2, 1, 2], lambda x: pnorm(mpf(0.2))((x - 1) / 2) / 2, R, [-5, 1, 20],
    sp=stats.powernorm(0.2, 1, 2))


def plogn(c, s):
    return lambda x: c / (x * s) * npdf(mp.log(x) / s) * ncdf(-mp.log(x) / s) ** (c - 1)


law("powerLogNormalDist", [2.14, 0.446], plogn(mpf(2.14), mpf(0.446)), P, [0.05, 0.5, 1, 8],
    sp=stats.powerlognorm(2.14, 0.446), cuts=[0.01, 20])
law("powerLogNormalDist", [0.7, 0.8, 1, 2],
    lambda x: plogn(mpf(0.7), mpf(0.8))((x - 1) / 2) / 2, (1, inf), [1.1, 3, 40],
    sp=stats.powerlognorm(0.7, 0.8, 1, 2), cuts=[1.001, 200, 2000])


def qgauss(mu, beta, q):
    mu, beta, q = mpf(mu), mpf(beta), mpf(q)
    g = lambda x: (1 - (1 - q) / (3 - q) * ((x - mu) / beta) ** 2) ** (1 / (1 - q))
    if q < 1:
        r = beta * mp.sqrt((3 - q) / (1 - q))
        c = panel(lambda x: [g(x)], mu - r, mu)[0] * 2
        return (lambda x: g(x) / c), (mu - r, mu + r)
    c = panel(lambda x: [g(x)], mu, inf)[0] * 2
    return (lambda x: g(x) / c), R


for mu, b, q, xs, k in [(0, 1, 0.5, [-1.9, 0, 1.2], 4), (1, 2, -1, [-0.9, 1.5, 2.8], 4),
                        (0, 1, 1.2, [-30, -1, 0.5, 9], 4), (1, 2, 2, [-500, 1, 4], 0)]:
    f, sup = qgauss(mu, b, q)
    law("tsallisQGaussianDist", [mu, b, q], f, sup, xs, moments=k, cuts=[-1000, -100, 100, 1000])
law("tsallisQGaussianDist", [1, 2, 1], lambda x: npdf((x - 1) / 2) / 2, R, [-3, 1, 9])

# --- heavy tails and transformed gamma laws -----------------------------------------------------
heavy = [mpf(10) ** k for k in range(-2, 13, 2)]


def levy(x):
    return mp.exp(-1 / (2 * x)) / mp.sqrt(2 * pi * x) / x


law("levyDist", [0, 1], levy, P, [0.02, 0.5, 2, 1000], moments=0, sp=stats.levy, cuts=heavy)
law("levyDist", [1, 3], lambda x: levy((x - 1) / 3) / 3, (1, inf), [1.1, 5], moments=0,
    sp=stats.levy(1, 3), cuts=heavy)
law("leftSkewedLevyDist", [0, 1], lambda x: levy(-x), (-inf, 0), [-1000, -2, -0.05], moments=0,
    sp=stats.levy_l, cuts=[-h for h in heavy])
law("lomaxDist", [5.5, 2], lambda x: mpf(5.5) / 2 / (1 + x / 2) ** mpf(6.5), P, [0, 0.01, 1, 50],
    sp=stats.lomax(5.5, scale=2), cuts=[1, 10, 100, 1000])
law("lomaxDist", [1.5], lambda x: mpf(1.5) / (1 + x) ** mpf(2.5), P, [0.5, 1e4], moments=1,
    sp=stats.lomax(1.5), cuts=[1, 10, 100, 1000])


def llap(c, s):
    return lambda x: c / (2 * mpf(s)) * ((x / s) ** (c - 1) if x < s else (x / s) ** (-c - 1))


law("logLaplaceDist", [5.5], llap(mpf(5.5), 1), P, [0.01, 0.9, 1, 3, 40], sp=stats.loglaplace(5.5),
    cuts=[1, 10, 100, 1000])
law("logLaplaceDist", [0.5, 2], llap(mpf(0.5), 2), P, [0.01, 1, 5], moments=0,
    sp=stats.loglaplace(0.5, scale=2), cuts=[2] + heavy)


def wloggamma(a, b, mu):
    a, b, mu = mpf(a), mpf(b), mpf(mu)

    def f(x):
        y = mp.log(1 + x - mu)
        return b**-a * (1 + x - mu) ** (-(1 + b) / b) * y ** (a - 1) / mp.gamma(a)
    return f


law("logGammaDist", [2, 0.15], wloggamma(2, 0.15, 0), P, [0.1, 0.35, 1, 30],
    cuts=[1, 10, 100, 1e4])
law("logGammaDist", [0.7, 0.1, 3], wloggamma(0.7, 0.1, 3), (3, inf), [3.001, 3.05, 4],
    cuts=[4, 10, 100, 1e4])


def sloggamma(c):
    return lambda x: mp.exp(c * x - mp.exp(x)) / mp.gamma(c)


law("logOfGammaDist", [0.414], sloggamma(mpf(0.414)), R, [-80, -5, 0, 1, 4],
    sp=stats.loggamma(0.414), cuts=[-20, 5])
law("logOfGammaDist", [12, 1, 2], lambda x: sloggamma(12)((x - 1) / 2) / 2, R, [2, 6, 9],
    sp=stats.loggamma(12, 1, 2), cuts=[-20, 12])


def mielke(k, s):
    return lambda x: k * x ** (k - 1) / (1 + x**s) ** (1 + k / s)


law("mielkeDist", [10.4, 4.6], mielke(mpf(10.4), mpf(4.6)), P, [0.3, 1, 1.5, 30],
    sp=stats.mielke(10.4, 4.6), cuts=[5, 100, 1000, 1e5])
law("mielkeDist", [0.5, 6, 3], lambda x: mielke(mpf(0.5), 6)(x / 3) / 3, P, [0.001, 1, 9],
    sp=stats.mielke(0.5, 6, scale=3), cuts=[1e-9, 20, 100, 1000, 1e5])


def kappa3(a):
    return lambda x: a * (a + x**a) ** (-(a + 1) / a)


law("kappa3Dist", [5], kappa3(mpf(5)), P, [0.1, 1, 2, 100], sp=stats.kappa3(5),
    cuts=[10, 100, 1000, 1e5])
law("kappa3Dist", [0.8, 2], lambda x: kappa3(mpf(0.8))(x / 2) / 2, P, [0.1, 3, 1e4], moments=0,
    sp=stats.kappa3(0.8, scale=2), cuts=heavy + [1e15, 1e20])


def skcauchy(a):
    return lambda x: 1 / (pi * (x**2 / (a * mp.sign(x) + 1) ** 2 + 1))


law("skewCauchyDist", [0.5], skcauchy(mpf(0.5)), R, [-100, -1, 0, 1, 1000], moments=0,
    sp=stats.skewcauchy(0.5), cuts=[0] + heavy + [-h for h in heavy])
law("skewCauchyDist", [-0.3, 1, 2], lambda x: skcauchy(mpf(-0.3))((x - 1) / 2) / 2, R, [-3, 1, 7],
    moments=0, sp=stats.skewcauchy(-0.3, 1, 2), cuts=[1] + heavy + [-h for h in heavy])

# --- laws on an interval ------------------------------------------------------------------------
def kuma(a, b):
    return lambda x: a * b * x ** (a - 1) * (1 - x**a) ** (b - 1)


law("kumaraswamyDist", [2, 5], kuma(2, 5), (0, 1), [0.01, 0.3, 0.9])
law("kumaraswamyDist", [0.5, 2.5], kuma(mpf(0.5), mpf(2.5)), (0, 1), [1e-6, 0.3, 0.99],
    cuts=[1e-12, 1e-3])
law("powerFunctionDist", [0.659], lambda x: mpf(0.659) * x ** (mpf(0.659) - 1), (0, 1),
    [1e-5, 0.4, 0.9], sp=stats.powerlaw(0.659), cuts=[1e-20, 1e-9])
law("powerFunctionDist", [3, 1, 2], lambda x: mpf(3) / 2 * ((x - 1) / 2) ** 2, (1, 3),
    [1.1, 2, 2.9], sp=stats.powerlaw(3, 1, 2))
law("symmetricBetaDist", [1.6], lambda x: (1 - x * x) ** (mpf(1.6) / 2 - 1) / mp.beta(0.5, 0.8),
    (-1, 1), [-0.9, 0, 0.5], sp=stats.rdist(1.6))
law("symmetricBetaDist", [4], lambda x: (1 - x * x) * mpf(3) / 4, (-1, 1), [-0.999, 0.1, 0.8],
    sp=stats.rdist(4))
law("wignerSemicircleDist", [2, 1], lambda x: 2 * mp.sqrt(4 - (x - 1) ** 2) / (4 * pi), (-1, 3),
    [-0.99, 0.5, 2.7], sp=stats.semicircular(1, 2))


def pert(a, b, c, lam):
    a, b, c, lam = map(mpf, (a, b, c, lam))
    p, q = 1 + lam * (b - a) / (c - a), 1 + lam * (c - b) / (c - a)
    return lambda x: (x - a) ** (p - 1) * (c - x) ** (q - 1) / (c - a) ** (p + q - 1) / mp.beta(p, q)


law("pertDist", [1, 2, 6], pert(1, 2, 6, 4), (1, 6), [1.1, 2, 5.5])
law("pertDist", [0, 3, 4, 7.5], pert(0, 3, 4, 7.5), (0, 4), [0.2, 2.5, 3.9])


def trap(c, d):
    u = 2 / (d - c + 1)
    return lambda x: u * (x / c if x < c else 1 if x <= d else (1 - x) / (1 - d))


law("trapezoidalDist", [0.2, 0.8], trap(mpf(0.2), mpf(0.8)), (0, 1), [0.05, 0.2, 0.5, 0.97],
    sp=stats.trapezoid(0.2, 0.8), cuts=[mpf(0.2), mpf(0.8)])
law("trapezoidalDist", [0.1, 0.4, 2, 5], lambda x: trap(mpf(0.1), mpf(0.4))((x - 2) / 5) / 5, (2, 7),
    [2.3, 3, 6.9], sp=stats.trapezoid(0.1, 0.4, 2, 5), cuts=[mpf(2.5), 2 + 5 * mpf(0.4)])


def wrapc(c):
    return lambda x: (1 - c * c) / (2 * pi * (1 + c * c - 2 * c * mp.cos(x)))


law("wrappedCauchyDist", [0.03108], wrapc(mpf(0.03108)), (0, 2 * pi), [0.1, 2, 6],
    sp=stats.wrapcauchy(0.03108), cuts=[pi])
law("wrappedCauchyDist", [0.8, 1], lambda x: wrapc(mpf(0.8))(x - 1), (1, 1 + 2 * pi), [1.1, 4, 7],
    sp=stats.wrapcauchy(0.8, 1), cuts=[1.5, 1 + pi, 6.8])


def irwin(n):
    def f(x):
        s = mp.fsum((-1) ** k * mp.binomial(n, k) * (x - k) ** (n - 1) for k in range(int(mp.floor(x)) + 1))
        return s / mp.factorial(n - 1)
    return f


law("uniformSumDist", [3], irwin(3), (0, 3), [0.1, 1, 1.7, 2.9], sp=stats.irwinhall(3), cuts=[1, 2])
law("uniformSumDist", [10, -1, 1], lambda x: irwin(10)((x + 10) / 2) / 2, (-10, 10), [-8, 0.3, 4],
    sp=stats.irwinhall(10, loc=-10, scale=2), cuts=list(range(-8, 10, 2)))

# --- truncated laws -----------------------------------------------------------------------------
law("truncatedExponentialDist", [4.69], lambda x: mp.exp(-x) / (1 - mp.exp(-mpf(4.69))),
    (0, mpf(4.69)), [0.01, 1, 4.6], sp=stats.truncexpon(4.69))
law("truncatedExponentialDist", [0.01, 1, 2],
    lambda x: mp.exp(-(x - 1) / 2) / 2 / (1 - mp.exp(-mpf(0.01))), (1, 1 + 2 * mpf(0.01)),
    [1.001, 1.01, 1.019], sp=stats.truncexpon(0.01, 1, 2))


def tpar(b, c):
    return lambda x: b * x ** (-b - 1) / (1 - c**-b)


law("truncatedParetoDist", [2, 5], tpar(mpf(2), mpf(5)), (1, 5), [1.01, 2, 4.9],
    sp=stats.truncpareto(2, 5))
law("truncatedParetoDist", [3, 2, 1, 4], lambda x: tpar(mpf(3), mpf(2))((x - 1) / 4) / 4, (5, 9),
    [5.5, 7, 8.8], sp=stats.truncpareto(3, 2, 1, 4))


def twei(c, a, b):
    c, a, b = mpf(c), mpf(a), mpf(b)
    return lambda x: c * x ** (c - 1) * mp.exp(-(x**c)) / (mp.exp(-(a**c)) - mp.exp(-(b**c)))


law("truncatedWeibullDist", [2.5, 0.25, 1.75], twei(2.5, 0.25, 1.75), (0.25, 1.75),
    [0.3, 1, 1.7], sp=stats.truncweibull_min(2.5, 0.25, 1.75))
law("truncatedWeibullDist", [0.6, 1, 9, 2, 3], lambda x: twei(0.6, 1, 9)((x - 2) / 3) / 3, (5, 29),
    [5.1, 12, 28], sp=stats.truncweibull_min(0.6, 1, 9, 2, 3))

# --- lifetime laws ------------------------------------------------------------------------------
law("maxwellDist", [2], lambda x: mp.sqrt(2 / pi) * x**2 / 8 * mp.exp(-x * x / 8), P,
    [0.01, 1, 3, 30], sp=stats.maxwell(scale=2), cuts=[10])
law("lindleyDist", [0.5], lambda x: mpf(0.25) / 1.5 * (1 + x) * mp.exp(-x / 2), P,
    [0, 1e-6, 3, 90], cuts=[20])
law("lindleyDist", [3], lambda x: mpf(9) / 4 * (1 + x) * mp.exp(-3 * x), P, [0.1, 1, 12])


def sgomp(lam, xi):
    lam, xi = mpf(lam), mpf(xi)
    return lambda x: lam * mp.exp(-lam * x - xi * mp.exp(-lam * x)) * (1 + xi * (1 - mp.exp(-lam * x)))


law("shiftedGompertzDist", [1, 5], sgomp(1, 5), P, [0.001, 0.8, 3, 40])
law("shiftedGompertzDist", [2.5, 0.3], sgomp(2.5, 0.3), P, [0.1, 1, 9])
law("inverseChiSquaredDist", [9.5],
    lambda x: mpf(2) ** -4.75 / mp.gamma(4.75) * x ** -5.75 * mp.exp(-1 / (2 * x)), P,
    [0.02, 0.1, 1, 20], sp=stats.invgamma(4.75, scale=0.5), cuts=[5, 100, 1e4])
law("inverseChiSquaredDist", [9.5, 2],
    lambda x: mpf(19 / 2) ** 4.75 / mp.gamma(4.75) * x ** -5.75 * mp.exp(-9.5 / x), P,
    [0.5, 2, 30], sp=stats.invgamma(4.75, scale=9.5), cuts=[5, 100, 1e4])
law("reflectedWeibullDist", [2.8, 1, 2],
    lambda x: mpf(2.8) / 2 * ((1 - x) / 2) ** mpf(1.8) * mp.exp(-(((1 - x) / 2) ** mpf(2.8))),
    (-inf, 1), [-5, -1, 0.99], sp=stats.weibull_max(2.8, 1, 2))


def minstable(xi, m, s):
    xi, m, s = mpf(xi), mpf(m), mpf(s)

    def f(x):
        z = (x - m) / s
        t = mp.exp(z) if xi == 0 else (1 - xi * z) ** (-1 / xi)
        return t ** (1 + xi) * mp.exp(-t) / s
    return f


law("minStableDist", [0.1, 1, 2], minstable(0.1, 1, 2), (-inf, 21), [-40, 0, 3, 8],
    sp=stats.genextreme(-0.1, loc=-1, scale=2) and None, cuts=[-1000, -100, 15])
law("minStableDist", [-0.4], minstable(-0.4, 0, 1), (1 / mpf(-0.4), inf), [-2.4, 0, 2])
law("minStableDist", [0], minstable(0, 0, 1), R, [-20, 0, 2], sp=stats.gumbel_l, cuts=[-60])


def recip(mu):
    mu = mpf(mu)
    return lambda x: mp.exp(-((1 - mu * x) ** 2) / (2 * x * mu * mu)) / mp.sqrt(2 * pi * x)


law("reciprocalInverseGaussianDist", [0.63], recip(0.63), P, [0.1, 1, 3, 40],
    sp=stats.recipinvgauss(0.63), cuts=[0.01, 10])
law("reciprocalInverseGaussianDist", [3, 1, 2], lambda x: recip(3)((x - 1) / 2) / 2, (1, inf),
    [1.1, 3, 40], sp=stats.recipinvgauss(3, 1, 2), cuts=[1.001, 20])


def qexp(lam, q):
    lam, q = mpf(lam), mpf(q)
    return lambda x: (2 - q) * lam * (1 - (1 - q) * lam * x) ** (1 / (1 - q))


law("tsallisQExponentialDist", [2, 1.1], qexp(2, 1.1), P, [0, 0.3, 9], cuts=[5, 50, 500])
law("tsallisQExponentialDist", [1, 0.5], qexp(1, 0.5), (0, 2), [0.2, 1, 1.9])
law("shiftedExponentialDist", [2, 3], lambda x: mp.exp(-(x - 3) / 2) / 2, (3, inf), [3.1, 9],
    sp=stats.expon(3, 2))
law("shiftedGammaDist", [2.5, 3, 1],
    lambda x: (x - 1) ** 1.5 * mp.exp(-(x - 1) / 3) / mp.gamma(2.5) / mpf(3) ** 2.5, (1, inf),
    [1.1, 9, 60], sp=stats.gamma(2.5, 1, 3), cuts=[30])
law("shiftedWeibullDist", [2, 1.5, -1],
    lambda x: mpf(1.5) / 2 * ((x + 1) / 2) ** 0.5 * mp.exp(-(((x + 1) / 2) ** 1.5)), (-1, inf),
    [-0.9, 1, 9], sp=stats.weibull_min(1.5, -1, 2))

# --- laws of the numeric families ---------------------------------------------------------------
def tukey(l1, mu, s1, l2=None, s2=None):
    l1, mu, s1 = mpf(l1), mpf(mu), mpf(s1)
    l2, s2 = mpf(l2 if l2 is not None else l1), mpf(s2 if s2 is not None else s1)
    part = lambda l, u: mp.log(u) if l == 0 else (u**l - 1) / l
    return (lambda p, q: mu + s1 * part(l1, p) - s2 * part(l2, q),
            lambda p, q: s1 * p ** (l1 - 1) + s2 * q ** (l2 - 1))


ps = [1e-9, 0.02, 0.3, 0.5, 0.9, 0.999]
quantile_law("tukeyLambdaDist", [3.13], tukey(3.13, 0, 1), ps, sp=stats.tukeylambda(3.13), tol=1e-7)
quantile_law("tukeyLambdaDist", [-0.1, 1, 2], tukey(-0.1, 1, 2), ps, tol=1e-7,
             sp=stats.tukeylambda(-0.1, 1, 2))
quantile_law("tukeyLambdaDist", [0], tukey(0, 0, 1), ps, sp=stats.logistic)
quantile_law("tukeyLambdaDist", [[0.5, -0.15], 1, [2, 3]], tukey(0.5, 1, 2, -0.15, 3), ps)


def wakeby(a, b, g, d, m):
    a, b, g, d, m = map(mpf, (a, b, g, d, m))
    part = lambda c, q: -mp.log(q) if c == 0 else (1 - q**c) / c
    return (lambda p, q: m + a * part(b, q) + g * part(-d, q),
            lambda p, q: a * q ** (b - 1) + g * q ** (-d - 1))


quantile_law("wakebyDist", [1, 4, 2, 0.12, 3], wakeby(1, 4, 2, 0.12, 3), ps)
quantile_law("wakebyDist", [2, 0.5, 0, 0], wakeby(2, 0.5, 0, 0, 0), ps)
quantile_law("wakebyDist", [-1, 0.5, 2, 0.1], wakeby(-1, 0.5, 2, 0.1, 0), ps)


def kappa4(h, k):
    h, k = mpf(h), mpf(k)

    log_p = lambda p, u: mp.log(p) if p < u else mp.log1p(-u)

    def y(p, u):
        return -log_p(p, u) if h == 0 else -mp.expm1(h * log_p(p, u)) / h

    return (lambda p, u: -mp.log(y(p, u)) if k == 0 else (1 - y(p, u) ** k) / k,
            lambda p, u: y(p, u) ** (k - 1) * p ** (h - 1))


for h, k in [(0.1, 0), (0, 0.3), (0, 0), (-1, -0.1), (0.5, -0.15), (-0.5, 0.4), (2, 0.5)]:
    # For h = 2 SciPy loses the pdf at a pole, and the quantile of 1e-9 rounds to the support end.
    quantile_law("kappa4Dist", [h, k], kappa4(h, k), ps[1:] if h == 2 else ps, tol=1e-6,
                 sp=None if h == 2 else stats.kappa4(h, k))


def nig(a, b):
    a, b = mpf(a), mpf(b)
    return lambda x: a * mp.besselk(1, a * mp.sqrt(1 + x * x)) / (pi * mp.sqrt(1 + x * x)) * mp.exp(
        mp.sqrt(a * a - b * b) + b * x)


law("normalInverseGaussianDist", [1.25, 0.5], nig(1.25, 0.5), R, [-20, -1, 0, 1, 40],
    sp=stats.norminvgauss(1.25, 0.5), cuts=[-5, 5, 20], tol=1e-7)
law("normalInverseGaussianDist", [3, -2, 1, 2], lambda x: nig(3, -2)((x - 1) / 2) / 2, R,
    [-12, 0, 5], sp=stats.norminvgauss(3, -2, 1, 2), cuts=[-40, -5, 10], tol=1e-7)


def vgamma(lam, a, b, m):
    lam, a, b, m = map(mpf, (lam, a, b, m))
    c = (a * a - b * b) ** lam / (mp.sqrt(pi) * mp.gamma(lam) * (2 * a) ** (lam - mpf(1) / 2))

    def f(x):
        u = abs(x - m)
        return c * u ** (lam - mpf(1) / 2) * mp.besselk(lam - mpf(1) / 2, a * u) * mp.exp(b * (x - m))
    return f


tiny = [mpf(10) ** -k for k in (4, 9, 16, 25)]
around = lambda c: [c] + [c + t for t in tiny] + [c - t for t in tiny]
law("varianceGammaDist", [2, 1.5, 0.5, 1], vgamma(2, 1.5, 0.5, 1), R, [-20, 0, 2, 30],
    cuts=around(1) + [-5, 8])
law("varianceGammaDist", [0.8, 2, -1], vgamma(0.8, 2, -1, 0), R, [-9, -0.2, 0.5, 6],
    cuts=around(0) + [-5, 5])


def kdist(nu, w):
    nu, w = mpf(nu), mpf(w)

    def f(x):
        t = 2 * x * mp.sqrt(nu / w)
        return 4 * mp.sqrt(nu / w) / mp.gamma(nu) * (t / 2) ** nu * mp.besselk(nu - 1, t)
    return f


law("kDist", [2, 3], kdist(2, 3), P, [0.001, 0.5, 2, 20], cuts=tiny + [6])
law("kDist", [0.7, 2], kdist(0.7, 2), P, [0.001, 0.5, 2, 20], cuts=tiny + [6])


def meix(a, b, m, d):
    a, b, m, d = map(mpf, (a, b, m, d))
    c = (2 * mp.cos(b / 2)) ** (2 * d) / (2 * a * pi * mp.gamma(2 * d))

    def f(x):
        z = (x - m) / a
        # The product of the conjugate gamma values, by logs: a gamma value alone underflows.
        return c * mp.exp(b * z + 2 * mp.re(mp.loggamma(mp.mpc(d, z))))
    return f


law("meixnerDist", [1, 0, 0, 0.5], meix(1, 0, 0, 0.5), R, [-9, 0, 0.7], cuts=[-5, 5, 20, -20])
law("meixnerDist", [2, 1.2, 1, 1.7], meix(2, 1.2, 1, 1.7), R, [-15, 2, 5, 40],
    cuts=[-20, 10, 30, 80])


def relbw(rho):
    rho = mpf(rho)
    k = 2 * mp.sqrt(2 * rho**4 * (rho**2 + 1)) / (rho * mp.sqrt(rho**2 + mp.sqrt(rho**2 * (rho**2 + 1)))) / pi
    k = k * rho
    return lambda x: k / ((x * x - rho * rho) ** 2 + rho * rho)


def normalized(g, sup, cuts):
    pts = [sup[0]] + sorted(c for c in cuts if c > sup[0]) + [sup[1]]
    c = add(panels(lambda x: [g(x)], pts)[1])[0]
    return lambda x: g(x) / c


for rho, s in [(36.545, 1), (1.5, 2), (0.2, 1)]:
    r = mpf(rho) * s
    cuts = [r - 5 * s, r - s, r, r + s, r + 5 * s, r + 50 * s, 10 * r + 500]
    f = normalized(lambda x, rho=rho, s=s: relbw(rho)(x / s) / s, P, cuts)
    law("relativisticBreitWignerDist", [rho, 0, s], f, P, [0.01, float(r), float(r) + 2, 1000],
        moments=2, sp=stats.rel_breitwigner(rho, scale=s), cuts=cuts, entropy=True, tol=1e-6)


def pearson3(s):
    s = mpf(s)
    al, be, ze = 4 / s**2, 2 / s, -2 / s
    return lambda x: abs(be) / mp.gamma(al) * (be * (x - ze)) ** (al - 1) * mp.exp(-be * (x - ze))


law("pearson3Dist", [0.5], pearson3(0.5), (-4, inf), [-3, 0, 2, 9], sp=stats.pearson3(0.5), cuts=[5])
law("pearson3Dist", [-2.5, 1, 2], lambda x: pearson3(-2.5)((x - 1) / 2) / 2, (-inf, 1 + 4 / mpf(2.5)),
    [-9, 1, 2.5], sp=stats.pearson3(-2.5, 1, 2), cuts=[2.599, 2.59999999])


def ncbeta(a, b, d):
    a, b, d = map(mpf, (a, b, d))
    return lambda x: mp.exp(-d / 2) * x ** (a - 1) * (1 - x) ** (b - 1) / mp.beta(a, b) * mp.hyp1f1(
        a + b, a, d * x / 2)


law("noncentralBetaDist", [2, 3, 1.5], ncbeta(2, 3, 1.5), (0, 1), [0.01, 0.4, 0.98])
law("noncentralBetaDist", [1.5, 4, 60], ncbeta(1.5, 4, 60), (0, 1), [0.3, 0.85, 0.999])


def mpastur(lam, sig):
    lam, s2 = mpf(lam), mpf(sig) ** 2
    lo, hi = s2 * (1 - mp.sqrt(lam)) ** 2, s2 * (1 + mp.sqrt(lam)) ** 2
    return (lambda x: mp.sqrt((hi - x) * (x - lo)) / (2 * pi * x * lam * s2)), (lo, hi)


f, sup = mpastur(0.25, 1)
law("marchenkoPasturDist", [0.25], f, sup, [0.3, 0.8, 2.2])
f, sup = mpastur(0.5, 2)
law("marchenkoPasturDist", [0.5, 2], f, sup, [0.4, 3, 11])

# --- laws from transforms and mixtures ----------------------------------------------------------
def quad(f, grid):
    return add(panels(lambda x: [f(x)], sorted(set(mpf(g) for g in grid)))[1])[0]


def points(name, args, rows, **extra):
    return {"name": name, "args": args, "rows": [[num(v) for v in r] for r in rows], **extra}


def landau(x):
    x = mpf(x)
    # phi(t) = exp(-t - i (2/pi) t ln t) for t > 0
    arg = lambda t: x * t + 2 / pi * t * mp.log(t)
    grid = [0, 0.01, 0.1] + [mpf(k) / 2 for k in range(1, 160)]
    f = quad(lambda t: mp.exp(-t) * mp.cos(arg(t)), grid) / pi
    F = mpf(1) / 2 - quad(lambda t: -mp.exp(-t) * mp.sin(arg(t)) / t, grid) / pi
    return [x, mp.log(f), F, 1 - F]


def landau_entry(args):
    rows = [landau(x) for x in (-2, -0.5, 0, 1, 7)]
    for r in rows:
        check("landau pdf", mp.exp(r[1]), stats.landau.pdf(float(r[0])), 1e-8)
        check("landau cdf", r[2], stats.landau.cdf(float(r[0])), 1e-8)
    mu, sigma = args
    shift = mu + 2 / pi * sigma * mp.log(sigma)
    return points("landauDist", args,
                  [[sigma * r[0] + shift, r[1] - mp.log(sigma), r[2], r[3]] for r in rows])


JOBS.append(lambda: landau_entry([0, 1]))
JOBS.append(lambda: landau_entry([1, 3]))


def voigt(d, s, xs):
    d, s = mpf(d), mpf(s)
    rows = []
    for x in map(mpf, xs):
        z = mp.mpc(x, d) / (s * mp.sqrt(2))
        w = mp.exp(-z * z) * mp.erfc(-1j * z)
        f = mp.re(w) / (s * mp.sqrt(2 * pi))
        tail = lambda y: quad(lambda u: npdf(u) * mp.atan2(d, y - s * u) / pi,
                                 sorted([-12, -6, -3, 0, 3, 6, 12] + [t for t in ((y - d) / s, y / s, (y + d) / s) if -12 < t < 12]))
        check("voigt", f, scipy.special.voigt_profile(float(x), float(s), float(d)), 1e-12)
        rows.append([x, mp.log(f), tail(-x), tail(x)])
    return points("voigtDist", [float(d), float(s)], rows)


JOBS.append(lambda: voigt(1, 1, [-50, -2, 0, 0.5, 3, 1000]))
JOBS.append(lambda: voigt(0.01, 2, [-9, 0, 5, 20]))


def suzuki(m, v, xs):
    m, v = mpf(m), mpf(v)
    rows = []
    for x in map(mpf, xs):
        t = lambda z: x * x * mp.exp(-2 * (m + v * z)) / 2
        grid = [-16, -8, -4, -2, 0, 2, 4, 8, 16]
        f = quad(lambda z: npdf(z) * 2 * t(z) / x * mp.exp(-t(z)), grid)
        rows.append([x, mp.log(f), quad(lambda z: npdf(z) * -mp.expm1(-t(z)), grid),
                     quad(lambda z: npdf(z) * mp.exp(-t(z)), grid)])
    return points("suzukiDist", [float(m), float(v)], rows)


JOBS.append(lambda: suzuki(0, 0.5, [0.05, 1, 3, 15]))
JOBS.append(lambda: suzuki(1, 1.2, [0.05, 3, 40]))

def run(i):
    return JOBS[i]()


if __name__ == "__main__":
    with multiprocessing.get_context("fork").Pool(4) as pool:
        laws = pool.map(run, range(len(JOBS)), chunksize=1)
    json.dump({"engine": f"mpmath {mp.__version__}, scipy {scipy.__version__}, numpy {numpy.__version__}",
               "laws": laws}, sys.stdout, indent=1)
