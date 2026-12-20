"""Generate reference values for functions/tests/numeric/numeric-bugs-1599.test.ts.

Run: python functions/tests/fixtures/numeric-bugs-1599-ref.py
Writes numeric-bugs-1599-ref.json next to this script.

PCHIP values: SciPy PchipInterpolator. Sort: NumPy sort (NaN last). polyval: NumPy
polynomial.polynomial.polyval (ascending coefficients). Continued fractions: exact
fractions.Fraction, expanded with integer arithmetic.
"""
import json
import os
from fractions import Fraction

import numpy as np
import scipy
from numpy.polynomial import polynomial as P
from scipy.interpolate import PchipInterpolator

out = {"numpy": np.__version__, "scipy": scipy.__version__}
rng = np.random.default_rng(1599)

pchip = []
datasets = [
    ([0, 1, 2, 3, 4], [0, 1, 4, 9, 16]),
    ([0, 1, 2, 3], [0, 1, 0, 1]),
    ([0, 1, 3, 6], [0, 2, 1, 5]),
    ([0, 0.5, 1, 2, 4], [1, 0.5, 0.25, 0.2, 0.1]),
    ([0, 1, 2], [5, 5, 5]),
    ([0, 1, 2, 3, 4, 5], [0, 1, 2, 2, 2, 3]),
]
for xs, ys in datasets:
    f = PchipInterpolator(xs, ys)
    pts = np.linspace(xs[0], xs[-1], 9).tolist() + [xs[0] - 0.5, xs[-1] + 0.5]
    pchip.append({"xs": xs, "ys": ys, "x": pts, "y": [float(f(p)) for p in pts]})
out["pchip"] = pchip

sorts = []
for arr in [[float("nan"), 3, 1, float("nan"), 2], [3, float("nan"), 1], [float("nan"), float("nan")],
            [-1, float("nan"), 0, 5, float("-inf"), float("inf")], [4, 2, 9, 1]]:
    a = np.array(arr)
    asc = np.sort(a)
    desc = np.sort(a)[::-1]
    # NumPy puts NaN last in both directions; reversing ascending already does that? No: reverse puts NaN first.
    desc = np.concatenate([np.sort(a[~np.isnan(a)])[::-1], a[np.isnan(a)]])
    enc = lambda v: [None if np.isnan(t) else ("inf" if t == np.inf else "-inf" if t == -np.inf else float(t)) for t in v]
    sorts.append({"x": enc(a), "asc": enc(asc), "desc": enc(desc)})
out["sort"] = sorts

poly = []
for coeffs, xs in [([1, 1], [2]), ([1, 1], [1, 2]), ([1, 2, 3], [0, 1, 2, -1]), ([2, 0, -1], [[1, 2], [3, 4]])]:
    poly.append({"c": coeffs, "x": xs, "y": np.asarray(P.polyval(xs, coeffs)).tolist()})
out["polyval"] = poly


def cf_exact(fr, max_terms=20):
    terms = []
    for _ in range(max_terms):
        a = fr.numerator // fr.denominator  # floor for negatives too
        terms.append(int(a))
        rem = fr - a
        if rem == 0:
            break
        fr = 1 / rem
    return terms

cfs = []
for s in ["3.245", "0.1", "2.5", "0.125", "-3.245", "0.245", "100.001", "7", "1.5", "0.3", "2.718", "-0.75"]:
    fr = Fraction(s)  # exact decimal literal, not the double
    cfs.append({"s": s, "terms": cf_exact(fr)})
out["continuedFraction"] = cfs

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "numeric-bugs-1599-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, separators=(",", ":"))
    fh.write("\n")
print(path)
