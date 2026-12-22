"""Generate NumPy 2.5.5 reference values for functions/tests/typed/sorting-sets-1610.test.ts.

Run: python3 functions/tests/fixtures/sorting-sets-ref/sorting-sets-1610-numpy-ref.py
Writes sorting-sets-1610-numpy-ref.json next to this script.
"""
import json
import math
import os

import numpy as np
import scipy

out = {"numpy": np.__version__, "scipy": scipy.__version__}


def encode_val(x):
    """Encode NumPy/Python values for exact JSON round-tripping (preserving NaN, +-Inf, -0)."""
    if isinstance(x, np.ndarray):
        return encode_val(x.tolist())
    if isinstance(x, list):
        return [encode_val(item) for item in x]
    if isinstance(x, tuple):
        return [encode_val(item) for item in x]
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    if isinstance(x, (float, np.floating)):
        f = float(x)
        if math.isnan(f):
            return "NaN"
        if math.isinf(f):
            return "Inf" if f > 0 else "-Inf"
        if f == 0.0 and math.copysign(1.0, f) < 0:
            return "-0"
        return f
    if isinstance(x, (str, np.str_)):
        return str(x)
    return x


# 1 & 3. argsort and sort (stable)
sort_cases = []
for label, arr, axis in [
    ("1d_ints", [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5], -1),
    ("1d_specials", [3.0, float("nan"), -0.0, 0.0, float("nan"), 1.0, 3.0, float("-inf"), float("inf")], -1),
    ("1d_empty", [], -1),
    ("1d_single", [42], -1),
    ("1d_ties", [2, 1, 2, 1, 2, 1], -1),
    ("1d_strings", ["banana", "apple", "cherry", "apple", "10", "2"], -1),
    ("2d_axis_neg1", [[3, 1, 2], [2, 1, 3]], -1),
    ("2d_axis_0", [[3, 1, 2], [2, 1, 3]], 0),
    ("2d_axis_1", [[3, 1, 2], [2, 1, 3]], 1),
    ("2d_axis_none", [[3, 1, 2], [2, 1, 3]], None),
    ("2d_nan_axis_0", [[3.0, float("nan")], [1.0, 2.0], [float("nan"), 1.0]], 0),
    ("3d_axis_1", np.arange(12).reshape(2, 3, 2)[::-1, ::-1].tolist(), 1),
    ("3d_axis_none", [[[4, 2], [3, 1]], [[8, 6], [7, 5]]], None),
]:
    a = np.array(arr)
    sort_cases.append(
        {
            "label": label,
            "input": encode_val(arr),
            "axis": axis,
            "sorted": encode_val(np.sort(a, axis=axis, kind="stable")),
            "argsort": encode_val(np.argsort(a, axis=axis, kind="stable")),
        }
    )
out["sort_and_argsort"] = sort_cases

# 2. searchsorted
searchsorted_cases = []
s_main = [1.0, 2.0, 2.0, 3.0, float("nan"), float("nan")]
for side in ("left", "right"):
    for v in [0.0, 1.0, 2.0, 2.5, 3.0, 4.0, float("nan"), float("inf"), float("-inf")]:
        res = np.searchsorted(np.array(s_main), v, side=side)
        searchsorted_cases.append(
            {
                "label": f"nan_array_{side}_{encode_val(v)}",
                "a": encode_val(s_main),
                "v": encode_val(v),
                "side": side,
                "sorter": None,
                "expected": encode_val(res),
            }
        )

s_zero = [-1.0, -0.0, 0.0, 1.0]
for side in ("left", "right"):
    for v in [-0.0, 0.0]:
        searchsorted_cases.append(
            {
                "label": f"signed_zero_{side}_{encode_val(v)}",
                "a": encode_val(s_zero),
                "v": encode_val(v),
                "side": side,
                "sorter": None,
                "expected": encode_val(np.searchsorted(np.array(s_zero), v, side=side)),
            }
        )

unsorted = [30, 10, 20, 20]
sorter = np.argsort(unsorted, kind="stable").tolist()
for side in ("left", "right"):
    v_arr = [5, 10, 15, 20, 25, 30, 35]
    searchsorted_cases.append(
        {
            "label": f"with_sorter_{side}",
            "a": unsorted,
            "v": v_arr,
            "side": side,
            "sorter": sorter,
            "expected": encode_val(np.searchsorted(unsorted, v_arr, side=side, sorter=sorter)),
        }
    )

