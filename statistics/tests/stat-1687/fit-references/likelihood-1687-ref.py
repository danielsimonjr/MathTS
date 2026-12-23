"""Reference values of the fit and likelihood functions of #1687, in 40-digit arithmetic (mpmath).

Every negative log-likelihood is written from the density and the survivor function of the family.
The estimates are roots of its gradient, `avar` is the inverse of its Hessian (both by numerical
differentiation in 40 digits), and the likelihood-ratio limits are roots of the profile likelihood.
Nothing here calls MathTS.

Run: python likelihood-1687-ref.py   (writes likelihood-1687-ref.json)
"""

import json
import pathlib

import mpmath as mp
import numpy
import scipy
from scipy.optimize import minimize

mp.mp.dps = 40
LIFE = [0.7, 1.3, 2.2, 2.9, 3.1, 4.6, 5.0, 5.8, 7.7, 9.4, 11.2, 14.5]
CENSORED = [0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1]
COUNTS = [1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 1, 2]
SHARES = [0.12, 0.35, 0.41, 0.2, 0.55, 0.63, 0.48, 0.77, 0.3, 0.09]
PLUS = [0, 0, 0.12, 0.35, 0.41, 0.2, 0.55, 0.63, 0.48, 0.77, 0.3, 0.09, 1]
FAILURES = [0, 1, 1, 2, 4, 7, 12, 0, 3, 5]
HEAVY = [0.2, 0.5, 0.9, 1.1, 1.6, 2.4, 3.3, 5.8, 9.1, 21.0]
REAL = [-3.1, -0.4, 0.2, 0.9, 1.1, 1.6, 2.4, 2.5, 3.3, 5.8]

LOG_ROOT = mp.log(2 * mp.pi) / 2


def normal(x, c, p):
    z = (x - p[0]) / p[1]
    return mp.log(mp.erfc(z / mp.sqrt(2)) / 2) if c else -z * z / 2 - mp.log(p[1]) - LOG_ROOT


def lognormal(x, c, p):
    return normal(mp.log(x), c, p) - (0 if c else mp.log(x))


def exponential(x, c, p):
    return -x / p[0] - (0 if c else mp.log(p[0]))


def rayleigh(x, c, p):
    return -x * x / (2 * p[0] ** 2) + (0 if c else mp.log(x) - 2 * mp.log(p[0]))


def extreme(x, c, p):
    z = (x - p[0]) / p[1]
    return -mp.exp(z) + (0 if c else z - mp.log(p[1]))


def weibull(x, c, p):
    a, b = p
    return -((x / a) ** b) + (0 if c else mp.log(b / a) + (b - 1) * mp.log(x / a))


def gamma(x, c, p):
    a, b = p
    if c:
        return mp.log(mp.gammainc(a, x / b, mp.inf, regularized=True))
    return (a - 1) * mp.log(x) - x / b - mp.loggamma(a) - a * mp.log(b)


def beta(x, c, p):
    a, b = p
    if x == 0:
        return mp.log(mp.betainc(a, b, 0, mp.mpf(2) ** -511, regularized=True))
    if x == 1:
        return mp.log(mp.betainc(b, a, 0, mp.mpf(2) ** -53, regularized=True))
    return (a - 1) * mp.log(x) + (b - 1) * mp.log(1 - x) - mp.log(mp.beta(a, b))


def negative_binomial(x, c, p):
    r, q = p
    return mp.log(mp.gamma(x + r) / mp.gamma(r) / mp.factorial(x)) + r * mp.log(q) + x * mp.log(1 - q)


def gev(x, c, p):
    k, s, m = p
    z = (x - m) / s
    if k == 0:
        t = mp.exp(-z)
    else:
        if 1 + k * z <= 0:
            return -mp.inf if not c or k < 0 else mp.mpf(0)
        t = (1 + k * z) ** (-1 / k)
    return mp.log(1 - mp.exp(-t)) if c else -mp.log(s) + (1 + k) * mp.log(t) - t


def pareto(x, c, p):
    k, s = p
    z = x / s
    if k == 0:
        return -z - (0 if c else mp.log(s))
    if 1 + k * z <= 0:
        return -mp.inf
    return -(1 / k) * mp.log(1 + k * z) - (0 if c else mp.log(s) + mp.log(1 + k * z))


