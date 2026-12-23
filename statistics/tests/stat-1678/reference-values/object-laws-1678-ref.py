"""Reference values for #1678: distribution objects that existed before, the noncentral MATLAB
functions and the Pearson system. Writes object-laws-1678-ref.json.

Objects and noncentral laws: SciPy. Mixtures, truncated and transformed laws: their definition, over
SciPy distribution functions. Pearson system: the density is the solution of the Pearson
equation p'/p = -(x - mode part) / (c0 + c1 x + c2 x^2), integrated and normalized in mpmath, with
the coefficients of Elderton and Johnson (1969); no Pearson code of a statistics package is used.
Run: python object-laws-1678-ref.py
"""

import json
import math
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st
from scipy.integrate import quad
from scipy.optimize import brentq


def clean(v):
    if isinstance(v, (list, tuple, np.ndarray)):
        return [clean(t) for t in v]
    v = float(v)
    return "NaN" if math.isnan(v) else ("Infinity" if v > 0 else "-Infinity") if math.isinf(v) else v


def record(name, args, d, xs, discrete=False, integral_entropy=True):
    ps = [1e-6, 0.03, 0.5, 0.9, 0.9999]
    mean, var, skew, kurt = d.stats("mvsk")
    return dict(
        name=name, args=args, discrete=discrete, x=xs,
        logpdf=clean((d.logpmf if discrete else d.logpdf)(xs)), cdf=clean(d.cdf(xs)), sf=clean(d.sf(xs)),
        logcdf=clean(d.logcdf(xs)), logsf=clean(d.logsf(xs)), p=ps, ppf=clean(d.ppf(ps)), isf=clean(d.isf(ps)),
        stats=clean([mean, var, skew, kurt]), median=clean(d.median()), interval=clean(d.interval(0.8)),
        entropy=clean(d.entropy()))


objects = [
    record("logNormalDist", [0.5, 0.8], st.lognorm(0.8, scale=math.exp(0.5)), [0.01, 1, 2.2, 40]),
    record("normalDist", [75, 10], st.norm(75, 10), [20, 70, 75, 120]),
    record("paretoDist", [5.5, 2], st.pareto(5.5, scale=2), [2.001, 2.7, 30]),
    record("poissonDist", [4.5], st.poisson(4.5), [0, 3, 5, 25], True),
    record("discreteUniformDist", [2, 9], st.randint(2, 10), [2, 5, 9], True),
    record("rayleighDist", [2.5], st.rayleigh(scale=2.5), [0.01, 2, 12]),
    record("triangularDist", [1, 3, 6], st.triang(0.4, loc=1, scale=5), [1.2, 3, 5.9]),
    record("uniformDist", [-1, 4], st.uniform(-1, 5), [-0.9, 1, 3.99]),
    record("weibullDist", [1.7, 3], st.weibull_min(1.7, scale=3), [0.01, 2, 11]),
    record("negativeBinomialDist", [2.7, 0.35], st.nbinom(2.7, 0.35), [0, 4, 9, 40], True),
    record("negativeBinomialDist", [5, 0.6], st.nbinom(5, 0.6), [0, 3, 20], True),
]



def composite(name, xs, pdf, cdf, mean, var, ps=()):
    return dict(name=name, x=xs, pdf=clean([pdf(x) for x in xs]), cdf=clean([cdf(x) for x in xs]),
                mean=clean(mean), variance=clean(var), quantiles=[[p, clean(q)] for p, q in ps])


def mixture(name, parts, w, xs, discrete=False):
    w = np.array(w) / sum(w)
    m = np.array([p.mean() for p in parts])
    v = np.array([p.var() for p in parts])
    dens = (lambda p, x: p.pmf(x)) if discrete else (lambda p, x: p.pdf(x))
    cdf = lambda x: sum(a * p.cdf(x) for a, p in zip(w, parts))
    if discrete:
        qs = [(q, next(k for k in range(1000) if cdf(k) >= q)) for q in (0.01, 0.4, 0.99)]
    else:
        qs = [(q, brentq(lambda x: cdf(x) - q, -100, 200, xtol=1e-14)) for q in (0.01, 0.4, 0.99)]
    return composite(name, xs, lambda x: sum(a * dens(p, x) for a, p in zip(w, parts)), cdf,
                     w @ m, w @ (v + m * m) - (w @ m) ** 2, qs)