searchsorted_cases.append(
    {
        "label": "2d_v",
        "a": [1, 2, 3, 5],
        "v": [[0, 2], [3, 6]],
        "side": "left",
        "sorter": None,
        "expected": encode_val(np.searchsorted([1, 2, 3, 5], [[0, 2], [3, 6]], side="left")),
    }
)
searchsorted_cases.append(
    {
        "label": "empty_a",
        "a": [],
        "v": [1, 2, 3],
        "side": "right",
        "sorter": None,
        "expected": encode_val(np.searchsorted([], [1, 2, 3], side="right")),
    }
)
searchsorted_cases.append(
    {
        "label": "strings_left",
        "a": ["a", "b", "b", "d"],
        "v": ["a", "b", "c", "z"],
        "side": "left",
        "sorter": None,
        "expected": encode_val(np.searchsorted(["a", "b", "b", "d"], ["a", "b", "c", "z"], side="left")),
    }
)
searchsorted_cases.append(
    {
        "label": "strings_right",
        "a": ["a", "b", "b", "d"],
        "v": ["a", "b", "c", "z"],
        "side": "right",
        "sorter": None,
        "expected": encode_val(np.searchsorted(["a", "b", "b", "d"], ["a", "b", "c", "z"], side="right")),
    }
)
out["searchsorted"] = searchsorted_cases

# 25. lexsort
lexsort_cases = []
for label, keys, axis in [
    ("strings_2keys", [["Heinrich", "Galileo", "Gustav"], ["Hertz", "Galilei", "Hertz"]], -1),
    ("numeric_2keys", [[1, 5, 1, 4, 3, 4, 4], [9, 4, 0, 4, 0, 2, 1]], -1),
    ("numeric_3keys_ties", [[10, 20, 10, 20], [1, 1, 1, 1], [2, 2, 1, 1]], -1),
    ("with_nan", [[2, 1, 3, 0], [1.0, float("nan"), 1.0, float("nan")]], -1),
    ("single_key", [[3, 1, 2, 1]], -1),
    ("empty_keys", [[], []], -1),
    ("2d_axis_0", [[[2, 1], [1, 2]], [[1, 1], [1, 1]]], 0),
    ("2d_axis_neg1", [[[2, 1, 3], [4, 5, 4]], [[1, 2, 1], [2, 1, 2]]], -1),
]:
    res = np.lexsort(tuple(np.array(k) for k in keys), axis=axis)
    lexsort_cases.append(
        {
            "label": label,
            "keys": encode_val(keys),
            "axis": axis,
            "expected": encode_val(res),
        }
    )
out["lexsort"] = lexsort_cases

# 24 & 26. partition & argpartition
partition_cases = []
for label, arr, kth, axis in [
    ("1d_single_kth", [3, 4, 2, 1], 2, -1),
    ("1d_neg_kth", [5, 1, 4, 2, 3], -2, -1),
    ("1d_multi_kth", [7, 1, 7, 7, 1, 5, 7, 2, 3, 2, 6, 2, 3, 0], [1, 3, 9], -1),
    ("1d_nan", [3.0, float("nan"), 1.0, 2.0, float("-inf"), float("inf")], [0, 2, 4], -1),
    ("2d_axis_0", [[3, 4, 2], [1, 3, 1], [5, 0, 4]], 1, 0),
    ("2d_axis_1", [[3, 4, 2, 1], [8, 6, 7, 5]], [1, 2], 1),
    ("2d_axis_none", [[3, 4, 2], [1, 3, 1]], 3, None),
    ("1d_empty", [], 0, -1),
]:
    a = np.array(arr)
    sorted_ref = np.sort(a, axis=axis, kind="stable")
    part_ref = np.partition(a, kth, axis=axis)
    partition_cases.append(
        {
            "label": label,
            "input": encode_val(arr),
            "kth": kth,
            "axis": axis,
            "sortedRef": encode_val(sorted_ref),
            "numpyPartition": encode_val(part_ref),
        }
    )
out["partition"] = partition_cases

