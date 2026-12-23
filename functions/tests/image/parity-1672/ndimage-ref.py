#!/usr/bin/env python3
"""Pinned SciPy oracle values for the scipy.ndimage rows of issues #1672 and #1673.

Run (SciPy 1.18.1, NumPy 2.5.5):
    python3 functions/tests/image/parity-1672/ndimage-ref.py

Every case is `{fn, args, expected}`: the MathTS call and the SciPy result.
"""
import json
from pathlib import Path

import numpy as np
import scipy
from scipy import ndimage as ndi

rng = np.random.default_rng(1672)
A = np.round(rng.uniform(-5, 5, (6, 7)), 3)
V = np.round(rng.uniform(0, 9, 11), 3)
C = np.round(rng.uniform(0, 1, (3, 4, 5)), 3)
MODES = ["reflect", "constant", "nearest", "mirror", "wrap"]
cases = []


def plain(x):
    if isinstance(x, (list, tuple)):
        return [plain(v) for v in x]
    if isinstance(x, dict):
        return {k: plain(v) for k, v in x.items()}
    return np.asarray(x).tolist() if isinstance(x, (np.ndarray, np.generic)) else x


def case(row, fn, args, expected):
    cases.append({"row": row, "fn": fn, "args": plain(args), "expected": plain(expected)})


W3, W4 = [1.0, 2.0, -0.5], [0.5, 1.0, -2.0, 3.0]
for mode in MODES:
    for axis in (0, 1):
        for origin, w in ((0, W3), (1, W3), (-1, W4)):
            o = {"axis": axis, "mode": mode, "cval": 1.5, "origin": origin}
            kw = dict(axis=axis, mode=mode, cval=1.5, origin=origin)
            case("1672-23", "correlate1d", [A, w, o], ndi.correlate1d(A, w, **kw))
            case("1672-21", "convolve1d", [A, w, o], ndi.convolve1d(A, w, **kw))
    for size in (3, 4):
        o = {"axis": 0, "mode": mode, "cval": 2.0, "origin": -1}
        kw = dict(axis=0, mode=mode, cval=2.0, origin=-1)
        case("1673-77", "uniformFilter1d", [A, size, o], ndi.uniform_filter1d(A, size, **kw))
        case("1673-31", "minimumFilter1d", [A, size, o], ndi.minimum_filter1d(A, size, **kw))
        case("1673-26", "maximumFilter1d", [A, size, o], ndi.maximum_filter1d(A, size, **kw))
    o, kw = {"mode": mode, "cval": 0.5}, dict(mode=mode, cval=0.5)
    case("1673-16", "ndLaplace", [A, o], ndi.laplace(A, **kw))
    case("1673-16", "ndLaplace", [C, o], ndi.laplace(C, **kw))
    case("1672-40", "gaussianLaplace", [A, 1.2, o], ndi.gaussian_laplace(A, 1.2, **kw))
    case("1672-39", "gaussianGradientMagnitude", [A, [0.8, 1.5], o],
         ndi.gaussian_gradient_magnitude(A, [0.8, 1.5], **kw))
    for axis in (0, 1, -1):
        case("1673-45", "prewitt", [A, {**o, "axis": axis}], ndi.prewitt(A, axis=axis, **kw))
    for size, origin in ((3, 0), ([2, 3], [0, -1])):
        o2 = {**o, "size": size, "origin": origin}
        k2 = dict(kw, size=size, origin=origin)
        for r in (0, 2, -1):
            case("1673-51", "rankFilter", [A, r, o2], ndi.rank_filter(A, r, **k2))
        for p in (0, 20, 50, 77.5, -30, 100):
            case("1673-41", "percentileFilter", [A, p, o2], ndi.percentile_filter(A, p, **k2))
        case("1673-80", "whiteTophat", [A, o2], ndi.white_tophat(A, **k2))
        case("1672-3", "blackTophat", [A, o2], ndi.black_tophat(A, **k2))