FAMILIES = {
    "normlike": normal, "lognlike": lognormal, "explike": exponential, "raylike": rayleigh,
    "evlike": extreme, "wbllike": weibull, "gamlike": gamma, "betalike": beta,
    "nbinlike": negative_binomial, "gevlike": gev, "gplike": pareto,
}


def objective(name, x, censored=None, counts=None):
    f = FAMILIES[name]
    censored = censored or [0] * len(x)
    counts = counts or [1] * len(x)
    # The decimal data are read as the doubles that JavaScript has.
    rows = [(mp.mpf(v), c, w) for v, c, w in zip(x, censored, counts)]
    return lambda *p: -mp.fsum(w * f(v, c, p) for v, c, w in rows)


def partial(f, p, orders):
    return mp.diff(f, tuple(p), tuple(orders), h=mp.mpf(10) ** -12)


def gradient(f, p):
    d = len(p)
    return [partial(f, p, [int(i == j) for j in range(d)]) for i in range(d)]


def hessian(f, p):
    d = len(p)
    H = mp.matrix(d, d)
    for i in range(d):
        for j in range(i + 1):
            H[i, j] = H[j, i] = partial(f, p, [int(k == i) + int(k == j) for k in range(d)])
    return H


def scores(name, x, p):
    """Inverse of the sum of the outer products of the scores (betalike)."""
    d = len(p)
    J = mp.matrix(d, d)
    for v in x:
        g = gradient(lambda *q: FAMILIES[name](mp.mpf(v), 0, q), p)
        for i in range(d):
            for j in range(d):
                J[i, j] += g[i] * g[j]
    return J


def out(v):
    if isinstance(v, mp.matrix):
        return [[out(v[i, j]) for j in range(v.cols)] for i in range(v.rows)]
    if isinstance(v, (list, tuple)):
        return [out(w) for w in v]
    v = float(v)
    return v if numpy.isfinite(v) else str(v).replace("inf", "Infinity").replace("nan", "NaN")


likelihoods = []


def like(name, p, x, censored=None, counts=None):
    p = [mp.mpf(v) for v in p]
    f = objective(name, x, censored, counts)
    cov = scores(name, x, p) ** -1 if name == "betalike" else hessian(f, p) ** -1
    row = {"fn": name, "params": out(p), "x": x, "nlogL": out(f(*p)), "avar": out(cov)}
    if censored:
        row["censoring"] = censored
    if counts:
        row["frequency"] = counts
    likelihoods.append(row)


for c, w in ((None, None), (CENSORED, None), (CENSORED, COUNTS), (None, COUNTS)):
    like("normlike", [5, 4.25], LIFE, c, w)
    like("lognlike", [1.5, 0.75], LIFE, c, w)
    like("explike", [6.5], LIFE, c, w)
    like("evlike", [7.5, 4.5], LIFE, c, w)
    like("wbllike", [6, 1.375], LIFE, c, w)
    like("gamlike", [1.625, 3.5], LIFE, c, w)
    like("gevlike", [0.25, 3, 3.5], LIFE, c, w)
    like("gplike", [0.125, 5], LIFE, c, w)
like("normlike", [-20, 1.5], LIFE, CENSORED)  # far tail of the survivor function
like("gamlike", [40, 0.125], LIFE, CENSORED)
like("gamlike", [0.0625, 100], LIFE, CENSORED)
like("gevlike", [0, 3, 3.5], LIFE)
like("gevlike", [2.0**-30, 3, 3.5], LIFE)
like("gevlike", [-0.125, 4, 4], LIFE, CENSORED)
like("gevlike", [0.03125, 1.5, 1], REAL)
like("gplike", [0, 5], LIFE)
like("gplike", [-(2.0**-20), 5], LIFE)
like("gplike", [-0.25, 6], LIFE, CENSORED)
like("betalike", [2, 3.5], SHARES)
like("betalike", [0.5, 0.75], PLUS)

fits = []


