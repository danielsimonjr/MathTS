#!/usr/bin/env python3
"""
Differential oracle fixture generator for GitHub issue #1609 (FN-ARR-3): reductions along axes.

Writes `reductions-axis-1609-ref.json`. NumPy computes every expected value, except the integer
`'native'`/`'double'` outtypes of MATLAB `sum` and the MATLAB `all`/`any`, which GNU Octave
computes. Octave 8.4 has no `'omitnan'`, `'all'` or `vecdim`; for those the MATLAB documentation
defines the result as the NumPy reduction that the case names.

Run from the repo root:
    python3 functions/tests/typed/axis-reductions/reductions-axis-1609-ref.py
"""
from __future__ import annotations

import json
import subprocess
import warnings
from pathlib import Path

import numpy as np

warnings.simplefilter("ignore")
NAN = np.nan
INF = np.inf

JS_NAMES = {"include_initial": "includeInitial"}


def enc(v):
    """JSON value; NaN and the infinities become {"$": name}, int64 a {"$": "bigint"} pair."""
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
    cases.append(
        {"row": row, "fn": fn, "args": enc(args), "expected": enc(expected), "oracle": oracle}
    )


def options(kwargs: dict) -> dict:
    out = {}
    for key, value in kwargs.items():
        if key == "dtype":
            value = np.dtype(value).name
        out[JS_NAMES.get(key, key)] = enc(value)
    return out


def reduce_case(row: int, js: str, np_fn, a, js_extra: dict | None = None, **kwargs) -> None:
    """The same call on both sides: the NumPy keywords become the MathTS options."""
    data = np.asarray(a, dtype=float)
    value = np_fn(data, **kwargs)
    if js_extra:
        kwargs = {k: v for k, v in kwargs.items() if k not in js_extra.get("drop", ())}
        kwargs.update(js_extra.get("set", {}))
    opts = options(kwargs)
    # int64 results are bigints in MathTS; the test converts them.
    add(row, js, [data, opts] if opts else [data], value)


M = [[3.0, -1.0, 4.5], [1.0, 5.25, -9.0]]
N = [[NAN, 2.0, 7.0], [1.5, NAN, -3.0]]
R = np.random.default_rng(1609)
C = np.round(R.normal(size=(2, 3, 4)) * 10, 3)
CN = C.copy()
CN[0, 1, 2] = CN[1, 0, 0] = CN[1, 2, 3] = NAN
ALLNAN = [[NAN, 1.0], [NAN, 2.0]]
MASK = [[True, False, True], [True, True, False]]
CMASK = (R.random((2, 3, 4)) > 0.4).tolist()

AXES = [
    {},
    {"axis": None},
    {"axis": 0},
    {"axis": -1},
    {"axis": 1, "keepdims": True},
    {"axis": None, "keepdims": True},
]
AXES3 = [{"axis": 2}, {"axis": (0, 2)}, {"axis": (0, -1), "keepdims": True}, {"axis": (0, 1, 2)}]


def everywhere(row: int, js: str, np_fn, extra: dict | None = None, data=M, data3=C, **kw) -> None:
    for axes in AXES:
        reduce_case(row, js, np_fn, data, extra, **axes, **kw)
    for axes in AXES3:
        reduce_case(row, js, np_fn, data3, extra, **axes, **kw)


# 6 max, 9 min, 25 amax, 26 amin
for row, js, f in [(6, "max", np.max), (9, "min", np.min), (25, "amax", np.amax), (26, "amin", np.amin)]:
    everywhere(row, js, f)
    reduce_case(row, js, f, N, axis=1)
    reduce_case(row, js, f, [[INF, 1.0], [-INF, 2.0]], axis=0)
    reduce_case(row, js, f, M, axis=0, initial=2.5)
    reduce_case(row, js, f, M, axis=1, where=MASK, initial=0.0)
    reduce_case(row, js, f, np.zeros(0), axis=0, initial=-7.0)
    reduce_case(row, js, f, C, axis=(1, 2), where=CMASK, initial=1.0, keepdims=True)

# 7 mean, 8 median
everywhere(7, "mean", np.mean)
reduce_case(7, "mean", np.mean, M, axis=0, where=MASK)
reduce_case(7, "mean", np.mean, C, axis=(0, 2), where=CMASK, keepdims=True)
reduce_case(7, "mean", np.mean, [[0.1, 0.2], [0.3, 0.7]], axis=1, dtype="float32")
reduce_case(7, "mean", np.mean, N, axis=1)
reduce_case(7, "mean", np.mean, np.zeros(0), axis=0)
everywhere(8, "median", np.median)
reduce_case(8, "median", np.median, N, axis=0)