# 4, 21, 22, 27, 28. unique family
unique_cases = []
for label, arr, axis, equal_nan in [
    ("1d_ints", [3, 1, 2, 1, 3, 3, 0], None, True),
    ("1d_empty", [], None, True),
    ("1d_nan_equal_true", [2.0, float("nan"), 1.0, float("nan"), -0.0, 0.0], None, True),
    ("1d_nan_equal_false", [2.0, float("nan"), 1.0, float("nan"), -0.0, 0.0], None, False),
    ("1d_strings", ["b", "a", "b", "c", "a"], None, True),
    ("2d_axis_none", [[3, 1], [1, 2]], None, True),
    ("2d_axis_0", [[1, 2], [3, 4], [1, 2], [0, 5]], 0, True),
    ("2d_axis_1", [[1, 2, 1], [3, 4, 3]], 1, True),
    ("3d_axis_0", [[[1, 2], [3, 4]], [[1, 2], [3, 4]], [[0, 0], [1, 1]]], 0, True),
    ("scalar", 5, None, True),
]:
    a = np.array(arr)
    vals, idx, inv, cnt = np.unique(
        a,
        return_index=True,
        return_inverse=True,
        return_counts=True,
        axis=axis,
        equal_nan=equal_nan,
    )
    entry = {
        "label": label,
        "input": encode_val(arr),
        "axis": axis,
        "equalNan": equal_nan,
        "values": encode_val(vals),
        "indices": encode_val(idx),
        "inverse": encode_val(inv),
        "counts": encode_val(cnt),
    }
    if axis is None and equal_nan:
        ua = np.unique_all(a)
        uc = np.unique_counts(a)
        ui = np.unique_inverse(a)
        uv = np.unique_values(a)
        entry["uniqueAll"] = {
            "values": encode_val(ua.values),
            "indices": encode_val(ua.indices),
            "inverseIndices": encode_val(ua.inverse_indices),
            "counts": encode_val(ua.counts),
        }
        entry["uniqueCounts"] = {
            "values": encode_val(uc.values),
            "counts": encode_val(uc.counts),
        }
        entry["uniqueInverse"] = {
            "values": encode_val(ui.values),
            "inverseIndices": encode_val(ui.inverse_indices),
        }
        entry["uniqueValuesSorted"] = encode_val(np.sort(uv))
    unique_cases.append(entry)
out["unique"] = unique_cases

# 8. isin
isin_cases = []
for label, elem, test, invert in [
    ("1d_basic", [0, 1, 2, 5, 0], [0, 2], False),
    ("1d_invert", [0, 1, 2, 5, 0], [0, 2], True),
    ("2d_shape", [[1, 2], [3, 4]], [2, 4], False),
    ("2d_invert", [[1, 2], [3, 4]], [2, 4], True),
    ("scalar_true", 3, [[1, 2], [3, 4]], False),
    ("scalar_false", 9, [[1, 2], [3, 4]], False),
    ("nan_behavior", [1.0, float("nan"), 2.0, -0.0], [float("nan"), 0.0, 2.0], False),
    ("nan_invert", [1.0, float("nan"), 2.0], [float("nan")], True),
    ("empty_test", [1, 2], [], False),
    ("empty_elem", [], [1, 2], False),
    ("strings", ["a", "b", "c"], ["b", "d"], False),
]:
    res = np.isin(np.array(elem), np.array(test), invert=invert)
    isin_cases.append(
        {
            "label": label,
            "element": encode_val(elem),
            "testElements": encode_val(test),
            "invert": invert,
            "expected": encode_val(res),
        }
    )
out["isin"] = isin_cases

# 7. intersect1d
intersect1d_cases = []
for label, ar1, ar2 in [
    ("1d_basic", [1, 3, 4, 3], [3, 1, 2, 1]),
    ("2d_flattened", [[3, 1], [2, 1]], [[2, 3], [3, 4]]),
    ("nan_excluded", [1.0, float("nan"), 2.0, -0.0], [float("nan"), 2.0, 0.0, 3.0]),
    ("disjoint", [1, 2], [3, 4]),
    ("empty_left", [], [1, 2]),
    ("strings", ["b", "a", "c", "a"], ["c", "a", "d"]),
]:
    vals, i1, i2 = np.intersect1d(np.array(ar1), np.array(ar2), return_indices=True)
    intersect1d_cases.append(
        {
            "label": label,
            "ar1": encode_val(ar1),
            "ar2": encode_val(ar2),
            "values": encode_val(vals),
            "indices1": encode_val(i1),
            "indices2": encode_val(i2),
        }
    )
out["intersect1d"] = intersect1d_cases

# 20. union1d
union1d_cases = []
for label, ar1, ar2 in [
    ("1d_basic", [3, 1, 2, 1], [2, 4, 0]),
    ("2d_flattened", [[3, 1], [2, 1]], [[5, 2], [0, 3]]),
    ("nan_collapsed", [1.0, float("nan"), -0.0], [2.0, float("nan"), 0.0]),
    ("empty_both", [], []),
    ("empty_right", [3, 1], []),
    ("strings", ["b", "a"], ["c", "a", "d"]),
]:
    vals = np.union1d(np.array(ar1), np.array(ar2))
    union1d_cases.append(
        {
            "label": label,
            "ar1": encode_val(ar1),
            "ar2": encode_val(ar2),
            "expected": encode_val(vals),
        }
    )
out["union1d"] = union1d_cases

here = os.path.dirname(os.path.abspath(__file__))
target = os.path.join(here, "sorting-sets-1610-numpy-ref.json")
with open(target, "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print(f"Wrote {target} (numpy {out['numpy']}, scipy {out['scipy']})")
