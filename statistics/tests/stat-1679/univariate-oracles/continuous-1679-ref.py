#!/usr/bin/env python3
"""Oracle values for the continuous distribution families of issue #1679.

Every value comes from the density formula of the reference documentation, integrated by mpmath
with 30 digits: distribution functions, quantiles (Newton's method), moments and entropy. For the
families that SciPy has, the script asserts that SciPy (same name and parameters) agrees to 1e-6, so
the parametrization is that of SciPy; mpmath supplies the digits, because several SciPy functions
have fewer correct digits than the tests ask for. The engine versions are in the `meta` entry.

Run: python3 statistics/tests/stat-1679/univariate-oracles/continuous-1679-ref.py [family ...]
"""
import json
import math
import os
import sys

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st

mp.mp.dps = 30
M = mp.mpf
LEVELS = [1e-6, 0.01, 0.25, 0.5, 0.9, 0.9999]
INF = math.inf
HERE = os.path.dirname(os.path.abspath(__file__))
TARGET = os.path.join(HERE, "continuous-1679-ref.json")
# With family names as arguments, the other entries are taken from the JSON file.
ONLY = set(sys.argv[1:])
STORED = {}
if ONLY:
    with open(TARGET) as stored:
        STORED = {json.dumps([c["name"], c["args"]]): c for c in json.load(stored)["univariate"]}


def num(v):
    v = float(v)
    if math.isnan(v):
        return "NaN"
    if math.isinf(v):
        return "Infinity" if v > 0 else "-Infinity"
    return v


def phi(x):
    return mp.exp(-x * x / 2) / mp.sqrt(2 * mp.pi)


class Law:
    """A continuous law given by its density on (lo, hi)."""

    def __init__(self, pdf, lo, hi, marks):
        self.lo, self.hi = M(lo), M(hi)
        self.density = pdf
        self.marks = sorted(M(m) for m in marks)

    def pdf(self, x):
        # A node of the quadrature can round to an end of the support.
        return self.density(x) if self.lo < x < self.hi else M(0)

    def panel(self, f, a, b):
        """Integral over one panel; an infinite one is measured in units of the last marks."""
        if b == mp.inf:
            width = self.marks[-1] - self.marks[-2]
            return width * mp.quad(lambda u: f(a + width * u), [0, 2, mp.inf])
        if a == -mp.inf:
            width = self.marks[1] - self.marks[0]
            return width * mp.quad(lambda u: f(b - width * u), [0, 2, mp.inf])
        if a == 0 == self.lo:
            # The density can be a small negative power of x at 0.
            return mp.quad(lambda u: f(b * mp.exp(-u)) * b * mp.exp(-u), [0, 4, 30, 100, 400])
        return mp.quad(f, [a, b])

    def integral(self, f):
        ends = [self.lo, *self.marks, self.hi]
        return mp.fsum(self.panel(f, a, b) for a, b in zip(ends, ends[1:]))

    def cumulative(self):
        """Probability below and above each mark, from the integrals between the marks."""
        if not hasattr(self, "below"):
            ends = [self.lo, *self.marks, self.hi]
            parts = [self.panel(self.pdf, a, b) for a, b in zip(ends, ends[1:])]
            self.below = [mp.fsum(parts[: i + 1]) for i in range(len(self.marks))]
            self.above = [mp.fsum(parts[i + 1 :]) for i in range(len(self.marks))]
            self.total = mp.fsum(parts)
        return self

    def cdf(self, x):
        """The probability below x, from the last mark below x, so a small tail keeps its digits."""
        self.cumulative()
        if x >= self.hi:
            return self.total
        i = sum(1 for m in self.marks if m <= x) - 1
        if i < 0:
            return self.panel(self.pdf, self.lo, x) if x > self.lo else M(0)
        return self.below[i] + (self.panel(self.pdf, self.marks[i], x) if x > self.marks[i] else 0)

    def sf(self, x):
        self.cumulative()
        if x <= self.lo:
            return self.total
        i = sum(1 for m in self.marks if m < x)
        if i == len(self.marks):
            return self.panel(self.pdf, x, self.hi) if x < self.hi else M(0)
        return self.above[i] + (self.panel(self.pdf, x, self.marks[i]) if x < self.marks[i] else 0)

    def quantile(self, p, upper=False):
        """Newton's method, inside a bracket, on the tail that is given."""
        p = M(p)
        tail = self.sf if upper else self.cdf
        for m in self.marks:
            # Newton's method has no slope at the centre of a double law, which is a median.
            if abs(tail(m) - p) <= M(10) ** -25:
                return m
        i = 0
        while i < len(self.marks) and (tail(self.marks[i]) - p) * (-1 if upper else 1) < 0:
            i += 1
        lo = self.marks[i - 1] if i > 0 else self.lo
        hi = self.marks[i] if i < len(self.marks) else self.hi
        x = self.marks[min(i, len(self.marks) - 1)]
        if lo > -mp.inf and hi < mp.inf:
            x = (lo + hi) / 2
        for _ in range(200):
            gap = (tail(x) - p) * (-1 if upper else 1)
            if gap < 0:
                lo = max(lo, x)
            else:
                hi = min(hi, x)
            step = gap / self.pdf(x) if self.pdf(x) > 0 else mp.inf
            new = x - step
            if abs(new - x) <= M(10) ** -19 * abs(new) or abs(gap) <= M(10) ** -19 * p:
                return new
            if not lo < new < hi:
                if lo == -mp.inf:
                    new = hi - 2 * abs(hi) - 1
                elif hi == mp.inf:
                    new = 2 * lo + 1 if lo > 0 else M(1)
                else:
                    new = (lo + hi) / 2
            x = new
        raise RuntimeError(f"no quantile {p} {upper} {lo} {hi} {x} {gap}")


