"""Reference values for the multivariate rows of #1678. Writes multivariate-1678-ref.json.

Multinomial: SciPy `multinomial`. Multivariate normal and t densities: SciPy. Distribution
functions: Gauss-Legendre and QUADPACK integration of one-factor and Plackett integrals (not the
Genz code of SciPy).
Run: python multivariate-1678-ref.py
"""

import json
import os

import numpy as np
import scipy
from scipy.integrate import quad
from scipy.special import gammaln, ndtr
from scipy.stats import multinomial, multivariate_normal, multivariate_t

NODES, WEIGHTS = np.polynomial.legendre.leggauss(400)


def gauss(f, a, b):
    """400-point Gauss-Legendre rule: smooth integrands, error below 1e-14."""
    x = (a + b) / 2 + (b - a) / 2 * NODES
    return float(np.sum(WEIGHTS * f(x)) * (b - a) / 2)


def phi2(h, k, r):
    """P(X <= h, Y <= k) by integration over the correlation (Plackett)."""
    f = lambda t: np.exp(-(h * h - 2 * h * k * np.sin(t) + k * k) / (2 * np.cos(t) ** 2))
    return ndtr(h) * ndtr(k) + gauss(f, 0, np.arcsin(r)) / (2 * np.pi)


def common_factor(limits, r, scale=1):
    """P(X_i <= limits_i) with every correlation equal to r > 0."""
    f = lambda z: np.exp(-z * z / 2) / np.sqrt(2 * np.pi) * np.prod(
        [ndtr((b * scale - np.sqrt(r) * z) / np.sqrt(1 - r)) for b in limits], axis=0)
    return gauss(f, -9, 9)


def over_chi(value, nu):
    """E[value(s)] with nu s^2 chi-square."""
    logc = np.log(2) + nu / 2 * np.log(nu / 2) - gammaln(nu / 2)
    g = lambda s: np.exp(logc + (nu - 1) * np.log(s) - nu * s * s / 2) * value(s) if s > 0 else 0.0
    return sum(quad(g, a, b, epsabs=1e-14, epsrel=1e-13, limit=200)[0]
               for a, b in [(0, 0.5), (0.5, 1), (1, 2), (2, 9)])


sig = [[2, 0.6], [0.6, 0.5]]
sd = np.sqrt([2, 0.5])
rho = 0.6 / (sd[0] * sd[1])
mvn2 = [dict(x=x, p=float(phi2((x[0] - 1) / sd[0], (x[1] + 0.5) / sd[1], rho)))
        for x in [[1, -0.5], [0, 0], [3, -1], [-4, -2]]]
mvn_eq = [dict(d=len(b), r=r, b=b, p=float(common_factor(b, r)))
          for b, r in [([0.5, -1, 1.2], 0.4), ([0.5, -1, 1.2, 0.1], 0.4), ([1, 1, 1, 1, 2, 0], 0.7)]]
mvt2 = [dict(x=x, r=r, nu=nu, p=float(over_chi(lambda s: phi2(x[0] * s, x[1] * s, r), nu)))
        for x, r, nu in [([0.5, -1], 0.3, 1), ([2, 1.5], -0.8, 4.5), ([-3, -2], 0.5, 3), ([1, 1], 0.9, 40)]]
mvt_eq = [dict(d=len(b), r=r, b=b, nu=nu, p=float(over_chi(lambda s: common_factor(b, r, s), nu)))
          for b, r, nu in [([0.5, -1, 1.2], 0.4, 2), ([0.5, -1, 1.2, 0.1], 0.4, 5), ([1, 1, 1, 1, 2], 0.7, 1)]]

shape3 = [[2, 0.5, -0.3], [0.5, 1, 0.2], [-0.3, 0.2, 1.5]]
corr3 = (np.array(shape3) / np.sqrt(np.outer(np.diag(shape3), np.diag(shape3)))).tolist()
pts = [[0, 0, 0], [1, -1, 2], [30, 5, -20]]
mvt_pdf = [dict(nu=nu, x=x, pdf=float(multivariate_t([1, 0, -1], shape3, nu).pdf(x)),
                corr=float(multivariate_t([0, 0, 0], corr3, nu).pdf(x)),
                entropy=float(multivariate_t([1, 0, -1], shape3, nu).entropy()))
           for nu in [0.7, 4, 250] for x in pts]

multi = []
for n, p, xs in [(8, [0.3, 0.2, 0.5], [[1, 3, 4], [0, 0, 8], [2, 2, 2]]),
                 (3, [0.5, 0, 0.5], [[1, 0, 2], [1, 1, 1]]),
                 (500, [0.1, 0.25, 0.65], [[40, 130, 330]])]:
    m = multinomial(n, p)
    multi.append(dict(n=n, p=p, x=xs, pmf=[float(m.pmf(x)) for x in xs],
                      cov=m.cov().tolist(), entropy=float(m.entropy())))

out = dict(generated_by="multivariate-1678-ref.py",
           engines=dict(numpy=np.__version__, scipy=scipy.__version__),
           mvn2=dict(mu=[1, -0.5], sigma=sig, cases=mvn2), mvn_eq=mvn_eq, mvt2=mvt2, mvt_eq=mvt_eq,
           mvt_pdf=dict(loc=[1, 0, -1], shape=shape3, cases=mvt_pdf), multinomial=multi)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "multivariate-1678-ref.json"), "w") as fh:
    json.dump(out, fh, indent=1)
    fh.write("\n")
