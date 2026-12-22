"""Generate SymPy 1.14 / mpmath reference values for Wolfram Language list & functional primitives (#1613).

Run: python3 functions/tests/fixtures/wolfram-lists-1613/wolfram-lists-1613-ref.py
Writes wolfram-lists-1613-ref.json next to this script.
"""
import json
import math
import os
from fractions import Fraction

import mpmath
import sympy

mpmath.mp.dps = 50


def wolfram_range(imin, imax, di=1):
    """Exact rational Wolfram Range[imin, imax, di] converted to IEEE 754 float."""
    a = sympy.Rational(str(imin))
    b = sympy.Rational(str(imax))
    d = sympy.Rational(str(di))
    if (d > 0 and a > b) or (d < 0 and a < b):
        return []
    count = int(sympy.floor((b - a) / d)) + 1
    return [float(a + k * d) for k in range(count)]


def wolfram_subdivide(xmin, xmax, n):
    """Exact rational Wolfram Subdivide[xmin, xmax, n] converted to IEEE 754 float."""
    a = sympy.Rational(str(xmin))
    b = sympy.Rational(str(xmax))
    return [float(a + (b - a) * sympy.Rational(k, n)) for k in range(n + 1)]


def wolfram_power_range(a, b, r=10):
    """Exact rational Wolfram PowerRange[a, b, r] converted to IEEE 754 float."""
    ra = sympy.Rational(str(a))
    rb = sympy.Rational(str(b))
    rr = sympy.Rational(str(r))
    if rb == 0 or (ra > 0) != (rb > 0):
        return []
    out = []
    cur = ra
    while (rr > 1 and abs(cur) <= abs(rb)) or (0 < rr < 1 and abs(cur) >= abs(rb)):
        out.append(float(cur))
        cur *= rr
    return out


def cartesian_grid(axes):
    """Build nested N-D grid of coordinate tuples matching CoordinateBoundsArray."""
    if len(axes) == 1:
        return [[x] for x in axes[0]]
    rest = cartesian_grid(axes[1:])

    def prepend_coord(node, val, depth):
        if depth == 0:
            return [val] + node
        return [prepend_coord(sub, val, depth - 1) for sub in node]

    return [prepend_coord(rest, x, len(axes) - 1) for x in axes[0]]


out = {
    "sympy": sympy.__version__,
    "mpmath": mpmath.__version__,
}

# 1. Range (wolframRange)
out["wolframRange"] = [
    {"args": [5], "expected": wolfram_range(1, 5, 1)},
    {"args": [0], "expected": wolfram_range(1, 0, 1)},
    {"args": [4.7], "expected": wolfram_range(1, 4.7, 1)},
    {"args": [2, 6], "expected": wolfram_range(2, 6, 1)},
    {"args": [1, 10, 3], "expected": wolfram_range(1, 10, 3)},
    {"args": [10, 1, -3], "expected": wolfram_range(10, 1, -3)},
    {"args": [0, 1, 0.2], "expected": wolfram_range(0, 1, 0.2)},
    {"args": [0, 1, 0.3], "expected": wolfram_range(0, 1, 0.3)},
    {"args": [-1.5, 1.5, 0.75], "expected": wolfram_range(-1.5, 1.5, 0.75)},
    {"args": [5, 1, 1], "expected": []},
]

# 2. Subdivide
out["subdivide"] = [
    {"args": [4], "expected": wolfram_subdivide(0, 1, 4)},
    {"args": [10, 4], "expected": wolfram_subdivide(0, 10, 4)},
    {"args": [-2, 3, 5], "expected": wolfram_subdivide(-2, 3, 5)},
    {"args": [1, 0, 4], "expected": wolfram_subdivide(1, 0, 4)},
    {"args": [0, 1, 3], "expected": wolfram_subdivide(0, 1, 3)},
]

# 3. PowerRange
out["powerRange"] = [
    {"args": [1, 1000], "expected": wolfram_power_range(1, 1000, 10)},
    {"args": [1, 999], "expected": wolfram_power_range(1, 999, 10)},
    {"args": [1, 100, 2], "expected": wolfram_power_range(1, 100, 2)},
    {"args": [2, 16, 2], "expected": wolfram_power_range(2, 16, 2)},
    {"args": [100, 1, 0.5], "expected": wolfram_power_range(100, 1, 0.5)},
    {"args": [1, 0.001, 0.1], "expected": wolfram_power_range(1, 0.001, 0.1)},
    {"args": [-1, -100, 10], "expected": wolfram_power_range(-1, -100, 10)},
    {"args": [-100, -1, 0.1], "expected": wolfram_power_range(-100, -1, 0.1)},
    {"args": [10, 1, 10], "expected": []},
    {"args": [1, -10, 2], "expected": []},
]

# 4. CoordinateBoundsArray & CoordinateBoundingBoxArray
out["coordinateBoundsArray"] = [
    {
        "bounds": [[0, 2], [0, 1]],
        "step": None,
        "expected": cartesian_grid([wolfram_range(0, 2, 1), wolfram_range(0, 1, 1)]),
    },
    {
        "bounds": [[0, 1], [0, 2]],
        "step": 0.5,
        "expected": cartesian_grid([wolfram_range(0, 1, 0.5), wolfram_range(0, 2, 0.5)]),
    },
    {
        "bounds": [[-1, 1], [0, 4]],
        "step": [{"into": 2}, {"into": 4}],
        "expected": cartesian_grid([wolfram_subdivide(-1, 1, 2), wolfram_subdivide(0, 4, 4)]),
    },
    {
        "bounds": [[0, 3]],
        "step": 1,
        "expected": cartesian_grid([wolfram_range(0, 3, 1)]),
    },
]

