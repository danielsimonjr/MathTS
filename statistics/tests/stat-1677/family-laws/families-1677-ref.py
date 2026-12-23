#!/usr/bin/env python3
"""Oracle values for the distribution families of issue #1677.

SciPy is the engine for the families that it has; mpmath (50 digits) evaluates the closed forms of
the others (hypoexponential, Gompertz-Makeham, kernel mixtures) from their definitions. The engine
versions are in the `meta` entry of the JSON file. The tests read the JSON and never run Python.

Run: python3 statistics/tests/stat-1677/family-laws/families-1677-ref.py
"""
import itertools
import json
import math
import os

import mpmath as mp
import networkx as nx
import numpy as np
import scipy
import scipy.integrate as integrate
import scipy.stats as st

mp.mp.dps = 50
LEVELS = [1e-6, 0.01, 0.25, 0.5, 0.9, 0.9999]


def num(v):
    v = float(v)
    if math.isnan(v):
        return "NaN"
    if math.isinf(v):
        return "Infinity" if v > 0 else "-Infinity"
    return v


def scipy_case(name, args, dist, discrete=False, outside=()):
    xs = sorted({float(dist.ppf(p)) for p in LEVELS} | {float(x) for x in outside})
    density = dist.pmf if discrete else dist.pdf
    log_density = dist.logpmf if discrete else dist.logpdf
    mean, var, skew, kurt = (float(v) for v in dist.stats(moments="mvsk"))
    if discrete and np.isfinite(dist.support()[1]):
        # SciPy's closed forms and the sums over the support agree; the sums are the definition.
        ks = np.arange(dist.support()[0], dist.support()[1] + 1)
        w = dist.pmf(ks)
        mean = math.fsum(w * ks)
        var = math.fsum(w * (ks - mean) ** 2)
        skew = math.fsum(w * (ks - mean) ** 3) / var**1.5
        kurt = math.fsum(w * (ks - mean) ** 4) / var**2 - 3
    return {
        "name": name,
        "args": args,
        "discrete": discrete,
        "x": [num(x) for x in xs],
        "density": [num(density(x)) for x in xs],
        "logDensity": [num(log_density(x)) for x in xs],
        "cdf": [num(dist.cdf(x)) for x in xs],
        "sf": [num(dist.sf(x)) for x in xs],
        "p": LEVELS,
        "quantile": [num(dist.ppf(p)) for p in LEVELS],
        "isf": [num(dist.isf(p)) for p in LEVELS],
        "mean": num(mean),
        "variance": num(var),
        "skewness": num(skew),
        "kurtosis": num(kurt),
        "entropy": num(dist.entropy()),
        "support": [num(v) for v in dist.support()],
    }