# 11 prod, 13 sum
for row, js, f in [(11, "prod", np.prod), (13, "sum", np.sum)]:
    everywhere(row, js, f)
    reduce_case(row, js, f, M, axis=0, where=MASK)
    reduce_case(row, js, f, M, axis=1, initial=2.0, keepdims=True)
    reduce_case(row, js, f, C, axis=(0, 1), where=CMASK, initial=0.5)
    reduce_case(row, js, f, np.zeros(0), axis=0)
    reduce_case(row, js, f, np.zeros((3, 0)), axis=1, keepdims=True)
    reduce_case(row, js, f, N, axis=0)
    reduce_case(row, js, f, [[0.1, 0.2, 0.3], [1.7, 2.9, 3.3]], axis=1, dtype="float32")
    reduce_case(row, js, f, [[100.0, 100.0, 7.0], [2.0, 90.0, 77.0]], axis=1, dtype="int8")
    reduce_case(row, js, f, [[200.0, 100.0, 7.0], [2.0, 90.0, 77.0]], axis=0, dtype="uint8")
    reduce_case(row, js, f, [[2.0**31, 2.0**31 - 1], [3.9, -2.9]], axis=1, dtype="int64")

# 12 std, 14 variance: the MathTS default is ddof 1
for row, js, f in [(12, "std", np.std), (14, "variance", np.var)]:
    everywhere(row, js, f, ddof=0)
    everywhere(row, js, f, {"drop": ("ddof",)}, ddof=1)
    reduce_case(row, js, f, C, axis=(0, 1), ddof=2)
    reduce_case(row, js, f, C, axis=2, ddof=1, where=CMASK, keepdims=True)
    reduce_case(row, js, f, M, axis=1, ddof=0, where=MASK)
    reduce_case(row, js, f, N, axis=1, ddof=0)
    m = np.mean(np.array(M), axis=1, keepdims=True)
    reduce_case(row, js, f, [[1.0, 2.0]], axis=0, ddof=0)

# 24 ptp
for axes in AXES[1:]:
    reduce_case(24, "ptp", np.ptp, M, **axes)
for axes in AXES3:
    reduce_case(24, "ptp", np.ptp, C, **axes)
reduce_case(24, "ptp", np.ptp, N, axis=1)
reduce_case(24, "ptp", np.ptp, M[0])

# 17-23, 35: NaN-aware reductions
for row, js, f in [(17, "nanmax", np.nanmax), (20, "nanmin", np.nanmin)]:
    everywhere(row, js, f, data=N, data3=CN)
    reduce_case(row, js, f, ALLNAN, axis=0)
    reduce_case(row, js, f, N, axis=1, initial=2.25)
    reduce_case(row, js, f, CN, axis=1, where=CMASK, initial=0.0)
for row, js, f in [(22, "nansum", np.nansum), (35, "nanprod", np.nanprod)]:
    everywhere(row, js, f, data=N, data3=CN)
    reduce_case(row, js, f, ALLNAN, axis=0)
    reduce_case(row, js, f, np.zeros(0), axis=0)
    reduce_case(row, js, f, N, axis=1, initial=3.0, where=MASK)
    reduce_case(row, js, f, N, axis=1, dtype="float32")
for row, js, f in [(18, "nanmean", np.nanmean), (19, "nanmedian", np.nanmedian)]:
    everywhere(row, js, f, data=N, data3=CN)
    reduce_case(row, js, f, ALLNAN, axis=0)
reduce_case(18, "nanmean", np.nanmean, CN, axis=(0, 1), where=CMASK)
for row, js, f in [(21, "nanstd", np.nanstd), (23, "nanvariance", np.nanvar)]:
    everywhere(row, js, f, data=N, data3=CN, ddof=0)
    everywhere(row, js, f, {"drop": ("ddof",)}, data=N, data3=CN, ddof=1)
    reduce_case(row, js, f, ALLNAN, axis=0, ddof=0)
    reduce_case(row, js, f, CN, axis=2, ddof=1, where=CMASK, keepdims=True)

# 3 argmax, 4 argmin, 30 nanargmax, 31 nanargmin
TIES = [[1.0, 7.0, 7.0], [1.0, 0.0, 0.0]]
for row, js, f, nan_free in [
    (3, "argmax", np.argmax, False),
    (4, "argmin", np.argmin, False),
    (30, "nanargmax", np.nanargmax, True),
    (31, "nanargmin", np.nanargmin, True),
]:
    for axes in AXES:
        reduce_case(row, js, f, TIES, **axes)
        reduce_case(row, js, f, N, **axes)
    for axis in (0, 1, 2, -3):
        reduce_case(row, js, f, CN, axis=axis, keepdims=True)
    reduce_case(row, js, f, [INF, -INF, INF, -INF])
    if not nan_free:
        add(row, js, [[False, True, True]], f([False, True, True]))

