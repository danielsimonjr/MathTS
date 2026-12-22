"""Generate NumPy 2.5.5 reference values for functions/tests/typed/array-creation-1604.test.ts.

Run: python3 functions/tests/fixtures/array-creation-1604-numpy-ref.py
Writes array-creation-1604-numpy-ref.json next to this script.
"""
import json
import math
import os

import numpy as np
import scipy

out = {"numpy": np.__version__, "scipy": scipy.__version__}


def sanitize_num(x):
    """Encode NaN as 'NaN' for JSON round-tripping."""
    val = float(x)
    if math.isnan(val):
        return "NaN"
    return val


# 1. linspace
linspace_cases = []
for start, stop, num, endpoint, retstep in [
    (0, 1, 5, True, False),
    (0, 1, 5, False, False),
    (0, 1, 5, True, True),
    (0, 1, 5, False, True),
    (0, 10, 0, True, True),
    (0, 10, 0, False, True),
    (0, 10, 1, True, True),
    (0, 10, 1, False, True),
    (0, 10, 2, True, True),
    (0, 10, 2, False, True),
    (10, 0, 5, True, False),
    (-3.5, 4.25, 7, True, False),
    (5, 5, 4, True, True),
    (1e10, 1e10 + 1, 5, True, False),
    (0, 1, 50, True, False),
]:
    if retstep:
        arr, step = np.linspace(start, stop, num, endpoint=endpoint, retstep=True)
        linspace_cases.append(
            {
                "start": start,
                "stop": stop,
                "num": num,
                "endpoint": endpoint,
                "retstep": True,
                "samples": arr.tolist(),
                "step": sanitize_num(step),
            }
        )
    else:
        arr = np.linspace(start, stop, num, endpoint=endpoint)
        linspace_cases.append(
            {
                "start": start,
                "stop": stop,
                "num": num,
                "endpoint": endpoint,
                "retstep": False,
                "samples": arr.tolist(),
            }
        )
out["linspace"] = linspace_cases

# 2. logspace
logspace_cases = []
for start, stop, num, endpoint, base in [
    (0, 2, 3, True, 10),
    (0, 3, 4, True, 2),
    (0, 2, 4, False, 10),
    (2, 0, 5, True, 10),
    (-2, 2, 5, True, 10),
    (0, 1, 4, True, math.e),
    (1, 3, 0, True, 10),
    (1, 3, 1, True, 10),
    (1, 3, 2, True, 10),
]:
    arr = np.logspace(start, stop, num, endpoint=endpoint, base=base)
    logspace_cases.append(
        {
            "start": start,
            "stop": stop,
            "num": num,
            "endpoint": endpoint,
            "base": base,
            "expected": arr.tolist(),
        }
    )
out["logspace"] = logspace_cases

# 3. geomspace
geomspace_cases = []
for start, stop, num, endpoint in [
    (1, 1000, 4, True),
    (1, 1000, 4, False),
    (1000, 1, 4, True),
    (-1000, -1, 4, True),
    (-1, -1000, 4, True),
    (-1, -16, 4, False),
    (0.001, 1000, 7, True),
    (1, 256, 9, True),
    (2, 8, 0, True),
    (2, 8, 1, True),
    (2, 8, 2, True),
]:
    arr = np.geomspace(start, stop, num, endpoint=endpoint)
    geomspace_cases.append(
        {
            "start": start,
            "stop": stop,
            "num": num,
            "endpoint": endpoint,
            "expected": arr.tolist(),
        }
    )
out["geomspace"] = geomspace_cases

# 4. arange
arange_cases = []
for args in [
    [5],
    [0],
    [-3],
    [1, 5],
    [5, 1],
    [0, 10, 2],
    [10, 0, -2],
    [5, 1, 1],
    [0, 1, 0.25],
    [0, 1, 0.3],
    [1, 0, -0.3],
    [-2.0, 2.0, 0.7],
    [0.5, 2.5, 0.5],
]:
    arr = np.arange(*args)
    arange_cases.append({"args": args, "expected": arr.tolist()})