def case(name, args, law, reference=None, moments=4, shape=None, loc=0, scale=1):
    """Oracle entry of loc + scale X for X with the law `law`. `moments` is the number of finite
    moments, `shape` the four moments of X, `reference` the SciPy law of the result."""
    if ONLY and name not in ONLY:
        return STORED[json.dumps([name, args])]
    loc, scale = M(loc), M(scale)
    print(name, args, file=sys.stderr, flush=True)
    total = law.cumulative().total
    assert abs(total - 1) < M(10) ** -17, (name, args, total)
    quantiles = [law.quantile(p) for p in LEVELS]
    upper = [law.quantile(p, True) for p in LEVELS]
    if shape is None:
        mean = law.integral(lambda x: x * law.pdf(x)) if moments >= 1 else M("inf")
        central = [
            law.integral(lambda x, k=k: (x - mean) ** k * law.pdf(x)) if moments >= k else None
            for k in range(5)
        ]
        shape = [
            mean,
            central[2] if moments >= 2 else mp.inf,
            central[3] / central[2] ** M(1.5) if moments >= 3 else mp.nan,
            central[4] / central[2] ** 2 - 3 if moments >= 4 else mp.nan,
        ]

    def surprise(x):
        d = law.pdf(x)
        return -d * mp.log(d) if d > 0 else M(0)

    # A point where the density is 0 or infinite (the centre of a double law) is left out.
    xs = sorted({float(loc + scale * q) for q in quantiles})
    xs = [x for x in xs if law.pdf((M(x) - loc) / scale) > 0]
    exact = [(M(x) - loc) / scale for x in xs]
    out = {
        "name": name,
        "args": args,
        "x": [num(x) for x in xs],
        "density": [num(law.pdf(z) / scale) for z in exact],
        "logDensity": [num(mp.log(law.pdf(z) / scale)) for z in exact],
        "cdf": [num(law.cdf(z)) for z in exact],
        "sf": [num(law.sf(z)) for z in exact],
        "p": LEVELS,
        "quantile": [num(loc + scale * q) for q in quantiles],
        "isf": [num(loc + scale * q) for q in upper],
        "mean": num(loc + scale * shape[0]),
        "variance": num(scale**2 * shape[1]),
        "skewness": num(shape[2]),
        "kurtosis": num(shape[3]),
        "entropy": num(law.integral(surprise) + mp.log(scale)),
        "support": [num(loc + scale * law.lo), num(loc + scale * law.hi)],
    }
    if reference is not None:
        for key, f in (("density", reference.pdf), ("cdf", reference.cdf), ("sf", reference.sf)):
            assert np.allclose(f(xs), [float(v) for v in out[key]], rtol=1e-6, atol=1e-13), (
                name,
                args,
                key,
                f(xs),
                out[key],
            )
    return out


