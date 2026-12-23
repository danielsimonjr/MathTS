#!/usr/bin/env python3
"""
Differential oracle fixture generator for GitHub issue #1612 (FN-ARR-6): indexing helpers,
binning and lookup.

Writes `indexing-1612-ref.json`. NumPy computes the rows with a NumPy name, GNU Octave computes
`sub2ind` and `ind2sub`. `BinLists` (Wolfram) and the Mathcad lookups have no engine here: their
expected values come from NumPy selections that follow the documented definition (`b[i] <= x <
b[i+1]`; all entries in the relation that the modifier names), not from MathTS code.

Run from the repo root:
    python3 functions/tests/typed/indexing-binning/indexing-1612-ref.py
"""
from __future__ import annotations

import json
import subprocess
import warnings
from pathlib import Path

import numpy as np

warnings.simplefilter("ignore")
NAN, INF = np.nan, np.inf


def enc(v):
    """JSON value; NaN and the infinities become {"$": name}."""
    if isinstance(v, dict):
        return {k: enc(x) for k, x in v.items()}
    if isinstance(v, (tuple, list)):
        return [enc(x) for x in v]
    if isinstance(v, np.ndarray):
        return enc(v.tolist())
    if isinstance(v, np.generic):
        v = v.item()
    if isinstance(v, float):
        if np.isnan(v):
            return {"$": "NaN"}
        if np.isinf(v):
            return {"$": "Infinity" if v > 0 else "-Infinity"}
    return v


cases: list[dict] = []


def add(row: int, fn: str, args: list, expected, oracle: str = "numpy") -> None:
    """`{"fn": name}` in `args` names a callback that the test defines."""
    cases.append(
        {"row": row, "fn": fn, "args": enc(args), "expected": enc(expected), "oracle": oracle}
    )


def octave(expr: str):
    out = subprocess.run(
        ["octave", "--no-gui", "--quiet", "--eval", f"disp(jsonencode({expr}))"],
        check=True, capture_output=True, text=True,
    )
    return json.loads(out.stdout)


R = np.random.default_rng(1612)
A = np.array([[3, 0, -1, 4], [1, 5, 0, -9], [2, 6, 5, 0]])
C = np.arange(24).reshape(2, 3, 4)
X = np.round(R.normal(size=200) * 3 + 1, 3)
Y = np.round(R.exponential(size=200), 3)
W = np.round(R.random(200), 3)

# 1 where, 9 nonzero, 3 argwhere, 23 flatnonzero
for a in (A, C % 5, np.array([0.0, NAN, 2.0, -0.0]), np.zeros((2, 2)), np.array([])):
    add(9, "nonzero", [a], np.nonzero(a))
    add(3, "argwhere", [a], np.argwhere(a))
    add(23, "flatnonzero", [a], np.flatnonzero(a))
    add(1, "where", [a], np.where(a))
add(1, "where", [A > 1, A, -A], np.where(A > 1, A, -A))
add(1, "where", [[[True], [False], [True]], A, 10], np.where([[True], [False], [True]], A, 10))
add(3, "argwhere", [5], np.argwhere(5))

# 10 select, 17 choose
add(10, "select", [[A < 1, A > 3], [A, A * 10], -5], np.select([A < 1, A > 3], [A, A * 10], -5))
add(10, "select", [[A < 1, A > 3], [A, A * 10]], np.select([A < 1, A > 3], [A, A * 10]))
add(17, "choose", [[2, 0, 1, 0], [[0, 1, 2, 3], [10, 11, 12, 13], [20, 21, 22, 23]]],
    np.choose([2, 0, 1, 0], [[0, 1, 2, 3], [10, 11, 12, 13], [20, 21, 22, 23]]))
for mode in ("wrap", "clip"):
    add(17, "choose", [[-1, 5, 1], [[1, 2, 3], [4, 5, 6]], {"mode": mode}],
        np.choose([-1, 5, 1], [[1, 2, 3], [4, 5, 6]], mode=mode))

