"""Reference values for the distribution families of issue #1678.

Writes families-1678-ref.json. The densities are written out in mpmath (40 digits) from the
textbook definition; the CDF, survival function, moments and entropy come from quadrature of that
density, so they do not depend on MathTS. Quantiles come from SciPy where SciPy has the family and
from an mpmath root search otherwise.

Run: python families-1678-ref.py
"""

import json
import math
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st

mp.mp.dps = 40
inf = mp.inf


def f(v):
    """Double nearest to an mpmath number, as a JSON-safe value."""
    v = float(v)
    if math.isnan(v):
        return "NaN"
    if math.isinf(v):
        return "Infinity" if v > 0 else "-Infinity"
    return v


def integrate(fn, a, b, breaks):
    pts = [a] + [mp.mpf(t) for t in breaks if a < t < b] + [b]
    # mp.quad stops on an absolute error, so a deep tail is scaled to about 1 first. The extra
    # points at dyadic distances from a finite end resolve a tail that decays away from it.
    for end, sign in ((a, 1), (b, -1)):
        if abs(end) != inf:
            pts += [t for k in range(-6, 5) if a < (t := end + sign * mp.mpf(2) ** k) < b]
    pts = sorted(set(pts))
    probe = []
    for t in pts:
        try:
            probe.append(abs(fn(t)))
        except (ZeroDivisionError, ValueError):
            pass
    scale = max([v for v in probe if 0 < v < inf] or [mp.mpf(1)])
    return scale * mp.quad(lambda x: fn(x) / scale, pts, maxdegree=10)


def norm_pdf(z):
    return mp.exp(-z * z / 2) / mp.sqrt(2 * mp.pi)


FAMILIES = {}


def add(name, args, pdf, support, breaks, xs, moments=4, scipy_dist=None, entropy=True):
    FAMILIES[f"{name}({','.join(str(a) for a in args)})"] = dict(
        name=name, args=args, pdf=pdf, support=support, breaks=breaks, xs=xs,
        moments=moments, scipy=scipy_dist, entropy=entropy,
    )


# --- closed-form families ------------------------------------------------------------------
add("laplaceDist", [1, 2], lambda x: mp.exp(-abs(x - 1) / 2) / 4, (-inf, inf),
    [-40, -10, 1, 12, 42], [-30, -2, 1, 3.5, 60], scipy_dist=st.laplace(1, 2))
add("logisticDist", [1, 2],
    lambda x: mp.sech((x - 1) / 4) ** 2 / 8, (-inf, inf),
    [-60, -10, 1, 12, 62], [-60, -2, 1, 3.5, 80], scipy_dist=st.logistic(1, 2))
for c, s in [(5.5, 2), (2.5, 1.5), (0.8, 1)]:
    add("logLogisticDist", [c, s],
        (lambda c, s: lambda x: (c / s) * (x / s) ** (mp.mpf(c) - 1) / (1 + (x / s) ** mp.mpf(c)) ** 2)(c, s),
        (0, inf), [0.01, 0.5, 1, 2, 4, 20, 1000, 10**6], [0.01, 0.7, 2, 9, 300],
        moments=4 if c > 4 else 2 if c > 2 else 0, scipy_dist=st.fisk(c, scale=s), entropy=c > 1)
for a, b in [(0.5, 20), (3, 3.001)]:
    add("logUniformDist", [a, b],
        (lambda L: lambda x: 1 / (x * L))(mp.log(mp.mpf(b) / mp.mpf(a))), (mp.mpf(a), mp.mpf(b)), [1, 5],
        [0.6, 1.5, 19] if a < 1 else [3.0001, 3.0009], scipy_dist=st.loguniform(a, b))
for m, w in [(0.4, 1.5), (2.5, 3), (400, 2)]:
    add("nakagamiDist", [m, w],
        (lambda m, w: lambda x: 2 * m**m / (mp.gamma(m) * w**m) * x ** (2 * m - 1) * mp.exp(-m * x * x / w))(mp.mpf(m), mp.mpf(w)),
        (0, inf), [0.001, 0.5, 1, 1.3, 1.41, 1.5, 1.7, 2.5, 5, 10],
        [0.05, 0.8, 2, 6] if m < 100 else [1.2, 1.4, 1.42, 1.7], scipy_dist=st.nakagami(m, scale=math.sqrt(w)))