out["arange"] = arange_cases

# 5. logpts (Mathcad: positive geomspace with endpoint=True)
logpts_cases = []
for start, stop, n in [(1, 1000, 4), (0.1, 10, 5), (100, 1, 3), (3, 9, 1), (3, 9, 0)]:
    arr = np.geomspace(start, stop, n, endpoint=True)
    logpts_cases.append({"start": start, "stop": stop, "n": n, "expected": arr.tolist()})
out["logpts"] = logpts_cases


# 6. freqspace (MATLAB R2026b exact formulas)
def matlab_freqspace_axis_2d(size):
    half = size // 2
    return [(2.0 * (k - half)) / size for k in range(size)]


freqspace_1d = []
for n in [1, 2, 3, 4, 5, 6, 8]:
    half_len = n // 2 + 1
    freqspace_1d.append(
        {
            "n": n,
            "half": [1.0 if 2 * k == n else (2.0 * k) / n for k in range(half_len)],
            "whole": [(2.0 * k) / n for k in range(n)],
        }
    )

freqspace_2d = []
for m, n in [(4, 4), (5, 5), (4, 5), (3, 6)]:
    f1 = matlab_freqspace_axis_2d(n)
    f2 = matlab_freqspace_axis_2d(m)
    F1, F2 = np.meshgrid(f1, f2, indexing="xy")
    freqspace_2d.append(
        {
            "dims": [m, n],
            "f1": f1,
            "f2": f2,
            "gridF1": F1.tolist(),
            "gridF2": F2.tolist(),
        }
    )
out["freqspace"] = {"oneD": freqspace_1d, "twoD": freqspace_2d}

# 7. meshgrid & ndgrid
meshgrid_cases = []
for arrays, indexing, sparse in [
    ([[1, 2, 3]], "xy", False),
    ([[1, 2, 3], [4, 5]], "xy", False),
    ([[1, 2, 3], [4, 5]], "ij", False),
    ([[1, 2, 3], [4, 5]], "xy", True),
    ([[1, 2, 3], [4, 5]], "ij", True),
    ([[1, 2], [3, 4, 5], [6, 7]], "xy", False),
    ([[1, 2], [3, 4, 5], [6, 7]], "ij", False),
    ([[1, 2], [3, 4, 5], [6, 7]], "xy", True),
    ([[], [1, 2]], "xy", False),
    ([[1, 2], []], "xy", False),
    ([[], [1, 2]], "xy", True),
]:
    grids = np.meshgrid(*arrays, indexing=indexing, sparse=sparse)
    meshgrid_cases.append(
        {
            "arrays": arrays,
            "indexing": indexing,
            "sparse": sparse,
            "expected": [g.tolist() for g in grids],
        }
    )
out["meshgrid"] = meshgrid_cases

# 8. indices
indices_cases = []
for dims, sparse in [
    ([3], False),
    ([2, 3], False),
    ([2, 3], True),
    ([2, 2, 3], False),
    ([2, 3, 2], True),
    ([], False),
    ([2, 0], False),
    ([2, 0], True),
]:
    res = np.indices(tuple(dims), sparse=sparse)
    expected = [a.tolist() for a in res] if sparse else res.tolist()
    indices_cases.append({"dims": dims, "sparse": sparse, "expected": expected})
out["indices"] = indices_cases

# 9. fromfunction
out["fromfunction"] = {
    "oneD": np.fromfunction(lambda i: i * 3 + 1, (5,)).tolist(),
    "twoD": np.fromfunction(lambda i, j: i + 10 * j, (2, 3)).tolist(),
    "threeD": np.fromfunction(lambda i, j, k: 100 * i + 10 * j + k, (2, 2, 3)).tolist(),
}