def scipy_cases():
    return [
        scipy_case("betaDist", [2.5, 1.5], st.beta(2.5, 1.5), outside=[-0.5, 1.5]),
        scipy_case("betaDist", [0.7, 3], st.beta(0.7, 3)),
        scipy_case("binomialDist", [12, 0.3], st.binom(12, 0.3), True, [-1, 13]),
        scipy_case("chiSquaredDist", [2.5], st.chi2(2.5), outside=[-1]),
        scipy_case("chiSquaredDist", [3], st.chi2(3)),
        scipy_case("chiSquaredDist", [4], st.chi2(4)),
        scipy_case("exponentialDist", [0.4], st.expon(scale=2.5), outside=[-1]),
        scipy_case("fDist", [5, 9], st.f(5, 9), outside=[-1]),
        scipy_case("gammaDist", [2.5, 0.8], st.gamma(2.5, scale=1 / 0.8), outside=[-1]),
        scipy_case("logNormalDist", [0.5, 0.75], st.lognorm(0.75, scale=math.exp(0.5)), outside=[-1]),
        scipy_case("normalDist", [1, 2], st.norm(1, 2), outside=[40]),
        scipy_case("poissonDist", [3.7], st.poisson(3.7), True, [-1]),
        scipy_case("tDist", [5], st.t(5), outside=[-60]),
        scipy_case("uniformDist", [-1, 3], st.uniform(-1, 4), outside=[-2, 4]),
        scipy_case("hypergeometricDist", [20, 7, 12], st.hypergeom(20, 7, 12), True, [-1, 9]),
        scipy_case("bernoulliDist", [0.3], st.bernoulli(0.3), True, [-1, 2]),
        scipy_case("betaBinomialDist", [10, 2, 3.5], st.betabinom(10, 2, 3.5), True, [-1, 11]),
        scipy_case("betaBinomialDist", [7, 0.4, 0.6], st.betabinom(7, 0.4, 0.6), True),
        scipy_case("birnbaumSaundersDist", [2, 0.8], st.fatiguelife(0.8, scale=2), outside=[-1]),
        scipy_case("burrDist", [1.5, 3, 2.5], st.burr12(3, 2.5, scale=1.5), outside=[-1]),
        scipy_case("cauchyDist", [1, 2], st.cauchy(1, 2)),
        scipy_case("inverseGammaDist", [5.5, 2], st.invgamma(5.5, scale=2), outside=[-1]),
        scipy_case("erlangDist", [3, 0.5], st.erlang(3, scale=2), outside=[-1]),
        scipy_case("extremeValueDist", [1, 2], st.gumbel_l(1, 2), outside=[30]),
        scipy_case("gumbelDist", [1, 2], st.gumbel_r(1, 2)),
        scipy_case("gevDist", [0.1, 1, 2], st.genextreme(-0.1, 1, 2)),
        scipy_case("gevDist", [-0.3, 1, 2], st.genextreme(0.3, 1, 2), outside=[9]),
        scipy_case("gevDist", [0, 1, 2], st.genextreme(0, 1, 2)),
        scipy_case("generalizedParetoDist", [0.2, 1, 2], st.genpareto(0.2, 1, 2), outside=[0]),
        scipy_case("generalizedParetoDist", [-0.4, 0, 2], st.genpareto(-0.4, 0, 2), outside=[6]),
        scipy_case("generalizedParetoDist", [0, 0, 2], st.genpareto(0, 0, 2)),
        scipy_case("halfNormalDist", [2, 1], st.halfnorm(1, 2), outside=[0]),
        scipy_case("geometricDist", [0.3], st.geom(0.3), True, [0]),
        scipy_case("geometricDist", [0.3, {"failures": True}], st.geom(0.3, loc=-1), True, [-1]),
        scipy_case("invGaussDist", [1.5, 4], st.invgauss(1.5 / 4, scale=4), outside=[-1]),
    ]


def quad(f, points):
    return mp.quad(f, points)


def root(f, bracket):
    """Bisection of a function that increases on the bracket."""
    lo, hi = map(mp.mpf, bracket)
    for _ in range(110):
        mid = (lo + hi) / 2
        if f(mid) > 0:
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


def mp_case(name, args, pdf, cdf, points, lo, hi, bracket):
    """Oracle entry of a continuous law from its density and distribution function."""
    raw = [quad(lambda x, k=k: x**k * pdf(x), points) for k in range(5)]
    assert abs(raw[0] - 1) < mp.mpf(10) ** -18, (name, raw[0])
    mean = raw[1]
    var = raw[2] - mean**2
    third = raw[3] - 3 * mean * raw[2] + 2 * mean**3
    fourth = raw[4] - 4 * mean * raw[3] + 6 * mean**2 * raw[2] - 3 * mean**4

    def entropy(x):
        d = pdf(x)
        return -d * mp.log(d) if d > 0 else mp.mpf(0)

    quantiles = [root(lambda x, p=p: cdf(x) - p, bracket) for p in LEVELS]
    upper = [root(lambda x, p=p: cdf(x) - (1 - p), bracket) for p in map(mp.mpf, LEVELS)]
    xs = [mp.mpf(float(q)) for q in quantiles]
    return {
        "name": name,
        "args": args,
        "discrete": False,
        "x": [num(x) for x in xs],
        "density": [num(pdf(x)) for x in xs],
        "logDensity": [num(mp.log(pdf(x))) for x in xs],
        "cdf": [num(cdf(x)) for x in xs],
        "sf": [num(1 - cdf(x)) for x in xs],
        "p": LEVELS,
        "quantile": [num(q) for q in quantiles],
        "isf": [num(q) for q in upper],
        "mean": num(mean),
        "variance": num(var),
        "skewness": num(third / var ** mp.mpf(1.5)),
        "kurtosis": num(fourth / var**2 - 3),
        "entropy": num(quad(entropy, points)),
        "support": [num(lo), num(hi)],
    }


def hypoexponential(rates):
    """Bidiagonal generator: f(x) = e_1 exp(Q x) q, here through the matrix exponential."""
    n = len(rates)
    q = mp.zeros(n + 1, n + 1)
    for i, r in enumerate(rates):
        q[i, i] = -mp.mpf(r)
        q[i, i + 1] = mp.mpf(r)
    cache = {}

    def probabilities(x):
        if x not in cache:
            cache[x] = mp.expm(q * x)
        return cache[x]

    return (
        lambda x: probabilities(x)[0, n - 1] * mp.mpf(rates[-1]),
        lambda x: probabilities(x)[0, n],
    )


