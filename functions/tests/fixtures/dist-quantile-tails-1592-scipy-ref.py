"""Generate SciPy reference quantiles for functions/tests/statistics/distributions/dist-quantile-tails-1592.test.ts.

Run: python functions/tests/fixtures/dist-quantile-tails-1592-scipy-ref.py
Writes dist-quantile-tails-1592-scipy-ref.json next to this script.

Each row is [distribution, p, a, b, quantile]. Parameters: chi (k), t (nu), F (d1, d2),
gamma (shape, scale), beta (alpha, beta).
"""
import json
import os

import scipy
from scipy import stats

PS = [1e-12, 1e-8, 1e-4, 0.01, 0.05, 0.5, 0.95, 0.99, 0.9999, 1 - 1e-8, 1 - 1e-12]
DFS = [0.5, 1, 2.5, 3, 30, 1000]
rows = []
for p in PS:
    for k in DFS:
        rows.append(["chi", p, k, 0, float(stats.chi2.ppf(p, k))])
        rows.append(["t", p, k, 0, float(stats.t.ppf(p, k))])
        for d2 in [1, 2.5, 10]:
            rows.append(["F", p, k, d2, float(stats.f.ppf(p, k, d2))])
        for scale in [1, 2]:
            rows.append(["gamma", p, k, scale, float(stats.gamma.ppf(p, k, scale=scale))])
        for b in [0.5, 2.5]:
            rows.append(["beta", p, k, b, float(stats.beta.ppf(p, k, b))])
# The issue repros.
repros = [
    ["chi", 0.05, 3, 0, float(stats.chi2.ppf(0.05, 3))],
    ["chi", 0.01, 4, 0, float(stats.chi2.ppf(0.01, 4))],
    ["t", 0.9999, 1, 0, float(stats.t.ppf(0.9999, 1))],
    ["F", 0.99, 1, 1, float(stats.f.ppf(0.99, 1, 1))],
    ["gamma", 1e-4, 0.3, 1, float(stats.gamma.ppf(1e-4, 0.3, scale=1))],
    ["beta", 1e-8, 0.5, 0.5, float(stats.beta.ppf(1e-8, 0.5, 0.5))],
]
out = {"scipy": scipy.__version__, "repros": repros, "sweep": rows}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist-quantile-tails-1592-scipy-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, separators=(",", ":"))
    fh.write("\n")
print(path, len(rows))
