"""Reference values for the joint and matrix laws of #1680 and #1681.

SciPy has the multivariate hypergeometric, normal-inverse-gamma, matrix normal, matrix t, Wishart,
inverse Wishart, uniform direction, von Mises-Fisher and random table laws. The multivariate Poisson,
negative multinomial, log-multinormal and product laws come from their defining sums and densities in
mpmath. The entropies that SciPy lacks are Monte Carlo free: sums or integrals of the density.

Run: python vector-matrix-laws-ref.py > vector-matrix-laws-ref.json
"""
import itertools
import json
import sys

import mpmath as mp
import numpy as np
import scipy
from mpmath import mpf
from scipy import stats

mp.mp.dps = 25
OUT = {}


def put(key, args, points, f, **more):
    """`f(point)` is the log density."""
    listed = lambda v: np.asarray(v, dtype=float).tolist()
    OUT[key] = {"args": args, "points": [[listed(p), float(f(p))] for p in points],
                **{k: listed(v) for k, v in more.items()}}
    print(key, file=sys.stderr, flush=True)


def moments(states, f):
    """Mean and covariance of a mass function over `states`."""
    p = [mp.exp(f(s)) for s in states]
    if abs(mp.fsum(p) - 1) > 1e-15:
        raise ValueError(mp.fsum(p))
    d = len(states[0])
    mean = [mp.fsum(w * s[i] for w, s in zip(p, states)) for i in range(d)]
    cov = [[mp.fsum(w * s[i] * s[j] for w, s in zip(p, states)) - mean[i] * mean[j] for j in range(d)]
           for i in range(d)]
    return {"mean": mean, "cov": cov, "entropy": -mp.fsum(w * mp.log(w) for w in p if w > 0)}


# --- counts -----------------------------------------------------------------------------------------
sp = stats.multivariate_hypergeom([10, 5, 7], 8)
states = [(i, j, 8 - i - j) for i in range(9) for j in range(6) if 0 <= 8 - i - j <= 7]
mvh = lambda s: mp.log(mp.fprod(mp.binomial(m, k) for m, k in zip((10, 5, 7), s)) / mp.binomial(22, 8))
np.testing.assert_allclose([float(mvh(s)) for s in states], [sp.logpmf(s) for s in states], rtol=1e-10)
np.testing.assert_allclose(np.array(moments(states, mvh)["cov"], dtype=float), sp.cov(), rtol=1e-10, atol=1e-14)
put("multivariateHypergeometricDist", [[10, 5, 7], 8], [(3, 2, 3), (8, 0, 0), (0, 5, 3)], mvh, **moments(states, mvh))


def mvpoisson(x, m0=mpf(0.7), m=(mpf(1.5), mpf(0.4))):
    """X_i = Y_0 + Y_i for independent Poisson variables."""
    po = lambda mu, k: mp.exp(-mu) * mu**k / mp.factorial(k)
    return mp.log(mp.fsum(po(m0, j) * mp.fprod(po(mu, k - j) for mu, k in zip(m, x)) for j in range(min(x) + 1)))


grid = list(itertools.product(range(26), range(20)))
put("multivariatePoissonDist", [0.7, [1.5, 0.4]], [(0, 0), (3, 1), (2, 9)], mvpoisson, **moments(grid, mvpoisson))


def negmultinomial(x, n=mpf(2.5), p=(mpf(0.2), mpf(0.3))):
    """`Gamma(n + sum x) / (Gamma(n) prod x!) p0^n prod p^x` with p0 = 1 - sum p."""
    return (mp.loggamma(n + sum(x)) - mp.loggamma(n) - mp.fsum(mp.loggamma(k + 1) for k in x)
            + n * mp.log(1 - mp.fsum(p)) + mp.fsum(k * mp.log(q) for k, q in zip(x, p)))


grid = list(itertools.product(range(48), range(62)))
put("negativeMultinomialDist", [2.5, [0.2, 0.3]], [(0, 0), (3, 1), (2, 9)], negmultinomial,
    **moments(grid, negmultinomial))