def scipy_law(name, args, reference, pdf, lo, hi, loc=0, scale=1, **options):
    """A family of SciPy: the standard density `pdf`, and marks at rough SciPy quantiles."""
    marks = [reference.ppf(p) for p in (1e-7, 1e-3, 0.1, 0.5, 0.9, 0.999)]
    marks += [reference.isf(1e-7)]
    marks = {(M(float(m)) - M(loc)) / M(scale) for m in marks if math.isfinite(m)}
    lo = -mp.inf if lo == -INF else M(lo)
    hi = mp.inf if hi == INF else M(hi)
    marks = [m for m in marks if lo < m < hi]
    return case(name, args, Law(pdf, lo, hi, marks), reference, loc=loc, scale=scale, **options)


def wolfram_law(name, args, pdf, lo, hi, marks, **options):
    return case(name, args, Law(pdf, lo, hi, marks), **options)


def scipy_cases():
    B, G, exp, log, sqrt, pi = mp.beta, mp.gamma, mp.exp, mp.log, mp.sqrt, mp.pi
    out = []

    def add(name, args, reference, pdf, lo=0, hi=INF, **options):
        out.append(scipy_law(name, args, reference, pdf, lo, hi, **options))

    for a, loc, scale in [(M(2), 0, 1), (M("0.3"), 1, 2)]:
        add(
            "alphaDist",
            [float(a), loc, scale],
            st.alpha(float(a), loc, scale),
            lambda x, a=a: phi(a - 1 / x) / (x * x * mp.ncdf(a)),
            loc=loc,
            scale=scale,
            moments=0,
        )
    add("anglitDist", [1, 2], st.anglit(1, 2), lambda x: mp.cos(2 * x), -pi / 4, pi / 4, loc=1, scale=2)
    add("arcsineDist", [-1, 1], st.arcsine(-1, 2), lambda x: 1 / (pi * sqrt(x * (1 - x))), 0, 1, loc=-1, scale=2)
    for chi in [M("0.05"), M(1), M(4)]:
        psi = lambda c: mp.ncdf(c) - c * phi(c) - M(1) / 2
        add(
            "argusDist",
            [float(chi), 1, 2],
            st.argus(float(chi), 1, 2),
            lambda x, c=chi: c**3 / (sqrt(2 * pi) * psi(c)) * x * sqrt(1 - x * x) * exp(-c * c * (1 - x * x) / 2),
            0,
            1,
            loc=1,
            scale=2,
        )
    for a, b in [(M(2), M("5.5")), (M("0.5"), M("2.5"))]:
        add(
            "betaPrimeDist",
            [float(a), float(b), 2],
            st.betaprime(float(a), float(b), scale=2),
            lambda x, a=a, b=b: x ** (a - 1) * (1 + x) ** (-a - b) / B(a, b),
            scale=2,
            moments=4 if b > 4 else 2,
        )
    add("bradfordDist", [3, 1, 2], st.bradford(3, 1, 2), lambda x: 3 / (log(M(4)) * (1 + 3 * x)), 0, 1, loc=1, scale=2)
    for c, d in [(M("10.5"), M("4.3")), (M("2.5"), M("0.3"))]:
        # burr(c, d) of SciPy is Dagum(p=d, a=c).
        add(
            "dagumDist",
            [float(d), float(c), 2],
            st.burr(float(c), float(d), scale=2),
            lambda x, c=c, d=d: c * d * x ** (-c - 1) / (1 + x**-c) ** (d + 1),
            scale=2,
            moments=4 if c > 4 else 2,
        )
    for df in [M("0.7"), M(3), M(400)]:
        add(
            "chiDist",
            [float(df), 1, 2],
            st.chi(float(df), 1, 2),
            lambda x, k=df: x ** (k - 1) * exp(-x * x / 2) / (2 ** (k / 2 - 1) * G(k / 2)),
            loc=1,
            scale=2,
        )
    add("cosineDist", [1, 2], st.cosine(1, 2), lambda x: (1 + mp.cos(x)) / (2 * pi), -pi, pi, loc=1, scale=2)
    for beta, m in [(M(2), M(8)), (M("0.5"), M("2.5")), (M(1), M(3.5))]:
        n = 1 / (m / beta / (m - 1) * exp(-beta**2 / 2) + sqrt(2 * pi) * mp.ncdf(beta))

        def crystal(x, beta=beta, m=m, n=n):
            if x > -beta:
                return n * exp(-x * x / 2)
            return n * (m / beta) ** m * exp(-beta**2 / 2) * (m / beta - beta - x) ** -m

        reference = st.crystalball(float(beta), float(m), 1, 2)
        marks = [(reference.ppf(p) - 1) / 2 for p in (1e-7, 1e-3, 0.5, 0.999)] + [-beta]
        # The moments converge slowly: they come from the exact integral of the power law.
        tail = lambda k: n * (m / beta) ** m * exp(-beta**2 / 2) * mp.quad(
            lambda s: (m / beta - beta - (m / beta) * exp(s)) ** k * (m / beta * exp(s)) ** (1 - m), [0, 1, 10, mp.inf]
        )
        raw = [
            tail(k) + n * mp.quad(lambda x: x**k * exp(-x * x / 2), [-beta, 0, 5, mp.inf])
            for k in range(5)
            if m > k + 1
        ]
        assert abs(raw[0] - 1) < M(10) ** -20
        mean = raw[1] if m > 2 else -mp.inf
        var = raw[2] - mean**2 if m > 3 else mp.inf
        shape = [
            mean,
            var,
            (raw[3] - 3 * mean * raw[2] + 2 * mean**3) / var ** M(1.5) if m > 4 else mp.nan,
            (raw[4] - 4 * mean * raw[3] + 6 * mean**2 * raw[2] - 3 * mean**4) / var**2 - 3 if m > 5 else mp.nan,
        ]
        out.append(
            case(
                "crystalBallDist",
                [float(beta), float(m), 1, 2],
                Law(crystal, -mp.inf, mp.inf, marks),
                reference,
                loc=1,
                scale=2,
                shape=shape,
            )
        )
    for a in [M("0.6"), M("2.5")]:
        add(
            "doubleGammaDist",
            [float(a), 1, 2],
            st.dgamma(float(a), 1, 2),
            lambda x, a=a: abs(x) ** (a - 1) * exp(-abs(x)) / (2 * G(a)) if x != 0 else M(0),
            -INF,
            loc=1,
            scale=2,
        )
    for c in [M("0.8"), M("2.5")]:
        add(
            "doubleWeibullDist",
            [float(c), 1, 2],
            st.dweibull(float(c), 1, 2),
            lambda x, c=c: c / 2 * abs(x) ** (c - 1) * exp(-abs(x) ** c) if x != 0 else M(0),
            -INF,
            loc=1,
            scale=2,
        )
    for u, s, a, b in [(M("0.5"), M("0.4"), M(9), M(2)), (M(0), M(1), M("2.5"), M("0.7"))]:

        def pareto2(x, u=u, s=s, a=a, b=b):
            z = (log(x) - u) / s
            mills = lambda t: mp.ncdf(-t) / phi(t)
            return a * b / ((a + b) * x) * phi(z) * (mills(a * s - z) + mills(b * s + z))

        add(
            "doubleParetoLogNormalDist",
            [float(u), float(s), float(a), float(b), 1, 2],
            st.dpareto_lognorm(float(u), float(s), float(a), float(b), 1, 2),
            pareto2,
            loc=1,
            scale=2,
            moments=4 if a > 4 else 2,
        )
    # ExpGammaDistribution[kappa, theta, mu] is loggamma(kappa, mu, theta).
    for k in [M("0.02"), M("2.5"), M(1000)]:
        add(
            "expGammaDist",
            [float(k), 2, 1],
            st.loggamma(float(k), 1, 2),
            lambda x, k=k: exp(k * x - exp(x) - mp.loggamma(k)) if x < 12 else M(0),
            -INF,
            loc=1,
            scale=2,
        )
    for k in [M("0.05"), M("1.5"), M(40)]:
        add(
            "exGaussianDist",
            [float(k), 1, 2],
            st.exponnorm(float(k), 1, 2),
            lambda x, k=k: exp(1 / (2 * k * k) - x / k) * mp.ncdf(x - 1 / k) / k,
            -INF,
            loc=1,
            scale=2,
        )
    for b in [M("0.7"), M("2.7")]:
        add(
            "smithBainDist",
            [float(b), 1, 2],
            st.exponpow(float(b), 1, 2),
            lambda x, b=b: b * x ** (b - 1) * exp(1 + x**b - exp(x**b)) if x**b < 12 else M(0),
            loc=1,
            scale=2,
        )
    for a, c in [(M("2.9"), M("1.95")), (M("0.3"), M("0.8")), (M(50), M(1))]:
        add(
            "exponentiatedWeibullDist",
            [float(a), float(c), 1, 2],
            st.exponweib(float(a), float(c), 1, 2),
            lambda x, a=a, c=c: a * c * (-mp.expm1(-(x**c))) ** (a - 1) * exp(-(x**c)) * x ** (c - 1),
            loc=1,
            scale=2,
        )
    for c in [M(0), M("0.4"), M("4.7")]:
        add(
            "foldedCauchyDist",
            [float(c), 1, 2],
            st.foldcauchy(float(c), 1, 2),
            lambda x, c=c: (1 / (1 + (x - c) ** 2) + 1 / (1 + (x + c) ** 2)) / pi,
            loc=1,
            scale=2,
            moments=0,
        )
    add("halfCauchyDist", [1, 2], st.halfcauchy(1, 2), lambda x: 2 / (pi * (1 + x * x)), loc=1, scale=2, moments=0)
    for c in [M(0), M("1.95"), M(8)]:
        add(
            "foldedNormalDist",
            [float(c), 1, 2],
            st.foldnorm(float(c), 1, 2),
            lambda x, c=c: phi(x - c) + phi(x + c),
            loc=1,
            scale=2,
        )
    # FrechetDistribution[alpha, beta, mu] is invweibull(alpha, mu, beta).
    for c in [M("10.6"), M("1.5")]:
        add(
            "frechetDist",
            [float(c), 2, 1],
            st.invweibull(float(c), 1, 2),
            lambda x, c=c: c * x ** (-c - 1) * exp(-(x**-c)),
            loc=1,
            scale=2,
            moments=4 if c > 4 else 1,
        )
    for a, b, c, z in [(M("13.8"), M("3.12"), M("2.51"), M("5.18")), (M("0.5"), M("0.7"), M(-3), M("-0.9")), (M(2), M(3), M(20), M(50))]:
        norm = 1 / (B(a, b) * mp.hyp2f1(c, a, a + b, -z))
        add(
            "gaussHypergeometricDist",
            [float(a), float(b), float(c), float(z), 1, 2],
            st.gausshyper(float(a), float(b), float(c), float(z), 1, 2),
            lambda x, a=a, b=b, c=c, z=z, n=norm: n * x ** (a - 1) * (1 - x) ** (b - 1) * (1 + z * x) ** -c,
            0,
            1,
            loc=1,
            scale=2,
        )
    for a, b, c in [(M("9.1"), M("16.2"), M("3.3")), (M("0.01"), M(2), M("0.5"))]:
        add(
            "generalizedExponentialDist",
            [float(a), float(b), float(c), 1, 2],
            st.genexpon(float(a), float(b), float(c), 1, 2),
            lambda x, a=a, b=b, c=c: (a - b * mp.expm1(-c * x)) * exp(-a * x - b * x - b / c * mp.expm1(-c * x)),
            loc=1,
            scale=2,
        )
    for a, c in [(M("4.4"), M("3.1")), (M("0.6"), M("0.7")), (M("5.5"), M(-1)), (M(200), M(2))]:
        add(
            "generalizedGammaDist",
            [float(a), float(c), 1, 2],
            st.gengamma(float(a), float(c), 1, 2),
            lambda x, a=a, c=c: abs(c) * x ** (c * a - 1) * exp(-(x**c) - mp.loggamma(a)),
            loc=1,
            scale=2,
        )
    for c in [M("0.4"), M("0.77"), M(2)]:
        add(
            "generalizedHalfLogisticDist",
            [float(c), 1, 2],
            st.genhalflogistic(float(c), 1, 2),
            lambda x, c=c: 2 * (1 - c * x) ** (1 / c - 1) / (1 + (1 - c * x) ** (1 / c)) ** 2 if c * x < 1 else M(0),
            0,
            1 / c,
            loc=1,
            scale=2,
        )
    for c in [M("0.3"), M("4.4"), M(200)]:
        add(
            "generalizedLogisticDist",
            [float(c), 1, 2],
            st.genlogistic(float(c), 1, 2),
            lambda x, c=c: c * exp(-x) / (1 + exp(-x)) ** (c + 1),
            -INF,
            loc=1,
            scale=2,
        )
    for b in [M("0.8"), M("1.3"), M(7)]:
        add(
            "generalizedNormalDist",
            [float(b), 1, 2],
            st.gennorm(float(b), 1, 2),
            lambda x, b=b: b / (2 * G(1 / b)) * exp(-abs(x) ** b),
            -INF,
            loc=1,
            scale=2,
        )
        add(
            "halfGeneralizedNormalDist",
            [float(b), 1, 2],
            st.halfgennorm(float(b), 1, 2),
            lambda x, b=b: b / G(1 / b) * exp(-(x**b)),
            loc=1,
            scale=2,
        )
    add("halfLogisticDist", [1, 2], st.halflogistic(1, 2), lambda x: 2 * exp(-x) / (1 + exp(-x)) ** 2, loc=1, scale=2)
    add("gibratDist", [1, 2], st.gibrat(1, 2), lambda x: phi(log(x)) / x, loc=1, scale=2)
    for p, b in [(M("2.3"), M("1.5")), (M("-0.5"), M("0.2")), (M(0), M("0.01")), (M(3), M(400))]:
        k = 2 * mp.besselk(p, b)
        add(
            "generalizedInverseGaussianDist",
            [float(p), float(b), 1, 2],
            st.geninvgauss(float(p), float(b), 1, 2),
            lambda x, p=p, b=b, k=k: x ** (p - 1) * exp(-b * (x + 1 / x) / 2) / k,
            loc=1,
            scale=2,
        )
    for p, a, b in [(M("0.5"), M("1.5"), M("-0.5")), (M(-2), M(1), M("0.5")), (M(1), M(3), M(0))]:
        w = sqrt(a * a - b * b)
        k = w**p / (sqrt(2 * pi) * a ** (p - M(1) / 2) * mp.besselk(p, w))
        add(
            "generalizedHyperbolicDist",
            [float(p), float(a), float(b), 1, 2],
            st.genhyperbolic(float(p), float(a), float(b), 1, 2),
            lambda x, p=p, a=a, b=b, k=k: k
            * exp(b * x)
            * mp.besselk(p - M(1) / 2, a * sqrt(1 + x * x))
            * sqrt(1 + x * x) ** (p - M(1) / 2),
            -INF,
            loc=1,
            scale=2,
        )
    # Families that part 1 of the work has under another name.
    add("gompertzMakehamDist", [0.5, 1.5], st.gompertz(1.5, scale=2), lambda x: M("1.5") * exp(x - M("1.5") * mp.expm1(x)) if x < 12 else M(0), scale=2)
    return out