def truncated(name, d, a, b, xs, shift=0):
    mass = d.cdf(b) - d.cdf(a - shift)
    # An independent sum or quadrature of the moments.
    if shift:
        k = np.arange(a, b + 1)
        p = d.pmf(k) / mass
        m1, m2 = p @ k, p @ (k * k)
        dens = lambda x: d.pmf(x) / mass if a <= x <= b else 0
    else:
        m1, m2 = (quad(lambda x: x**n * d.pdf(x) / mass, a, b, epsabs=1e-13, epsrel=1e-13)[0] for n in (1, 2))
        dens = lambda x: d.pdf(x) / mass if a <= x <= b else 0
    return composite(name, xs, dens, lambda x: min(1, max(0, (d.cdf(x) - d.cdf(a - shift)) / mass)), m1, m2 - m1 * m1,
                     [(q, d.ppf(d.cdf(a - shift) + q * mass)) for q in (0.01, 0.4, 0.99)])


sample = [1.1, 1.9, 2.0, 3.4, 5.6]
composites = [
    mixture("mixture", [st.norm(0, 1), st.norm(6, 2), st.gamma(3, scale=2)], [1, 3, 2], [-3, 0.5, 5, 11]),
    mixture("mixture-discrete", [st.poisson(2), st.poisson(9)], [0.3, 0.7], [0, 3, 9, 20], True),
    truncated("truncated-gamma", st.gamma(3, scale=2), 2, 9, [1, 2.5, 5, 8.9, 10]),
    truncated("truncated-poisson", st.poisson(6), 3, 10, [2, 3, 6, 10, 11], 1),
    mixture("smooth-kernel", [st.norm(v, 0.7) for v in sample], [1] * 5, [0, 1.95, 4, 7]),
    composite("exp-normal", [0.2, 1, 3], st.lognorm(0.5, scale=math.exp(0.3)).pdf, st.lognorm(0.5, scale=math.exp(0.3)).cdf,
              st.lognorm(0.5, scale=math.exp(0.3)).mean(), st.lognorm(0.5, scale=math.exp(0.3)).var(),
              [(q, st.lognorm(0.5, scale=math.exp(0.3)).ppf(q)) for q in (0.01, 0.4, 0.99)]),
]

grid = [0.001, 0.2, 0.5, 0.95, 0.9999]
nc = dict(
    ncf=[dict(args=a, x=[0.05, 0.9, 2.5, 12], pdf=clean(st.ncf(*a).pdf([0.05, 0.9, 2.5, 12])), p=grid,
              inv=clean(st.ncf(*a).ppf(grid)), stat=clean(st.ncf(*a).stats("mv"))) for a in [(5, 20, 10), (2, 9, 0.5)]],
    nct=[dict(args=a, x=[-3, 0, 0.7, 6], pdf=clean(st.nct(*a).pdf([-3, 0, 0.7, 6])), p=grid,
              inv=clean(st.nct(*a).ppf(grid)), stat=clean(st.nct(*a).stats("mv"))) for a in [(10, 1), (4, -2)]],
    ncx2=[dict(args=a, p=grid, inv=clean(st.ncx2(*a).ppf(grid)), stat=clean(st.ncx2(*a).stats("mv")))
          for a in [(4, 2), (1.5, 30)]],
)

mp.mp.dps = 30