out["coordinateBoundingBoxArray"] = [
    {
        "box": [[0, 0], [2, 1]],
        "step": None,
        "expected": cartesian_grid([wolfram_range(0, 2, 1), wolfram_range(0, 1, 1)]),
    },
    {
        "box": [[0, 10, 100], [1, 12, 101]],
        "step": [1, 2, 1],
        "expected": cartesian_grid(
            [wolfram_range(0, 1, 1), wolfram_range(10, 12, 2), wolfram_range(100, 101, 1)]
        ),
    },
]

# 5. Functional iterations: Fold / FoldList (Horner polynomial), Nest / NestList (Newton sqrt(2))
x_val = sympy.Rational(3, 2)
coeffs = [2, -3, 5, -7, 11]  # 2x^4 - 3x^3 + 5x^2 - 7x + 11
horner_steps = []
acc = sympy.Rational(coeffs[0])
horner_steps.append(float(acc))
for c in coeffs[1:]:
    acc = acc * x_val + c
    horner_steps.append(float(acc))

# Newton iteration for sqrt(2) starting from x0 = 1: x_{k+1} = (x_k + 2/x_k) / 2
newton_steps = []
xk = mpmath.mpf(1)
newton_steps.append(float(xk))
for _ in range(6):
    xk = (xk + mpmath.mpf(2) / xk) / 2
    newton_steps.append(float(xk))

# Logistic map x_{k+1} = 3.7 * x_k * (1 - x_k), x0 = 0.4
logistic_steps = []
lk = mpmath.mpf("0.4")
logistic_steps.append(float(lk))
for _ in range(5):
    lk = mpmath.mpf("3.7") * lk * (1 - lk)
    logistic_steps.append(float(lk))

out["functional"] = {
    "horner_x": float(x_val),
    "horner_coeffs": coeffs,
    "horner_fold": horner_steps[-1],
    "horner_foldList": horner_steps,
    "newton_sqrt2_nestList": newton_steps,
    "newton_sqrt2_exact": float(mpmath.sqrt(2)),
    "logistic_nestList": logistic_steps,
    "composeList_x": 2,
    "composeList_expected": [2, 3, 9, 18, 17],  # [+1, ^2, *2, -1]
    "blockMap_moving_avg": [float(sympy.Rational(a + b + c, 3)) for a, b, c in zip([1, 2, 3, 4, 5], [2, 3, 4, 5], [3, 4, 5])],
    "blockMap_2d_sums": [
        [1 + 2 + 5 + 6, 3 + 4 + 7 + 8],
        [9 + 10 + 13 + 14, 11 + 12 + 15 + 16],
    ],
}

# 6. Partition, Subsequences, Riffle, Splitting, Grouping
def py_subsequences(lst):
    res = [[]]
    for k in range(1, len(lst) + 1):
        for i in range(len(lst) - k + 1):
            res.append(lst[i : i + k])
    return res

out["combinatorial"] = {
    "partition_6_2": [[1, 2], [3, 4], [5, 6]],
    "partition_5_2": [[1, 2], [3, 4]],
    "partition_5_2_1": [[1, 2], [2, 3], [3, 4], [4, 5]],
    "partition_5_upTo2": [[1, 2], [3, 4], [5]],
    "partition_5_3_1_cyclic": [[5, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5], [4, 5, 1]],
    "partition_5_3_1_pad0": [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5], [4, 5, 0]],
    "partition_5_3_1_ragged": [[1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5], [4, 5]],
    "subsequences_abc": py_subsequences(["a", "b", "c"]),
    "subsequences_1234_len2": [["a", "b"], ["b", "c"], ["c", "d"]],
    "riffle_scalar": [1, 0, 2, 0, 3, 0, 4],
    "riffle_cycle_short": ["a", "x", "b", "y", "c", "x", "d"],
    "riffle_cycle_equal": ["a", "x", "b", "y", "c", "z"],
    "riffle_interval_3": [1, 2, 0, 3, 4, 0, 5],
}

# 7. Sorting, Characters, NumericalSort with exact rationals/floats
num_items = ["10", "2", "-3.5", "0.25", "1e2", "-100"]
out["sorting"] = {
    "numericalStrings_input": num_items,
    "numericalStrings_expected": sorted(num_items, key=lambda s: float(s)),
    "reverseSort_nums": sorted([3, 1, 4, 1, 5, 9, 2, 6], reverse=True),
    "lexicographic_input": [[1, 2, 3], [1, 2], [2], [1, 3], [1]],
    "lexicographic_expected": sorted([[1, 2, 3], [1, 2], [2], [1, 3], [1]]),
    "characterRange_a_f": [chr(c) for c in range(ord("a"), ord("f") + 1)],
    "characterRange_65_70": [chr(c) for c in range(65, 71)],
}

# 8. Exact Wolfram Position / Cases / Extract / Delete / Insert / ReplacePart / SubsetMap
out["structural"] = {
    "matrix_3x3": [[1, 0, 2], [0, 1, 0], [3, 0, 1]],
    "positions_of_1": [[0, 0], [1, 1], [2, 2]],
    "positions_of_0": [[0, 1], [1, 0], [1, 2], [2, 1]],
    "count_of_0": 4,
    "subsetMap_reverse_odd": ["e", "b", "c", "d", "a"],
    "insert_neg1": ["a", "b", "c", "x"],
    "insert_neg2": ["a", "b", "x", "c"],
    "deleteAt_multi": ["b", "d"],
    "flattenAt_multi": [1, 2, [3, 4], 5, 6],
}

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "wolfram-lists-1613-ref.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
    f.write("\n")

print(f"Wrote {out_path} (SymPy {sympy.__version__}, mpmath {mpmath.__version__})")