# 10. eye & tri
eye_cases = []
for args in [(0,), (1,), (3,), (2, 3), (3, 2), (3, 3, 1), (3, 3, -1), (2, 4, 2), (4, 2, -2), (3, 3, 5)]:
    eye_cases.append({"args": list(args), "expected": np.eye(*args).tolist()})
out["eye"] = eye_cases

tri_cases = []
for args in [(0,), (3,), (3, 4, 0), (3, 4, 1), (3, 4, -1), (4, 3, -2), (2, 3, 5)]:
    tri_cases.append({"args": list(args), "expected": np.tri(*args).tolist()})
out["tri"] = tri_cases

# 11. diagflat & diagMatrix (numpy.diag)
diagflat_cases = []
for v, k in [
    ([1, 2, 3], 0),
    ([1, 2], 1),
    ([1, 2], -1),
    ([[1, 2], [3, 4]], 0),
    ([[1, 2], [3, 4]], 1),
    ([[1, 2], [3, 4]], -2),
    ([], 0),
    ([], 2),
]:
    diagflat_cases.append({"v": v, "k": k, "expected": np.diagflat(v, k).tolist()})
out["diagflat"] = diagflat_cases

diag_cases = []
for v, k in [
    ([1, 2, 3], 0),
    ([1, 2], 1),
    ([1, 2], -1),
    ([1, 2], 2),
    ([[1, 2, 3], [4, 5, 6]], 0),
    ([[1, 2, 3], [4, 5, 6]], 1),
    ([[1, 2, 3], [4, 5, 6]], 2),
    ([[1, 2, 3], [4, 5, 6]], -1),
    ([[1, 2, 3], [4, 5, 6]], 5),
    ([[1, 2, 3], [4, 5, 6]], -5),
]:
    diag_cases.append({"v": v, "k": k, "expected": np.diag(v, k).tolist()})
out["diagMatrix"] = diag_cases

# 12. block
A = np.array([[1, 2], [3, 4]])
B = np.array([[5], [6]])
C = np.array([[7, 8, 9]])
D = np.array([[10, 11], [12, 13]])
out["block"] = {
    "oneD": np.block([1, 2, 3]).tolist(),
    "twoD": np.block([[1, 2], [3, 4]]).tolist(),
    "horiz": np.block([A, D]).tolist(),
    "horizRect": np.block([A, B]).tolist(),
    "vert": np.block([[A], [D]]).tolist(),
    "grid2x2": np.block([[A, D], [D, A]]).tolist(),
    "mixedGrid": np.block([[A, B], [C]]).tolist(),
    "rowPieces": np.block([[np.array([1, 2]), np.array([3])], [np.array([4, 5, 6])]]).tolist(),
}

# 13. repmat & repelem reference values
out["repmat"] = {
    "scalarSquare": np.tile(np.array([[5]]), (3, 3)).tolist(),
    "scalarRect": np.tile(np.array([[5]]), (2, 3)).tolist(),
    "vec2d": np.tile(np.array([[1, 2, 3]]), (2, 3)).tolist(),
    "mat2d": np.tile(np.array([[1, 2], [3, 4]]), (2, 3)).tolist(),
    "matSingleN": np.tile(np.array([[1, 2], [3, 4]]), (2, 2)).tolist(),
    "mat3d": np.tile(np.array([[[1], [2]], [[3], [4]]]), (2, 1, 3)).tolist(),
}

out["repelem"] = {
    "vecUniform": np.repeat([1, 2, 3], 2).tolist(),
    "vecPerElem": np.repeat([1, 2, 3], [3, 2, 1]).tolist(),
    "vecWithZero": np.repeat([1, 2, 3], [2, 0, 3]).tolist(),
    "matUniform": np.repeat(np.repeat([[1, 2], [3, 4]], 2, axis=0), 3, axis=1).tolist(),
    "matPerAxis": np.repeat(np.repeat([[1, 2], [3, 4]], [1, 2], axis=0), [2, 1], axis=1).tolist(),
}

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "array-creation-1604-numpy-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, separators=(",", ":"))
    fh.write("\n")
print(path)