# 2 apply_along_axis, 15 apply_over_axes
callbacks = {
    "sort": np.sort,
    "sum": np.sum,
    "first2": lambda v: v[:2],
    "outer2": lambda v: np.outer(v[:2], [1, 10]),
    "diag": np.diag,
}
for name, f in callbacks.items():
    for axis in (0, 1, -1):
        add(2, "applyAlongAxis", [{"fn": name}, axis, A], np.apply_along_axis(f, axis, A))
        add(2, "applyAlongAxis", [{"fn": name}, axis, C], np.apply_along_axis(f, axis, C))
add(2, "applyAlongAxis", [{"fn": "sum"}, 0, [1, 2, 3]], np.apply_along_axis(np.sum, 0, [1, 2, 3]))
for axes in (0, [0, 2], [2, 1, 0], [-1]):
    add(15, "applyOverAxes", [{"fn": "sumAxis"}, C, axes], np.apply_over_axes(np.sum, C, axes))
add(15, "applyOverAxes", [{"fn": "cumsumAxis"}, C, [1, 2]], np.apply_over_axes(np.cumsum, C, [1, 2]))

# 4 bincount
b = [0, 1, 1, 3, 2, 1, 7]
bw = [0.5, 1.25, -2.0, 1.5, 3.0, 0.75, 1.0]
add(4, "bincount", [b], np.bincount(b))
add(4, "bincount", [b, {"weights": bw}], np.bincount(b, weights=bw))
add(4, "bincount", [b, {"minlength": 12}], np.bincount(b, minlength=12))
add(4, "bincount", [b, {"minlength": 3}], np.bincount(b, minlength=3))
add(4, "bincount", [[]], np.bincount(np.array([], dtype=int)))
add(4, "bincount", [[], {"minlength": 2}], np.bincount(np.array([], dtype=int), minlength=2))

# 5 diagonal
for offset in (-5, -2, -1, 0, 1, 3, 9):
    add(5, "diagonal", [A, {"offset": offset}], np.diagonal(A, offset))
    add(5, "diagonal", [C, {"offset": offset, "axis1": 0, "axis2": 1}], np.diagonal(C, offset))
    add(5, "diagonal", [C, {"offset": offset, "axis1": 2, "axis2": 0}], np.diagonal(C, offset, 2, 0))
add(5, "diagonal", [C, {"axis1": -1, "axis2": -2}], np.diagonal(C, 0, -1, -2))
add(5, "diagonal", [A], np.diagonal(A))

# 6 digitize
v = np.array([[0.2, 6.4, 3.0], [1.0, 10.0, -INF], [INF, NAN, 2.5]])
up = [0.0, 1.0, 2.5, 2.5, 4.0, 10.0]
for right in (False, True):
    add(6, "digitize", [v, up, {"right": right}], np.digitize(v, up, right=right))
    add(6, "digitize", [v, up[::-1], right], np.digitize(v, up[::-1], right=right))
    add(6, "digitize", [v, [2, 2], right], np.digitize(v, [2, 2], right=right))
add(6, "digitize", [2.5, up], np.digitize(2.5, up))
add(6, "digitize", [v, []], np.digitize(v, []))

# 7 histogram
edges = [-4.0, -1.5, 0.0, 0.25, 3.0, 9.0]


def hist_case(bins, **kw):
    counts, e = np.histogram(X, bins=bins, **kw)
    add(7, "histogram", [X, bins, kw], {"counts": counts, "edges": e})


hist_case(7)
hist_case(edges)
hist_case(edges, density=True)
hist_case(5, range=[-2.0, 4.0])
hist_case(5, range=[-2.0, 4.0], density=True, weights=W)
hist_case(edges, weights=W)

# 24 histogram2d, 26 histogramdd
XY = np.stack([X, Y], axis=1)
XYZ = np.stack([X, Y, W], axis=1)
ye = [0.0, 0.5, 1.0, 5.0]


def hist2_case(bins, **kw):
    counts, xe, yee = np.histogram2d(X, Y, bins=bins, **kw)
    add(24, "histogram2d", [X, Y, bins, kw], {"counts": counts, "xEdges": xe, "yEdges": yee})