FP = [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
ST = [[0.5, 1, 0.5], [1, 2, 1], [0.5, 1, 0.5]]
case("1673-51", "rankFilter", [A, 1, {"footprint": FP}], ndi.rank_filter(A, 1, footprint=np.array(FP)))
case("1673-41", "percentileFilter", [A, 40, {"footprint": FP}],
     ndi.percentile_filter(A, 40, footprint=np.array(FP)))
for name, f, row in (("whiteTophat", ndi.white_tophat, "1673-80"), ("blackTophat", ndi.black_tophat, "1672-3")):
    case(row, name, [A, {"footprint": FP}], f(A, footprint=np.array(FP)))
    case(row, name, [A, {"structure": ST}], f(A, structure=np.array(ST)))
    case(row, name, [A, {"footprint": FP, "structure": ST, "mode": "mirror"}],
         f(A, footprint=np.array(FP), structure=np.array(ST), mode="mirror"))
    case(row, name, [V, {"size": 4}], f(V, size=4))
case("1672-40", "gaussianLaplace", [C, 0.9, {}], ndi.gaussian_laplace(C, 0.9))
case("1672-40", "gaussianLaplace", [A, 1, {"radius": 2}], ndi.gaussian_laplace(A, 1, radius=2))
case("1672-39", "gaussianGradientMagnitude", [C, 1, {"truncate": 2}],
     ndi.gaussian_gradient_magnitude(C, 1, truncate=2))
case("1672-39", "gaussianGradientMagnitude", [C, 1, {"axes": [0, 2]}],
     ndi.gaussian_gradient_magnitude(C, 1, axes=(0, 2)))
case("1673-16", "ndLaplace", [C, {"axes": [1]}], ndi.laplace(C, axes=(1,)))

# Labelled reductions
L = np.array([[1, 1, 0, 2, 2, 2, 0], [1, 0, 0, 2, 3, 3, 3], [4, 4, 4, 0, 3, 0, 5],
              [4, 0, 5, 5, 5, 5, 5], [0, 0, 1, 1, 0, 0, 2], [3, 3, 0, 0, 1, 4, 4]])
IDX = [1, 2, 3, 4, 5]
for name, f, row in (
    ("labeledSum", ndi.sum, "1673-73"), ("labeledMean", ndi.mean, "1673-28"),
    ("labeledMedian", ndi.median, "1673-29"), ("labeledVariance", ndi.variance, "1673-78"),
    ("labeledStandardDeviation", ndi.standard_deviation, "1673-70"),
    ("labeledMinimum", ndi.minimum, "1673-30"), ("labeledMaximum", ndi.maximum, "1673-25"),
    ("labeledMinimumPosition", ndi.minimum_position, "1673-32"),
    ("labeledMaximumPosition", ndi.maximum_position, "1673-27"),
):
    case(row, name, [A], f(A))
    case(row, name, [A, L], f(A, L))
    case(row, name, [A, L, 3], f(A, L, 3))
    case(row, name, [A, L, IDX], f(A, L, IDX))
    case(row, name, [C, (C > 0.5).astype(int), 1], f(C, (C > 0.5).astype(int), 1))


def ext(t):
    return {"min": t[0], "max": t[1], "minPosition": list(t[2]), "maxPosition": list(t[3])}


case("1672-30", "labeledExtrema", [A], ext(ndi.extrema(A)))
case("1672-30", "labeledExtrema", [A, L, 2], ext(ndi.extrema(A, L, 2)))
e = ndi.extrema(A, L, IDX)
case("1672-30", "labeledExtrema", [A, L, IDX],
     [ext((e[0][k], e[1][k], e[2][k], e[3][k])) for k in range(5)])
case("1672-49", "labeledHistogram", [A, -4, 4, 6], ndi.histogram(A, -4, 4, 6))
case("1672-49", "labeledHistogram", [A, -5, 5, 4, L, 3], ndi.histogram(A, -5, 5, 4, L, 3))
case("1672-49", "labeledHistogram", [A, -5, 5, 4, L, IDX], list(ndi.histogram(A, -5, 5, 4, L, IDX)))

for n in (1, 2, 3, 4):
    case("1673-14", "iterateStructure", [FP, n], ndi.iterate_structure(np.array(FP), n).astype(int))
s, o = ndi.iterate_structure(np.array([[1, 1], [0, 1]]), 3, origin=[0, -1])
case("1673-14", "iterateStructure", [[[1, 1], [0, 1]], 3, [0, -1]],
     {"structure": s.astype(int), "origin": o})

# Rows with callbacks: the test supplies the same callback in TypeScript.
cb = {"A": A, "V": V, "C": C, "footprint": FP}
cb["genericFilter"] = {m: ndi.generic_filter(A, lambda w: w[0] + 2 * w[-1] - w.max(), size=(3, 2), mode=m, cval=1.0, origin=(1, 0)) for m in MODES}
cb["genericFilterFootprint"] = ndi.generic_filter(A, lambda w: w[0] - w[2] * w[4], footprint=np.array(FP))


def line(inp, out):
    out[...] = inp[:-3] + 2 * inp[2:-1] - inp[3:]


cb["genericFilter1d"] = {m: ndi.generic_filter1d(A, line, 4, axis=0, mode=m, cval=1.0, origin=1) for m in MODES}


def d2(inp, axis, output, mode, cval, a, b):
    return ndi.correlate1d(inp, [a, b, a], axis, output, mode, cval, 0)


cb["genericLaplace"] = ndi.generic_laplace(A, d2, extra_arguments=(1.0, -2.5), mode="wrap")
cb["genericGradientMagnitude"] = ndi.generic_gradient_magnitude(C, ndi.sobel, mode="nearest")
cb["vectorizedFilter"] = {m: ndi.vectorized_filter(A, np.max, size=(3, 3), mode=m, **({"cval": 0.5} if m == "constant" else {})) for m in MODES + ["valid"]}
cb["vectorizedFilterMean"] = ndi.vectorized_filter(A, np.mean, footprint=np.array(FP), origin=(0, 1))

out = {
    "_meta": {"scipy": scipy.__version__, "numpy": np.__version__, "generator": Path(__file__).name},
    "cases": cases,
    "callbacks": plain(cb),
}
Path(__file__).with_name("ndimage-ref.json").write_text(json.dumps(out) + "\n")
print(len(cases), "cases")