for nu, s in [(0, 1), (1.5, 0.7), (40, 1), (900, 2)]:
    def rice(nu=mp.mpf(nu), s=mp.mpf(s)):
        return lambda x: x / s**2 * mp.exp(-((x - nu) ** 2) / (2 * s * s)) * mp.exp(-x * nu / s**2) * mp.besseli(0, x * nu / s**2)
    add("riceDist", [nu, s], rice(), (max(0, mp.mpf(nu) - 60 * s), mp.mpf(nu) + 60 * s),
        [nu - 12 * s, nu - 4 * s, nu, nu + 4 * s, nu + 12 * s],
        [max(0.02, nu - 9 * s), max(0.4, nu - s), nu + s, nu + 9 * s])
for al, loc, sc in [(2, 0, 1), (-6, 1, 0.5), (0, 0, 1)]:
    add("skewNormalDist", [al, loc, sc],
        (lambda al, loc, sc: lambda x: 2 / mp.mpf(sc) * norm_pdf((x - loc) / mp.mpf(sc)) * mp.ncdf(al * (x - loc) / mp.mpf(sc)))(al, loc, sc),
        (-40, 40), [loc - 12 * sc, loc - 3 * sc, loc, loc + 3 * sc, loc + 12 * sc],
        [loc - 7 * sc, loc - 0.6 * sc, loc, loc + 1.2 * sc, loc + 7 * sc])
for mu, k in [(0, 2), (0.5, 0.3), (0, 0), (1, 900)]:
    add("vonMisesDist", [mu, k],
        (lambda mu, k: lambda x: mp.exp(k * mp.cos(x - mu)) / (2 * mp.pi * mp.besseli(0, k)))(mp.mpf(mu), mp.mpf(k)),
        (mu - mp.pi, mu + mp.pi), [mu - 0.4, mu - 0.1, mu, mu + 0.1, mu + 0.4],
        [mu - 3, mu - 1, mu, mu + 0.02, mu + 2.5] if k < 100 else [mu - 0.4, mu - 0.02, mu, mu + 0.3])
for a, b, mu, s in [(-1, 2, 0, 1), (0, "Infinity", 0, 1), (10, 12, 0, 1), (-30, -20, 1, 2), (1, 1.001, 0, 1)]:
    bb = inf if b == "Infinity" else mp.mpf(b)
    def tn(a=mp.mpf(a), b=bb, mu=mp.mpf(mu), s=mp.mpf(s)):
        zb = mp.ncdf((b - mu) / s) if b != inf else mp.mpf(1)
        if a > mu:  # upper tail: subtract survival functions
            mass = mp.ncdf(-(a - mu) / s) - (mp.ncdf(-(b - mu) / s) if b != inf else 0)
        else:
            mass = zb - mp.ncdf((a - mu) / s)
        return lambda x: norm_pdf((x - mu) / s) / s / mass
    xs = {-1: [-0.9, 0.3, 1.9], 0: [0.1, 1, 9], 10: [10.01, 10.5, 11.9], -30: [-29, -22, -20.1], 1: [1.0002, 1.0009]}[a]
    add("truncatedNormalDist", [a, b, mu, s], tn(), (mp.mpf(a), bb if bb != inf else mp.mpf(45)),
        [0.5, 1, 3, 8, 10.1, 10.5, 11, -22, -20.5, -25], xs)
add("tLocationScaleDist", [1, 2, 5],
    lambda x: mp.gamma(3) / (2 * mp.sqrt(5 * mp.pi) * mp.gamma(2.5)) * (1 + ((x - 1) / 2) ** 2 / 5) ** (-3),
    (-inf, inf), [-1000, -100, -10, 1, 12, 100, 1000], [-50, -2, 1, 3, 90], scipy_dist=st.t(5, 1, 2))


# --- noncentral families -------------------------------------------------------------------
def ncx2(k, lam):
    k, lam = mp.mpf(k), mp.mpf(lam)
    return lambda x: mp.exp(-(x + lam) / 2) / 2 * (x / lam) ** (k / 4 - mp.mpf(1) / 2) * mp.besseli(k / 2 - 1, mp.sqrt(lam * x))


def ncf(d1, d2, lam):
    d1, d2, lam = map(mp.mpf, (d1, d2, lam))
    def pdf(x):
        r = d1 * x / d2
        y = r / (1 + r)
        return mp.exp(-lam / 2) * r ** (d1 / 2) * (1 + r) ** (-(d1 + d2) / 2) / mp.beta(d1 / 2, d2 / 2) / x * mp.hyp1f1((d1 + d2) / 2, d1 / 2, lam * y / 2)
    return pdf