hist2_case(4)
hist2_case([3, 5])
hist2_case([edges, 3], density=True)
hist2_case([0.0, 1.0, 2.0, 5.0])
hist2_case([edges, ye], weights=W)
hist2_case(4, range=[[-1.0, 2.0], [0.0, 1.0]], density=True, weights=W)


def histdd_case(sample, bins, **kw):
    counts, e = np.histogramdd(sample, bins=bins, **kw)
    add(26, "histogramdd", [sample, bins, kw], {"counts": counts, "edges": e})


histdd_case(XYZ, 3)
histdd_case(XYZ, [2, ye, 4], density=True)
histdd_case(XYZ, [2, 3, 4], weights=W, range=[None, [0.0, 1.0], None])
histdd_case(XY, [edges, ye])
histdd_case(np.array([[2.0, 3.0]]), 2)

# 25 histogram_bin_edges
samples = {
    "normal": X, "exponential": Y, "small": np.array([0.5, 1.25, 3.0]), "constant": np.full(5, 2.5),
    "heavy": np.round(R.standard_t(2, size=150), 3),
}
for data in samples.values():
    for bins in (1, 6, "auto", "fd", "doane", "scott", "stone", "rice", "sturges", "sqrt"):
        add(25, "histogramBinEdges", [data, bins], np.histogram_bin_edges(data, bins))
for bins in (4, "auto", "sqrt", "stone", "doane"):
    add(25, "histogramBinEdges", [X, bins, {"range": [-1.0, 2.0]}],
        np.histogram_bin_edges(X, bins, range=(-1.0, 2.0)))
    add(25, "histogramBinEdges", [[], bins], np.histogram_bin_edges([], bins))
add(25, "histogramBinEdges", [X], np.histogram_bin_edges(X))
add(25, "histogramBinEdges", [X, edges], np.histogram_bin_edges(X, edges))

# 8 ind2sub, 11 sub2ind (Octave)
add(11, "sub2ind", [[3, 4], [1, 2, 3], [2, 2, 1]], octave("sub2ind([3 4],[1 2 3],[2 2 1])"), "octave")
add(11, "sub2ind", [[3, 4, 2], [[1, 3], [2, 2]], [[4, 1], [3, 2]], [[1, 2], [2, 1]]],
    octave("sub2ind([3 4 2],[1 3;2 2],[4 1;3 2],[1 2;2 1])"), "octave")
add(11, "sub2ind", [[3, 4, 2], [1, 3], [8, 5]], octave("sub2ind([3 4 2],[1 3],[8 5])"), "octave")
add(11, "sub2ind", [[3, 4], 2, 3], octave("sub2ind([3 4],2,3)"), "octave")
for dims, ind, n in [([3, 4], [1, 5, 12], 2), ([3, 4, 2], [1, 14, 24], 3), ([3, 4, 2], [1, 14, 24], 2),
                     ([3, 4], [7, 12], 3), ([3, 4], [7, 12], 1)]:
    names = ",".join(f"a{i}" for i in range(n))
    out = subprocess.run(
        ["octave", "--no-gui", "--quiet", "--eval",
         f"[{names}]=ind2sub({dims},{ind}); disp(jsonencode({{{names}}}))"],
        check=True, capture_output=True, text=True).stdout
    # jsonencode writes a constant vector like any other vector.
    add(8, "ind2sub", [dims, ind, n], json.loads(out), "octave")

# 12 take, 13 take_along_axis, 18 compress, 21 extract
for axis in (None, 0, 1, -1):
    add(12, "take", [A, [[0, 2], [1, -1]], axis], np.take(A, [[0, 2], [1, -1]], axis=axis))
    for mode in ("wrap", "clip"):
        add(12, "take", [A, [-7, 1, 30], {"axis": axis, "mode": mode}],
            np.take(A, [-7, 1, 30], axis=axis, mode=mode))