# 27 countNonzero
for axes in AXES:
    reduce_case(27, "countNonzero", np.count_nonzero, [[0.0, NAN, -0.0], [INF, 0.0, 3.0]], **axes)
for axes in AXES3:
    reduce_case(27, "countNonzero", np.count_nonzero, np.trunc(C / 6), **axes)
reduce_case(27, "countNonzero", np.count_nonzero, np.zeros(0), axis=0)
add(27, "countNonzero", [MASK, 1], np.count_nonzero(MASK, axis=1))

# 5 cumsum, 16 cumprod: MathTS defaults to axis 0, NumPy to the flat array
for row, js, f in [(5, "cumsum", np.cumsum), (16, "cumprod", np.cumprod)]:
    for axis in (None, 0, 1, -1):
        reduce_case(row, js, f, M, axis=axis)
        reduce_case(row, js, f, N, axis=axis)
    for axis in (0, 1, 2):
        reduce_case(row, js, f, C, axis=axis)
        # `cumsum(C, axis)` by position keeps the mathjs layout for more than two dimensions.
        if js == "cumprod":
            add(row, js, [C, axis], f(C, axis=axis))
    for axis in range(4):
        reduce_case(row, js, f, C.reshape(2, 3, 2, 2), axis=axis)
    add(row, js, [M, 0], f(M, axis=0))
    add(row, js, [M, 1], f(M, axis=1))
    reduce_case(row, js, f, [[0.1, 0.2, 0.7], [1.1, 2.3, 1.9]], axis=1, dtype="float32")
    reduce_case(row, js, f, [100.0, 100.0, 3.0, 2.0], axis=0, dtype="int8")
    reduce_case(row, js, f, [2.0**32, 2.0**31, 5.0], axis=0, dtype="int64")

# 28 cumulativeProd, 29 cumulativeSum
for row, js, f in [(28, "cumulativeProd", np.cumulative_prod), (29, "cumulativeSum", np.cumulative_sum)]:
    reduce_case(row, js, f, M[0])
    reduce_case(row, js, f, M[0], include_initial=True)
    reduce_case(row, js, f, [], include_initial=True)
    for axis in (0, 1, -1):
        reduce_case(row, js, f, M, axis=axis)
        reduce_case(row, js, f, C, axis=axis, include_initial=True)
    reduce_case(row, js, f, M, axis=1, include_initial=True, dtype="float32")

# 32 nancumprod, 33 nancumsum
for row, js, f in [(32, "nancumprod", np.nancumprod), (33, "nancumsum", np.nancumsum)]:
    reduce_case(row, js, f, N)
    for axis in (None, 0, 1):
        reduce_case(row, js, f, N, axis=axis)
    for axis in (0, 1, 2):
        reduce_case(row, js, f, CN, axis=axis)
    reduce_case(row, js, f, ALLNAN, axis=0)
    reduce_case(row, js, f, N, axis=1, dtype="float32")

# 10 percentile, 34 nanpercentile, 36 nanquantile
METHODS = [
    "inverted_cdf", "averaged_inverted_cdf", "closest_observation",
    "interpolated_inverted_cdf", "hazen", "weibull", "linear", "median_unbiased",
    "normal_unbiased", "lower", "higher", "midpoint", "nearest",
]


def percentile_case(row, js, f, a, q, **kwargs):
    value = f(np.asarray(a, dtype=float), q, **kwargs)
    add(row, js, [a, q, options(kwargs)], value)


for row, js, f, data, data3, unit in [
    (10, "percentile", np.percentile, M, C, 100),
    (34, "nanpercentile", np.nanpercentile, N, CN, 100),
    (36, "nanquantile", np.nanquantile, N, CN, 1),
]:
    qs = [0.0, 0.125 * unit, 0.5 * unit, 0.77 * unit, 1.0 * unit]
    for axes in AXES:
        percentile_case(row, js, f, data, 0.375 * unit, **axes)
        percentile_case(row, js, f, data, qs, **axes)
    for axes in AXES3:
        percentile_case(row, js, f, data3, qs, **axes)
    percentile_case(row, js, f, data3, [[0.25 * unit, 0.5 * unit], [0.75 * unit, unit]], axis=1)
    for method in METHODS:
        percentile_case(row, js, f, data3, qs, axis=2, method=method)
        percentile_case(row, js, f, data3, qs, method=method)
    # NumPy 2.5.5 `nanpercentile` raises IndexError for 1-D weights, so NumPy gets the full shape.
    w = [2.0, 0.0, 1.0]
    value = f(np.array(M), qs, axis=1, method="inverted_cdf", weights=np.array([w, w]))
    add(row, js, [M, qs, {"axis": 1, "method": "inverted_cdf", "weights": w}], value)
    percentile_case(
        row, js, f, data, qs, axis=0, method="inverted_cdf", keepdims=True,
        weights=[[1.0, 2.0, 3.0], [4.0, 1.0, 0.5]],
    )
    percentile_case(row, js, f, ALLNAN, qs, axis=0)