def fit(fn, name, x, scale, censored=None, counts=None, ratio=True):
    """scale[i]: 'log' for limits on the log scale."""
    f = objective(name, x, censored, counts)
    d = len(scale)
    free = lambda u: [mp.exp(v) if s == "log" else mp.mpf(v) for v, s in zip(u, scale)]
    if name == "nbinlike":
        free = lambda u: [mp.exp(u[0]), 1 / (1 + mp.exp(-u[1]))]
    m, sd = numpy.mean(x), numpy.std(x)
    start = {
        "normlike": [m, numpy.log(sd)],
        "lognlike": [numpy.mean(numpy.log([v or 1 for v in map(abs, x)])), 0],
        "evlike": [m, numpy.log(sd)], "wbllike": [numpy.log(abs(m)), 0.3], "gamlike": [0.3, 1],
        "betalike": [0, 0], "nbinlike": [0, -1], "gevlike": [0.05, numpy.log(sd), m - sd / 2],
        "gplike": [0.05, numpy.log(abs(m))],
    }[name]
    mp.mp.dps = 17
    guess = minimize(
        lambda u: min(1e9, float(f(*free(u)))), start, method="Nelder-Mead",
        options={"xatol": 1e-7, "fatol": 1e-9, "maxiter": 4000},
    ).x
    mp.mp.dps = 40
    g = lambda *u: gradient(lambda *q: f(*free(q)), u)
    u = mp.findroot(g, [mp.mpf(v) for v in guess], tol=1e-21, verify=False)
    assert max(abs(v) for v in g(*u)) < 1e-15
    p = free(u)
    cov = scores(name, x, p) ** -1 if name == "betalike" else hessian(f, p) ** -1
    z = mp.sqrt(2) * mp.erfinv(1 - mp.mpf("0.1"))  # alpha = 0.1
    wald = []
    for i in range(d):
        se = mp.sqrt(cov[i, i])
        wald.append(
            [p[i] * mp.exp(-z * se / p[i]), p[i] * mp.exp(z * se / p[i])]
            if scale[i] == "log" else [p[i] - z * se, p[i] + z * se]
        )
    row = {
        "fn": fn, "x": x, "alpha": 0.1, "params": out(p), "nlogL": out(f(*p)), "avar": out(cov),
        "lower": out([w[0] for w in wald]), "upper": out([w[1] for w in wald]),
    }
    if censored:
        row["censoring"] = censored
    if counts:
        row["frequency"] = counts
    if ratio:
        best, limits = f(*p), []
        for i in range(d):
            sides = []
            for w in wald[i]:
                # The others maximize the likelihood at p[i] + t (w - p[i]); t = 1 is the Wald limit.
                last = {"t": mp.mpf(0), "q": list(p)}
                rest = [j for j in range(d) if j != i]

                def excess(t):
                    # Short steps keep the inner search near its root.
                    while abs(t - last["t"]) > mp.mpf("0.11"):
                        excess(last["t"] + mp.sign(t - last["t"]) / 10)
                    value = p[i] + t * (w - p[i])
                    shift = [(t - last["t"]) * (w - p[i]) * cov[j, i] / cov[i, i] for j in range(d)]
                    q = [last["q"][j] + shift[j] for j in range(d)]
                    q[i] = value

                    def full(part):
                        r = list(q)
                        for j, v in zip(rest, part):
                            r[j] = v
                        return r

                    if rest:
                        inner = lambda *part: [
                            partial(f, full(part), [int(k == j) for k in range(d)]) for j in rest
                        ]
                        part = mp.findroot(inner, [q[j] for j in rest], tol=1e-21, verify=False)
                        assert max(abs(v) for v in inner(*part)) < 1e-15
                        q = full(list(part))
                    last.update(t=t, q=q)
                    return f(*q) - best - z * z / 2

                hi = mp.mpf("0.7")
                while excess(hi) < 0:
                    hi *= mp.mpf("1.25")
                last.update(t=mp.mpf(0), q=list(p))
                t = mp.findroot(excess, (hi / 2, hi), solver="anderson", tol=1e-21, verify=False)
                assert abs(excess(t)) < 1e-18 and t > 0
                sides.append(p[i] + t * (w - p[i]))
            assert sides[0] < p[i] < sides[1], (fn, i, sides, p)
            limits.append(sides)
        row["ratio"] = out([[s[0] for s in limits], [s[1] for s in limits]])
    fits.append(row)