add(12, "take", [C, 1, 1], np.take(C, 1, axis=1))
add(12, "take", [[4, 3, 5], []], np.take([4, 3, 5], np.array([], dtype=int)))
for axis in (0, 1):
    order = np.argsort(A, axis=axis, kind="stable")
    add(13, "takeAlongAxis", [A, order, axis], np.take_along_axis(A, order, axis))
add(13, "takeAlongAxis", [A, [[0, -1]], 1], np.take_along_axis(A, np.array([[0, -1]]), 1))
add(13, "takeAlongAxis", [C, [[[1], [0], [2]]], -1], np.take_along_axis(C, np.array([[[1], [0], [2]]]), -1))
add(13, "takeAlongAxis", [A, [5, 0, 11], None], np.take_along_axis(A, np.array([5, 0, 11]), None))
add(18, "compress", [[0, 1], A, 0], np.compress([0, 1], A, axis=0))
add(18, "compress", [[True, False, True, True], A, 1], np.compress([True, False, True, True], A, axis=1))
add(18, "compress", [[1, 0, 0, 0, 0, 1], A], np.compress([1, 0, 0, 0, 0, 1], A))
add(18, "compress", [[0, 1, 1], C, -2], np.compress([0, 1, 1], C, axis=-2))
add(21, "arrayExtract", [A % 3 == 0, A], np.extract(A % 3 == 0, A))
add(21, "arrayExtract", [[1, 0, 1], [7, 8, 9]], np.extract([1, 0, 1], [7, 8, 9]))
add(21, "arrayExtract", [[0, 0], [1, 2]], np.extract([0, 0], [1, 2]))


# 22, 33-36: NumPy writes into the array, so the oracle is the changed copy
def written(row, js, f, a, js_args, *np_args, **kw):
    copy = np.array(a)
    f(copy, *np_args, **kw)
    add(row, js, [a, *js_args], copy)


for value in (7, [1, 2]):
    for wrap in (False, True):
        for shape in ((3, 3), (7, 3), (2, 5)):
            z = np.zeros(shape, dtype=int)
            written(22, "fillDiagonal", np.fill_diagonal, z, [value, wrap], value, wrap)
written(22, "fillDiagonal", np.fill_diagonal, np.zeros((3, 3, 3), dtype=int), [4], 4)
written(33, "arrayPlace", np.place, A, [A > 2, [44, 55]], A > 2, [44, 55])
written(33, "arrayPlace", np.place, [1, 2, 3], [[0, 1, 1], [9, 8, 7]], [0, 1, 1], [9, 8, 7])
written(36, "putmask", np.putmask, A, [A > 2, [-33, -44]], A > 2, [-33, -44])
written(36, "putmask", np.putmask, A, [A > 2, A * 100], A > 2, A * 100)
written(34, "put", np.put, A, [[0, -2, 5], [-44, -55]], [0, -2, 5], [-44, -55])
for mode in ("wrap", "clip"):
    written(34, "put", np.put, A, [[22, -30], [100, 200], {"mode": mode}], [22, -30], [100, 200], mode=mode)
for axis, idx, vals in [(1, [[1], [0], [3]], 99), (0, [[2, 1, 0, 0]], [[9, 8, 7, 6]]),
                        (1, [[0, 1]], [[5, 6], [7, 8], [9, 10]]), (None, [3, 7], [70, 80])]:
    written(35, "putAlongAxis", np.put_along_axis, A, [idx, vals, axis], np.array(idx), vals, axis)
written(35, "putAlongAxis", np.put_along_axis, C, [[[[1], [0], [2]]], [[[1]], [[2]]], 2],
        np.array([[[1], [0], [2]]]), np.array([[[1]], [[2]]]), 2)

# 14 unravel_index, 37 ravel_multi_index
for order in ("C", "F"):
    add(14, "unravelIndex", [[[22, 41], [37, 0]], [7, 6], {"order": order}],
        np.unravel_index([[22, 41], [37, 0]], (7, 6), order=order))
    add(14, "unravelIndex", [1621, [6, 7, 8, 9], {"order": order}],
        np.unravel_index(1621, (6, 7, 8, 9), order=order))
    add(37, "ravelMultiIndex", [[[3, 6, 6], [4, 5, 1]], [7, 6], {"order": order}],
        np.ravel_multi_index(([3, 6, 6], [4, 5, 1]), (7, 6), order=order))