def pearson(skew, kurt, support, xs):
    """Standard Pearson law (mean 0, variance 1) by integration of its differential equation."""
    b1, b2 = mp.mpf(skew) ** 2, mp.mpf(kurt)
    den = 10 * b2 - 12 * b1 - 18
    c0, c1, c2 = (4 * b2 - 3 * b1) / den, mp.mpf(skew) * (b2 + 3) / den, (2 * b2 - 3 * b1 - 6) / den
    rate = lambda t: -(t + c1) / (c0 + c1 * t + c2 * t * t)
    # ln p in closed pieces: partial fractions or the arctangent, from sympy's integral of `rate`.
    disc = c1 * c1 - 4 * c0 * c2

    def logp(x):
        x = mp.mpf(x)
        if abs(c2) < 1e-14:  # the double nearest to the type III line
            if c1 == 0:
                return -x * x / (2 * c0)
            return -x / c1 + (c0 / c1**2 - 1) * mp.log(abs(c0 + c1 * x))
        base = -mp.log(abs(c0 + c1 * x + c2 * x * x)) / (2 * c2)
        k = c1 - c1 / (2 * c2)  # rest of the numerator: -(x + c1) = -(2 c2 x + c1)/(2 c2) - k
        if disc < 0:
            root = mp.sqrt(-disc)
            return base - k * 2 / root * mp.atan((2 * c2 * x + c1) / root)
        if disc == 0:
            return base + k * 2 / (2 * c2 * x + c1)
        root = mp.sqrt(disc)
        return base - k / root * mp.log(abs((2 * c2 * x + c1 - root) / (2 * c2 * x + c1 + root)))

    # The closed form must solve the equation.
    for x in xs:
        assert abs(mp.diff(logp, x) - rate(x)) < mp.mpf(10) ** -9, (skew, kurt, x)
    lo, hi = support
    r = lambda c: sorted([(-c1 - s * mp.sqrt(disc)) / (2 * c2) for s in (1, -1)]) if c else None
    if lo == "root":
        lo = [t for t in (r(c2) or [-c0 / c1]) if t < 0][-1]
    if hi == "root":
        hi = [t for t in (r(c2) or [-c0 / c1]) if t > 0][0]
    p = lambda x: mp.exp(logp(x))
    ends = [lo] + [mp.mpf(t) for t in (-300, -30, -8, -3, -1, 0, 1, 3, 8, 30, 300) if lo < t < hi] + [hi]
    quad = lambda g, a, b: mp.quad(g, [a] + [t for t in ends if a < t < b] + [b])
    total = quad(p, lo, hi)
    m = [quad(lambda x: x**k * p(x), lo, hi) / total for k in (1, 2)]
    assert abs(m[0]) < 1e-8 and abs(m[1] - 1) < 1e-8, (skew, kurt, m)
    return dict(skew=skew, kurt=kurt, x=xs, pdf=[float(p(x) / total) for x in xs],
                cdf=[float(quad(p, lo, x) / total) for x in xs])


inf = mp.inf
pears = [
    pearson(0, 3, (-inf, inf), [-2, 0.3, 4]),
    pearson(0.5, 2.8, ("root", "root"), [-1.2, 0, 2]),  # type I
    pearson(0, 2.2, ("root", "root"), [-1.5, 0, 1]),  # type II
    pearson(1.2, 3 + 1.5 * 1.2**2, ("root", inf), [-1, 0.5, 3]),  # type III
    pearson(0.4, 4, (-inf, inf), [-2, 0, 3]),  # type IV
    pearson(-0.9, 5, (-inf, inf), [-3, 0, 1]),  # type IV, negative skewness
    pearson(1.5, 6.9, ("root", inf), [-0.9, 0, 4]),  # type VI
    pearson(0, 5, (-inf, inf), [-3, 0, 2]),  # type VII
]

out = dict(generated_by="object-laws-1678-ref.py",
           engines=dict(numpy=np.__version__, scipy=scipy.__version__, mpmath=mp.__version__),
           objects=objects, composites=composites, noncentral=nc, pearson=pears)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "object-laws-1678-ref.json"), "w") as fh:
    json.dump(out, fh, indent=1)
    fh.write("\n")