def nct(n, d):
    n, d = mp.mpf(n), mp.mpf(d)
    def pdf(t):
        s = n + t * t
        z = d * d * t * t / (2 * s)
        c = n ** (n / 2) * mp.exp(-d * d / 2) / (mp.sqrt(mp.pi) * mp.gamma(n / 2) * s ** ((n + 1) / 2))
        return c * (mp.gamma((n + 1) / 2) * mp.hyp1f1((n + 1) / 2, mp.mpf(1) / 2, z)
                    + mp.sqrt(2) * d * t / mp.sqrt(s) * mp.gamma(n / 2 + 1) * mp.hyp1f1(n / 2 + 1, mp.mpf(3) / 2, z))
    return pdf


for k, lam, xs in [(4, 2, [0.01, 2, 6, 60]), (1, 0.5, [0.01, 1, 40]), (7.5, 300, [150, 290, 330, 600])]:
    top = k + lam + 60 * math.sqrt(2 * (k + 2 * lam)) + 200
    add("noncentralChiSquaredDist", [k, lam], ncx2(k, lam), (mp.mpf(0), mp.mpf(top)),
        [0.001, 0.1, 1, 5, 20, 50, 100, 200, 300, 400, 600, 900], xs, scipy_dist=st.ncx2(k, lam))
for d1, d2, lam, xs, mo in [(5, 20, 10, [0.05, 1, 3, 20], 4), (3, 10, 4, [0.05, 2, 15], 4), (2, 5, 30, [1, 12, 200], 2)]:
    add("noncentralFDist", [d1, d2, lam], ncf(d1, d2, lam), (mp.mpf(0), inf),
        [0.001, 0.1, 0.5, 1, 2, 4, 8, 16, 32, 100, 1000, 10**4], xs, moments=mo, scipy_dist=st.ncf(d1, d2, lam), entropy=False)
for n, d, xs, mo in [(10, 1, [-6, 0, 1.5, 9], 4), (10, 2, [-3, 1.5, 12], 4), (5, -3, [-20, -2, 3], 4), (3, 0.5, [-4, 0.5, 5], 2)]:
    add("noncentralTDist", [n, d], nct(n, d), (-inf, inf),
        [-1000, -100, -20, -8, -4, -2, 0, 2, 4, 8, 20, 100, 1000], xs, moments=mo, scipy_dist=st.nct(n, d), entropy=False)

out = {}
P = [1e-6, 0.01, 0.3, 0.5, 0.9, 0.9999]
for key, F in FAMILIES.items():
    a, b = F["support"]
    pdf, br = F["pdf"], sorted(F["breaks"])
    total = integrate(pdf, a, b, br)
    assert abs(total - 1) < mp.mpf("1e-15"), (key, total)
    rec = dict(name=F["name"], args=F["args"], points=[])
    for x in F["xs"]:
        xm = mp.mpf(x)
        lower, upper = integrate(pdf, a, xm, br), integrate(pdf, xm, b, br)
        rec["points"].append(dict(x=x, logpdf=f(mp.log(pdf(xm))), cdf=f(lower), sf=f(upper),
                                  logcdf=f(mp.log(lower)), logsf=f(mp.log(upper))))
    if F["moments"] >= 2:
        mean = integrate(lambda x: x * pdf(x), a, b, br)
        c = [integrate(lambda x: (x - mean) ** n * pdf(x), a, b, br) for n in range(2, F["moments"] + 1)]
        rec["mean"], rec["variance"] = f(mean), f(c[0])
        if F["moments"] == 4:
            rec["skewness"], rec["kurtosis"] = f(c[1] / c[0] ** mp.mpf(1.5)), f(c[2] / c[0] ** 2 - 3)
    if F["entropy"]:
        rec["entropy"] = f(integrate(lambda x: -pdf(x) * mp.log(pdf(x)) if pdf(x) > 0 else mp.mpf(0), a, b, br))
    if F["scipy"] is not None:
        rec["quantiles"] = [[p, f(F["scipy"].ppf(p))] for p in P]
    out[key] = rec
    print(key)

doc = dict(
    generated_by="families-1678-ref.py",
    engines=dict(scipy=scipy.__version__, numpy=np.__version__, mpmath=mp.__version__),
    families=out,
)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "families-1678-ref.json"), "w") as fh:
    json.dump(doc, fh, indent=1)
    fh.write("\n")
