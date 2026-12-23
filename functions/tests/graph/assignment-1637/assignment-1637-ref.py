"""Reference values for the assignment tests of issue #1637.

Engine: SciPy linear_sum_assignment and quadratic_assignment. Small quadratic problems also get
their exact optimum by enumeration of all permutations.
Run: python assignment-1637-ref.py
"""

import json
from itertools import permutations
from pathlib import Path

import numpy as np
import scipy
from scipy.optimize import linear_sum_assignment, quadratic_assignment

rng = np.random.default_rng(1637)
linear = []
for m, n in [(1, 1), (3, 3), (4, 7), (7, 4), (6, 6), (12, 12), (9, 15), (15, 9), (20, 20)]:
    for forbid in (False, True):
        c = np.round(rng.normal(0, 10, (m, n)), 4)
        mask = rng.random((m, n)) < 0.25
        row = dict(cost=c.tolist())
        for maximize in (False, True):
            d = c.copy()
            if forbid and m > 1:
                d[mask] = -np.inf if maximize else np.inf
            i, j = linear_sum_assignment(d, maximize)
            row["max" if maximize else "min"] = dict(row=i.tolist(), col=j.tolist(), cost=float(d[i, j].sum()))
        if forbid and m > 1:
            row["forbidden"] = np.argwhere(mask).tolist()
        linear.append(row)

quadratic = []
for n in (3, 4, 5, 6, 7, 10, 14):
    A, B = np.round(rng.random((n, n)) * 10, 3), np.round(rng.random((n, n)) * 10, 3)
    row = dict(A=A.tolist(), B=B.tolist())
    for maximize in (False, True):
        r = quadratic_assignment(A, B, method="faq", options=dict(maximize=maximize))
        row["max" if maximize else "min"] = dict(col=r.col_ind.tolist(), fun=float(r.fun), nit=int(r.nit))
    match = [[0, 1], [2, 0]]
    r = quadratic_assignment(A, B, method="faq", options=dict(partial_match=np.array(match)))
    row["partial"] = dict(match=match, col=r.col_ind.tolist(), fun=float(r.fun))
    if n <= 7:
        values = [float((A * B[np.ix_(p, p)]).sum()) for p in map(list, permutations(range(n)))]
        row["exact"] = [min(values), max(values)]
    quadratic.append(row)

out = dict(engines=dict(scipy=scipy.__version__, numpy=np.__version__), linear=linear, quadratic=quadratic)
Path(__file__).with_suffix(".json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
