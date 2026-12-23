#!/usr/bin/env python3
"""Oracle values for the integer-valued distribution families of issue #1679.

The masses come from the formula of the reference documentation, summed by mpmath with 40 digits.
For the families that SciPy has, the script asserts that SciPy (same name and parameters) agrees, so
the parametrization is that of SciPy. The engine versions are in the `meta` entry.

Run: python3 statistics/tests/stat-1679/univariate-oracles/discrete-1679-ref.py
"""
import json
import math
import os
import sys

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st

mp.mp.dps = 40
M = mp.mpf
LEVELS = [1e-6, 0.01, 0.25, 0.5, 0.9, 0.9999]


def num(v):
    v = float(v)
    if math.isnan(v):
        return "NaN"
    if math.isinf(v):
        return "Infinity" if v > 0 else "-Infinity"
    return v


def case(name, args, pmf, lo, hi, points, reference=None, factorial=None, tol=1e-9):
    """`points` limits the direct sums; `factorial(k)` gives the factorial moments of a heavy tail."""
    first = lo if lo > -math.inf else -points
    last = hi if hi < math.inf else points
    ks = list(range(first, last + 1))
    masses = [pmf(k) for k in ks]
    total = mp.fsum(masses)
    if factorial is None:
        assert abs(total - 1) < M(10) ** -30, (name, args, total)
    below = []
    acc = M(0)
    for m in masses:
        acc += m
        below.append(acc)
    # Upper tails: sums from the top when the masses end, 1 - cdf (40 digits) when they do not.
    if factorial is None:
        above = []
        acc = M(0)
        for m in reversed(masses):
            above.append(acc)
            acc += m
        above.reverse()
    else:
        above = [1 - b for b in below]
    quantile = [next(k for k, b in zip(ks, below) if b >= M(p)) for p in LEVELS]
    isf = [next(k for k, a in zip(ks, above) if a <= M(p)) for p in LEVELS]
    if factorial is None:
        raw = [mp.fsum(m * M(k) ** r for k, m in zip(ks, masses)) for r in range(5)]
        surprise = mp.fsum(-m * mp.log(m) for m in masses if m > 0)
    else:
        f = [None] + [factorial(r) for r in range(1, 5)]
        raw = [1, f[1], f[2] + f[1], f[3] + 3 * f[2] + f[1], f[4] + 6 * f[3] + 7 * f[2] + f[1]]
        # The part of the entropy beyond the direct sum is an integral (Euler-Maclaurin).
        g = lambda x: -pmf(x) * mp.log(pmf(x))
        surprise = mp.fsum(g(k) for k in ks) + mp.sumem(g, [last + 1, mp.inf], tol=M(10) ** -20)
    mean = raw[1]
    var = raw[2] - mean**2
    third = raw[3] - 3 * mean * raw[2] + 2 * mean**3
    fourth = raw[4] - 4 * mean * raw[3] + 6 * mean**2 * raw[2] - 3 * mean**4
    xs = sorted({*quantile, *isf})
    at = lambda values, k: values[k - first]
    out = {
        "name": name,
        "args": args,
        "x": xs,
        "density": [num(at(masses, k)) for k in xs],
        "logDensity": [num(mp.log(at(masses, k))) for k in xs],
        "cdf": [num(at(below, k)) for k in xs],
        "sf": [num(at(above, k)) for k in xs],
        "p": LEVELS,
        "quantile": quantile,
        "isf": isf,
        "mean": num(mean),
        "variance": num(var),
        "skewness": num(third / var ** M(1.5)),
        "kurtosis": num(fourth / var**2 - 3),
        "entropy": num(surprise),
        "mode": ks[max(range(len(ks)), key=lambda i: masses[i])],
        "support": [num(lo), num(hi)],
    }
    if reference is not None:
        for key, f in (("density", reference.pmf), ("cdf", reference.cdf)):
            assert np.allclose(f(xs), [float(v) for v in out[key]], rtol=tol, atol=1e-12), (name, args, key)
        assert np.allclose([reference.mean(), reference.var()], [float(mean), float(var)], rtol=1e-8), name
    print(name, args, file=sys.stderr, flush=True)
    return out


