#!/usr/bin/env python3
"""Oracle values for the copulas of issue #1679, by mpmath from the definitions.

- Archimedean copulas: `C(u) = psi(sum phi(u_i))` with 60 digits; the density is a numerical
  derivative of the order d of `psi`.
- Elliptical copulas: the bivariate normal cdf by Plackett's integral, the bivariate t cdf by the
  conditional t law.
- Spearman's rho: `12 int int C - 3`; for the t copula the expectation over the scale variables,
  which the script also compares with a simulation.

Run: python3 statistics/tests/stat-1679/copula-laws/copula-1679-ref.py
"""
import json
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st

M = mp.mpf
POINTS = [[0.3, 0.8], [0.02, 0.05], [0.97, 0.9], [0.5, 0.5], [1e-6, 0.7], [0.999, 0.002]]
TRIPLES = [[0.3, 0.8, 0.5], [0.02, 0.05, 0.9], [0.97, 0.9, 0.99], [0.4, 0.1, 0.2]]


def clayton(t):
    return lambda s: (1 + s) ** (-1 / t), lambda u: u**-t - 1


def frank(t):
    return (
        lambda s: -mp.log1p(mp.exp(-s) * mp.expm1(-t)) / t,
        lambda u: -mp.log(mp.expm1(-t * u) / mp.expm1(-t)),
    )


def gumbel(t):
    return lambda s: mp.exp(-(s ** (1 / t))), lambda u: (-mp.log(u)) ** t


FAMILIES = {"Clayton": clayton, "Frank": frank, "Gumbel": gumbel}


def archimedean(family, theta, points):
    with mp.workdps(80):
        psi, phi = FAMILIES[family](M(theta))
        cdf, pdf = [], []
        for p in points:
            u = [M(v) for v in p]
            s = mp.fsum(phi(v) for v in u)
            cdf.append(float(psi(s)))
            d = mp.diff(psi, s, len(u), h=s * M(10) ** -20)
            for v in u:
                d *= mp.diff(phi, v, h=v * (1 - v) * M(10) ** -25)
            pdf.append(float(d))
        return {"family": family, "param": theta, "u": points, "cdf": cdf, "pdf": pdf}


def spearman(cdf):
    with mp.workdps(20):
        cuts = [0, M("0.02"), M("0.5"), M("0.98"), 1]
        total = mp.quad(lambda u: mp.quad(lambda v: cdf(u, v), [0, u, 1] if 0 < u < 1 else [0, 1]), cuts)
        return float(12 * total - 3)


def archimedean_stat(family, theta):
    psi, phi = FAMILIES[family](M(theta))
    rho = spearman(lambda u, v: psi(phi(u) + phi(v)) if 0 < u < 1 and 0 < v < 1 else min(u, v) * (max(u, v) >= 1))
    # Kendall's tau is 1 + 4 int phi / phi'.
    with mp.workdps(40):
        tau = 1 + 4 * mp.quad(lambda u: phi(u) / mp.diff(phi, u, h=u * (1 - u) * M(10) ** -15), [0, "0.5", 1])
    return {"family": family, "param": theta, "kendall": float(tau), "spearman": rho}


def normal_cdf(h, k, r):
    f = lambda t: mp.exp(-(h * h - 2 * t * h * k + k * k) / (2 * (1 - t * t))) / mp.sqrt(1 - t * t)
    return mp.ncdf(h) * mp.ncdf(k) + mp.quad(f, [0, M(r) / 2, r]) / (2 * mp.pi)


def normal_inv(p):
    return mp.sqrt(2) * mp.erfinv(2 * M(p) - 1)


def t_pdf(x, nu):
    return mp.gammaprod([(nu + 1) / 2], [nu / 2]) / mp.sqrt(nu * mp.pi) * (1 + x * x / nu) ** (-(nu + 1) / 2)


def t_cdf(x, nu):
    tail = mp.betainc(nu / 2, M(1) / 2, 0, nu / (nu + x * x), regularized=True) / 2
    return tail if x < 0 else 1 - tail


def t_inv(p, nu):
    start = float(st.t.ppf(float(p), float(nu)))
    return mp.findroot(lambda x: t_cdf(x, nu) - M(p), start)


def elliptical(rho, nu, points):
    r = M(rho)
    cdf, pdf = [], []
    for u, v in points:
        if nu is None:
            h, k = normal_inv(u), normal_inv(v)
            cdf.append(float(normal_cdf(h, k, r)))
            joint = mp.exp(-(h * h - 2 * r * h * k + k * k) / (2 * (1 - r * r))) / (2 * mp.pi * mp.sqrt(1 - r * r))
            pdf.append(float(joint / (mp.npdf(h) * mp.npdf(k))))
        else:
            n = M(nu)
            h, k = t_inv(u, n), t_inv(v, n)
            inner = lambda x: t_pdf(x, n) * t_cdf((k - r * x) * mp.sqrt((n + 1) / ((n + x * x) * (1 - r * r))), n + 1)
            cdf.append(float(mp.quad(inner, [-mp.inf, min(h, 0) - 20, min(h, 0) - 3, min(h, 0), h])))
            q = (h * h - 2 * r * h * k + k * k) / (1 - r * r)
            joint = (1 + q / n) ** (-(n + 2) / 2) / (2 * mp.pi * mp.sqrt(1 - r * r))
            pdf.append(float(joint / (t_pdf(h, n) * t_pdf(k, n))))
    return {"rho": rho, "nu": nu, "u": points, "cdf": cdf, "pdf": pdf}