# 15 weightedMean (numpy.average)
W = [[1.0, 2.0, 0.5], [0.0, 3.0, 1.5]]
W3 = np.round(R.random((2, 3, 4)) + 0.1, 3)


def average_case(a, w, **kwargs):
    add(15, "weightedMean", [a, w, options(kwargs)], np.average(np.asarray(a), weights=w, **kwargs))


for axes in AXES:
    average_case(M, W, **axes)
    average_case(M, W, returned=True, **axes)
    average_case(M, None, returned=True, **axes)
for axes in AXES3:
    average_case(C, W3, returned=True, **axes)
average_case(M, [1.0, 2.0, 4.0], axis=1)
average_case(C, [1.0, 2.0, 4.0], axis=1, returned=True)
average_case(C, [[1.0, 2.0, 4.0], [0.5, 0.25, 3.0]], axis=(0, 1), keepdims=True, returned=True)


# 1 all, 2 any, 13 sum: MATLAB conventions through Octave
def octave(expr: str):
    out = subprocess.run(
        ["octave", "--no-gui", "--quiet", "--eval", f"disp(jsonencode({expr}))"],
        check=True, capture_output=True, text=True,
    )
    return json.loads(out.stdout)


BOOL = [[1, 0, 3], [1, 2, 0]]
for row, js in ((1, "all"), (2, "any")):
    for dim in (1, 2):
        add(row, js, [BOOL, dim - 1], np.ravel(octave(f"{js}([1 0 3; 1 2 0], {dim})")), "octave")
        add(row, js, [BOOL, {"axis": dim - 1, "keepdims": True}],
            getattr(np, js)(BOOL, axis=dim - 1, keepdims=True))
    add(row, js, [[]], octave(f"{js}([])"), "octave")
    add(row, js, [[enc(NAN), 1]], octave(f"{js}([NaN 1])"), "octave")
    add(row, js, [BOOL, None], getattr(np, js)(BOOL))

native = []
for cls, values in [
    ("int8", [100, 100, -50]), ("uint8", [200, 100, 5]), ("int16", [30000, 30000, -1]),
    ("uint16", [65000, 1000]), ("int32", [2**31 - 1, 5]), ("uint32", [2**32 - 1, 5]),
]:
    for out in ("native", "double"):
        value = octave(f"double(sum({cls}([{' '.join(map(str, values))}]), '{out}'))")
        native.append({"cls": cls, "values": values, "outtype": out, "expected": value})
for out in ("native", "double"):
    value = octave(f"double(sum(single([0.1 0.2 0.7]), '{out}'))")
    native.append({"cls": "single", "values": [0.1, 0.2, 0.7], "outtype": out, "expected": value})

add(13, "sum", [M, "all"], np.sum(M))
add(13, "sum", [N, "omitnan"], np.nansum(N, axis=None))
add(13, "sum", [N, 0, "omitnan"], np.nansum(N, axis=0))
add(13, "sum", [N, 1, "includenan"], np.sum(N, axis=1))
add(13, "sum", [N, "all", "omitnan"], np.nansum(N))
add(13, "sum", [C, {"vecdim": [0, 2]}], np.sum(C, axis=(0, 2)))
add(13, "sum", [CN, {"vecdim": [1, 2], "nanFlag": "omitnan"}], np.nansum(CN, axis=(1, 2)))

octave_version = subprocess.run(
    ["octave", "--version"], check=True, capture_output=True, text=True
).stdout.split("\n")[0].split()[-1]
fixture = {
    "meta": {"issue": 1609, "numpy": np.__version__, "octave": octave_version},
    "cases": cases,
    "native": native,
}
path = Path(__file__).with_name("reductions-axis-1609-ref.json")
path.write_text(json.dumps(fixture, allow_nan=False) + "\n")
print(len(cases), "cases", sorted({c["row"] for c in cases}))