def main():
    exp, B, binomial = mp.exp, mp.beta, mp.binomial
    cases = []
    for base in [10, 3, 2000]:
        cases.append(case("benfordDist", [base], lambda k, b=base: mp.log1p(1 / M(k)) / mp.log(b), 1, base - 1, 0))
    for n, a, b in [(2.5, 9.3, 1.5), (5, 40, 20)]:
        nn, aa, bb = M(n), M(a), M(b)
        cases.append(
            case(
                "betaNegativeBinomialDist",
                [n, a, b],
                lambda k, n=nn, a=aa, b=bb: mp.gammaprod([n + k], [n, k + 1]) * B(a + n, b + k) / B(a, b),
                0,
                math.inf,
                3000,
                st.betanbinom(n, a, b) if n == 5 else None,
                lambda r, n=nn, a=aa, b=bb: mp.rf(n, r) * B(a - r, b + r) / B(a, b),
            )
        )
    for lam, n in [(1.4, 19), (0.001, 50), (3, 1000)]:
        l = M(lam)
        cases.append(
            case(
                "boltzmannDist",
                [lam, n],
                lambda k, l=l, n=n: -mp.expm1(-l) * exp(-l * k) / -mp.expm1(-l * n),
                0,
                n - 1,
                0,
                st.boltzmann(lam, n),
            )
        )
    for alpha, n in [(0.5, 1), (0.8, 3), (0.05, 2)]:
        a = M(alpha)
        cases.append(
            case(
                "borelTannerDist",
                [alpha, n],
                lambda k, a=a, n=n: exp(-a * k) * M(n) / k * (a * k) ** (k - n) / mp.factorial(k - n) if k >= n else M(0),
                n,
                math.inf,
                4000,
            )
        )
    for a, loc in [(0.8, 0), (0.05, 3), (5, 0)]:
        aa = M(a)
        cases.append(
            case(
                "discreteLaplaceDist",
                [a, loc],
                lambda k, a=aa, loc=loc: mp.tanh(a / 2) * exp(-a * abs(k - loc)),
                -math.inf,
                math.inf,
                3000,
                st.dlaplace(a, loc=loc),
            )
        )
    for n, good, total, odds in [(8, 50, 140, 0.5), (30, 40, 60, 12), (200, 500, 1000, 1)]:
        lo, hi = max(0, n + good - total), min(n, good)
        w = M(odds)
        norm = mp.fsum(binomial(good, j) * binomial(total - good, n - j) * w**j for j in range(lo, hi + 1))
        cases.append(
            case(
                "fisherHypergeometricDist",
                [n, good, total, odds],
                lambda k, n=n, g=good, t=total, w=w, z=norm: binomial(g, k) * binomial(t - g, n - k) * w**k / z,
                lo,
                hi,
                0,
                st.nchypergeom_fisher(total, good, n, odds),
                tol=1e-7,
            )
        )
    # Families of part 1 that rows of this issue ask for.
    cases.append(
        case(
            "betaBinomialDist",
            [20, 2.5, 4],
            lambda k: binomial(20, k) * B(k + M(2.5), 24 - k) / B(M(2.5), 4),
            0,
            20,
            0,
            st.betabinom(20, 2.5, 4),
        )
    )
    cases.append(
        case(
            "binomialDist",
            [40, 0.3],
            lambda k: binomial(40, k) * M(0.3) ** k * (1 - M(0.3)) ** (40 - k),
            0,
            40,
            0,
            st.binom(40, 0.3),
        )
    )
    new = st.Binomial(n=40, p=0.3)
    x = cases[-1]["x"]
    assert np.allclose(new.pmf(np.array(x)), cases[-1]["density"], rtol=1e-9)
    data = {
        "meta": {
            "generator": os.path.basename(__file__),
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "mpmath": mp.__version__,
        },
        "univariate": cases,
    }
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, "discrete-1679-ref.json"), "w") as f:
        json.dump(data, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