add(14, "unravelIndex", [[2, 0], 5], np.unravel_index([2, 0], 5))
add(37, "ravelMultiIndex", [[3, 1, 4, 1], [6, 7, 8, 9]], np.ravel_multi_index((3, 1, 4, 1), (6, 7, 8, 9)))
add(37, "ravelMultiIndex", [[[8, -1, 6], [4, 9, -13]], [4, 6], {"mode": ["clip", "wrap"]}],
    np.ravel_multi_index(([8, -1, 6], [4, 9, -13]), (4, 6), mode=("clip", "wrap")))
add(37, "ravelMultiIndex", [[[[0], [1]], [0, 2]], [2, 3]],
    np.ravel_multi_index((np.array([[0], [1]]), np.array([0, 2])), (2, 3)))

# 19, 20, 28, 30, 38-41: index sets
add(19, "diagIndices", [4], np.diag_indices(4))
add(19, "diagIndices", [2, 3], np.diag_indices(2, 3))
add(19, "diagIndices", [0], np.diag_indices(0))
add(20, "diagIndicesFrom", [np.zeros((3, 3))], np.diag_indices_from(np.zeros((3, 3))))
add(20, "diagIndicesFrom", [np.zeros((2, 2, 2))], np.diag_indices_from(np.zeros((2, 2, 2))))
add(28, "ix", [[0, 1], [2, 4]], np.ix_([0, 1], [2, 4]))
add(28, "ix", [[True, False, True], [1], [3, 5, 6]], np.ix_([True, False, True], [1], [3, 5, 6]))
for row, js, f in [(38, "trilIndices", np.tril_indices), (40, "triuIndices", np.triu_indices)]:
    for args in ([4], [4, 2], [3, -1], [3, 0, 5], [4, 1, 2], [0], [3, -9], [3, 9]):
        add(row, js, args, f(*args))
for row, js, f in [(39, "trilIndicesFrom", np.tril_indices_from), (41, "triuIndicesFrom", np.triu_indices_from)]:
    for k in (-1, 0, 2):
        add(row, js, [A, k], f(A, k))
add(30, "maskIndices", [3, {"fn": "triu"}], np.mask_indices(3, np.triu))
add(30, "maskIndices", [4, {"fn": "triu"}, 1], np.mask_indices(4, np.triu, 1))
add(30, "maskIndices", [4, {"fn": "tril"}, -1], np.mask_indices(4, np.tril, -1))

# 32 piecewise
x = np.array([-2.5, -1.0, 0.0, 1.5, 2.5, 4.0])
add(32, "arrayPiecewise", [x, [x < 0, x >= 0], [-1, 1]], np.piecewise(x, [x < 0, x >= 0], [-1, 1]))
add(32, "arrayPiecewise", [x, [x < 0, x > 1], [{"fn": "negate"}, {"fn": "square"}, 7]],
    np.piecewise(x, [x < 0, x > 1], [lambda t: -t, lambda t: t * t, 7]))
add(32, "arrayPiecewise", [x, [x > -2, x > 1], [1, 2]], np.piecewise(x, [x > -2, x > 1], [1, 2]))
add(32, "arrayPiecewise", [x, x < 1, [{"fn": "square"}]], np.piecewise(x, x < 1, [lambda t: t * t]))
xm = x.reshape(2, 3)
add(32, "arrayPiecewise", [xm, [xm < 0], [{"fn": "square"}, {"fn": "negate"}]],
    np.piecewise(xm, [xm < 0], [lambda t: t * t, lambda t: -t]))


# 16 BinLists: brute force from the definition, one comparison per element and bin
def bin_lists(data, edges):
    data = np.asarray(data, dtype=float)
    if data.ndim == 1:
        return [[v for v in data.tolist() if lo <= v < hi] for lo, hi in zip(edges, edges[1:])]
    def level(rows, d):
        if d == data.shape[1]:
            return rows
        return [level([r for r in rows if lo <= r[d] < hi], d + 1)
                for lo, hi in zip(edges[d], edges[d][1:])]
    return level(data.tolist(), 0)