fit("normfit", "normlike", LIFE, ["real", "log"], CENSORED)
fit("normfit", "normlike", LIFE, ["real", "log"], CENSORED, COUNTS)
fit("lognfit", "lognlike", LIFE, ["real", "log"], CENSORED, COUNTS)
fit("evfit", "evlike", REAL, ["real", "log"])
fit("evfit", "evlike", LIFE, ["real", "log"], CENSORED, COUNTS)
fit("wblfit", "wbllike", LIFE, ["log", "log"])
fit("wblfit", "wbllike", LIFE, ["log", "log"], CENSORED, COUNTS)
fit("gamfit", "gamlike", LIFE, ["log", "log"])
fit("gamfit", "gamlike", LIFE, ["log", "log"], CENSORED, COUNTS)
fit("gevfit", "gevlike", REAL, ["real", "log", "real"])
fit("gevfit", "gevlike", LIFE, ["real", "log", "real"], CENSORED, ratio=False)
# The L-moment start of this sample is outside of the support.
fit("gevfit", "gevlike", [0.36, 0.74, 0.12, -0.12, 0.3, 1.76, 0.24, -1.74], ["real", "log", "real"], ratio=False)
fit("gpfit", "gplike", HEAVY, ["real", "log"])
fit("gpfit", "gplike", LIFE, ["real", "log"], CENSORED)
fit("nbinfit", "nbinlike", FAILURES, ["real", "real"])
fit("betafit", "betalike", SHARES, ["log", "log"], ratio=False)
fit("betafit", "betalike", PLUS, ["log", "log"], ratio=False)

# Likelihood-ratio limits of one-parameter families and of the normal law, from the closed forms
# n (r - 1 - ln r) = z^2 / 2 with r = mean / mu, and so on.
z2 = 2 * mp.erfinv(1 - mp.mpf("0.1")) ** 2
n = len(LIFE)
mean = mp.fsum(LIFE) / n
var = mp.fsum((v - mean) ** 2 for v in map(mp.mpf, LIFE)) / n


def both(f, lo, at, hi):
    """Roots of f below and above its minimum `at`."""
    return [mp.findroot(f, (a, b), solver="anderson", tol=1e-35, verify=False) for a, b in ((lo, at), (at, hi))]



r = both(lambda r: 2 * n * (r - 1 - mp.log(r)) - z2, mp.mpf("0.1"), 1, 5)
half = mp.sqrt(var * mp.expm1(z2 / n))
q = both(lambda q: n * (q - 1 - mp.log(q)) - z2, mp.mpf("0.1"), 1, 5)
hits, total = 3, 12
binomial = lambda p: 2 * (hits * mp.log(mp.mpf(hits) / total / p)
                          + (total - hits) * mp.log((1 - mp.mpf(hits) / total) / (1 - p))) - z2
ratio = {
    "x": LIFE, "alpha": 0.1,
    "exponential": out([mean / r[1], mean / r[0]]),
    "normal": out([[mean - half, mp.sqrt(var / q[1])], [mean + half, mp.sqrt(var / q[0])]]),
    "binomial": out(both(binomial, mp.mpf("0.01"), mp.mpf("0.25"), mp.mpf("0.9"))),
    # No success in 12 trials: -2 * 12 ln(1 - p) = z^2.
    "binomial_zero": out([0, -mp.expm1(-z2 / 24)]),
}

# Profile likelihood of the Pareto shape. For k < 0 the estimate of sigma has no positive density at
# some observations, so a search must not start there.
f = objective("gplike", LIFE, CENSORED)
profile = {"x": LIFE, "censoring": CENSORED, "k": [-1.2, -0.9, 0.0, 1.0], "ll": [], "sigma": []}
for k in map(mp.mpf, profile["k"]):
    grid = [mp.mpf(v) / 4 for v in range(4, 160)]
    s0 = min(grid, key=lambda s: f(k, s))
    s1 = mp.findroot(lambda s: mp.diff(lambda v: f(k, v), s), s0, tol=1e-30, verify=False)
    assert abs(s1 - s0) < 0.25
    profile["ll"].append(out(-f(k, s1)))
    profile["sigma"].append(out(s1))

path = pathlib.Path(__file__).with_name("likelihood-1687-ref.json")
engines = {"mpmath": mp.__version__, "numpy": numpy.__version__, "scipy": scipy.__version__}
with path.open("w") as handle:
    json.dump({"engines": engines, "likelihoods": likelihoods, "fits": fits, "ratio": ratio, "profile": profile}, handle, indent=1)
    handle.write("\n")
