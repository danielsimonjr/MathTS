#!/usr/bin/env python3
"""Oracle values for the data distributions and the multivariate laws of issue #1679.

- Histograms: `numpy.histogram` and `scipy.stats.rv_histogram`.
- Dirichlet-multinomial law: `scipy.stats.dirichlet_multinomial`.
- Bivariate normal law: Plackett's integral by mpmath, and SciPy's density.

Run: python3 statistics/tests/stat-1679/sample-laws/sample-1679-ref.py
"""
import json
import os

import mpmath as mp
import numpy as np
import scipy
import scipy.stats as st

mp.mp.dps = 25


def binormal_cdf(h, k, r):
    h, k, r = mp.mpf(h), mp.mpf(k), mp.mpf(r)
    f = lambda t: mp.exp(-(h * h - 2 * t * h * k + k * k) / (2 * (1 - t * t))) / mp.sqrt(1 - t * t)
    return mp.ncdf(h) * mp.ncdf(k) + mp.quad(f, [0, r / 2, r]) / (2 * mp.pi)


def main():
    data = [2.1, 3.4, 0.7, 5.5, 3.3, 2.9, 4.1, 3.8, 1.2, 9.0]
    weights = [1, 2, 1, 0.5, 1, 1, 3, 1, 1, 0.25]
    x = [0.5, 1.0, 2.2, 3.7, 5.0, 8.5]
    histograms = []
    for edges, w in [([0, 2, 4, 6, 10], None), ([0, 2, 4, 6, 10], weights), ([1, 3, 3.5, 5], None)]:
        counts, bins = np.histogram(data, edges, weights=w)
        law = st.rv_histogram((counts, bins), density=False)
        inside = [v for v in x if edges[0] <= v < edges[-1]]
        histograms.append(
            {
                "edges": edges,
                "weights": w,
                "probabilities": list(counts / counts.sum()),
                "x": inside,
                "pdf": list(law.pdf(inside)),
                "cdf": list(law.cdf(inside)),
                "p": [0.05, 0.4, 0.93],
                "quantile": list(law.ppf([0.05, 0.4, 0.93])),
                "mean": float(law.mean()),
                "variance": float(law.var()),
            }
        )
    multinomial = []
    for alpha, n, points in [
        ([3, 0.4, 7.5], 10, [[2, 0, 8], [0, 10, 0], [4, 1, 5]]),
        ([1000, 2000], 50, [[17, 33], [0, 50]]),
    ]:
        law = st.dirichlet_multinomial(alpha, n)
        multinomial.append(
            {
                "alpha": alpha,
                "n": n,
                "x": points,
                "pmf": [float(law.pmf(p)) for p in points],
                "logpmf": [float(law.logpmf(p)) for p in points],
                "mean": list(law.mean()),
                "variance": list(law.var()),
                "cov": law.cov().tolist(),
            }
        )
    binormal = []
    for mu, sigma, rho in [([1, -2], [2, 0.5], 0.7), ([0, 0], [1, 3], -0.95), ([5, 5], [1, 1], 0.0)]:
        cov = [[sigma[0] ** 2, rho * sigma[0] * sigma[1]], [rho * sigma[0] * sigma[1], sigma[1] ** 2]]
        points = [[mu[0] + a * sigma[0], mu[1] + b * sigma[1]] for a, b in [(0.5, -0.25), (-2, -1), (1.5, 2)]]
        z = [((p[0] - mu[0]) / sigma[0], (p[1] - mu[1]) / sigma[1]) for p in points]
        law = st.multivariate_normal(mu, cov)
        binormal.append(
            {
                "mu": mu,
                "sigma": sigma,
                "rho": rho,
                "x": points,
                "pdf": [float(law.pdf(p)) for p in points],
                "cdf": [float(binormal_cdf(a, b, rho)) for a, b in z],
                "sf": [float(binormal_cdf(-a, -b, rho)) for a, b in z],
                "entropy": float(law.entropy()),
            }
        )
    out = {
        "meta": {
            "generator": os.path.basename(__file__),
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "mpmath": mp.__version__,
        },
        "data": data,
        "histograms": histograms,
        "dirichletMultinomial": multinomial,
        "binormal": binormal,
        # numpy.histogram_bin_edges with a number of bins, and scipy.stats.gaussian_kde.
        "kernelDensity": [float(v) for v in st.gaussian_kde(data)(x)],
        "x": x,
    }
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, "sample-1679-ref.json"), "w") as f:
        json.dump(out, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