def hypo_case(rates):
    """Distinct rates: partial fractions; equal rates: the matrix exponential."""
    pdf, cdf = hypoexponential(rates)
    xs_points = [0, 1, 3, 8, 20, 60, 150]
    if len(set(rates)) == len(rates):
        r = [mp.mpf(v) for v in rates]
        w = [mp.fprod(r[j] / (r[j] - r[i]) for j in range(len(r)) if j != i) for i in range(len(r))]
        for x in (mp.mpf("0.7"), mp.mpf(5)):
            assert abs(sum(a * b * mp.exp(-b * x) for a, b in zip(w, r)) - pdf(x)) < 1e-30
        pdf = lambda x: sum(a * b * mp.exp(-b * x) for a, b in zip(w, r))
        cdf = lambda x: 1 - sum(a * mp.exp(-b * x) for a, b in zip(w, r))
    else:
        # [a, a, b]: f = a^2 b * integral of the Erlang and the exponential density, in closed form.
        a, _, b = [mp.mpf(v) for v in rates]
        c = b - a
        closed = lambda x: a * a * b * (mp.exp(-a * x) * (x / c - 1 / c**2) + mp.exp(-b * x) / c**2)
        for x in (mp.mpf("0.7"), mp.mpf(5)):
            assert abs(closed(x) - pdf(x)) < 1e-30
        pdf = closed

        def cdf(x):
            g1 = (1 - mp.exp(-a * x)) / a
            g2 = (1 - mp.exp(-a * x) * (1 + a * x)) / a**2
            return a * a * b * (g2 / c - g1 / c**2 + (1 - mp.exp(-b * x)) / b / c**2)

    return mp_case("hypoexponentialDist", [rates], pdf, cdf, xs_points, 0, mp.inf, (0, 100))


def makeham_case(lam, xi, theta, slope):
    lam_, xi_, th, sl = (mp.mpf(v) for v in (lam, xi, theta, slope))
    hazard = lambda x: lam_ * xi_ * mp.exp(lam_ * x) + th + sl * x
    cumulative = lambda x: xi_ * mp.expm1(lam_ * x) + th * x + sl * x * x / 2
    return mp_case(
        "gompertzMakehamDist",
        [lam, xi, theta, slope],
        lambda x: hazard(x) * mp.exp(-cumulative(x)),
        lambda x: -mp.expm1(-cumulative(x)),
        [0, 1, 2, 4, 6, 9, 14],
        0,
        mp.inf,
        (0, 13),
    )


KERNELS = {
    "gaussian": (lambda u: mp.npdf(u), mp.inf),
    "uniform": (lambda u: mp.mpf(1) / 2, 1),
    "triangular": (lambda u: 1 - abs(u), 1),
    "epanechnikov": (lambda u: mp.mpf(3) / 4 * (1 - u * u), 1),
    "biweight": (lambda u: mp.mpf(15) / 16 * (1 - u * u) ** 2, 1),
    "triweight": (lambda u: mp.mpf(35) / 32 * (1 - u * u) ** 3, 1),
    "cosine": (lambda u: mp.pi / 4 * mp.cos(mp.pi / 2 * u), 1),
    "semicircle": (lambda u: 2 / mp.pi * mp.sqrt(1 - u * u), 1),
}
KDE_DATA = [-1.2, 0.1, 0.4, 1.7, 3.3]


def kernel_case(kernel, width):
    """Density and distribution function by quadrature of the kernel, moments from its moments."""
    k, reach = KERNELS[kernel]
    data = [mp.mpf(v) for v in KDE_DATA]
    h = mp.mpf(width)
    n = len(data)
    pdf = lambda x: sum(k((x - d) / h) if abs(x - d) < reach * h else mp.mpf(0) for d in data) / (n * h)

    def cumulative(u):
        if reach == 1:
            if u <= -1:
                return mp.mpf(0)
            if u >= 1:
                return mp.mpf(1)
            return mp.quad(k, [-1, 0, u] if u > 0 else [-1, u])
        return mp.ncdf(u)

    cdf = lambda x: sum(cumulative((x - d) / h) for d in data) / n
    m2 = mp.quad(lambda u: u**2 * k(u), [-reach, 0, reach])
    m4 = mp.quad(lambda u: u**4 * k(u), [-reach, 0, reach])
    mean = sum(data) / n
    c = [d - mean for d in data]
    var = sum(v**2 for v in c) / n + h**2 * m2
    third = sum(v**3 + 3 * v * h**2 * m2 for v in c) / n
    fourth = sum(v**4 + 6 * v**2 * h**2 * m2 + h**4 * m4 for v in c) / n
    xs = [mp.mpf(v) for v in (-1.9, -0.3, 0.2, 1.1, 2.6, 3.9)]
    return {
        "kernel": kernel,
        "bandwidth": width,
        "data": KDE_DATA,
        "x": [num(x) for x in xs],
        "density": [num(pdf(x)) for x in xs],
        "cdf": [num(cdf(x)) for x in xs],
        "mean": num(mean),
        "variance": num(var),
        "skewness": num(third / var ** mp.mpf(1.5)),
        "kurtosis": num(fourth / var**2 - 3),
    }