def wolfram_cases():
    exp, log, sqrt, pi = mp.exp, mp.log, mp.sqrt, mp.pi
    out = []

    def add(name, args, pdf, lo, hi, marks, **options):
        out.append(wolfram_law(name, args, pdf, lo, hi, marks, **options))

    # The mean of n uniforms: the alternating sum of truncated powers.
    for n, a, b in [(1, 0, 1), (3, 0, 1), (12, -1, 3)]:

        def bates(x, n=n, a=a, b=b):
            s = n * (x - a) / M(b - a)
            total = mp.fsum((-1) ** k * mp.binomial(n, k) * (s - k) ** (n - 1) for k in range(n) if s > k)
            return n * total / (mp.factorial(n - 1) * (b - a))

        add("batesDist", [n, a, b], bates, a, b, [a + (b - a) * M(k) / (2 * n) for k in range(1, 2 * n)])
    for m1, m2, s1, s2, r in [(M(1), M(-2), M("0.5"), M(2), M("0.6")), (M(0), M(0), M(1), M(3), M("-0.3")), (M(20), M(5), M(1), M(1), M(0))]:

        # The exponent on a circle of the radius x is a_k + b_k x + c_k x^2 at the angle 2 pi k / n. The
        # integrand is periodic, so the trapezoid rule converges geometrically: 400 angles give 30
        # digits where the density is above 1e-10.
        table = []
        for k in range(400):
            u, v = mp.cos(2 * pi * k / 400) / s1, mp.sin(2 * pi * k / 400) / s2
            p, q, w = m1 / s1, m2 / s2, -1 / (2 * (1 - r * r))
            table.append(
                (w * (p * p - 2 * r * p * q + q * q), -2 * w * (u * p - r * (u * q + v * p) + v * q), w * (u * u - 2 * r * u * v + v * v))
            )

        def beckmann(x, table=table, factor=2 * pi / 400 / (2 * pi * s1 * s2 * sqrt(1 - r * r))):
            powers = [a + x * (b + x * c) for a, b, c in table]
            floor = max(powers) - 60
            return factor * x * mp.fsum(exp(t) for t in powers if t > floor)

        centre = float(mp.hypot(m1, m2))
        width = float(max(s1, s2))
        marks = [m for m in (centre - 5 * width, centre - 2 * width, centre + 0.1, centre + 2 * width, centre + 6 * width) if m > 0]
        old = mp.mp.dps
        mp.mp.dps = 20
        try:
            law = Law(beckmann, 0, centre + 14 * width, marks)
            entry = case("beckmannDist", [float(v) for v in (m1, m2, s1, s2, r)], law)
        finally:
            mp.mp.dps = old
        entry["support"] = [0.0, "Infinity"]
        out.append(entry)
    for a, b, s in [(M(1), M(2), M(3)), (M("0.2"), M("0.05"), M(1))]:

        def benini(x, a=a, b=b, s=s):
            t = log(x / s)
            return exp(-a * t - b * t * t) * (a + 2 * b * t) / x

        add("beniniDist", [float(a), float(b), float(s)], benini, s, mp.inf, [s * M(v) for v in ("1.1", "2", "5", "50", "1000")])
    for a, b in [(M(2), M(1)), (M(1), M(1)), (M(5), M("0.1"))]:

        def gibrat(x, a=a, b=b):
            t = log(x)
            return exp(-b * t * t) * x ** (-2 - a) * ((1 + 2 * b * t / a) * (1 + a + 2 * b * t) - 2 * b / a)

        add("benktanderGibratDist", [float(a), float(b)], gibrat, 1, mp.inf, ["1.05", "1.3", "2", "5", "50"])
    for a, b in [(M(2), M("0.5")), (M("0.5"), M("0.9")), (M(3), M(1))]:

        def benkweib(x, a=a, b=b):
            return exp(a / b * (1 - x**b)) * x ** (b - 2) * (1 - b + a * x**b)

        add("benktanderWeibullDist", [float(a), float(b)], benkweib, 1, mp.inf, ["1.05", "1.3", "2", "5", "50"])
    for b, n, mu in [(M(1), M("5.5"), M(0)), (M(2), M(9), M(1)), (M(1), M("2.5"), M(0))]:

        def davis(x, b=b, n=n, mu=mu):
            y = b / (x - mu)
            return b**n * (x - mu) ** (-n - 1) / (mp.expm1(y) * mp.gamma(n) * mp.zeta(n))

        moments = int(mp.ceil(n) - 2)
        add("davisDist", [float(b), float(n), float(mu)], davis, mu, mp.inf, [mu + b * M(v) for v in ("0.05", "0.1", "0.2", "0.5", "1", "5", "50")], moments=min(4, moments))
    for k, mu, s in [(M(2), M(1), M(2)), (M("0.8"), M(0), M(1)), (M(5), M(0), M(3))]:

        def subbotin(x, k=k, mu=mu, s=s):
            return exp(-((abs(x - mu) / s) ** k) / k) / (2 * k ** (1 / k) * s * mp.gamma(1 + 1 / k))

        add("exponentialPowerDist", [float(k), float(mu), float(s)], subbotin, -mp.inf, mp.inf, [mu + s * v for v in (-8, -2, 0, 2, 8)])
    for n, m in [(M(5), M(3)), (M("0.5"), M(20)), (M(300), M(700))]:

        def fisherz(z, n=n, m=m):
            return 2 * exp(n / 2 * log(n) + m / 2 * log(m) + n * z - (n + m) / 2 * log(m + n * exp(2 * z))) / mp.beta(n / 2, m / 2)

        w = float(sqrt(1 / n + 1 / m))
        add("fisherZDist", [float(n), float(m)], fisherz, -mp.inf, mp.inf, [-10 * w, -3 * w, -w, 0.0, w, 3 * w])
    for m, s, f in [(M(2), M(1), M("0.5")), (M(1), M("0.1"), M("0.2")), (M(1), M(3), M(0))]:

        def hjorth(x, m=m, s=s, f=f):
            return exp(-x * x / (2 * m * m)) * (1 + x / s) ** -f * (x / m**2 + f / (x + s))

        add("hjorthDist", [float(m), float(s), float(f)], hjorth, 0, mp.inf, [m * M(v) for v in ("0.01", "0.1", "1", "3", "6")])
    for p, m in [(M(2), M(12)), (M(3), M(6))]:
        scale = p * m / (m - p + 1)

        def hotelling(x, p=p, m=m, scale=scale):
            d2 = m - p + 1
            y = x / scale
            return (p / d2) ** (p / 2) * y ** (p / 2 - 1) * (1 + p * y / d2) ** (-(p + d2) / 2) / mp.beta(p / 2, d2 / 2) / scale

        add("hotellingTSquareDist", [int(p), int(m)], hotelling, 0, mp.inf, ["0.01", "1", "5", "30", "300"], moments=4 if m > 10 else 1)
    for q, w in [(M("0.5"), M(2)), (M(1), M(1)), (M("0.05"), M(1))]:

        def hoyt(x, q=q, w=w):
            z = (1 - q**4) * x * x / (4 * q * q * w)
            return (1 + q * q) * x / (q * w) * exp(-((1 + q * q) ** 2) * x * x / (4 * q * q * w)) * mp.besseli(0, z)

        add("hoytDist", [float(q), float(w)], hoyt, 0, 14 * sqrt(w), [sqrt(w) * M(v) for v in ("0.02", "0.1", "0.5", "1", "2", "4", "7")])
        out[-1]["support"] = [0.0, "Infinity"]
    for a, b, d, mu in [(M(2), M("0.5"), M("1.5"), M(1)), (M(1), M("-0.9"), M("0.2"), M(0))]:
        w = sqrt(a * a - b * b)

        def hyperbolic(x, a=a, b=b, d=d, mu=mu, w=w):
            y = x - mu
            return w / (2 * a * d * mp.besselk(1, d * w)) * exp(-a * sqrt(d * d + y * y) + b * y)

        add("hyperbolicDist", [float(v) for v in (a, b, d, mu)], hyperbolic, -mp.inf, mp.inf, [mu + v for v in (-60, -10, -2, 0, 2, 10)])
    for ps, rs in [([M("0.3"), M("0.7")], [M("0.5"), M(4)]), ([M("0.2"), M("0.5"), M("0.3")], [M(1), M(10), M(100)])]:
        add(
            "hyperexponentialDist",
            [[float(v) for v in ps], [float(v) for v in rs]],
            lambda x, ps=ps, rs=rs: mp.fsum(p * r * exp(-r * x) for p, r in zip(ps, rs)),
            0,
            mp.inf,
            ["0.001", "0.05", "0.5", "3", "20"],
        )
    return out


def main():
    data = {
        "meta": {
            "generator": os.path.basename(__file__),
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "mpmath": mp.__version__,
        },
        "univariate": scipy_cases() + wolfram_cases(),
    }
    with open(TARGET, "w") as f:
        json.dump(data, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