# --- continuous vectors -------------------------------------------------------------------------------
mu, sig = np.array([0.2, -0.5]), np.array([[0.5, 0.2], [0.2, 0.3]])
normal = stats.multivariate_normal(mu, sig)
mean = np.exp(mu + np.diag(sig) / 2)
put("logMultinormalDist", [mu.tolist(), sig.tolist()], [(1, 1), (0.1, 3), (5, 0.4)],
    lambda x: normal.logpdf(np.log(x)) - np.log(x).sum(), mean=mean, cov=np.outer(mean, mean) * np.expm1(sig),
    entropy=normal.entropy() + mu.sum())
nig = stats.normal_inverse_gamma(1, 2, 3.5, 4)
var = nig.var()
# The entropy is that of the inverse gamma law plus the mean entropy of the normal law.
ig = stats.invgamma(3.5, scale=4)
elog = float(mp.log(4) - mp.digamma(3.5))
put("normalInverseGammaDist", [1, 2, 3.5, 4], [(1, 1), (-2, 0.4), (4, 20)], lambda p: nig.logpdf(*p),
    mean=nig.mean(), cov=np.diag(var), entropy=ig.entropy() + 0.5 * (1 + np.log(2 * np.pi / 2) + elog))
for key, m, k in (("vonMisesFisherDist-3", [0.0, 0.6, 0.8], 2.5), ("vonMisesFisherDist-2", [0.6, -0.8], 40.0),
                  ("vonMisesFisherDist-5", [0.5, 0.5, 0.5, 0.5, 0.0], 0.3)):
    d = len(m)
    vmf = stats.vonmises_fisher(m, k)
    ratio = mp.besseli(mpf(d) / 2, k) / mp.besseli(mpf(d) / 2 - 1, k)
    put(key, [m, k], [m, [1.0] + [0.0] * (d - 1), [-v for v in m]], lambda p: vmf.logpdf(p),
        mean=[ratio * v for v in m], entropy=vmf.entropy())
put("uniformDirectionDist", [4], [[0, 0, 0.6, 0.8]], lambda p: mp.log(1 / (2 * mp.pi**2)), mean=[0] * 4,
    cov=np.eye(4) / 4, entropy=mp.log(2 * mp.pi**2))

# --- matrices -----------------------------------------------------------------------------------------
M = np.array([[1, 2, 0], [-1, 0.5, 3]])
R = np.array([[2, 0.5], [0.5, 1]])
C = np.array([[1, 0.2, 0], [0.2, 3, -0.4], [0, -0.4, 0.7]])
X = [M, np.zeros((2, 3)), M + np.arange(6).reshape(2, 3)]
mn = stats.matrix_normal(M, R, C)
put("matrixNormalDist", [M.tolist(), R.tolist(), C.tolist()], X, mn.logpdf, mean=M,
    variance=np.outer(np.diag(R), np.diag(C)), entropy=mn.entropy())
mt = stats.matrix_t(M, R, C, 4.5)
put("matrixTDist", [M.tolist(), R.tolist(), C.tolist(), 4.5], X, mt.logpdf, mean=M,
    variance=np.outer(np.diag(R), np.diag(C)) / 2.5)
W = [C, 5 * C, C @ C.T + np.eye(3)]
wi = stats.wishart(7.5, C)
put("wishartDist", [7.5, C.tolist()], W, wi.logpdf, mean=wi.mean(), mode=wi.mode(), variance=wi.var(),
    entropy=wi.entropy())
iw = stats.invwishart(9.5, C)
put("inverseWishartDist", [9.5, C.tolist()], W, iw.logpdf, mean=iw.mean(), mode=iw.mode(), variance=iw.var(),
    # The entropy of the Wishart matrix W minus (p + 1) E ln|W| (the Jacobian of the inverse); that of
    # SciPy 1.18.1 is wrong for p > 1: 200,000 draws give -7.189, this formula -7.1915 and SciPy -4.419.
    entropy=stats.wishart(9.5, np.linalg.inv(C)).entropy()
    - 4 * (sum(float(mp.digamma((9.5 - i) / 2)) for i in range(3)) + 3 * np.log(2) - np.log(np.linalg.det(C))))
rt = stats.random_table([3, 5, 2], [4, 6])
put("randomTableDist", [[3, 5, 2], [4, 6]], [[[1, 2], [2, 3], [1, 1]], [[3, 0], [1, 4], [0, 2]]], rt.logpmf,
    mean=rt.mean())

json.dump({"engine": f"scipy {scipy.__version__}, numpy {np.__version__}, mpmath {mp.__version__}", "laws": OUT},
          sys.stdout, indent=1)