def empirical_cases():
    out = []
    data = [3.5, 1, 2, 2, 7, 1, 2]
    weights = [1, 2, 0.5, 1.5, 1, 1, 3]
    for w in (None, weights):
        values = np.array(data)
        mass = np.array(w if w is not None else np.ones(len(data)), dtype=float)
        mass /= mass.sum()
        uniq = np.unique(values)
        p = np.array([mass[values == u].sum() for u in uniq])
        mean = (p * uniq).sum()
        var = (p * (uniq - mean) ** 2).sum()
        out.append({
            "data": data,
            "weights": w,
            "values": uniq.tolist(),
            "mass": p.tolist(),
            "cdf": np.cumsum(p).tolist(),
            "mean": mean,
            "variance": var,
            "skewness": (p * (uniq - mean) ** 3).sum() / var**1.5,
            "kurtosis": (p * (uniq - mean) ** 4).sum() / var**2 - 3,
            "entropy": float(st.entropy(p)),
        })
    return out


def dirichlet_cases():
    out = []
    for alpha, xs in (
        ([2, 3, 4.5], [[0.2, 0.3, 0.5], [0.05, 0.05, 0.9]]),
        ([0.5, 1.5], [[0.25, 0.75], [0.9, 0.1]]),
    ):
        d = st.dirichlet(alpha)
        out.append({
            "alpha": alpha,
            "x": xs,
            "pdf": [float(d.pdf(x)) for x in xs],
            "logpdf": [float(d.logpdf(x)) for x in xs],
            "mean": d.mean().tolist(),
            "variance": d.var().tolist(),
            "cov": d.cov().tolist(),
            "entropy": float(d.entropy()),
        })
    return out


def mvn_cases():
    """1 to 3 dimensions by nested quadrature, 4 and more by SciPy's lattice rule (abseps 1e-10)."""
    out = []
    covs = {
        2: [[2, 0.6], [0.6, 1]],
        3: [[1, 0.5, 0.2], [0.5, 2, -0.3], [0.2, -0.3, 1.5]],
    }
    for d, cov in covs.items():
        mean = [0.5, -0.2, 0.1][:d]
        for upper in ([1, 0.5, 0.3][:d], [-1, 2, 0][:d], [3, -1.5, 2][:d]):
            # Condition on the first variable: P = int phi(z) P(rest | z) dz.
            c = np.array(cov, dtype=float)
            m = np.array(mean)
            s = math.sqrt(c[0, 0])
            rest = c[1:, 1:] - np.outer(c[1:, 0], c[0, 1:]) / c[0, 0]

            def inner(z, up=np.array(upper, float)):
                mu = m[1:] + c[1:, 0] / s * z
                if d == 2:
                    return st.norm.pdf(z) * st.norm.cdf((up[1] - mu[0]) / math.sqrt(rest[0, 0]))
                s1 = math.sqrt(rest[0, 0])
                r = rest[1, 1] - rest[0, 1] ** 2 / rest[0, 0]
                g = lambda y: st.norm.pdf(y) * st.norm.cdf(
                    (up[2] - mu[1] - rest[0, 1] / s1 * y) / math.sqrt(r))
                hi = (up[1] - mu[0]) / s1
                return st.norm.pdf(z) * integrate.quad(
                    g, -10, min(hi, 10), epsabs=1e-15, epsrel=1e-13, limit=400)[0]

            value = integrate.quad(
                inner, -10, (upper[0] - mean[0]) / s, epsabs=1e-15, epsrel=1e-13, limit=400)[0]
            out.append({"mean": mean, "cov": cov, "upper": upper, "cdf": value, "tol": 1e-11})
    rng = np.random.default_rng(1677)
    for d in (4, 6):
        a = rng.standard_normal((d, d))
        cov = np.round(a @ a.T + np.eye(d), 3)
        upper = np.round(rng.uniform(0, 2, d), 2)
        value = st.multivariate_normal.cdf(
            upper, np.zeros(d), cov, abseps=1e-9, releps=1e-9, maxpts=30_000_000, rng=rng)
        out.append({"mean": [0] * d, "cov": cov.tolist(), "upper": upper.tolist(),
                    "cdf": float(value), "tol": 1e-5})
    # Equicorrelated orthant probability: P(all X_i < 0) = 1/(d + 1) at correlation 1/2.
    for d in (3, 5):
        cov = (0.5 * np.eye(d) + 0.5).tolist()
        out.append({"mean": [0] * d, "cov": cov, "upper": [0] * d, "cdf": 1 / (d + 1),
                    "tol": 1e-13 if d <= 3 else 1e-5})
    return out