def student_spearman(rho, nu):
    """6/pi E[asin(rho sqrt(s t))] over s = G2/(G1+G2), t = G3/(G1+G3)."""
    a = M(nu) / 2
    norm = mp.gammaprod([3 * a], [a, a, a])

    def density(x, y):
        return norm * mp.exp(a * (x + y)) * (1 + mp.exp(x) + mp.exp(y)) ** (-3 * a)

    def f(x, y):
        return density(x, y) * mp.asin(rho * mp.sqrt(1 / ((1 + mp.exp(-x)) * (1 + mp.exp(-y)))))

    with mp.workdps(18):
        w = 6 / mp.sqrt(a)
        cuts = [-20 * w / 2, -w, 0, w, 20 * w / 2] if nu < 5 else [-3 * w, -w, 0, w, 3 * w]
        value = 6 / mp.pi * mp.quad(f, cuts, cuts)
    rng = np.random.default_rng(1)
    n = 2_000_000
    z = rng.standard_normal((n, 2))
    z[:, 1] = rho * z[:, 0] + np.sqrt(1 - rho**2) * z[:, 1]
    t = z / np.sqrt(rng.chisquare(nu, n) / nu)[:, None]
    ranks = [scipy.stats.rankdata(t[:, i]) for i in (0, 1)]
    simulated = np.corrcoef(*ranks)[0, 1]
    assert abs(simulated - float(value)) < 5 / np.sqrt(n), (simulated, value)
    return {"rho": rho, "nu": nu, "spearman": float(value)}


def main():
    mp.mp.dps = 30
    thetas = {"Clayton": [0.5, 2, 30], "Frank": [-4, 0.01, 5, 60], "Gumbel": [1.2, 3, 25]}
    arch = [archimedean(f, t, POINTS) for f in thetas for t in thetas[f]]
    arch3 = [archimedean(f, t, TRIPLES) for f, t in [("Clayton", 2), ("Frank", 5), ("Gumbel", 3)]]
    arch3.append(archimedean("Gumbel", 1.5, [[0.3, 0.8, 0.5, 0.9, 0.2]]))
    arch3.append(archimedean("Frank", 3, [[0.3, 0.8, 0.5, 0.9, 0.2]]))
    arch3.append(archimedean("Clayton", 0.3, [[0.3, 0.8, 0.5, 0.9, 0.2]]))
    stats = [archimedean_stat(f, t) for f, t in [("Clayton", 0.5), ("Clayton", 4), ("Frank", 0.7), ("Frank", 9), ("Frank", -4), ("Gumbel", 1.2), ("Gumbel", 3)]]
    ell = [elliptical(r, nu, POINTS) for r, nu in [(0.6, None), (-0.95, None), (0.6, 3), (-0.3, 1), (0.8, 25.5)]]
    students = [student_spearman(r, nu) for r, nu in [(0.6, 3), (-0.9, 1), (0.5, 12), (0.99, 4)]]
    # Covariances of copula distributions with exponential marginals of the rates 1 and 2.
    psi, phi = clayton(M(2))
    F, G = (lambda x: -mp.expm1(-x)), (lambda y: -mp.expm1(-2 * y))
    with mp.workdps(18):
        cov = mp.quad(
            lambda x: mp.quad(
                lambda y: psi(phi(F(x)) + phi(G(y))) - F(x) * G(y) if x > 0 and y > 0 else 0,
                [0, x / 2, x / 2 + 1, x / 2 + 6, mp.inf],
            ),
            [0, "0.1", 1, 5, 15, mp.inf],
        )
    # Poisson marginals with a Gaussian copula: the probability of a point from the definition.
    pois = lambda k, lam: mp.fsum(mp.exp(-M(lam)) * M(lam) ** j / mp.factorial(j) for j in range(k + 1))
    H = lambda i, j: normal_cdf(normal_inv(pois(i, 2)), normal_inv(pois(j, 3)), M("0.5")) if min(i, j) >= 0 else M(0)
    lattice = [[i, j, float(H(i, j) - H(i - 1, j) - H(i, j - 1) + H(i - 1, j - 1))] for i, j in [(0, 0), (2, 3), (5, 1), (4, 9)]]
    data = {
        "meta": {
            "generator": os.path.basename(__file__),
            "mpmath": mp.__version__,
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "archimedean": arch + arch3,
        "elliptical": ell,
        "rank": stats,
        "studentSpearman": students,
        "claytonExponentialCovariance": float(cov),
        "poissonGaussian": lattice,
    }
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, "copula-1679-ref.json"), "w") as f:
        json.dump(data, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