bl = [1, 3, 2, 1, 4, 5, 6, 2]
add(16, "BinLists", [bl], bin_lists(bl, [1, 2, 3, 4, 5, 6, 7]), "identity")
add(16, "BinLists", [bl, [0, 8, 2]], bin_lists(bl, [0, 2, 4, 6, 8]), "identity")
add(16, "BinLists", [bl, [[0, 3, 4, 6]]], bin_lists(bl, [0, 3, 4, 6]), "identity")
add(16, "BinLists", [bl, [[-INF, 2, 5, INF]]], bin_lists(bl, [-INF, 2, 5, INF]), "identity")
add(16, "BinLists", [[-3.25, -0.5, 0.0, 2.75, 0.5], 1.5],
    bin_lists([-3.25, -0.5, 0.0, 2.75, 0.5], [-4.5, -3, -1.5, 0, 1.5, 3]), "identity")
pts = XY[:40]
add(16, "BinLists", [pts, [-6, 9, 3], [[0, 0.5, 1, 6]]],
    bin_lists(pts, [[-6, -3, 0, 3, 6, 9], [0, 0.5, 1, 6]]), "identity")

# 27 hlookup, 29 lookup, 31 match, 42 vlookup: NumPy selections by the documented relation
T = np.array([[2.0, 10, 11], [5, 20, 21], [2, 30, 31], [7, 40, 41], [4, 50, 51]])
V = T[:, 0]
relations = {
    "eq": lambda e, z: e == z, "gt": lambda e, z: e > z, "lt": lambda e, z: e < z,
    "geq": lambda e, z: e >= z, "leq": lambda e, z: e <= z,
    "near": lambda e, z: np.abs(e - z) == np.min(np.abs(e - z)),
}
queries = [("eq", 2.0), ("gt", 4.0), ("lt", 5.0), ("geq", 5.0), ("leq", 4.0), ("near", 6.0), ("near", 1.9)]
for modifier, z in queries:
    hit = relations[modifier](V, z)
    m = {"modifier": modifier}
    add(31, "match", [z, V, m], np.flatnonzero(hit), "identity")
    add(31, "match", [z, T, m], np.argwhere(relations[modifier](T, z)), "identity")
    add(29, "lookup", [z, V, T[:, 1], m], T[hit, 1], "identity")
    add(42, "vlookup", [z, T, 2, m], T[hit, 2], "identity")
    add(27, "hlookup", [z, T.T, 1, m], T[hit, 1], "identity")
inside = (V >= 4) & (V <= 7)
r = {"modifier": "range"}
add(31, "match", [[4, 7], V, r], np.flatnonzero(inside), "identity")
add(29, "lookup", [[4, 7], V, T[:, 2], r], T[inside, 2], "identity")
add(42, "vlookup", [[4, 7], T, 1, r], T[inside, 1], "identity")
add(27, "hlookup", [[4, 7], T.T, 2, r], T[inside, 2], "identity")
add(31, "match", [2.0005, V, {"tol": 1e-3}], np.flatnonzero(np.isclose(V, 2.0005, rtol=0, atol=1e-3)), "identity")
names = np.array(["a", "b", "c", "a"])
add(31, "match", ["a", names], np.flatnonzero(names == "a"), "identity")
add(29, "lookup", ["c", names, [1, 2, 3, 4]], [3], "identity")

octave_version = subprocess.run(
    ["octave", "--version"], check=True, capture_output=True, text=True
).stdout.split("\n")[0].split()[-1]
fixture = {
    "meta": {"issue": 1612, "numpy": np.__version__, "octave": octave_version},
    "cases": cases,
}
path = Path(__file__).with_name("indexing-1612-ref.json")
path.write_text(json.dumps(fixture, allow_nan=False) + "\n")
print(len(cases), "cases", sorted({c["row"] for c in cases}))