def mvn_fit():
    data = [[1, 2.0], [2, 1.5], [0.5, 3], [3, 0.7], [2.2, 2.4]]
    mean, cov = st.multivariate_normal.fit(data)
    m2, cov2 = st.multivariate_normal.fit(data, fix_mean=[1.5, 2])
    m3, cov3 = st.multivariate_normal.fit(data, fix_cov=[[1, 0], [0, 1]])
    return {
        "data": data,
        "mean": mean.tolist(),
        "cov": cov.tolist(),
        "fixedMean": {"mean": list(map(float, m2)), "cov": cov2.tolist()},
        "fixedCov": {"mean": list(map(float, m3)), "cov": np.asarray(cov3).tolist()},
        "logcdf": float(np.log(st.multivariate_normal([0, 0], [[1, 0.3], [0.3, 1]]).cdf([-1, 0.2]))),
    }


def censored():
    """Mean, variance and point masses of a normal law censored to [-0.5, 1.2]."""
    d = st.norm(0.3, 1.1)
    a, b = -0.5, 1.2
    pa, pb = d.cdf(a), d.sf(b)
    q = lambda f: integrate.quad(lambda x: f(x) * d.pdf(x), a, b, epsabs=1e-14)[0]
    mean = a * pa + b * pb + q(lambda x: x)
    second = a * a * pa + b * b * pb + q(lambda x: x * x)
    return {"mean": mean, "variance": second - mean**2, "massLower": pa, "massUpper": pb,
            "cdf0": d.cdf(0), "median": d.ppf(0.5), "q99": b, "q01": a}


def graph_cases():
    """Law of graph properties over all graphs with 4 vertices, enumerated with NetworkX."""
    pairs = list(itertools.combinations(range(4), 2))
    properties = {
        "edgeCount": lambda g: g.number_of_edges(),
        "vertexDegree": lambda g: g.degree(0),
        "triangleCount": lambda g: sum(nx.triangles(g).values()) // 3,
        "componentCount": nx.number_connected_components,
        "isolatedVertexCount": lambda g: nx.number_of_isolates(g),
        "connected": lambda g: int(nx.is_connected(g)),
    }
    out = []
    for model in ({"vertices": 4, "p": 0.3}, {"vertices": 4, "edges": 3}):
        tables = {name: [0.0] * 7 for name in properties}
        chosen = [c for k in range(7) for c in itertools.combinations(pairs, k)]
        if "edges" in model:
            chosen = [c for c in chosen if len(c) == model["edges"]]
        for edges in chosen:
            g = nx.empty_graph(4)
            g.add_edges_from(edges)
            w = 0.3 ** len(edges) * 0.7 ** (6 - len(edges)) if "p" in model else 1 / len(chosen)
            for name, f in properties.items():
                tables[name][f(g)] += w
        out += [{"model": model, "property": n, "pmf": t} for n, t in tables.items()]
    return out


def main():
    result = {
        "meta": {"scipy": scipy.__version__, "numpy": np.__version__, "mpmath": mp.__version__,
                 "networkx": nx.__version__},
        "univariate": scipy_cases()
        + [hypo_case([0.5, 1.3, 2.0]), hypo_case([1.0, 1.0, 3.0]),
           makeham_case(0.5, 0.2, 0, 0), makeham_case(0.5, 0.2, 0.1, 0),
           makeham_case(0.5, 0.2, 0.1, 0.05)],
        "kernels": [kernel_case(k, w) for k in KERNELS for w in (0.8,)],
        "empirical": empirical_cases(),
        "dirichlet": dirichlet_cases(),
        "mvn": mvn_cases(),
        "mvnFit": mvn_fit(),
        "censored": censored(),
        "graphs": graph_cases(),
    }
    out = os.path.splitext(os.path.abspath(__file__))[0] + ".json"
    with open(out, "w") as f:
        json.dump(result, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
