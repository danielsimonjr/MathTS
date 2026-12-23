"""Reference values for rjtest, mmdtest and knntest (#1680, #1681).

The statistics are recomputed with NumPy and SciPy from their definitions. The permutation laws of
mmdtest and knntest are complete enumerations of all splits of small joined samples. The p-values of
rjtest are 400,000 simulated samples with a generator other than the one behind the table.

Run: python two-sample-tests-ref.py > two-sample-tests-ref.json
"""
import itertools
import json
import sys

import numpy as np
import scipy
from scipy import stats
from scipy.spatial.distance import cdist

rng = np.random.default_rng(1681)
OUT = {"engine": f"scipy {scipy.__version__}, numpy {np.__version__}"}


# --- Ryan-Joiner ----------------------------------------------------------------------------------
def scores(n):
    return stats.norm.ppf((np.arange(1, n + 1) - 0.375) / (n + 0.25))


def joiner(rows):
    """The correlation of every sorted row with the normal scores."""
    x = np.sort(rows, axis=1)
    x = x - x.mean(axis=1, keepdims=True)
    b = scores(x.shape[1])
    return x @ b / np.sqrt((x * x).sum(axis=1) * (b @ b))


cases = []
for n, make in [(12, lambda: rng.normal(size=12)), (18, lambda: rng.exponential(size=18)),
                (60, lambda: rng.standard_t(4, size=60)), (90, lambda: rng.uniform(size=90))]:
    x = np.round(make(), 4)
    r = joiner(x[None, :])[0]
    np.testing.assert_allclose(r, stats.pearsonr(np.sort(x), scores(n))[0], rtol=1e-12)
    sim = np.concatenate([joiner(rng.normal(size=(20000, n))) for _ in range(20)])
    cases.append({"x": x.tolist(), "statistic": float(r), "p": float((sim <= r).mean()),
                  "critical": [[a, float(np.quantile(sim, a))] for a in (0.01, 0.05, 0.1)]})
OUT["rjtest"] = cases


# --- permutation tests ------------------------------------------------------------------------------
def splits(size, m):
    for chosen in itertools.combinations(range(size), m):
        w = np.zeros(size, dtype=bool)
        w[list(chosen)] = True
        yield w


def mmd(kernel, inside):
    xx, yy, xy = kernel[np.ix_(inside, inside)], kernel[np.ix_(~inside, ~inside)], kernel[np.ix_(inside, ~inside)]
    return xx.mean() + yy.mean() - 2 * xy.mean()


cases = []
for m, n, shift, labels, scale in [(5, 6, 1.0, [], None), (6, 5, 0.2, [], 0.7), (6, 6, 0.8, [1], None)]:
    X = np.round(rng.normal(size=(m, 2)), 3)
    Y = np.round(rng.normal(shift, 1.4, size=(n, 2)), 3)
    if labels:
        X[:, 1], Y[:, 1] = rng.integers(0, 2, m), rng.integers(0, 3, n)
    Z = np.vstack([X, Y])
    d2 = sum(((Z[:, [j]] != Z[:, j]) if j in labels else ((Z[:, [j]] - Z[:, j]) / X[:, j].std(ddof=1)) ** 2) * 1.0
             for j in range(2))
    s = scale or np.sqrt(np.median(d2[:m, :m][np.triu_indices(m, 1)]))
    K = np.exp(-d2 / (2 * s * s))
    first = np.arange(m + n) < m
    value = mmd(K, first)
    law = np.array([mmd(K, w) for w in splits(m + n, m)])
    cases.append({"X": X.tolist(), "Y": Y.tolist(), "categorical": labels, "kernelScale": scale,
                  "scale": float(s), "statistic": float(value), "p": float((law >= value - 1e-12).mean())})
OUT["mmdtest"] = cases

cases = []
for m, n, k, metric, labels in [(5, 6, 1, "seuclidean", []), (7, 4, 3, "seuclidean", []), (6, 5, 2, "cityblock", []),
                                (5, 5, 2, "euclidean", [])]:
    X = np.round(rng.normal(size=(m, 2)), 3)
    Y = np.round(rng.normal(1.2, 1, size=(n, 2)), 3)
    Z = np.vstack([X, Y])
    D = cdist(Z, Z, metric, **({"V": Z.var(axis=0, ddof=1)} if metric == "seuclidean" else {}))
    np.fill_diagonal(D, np.inf)
    near = np.argsort(D, axis=1)[:, :k]
    share = lambda w: float((w[near] == w[:, None]).mean())
    value = share(np.arange(m + n) < m)
    law = np.array([share(w) for w in splits(m + n, m)])
    cases.append({"X": X.tolist(), "Y": Y.tolist(), "k": k, "distance": metric, "statistic": value,
                  "expected": float(law.mean()), "deviation": float(law.std()),
                  "normalP": float(stats.norm.sf((value - law.mean()) / law.std())),
                  "p": float((law >= value - 1e-12).mean())})
OUT["knntest"] = cases
json.dump(OUT, sys.stdout, indent=1)
