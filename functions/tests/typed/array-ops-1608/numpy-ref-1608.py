#!/usr/bin/env python3
"""Generate pinned NumPy 2.5.5 / SciPy 1.18.1 / SymPy 1.14.0 oracle fixtures for issue #1608.

Run:
    python3 functions/tests/typed/array-ops-1608/numpy-ref-1608.py
"""
from __future__ import annotations

import json
import math
from decimal import Decimal, ROUND_HALF_DOWN, ROUND_HALF_EVEN, ROUND_HALF_UP
from pathlib import Path
import numpy as np
import scipy
import sympy


def enc(v):
    """JSON-safe encoding preserving NaN, ±Infinity, -0.0, Complex, and nested arrays."""
    if isinstance(v, (np.bool_, bool)):
        return bool(v)
    if isinstance(v, (np.integer, int)):
        return int(v)
    if isinstance(v, (np.floating, float)):
        f = float(v)
        if math.isnan(f):
            return "__NaN__"
        if math.isinf(f):
            return "__Inf__" if f > 0 else "__-Inf__"
        if f == 0.0 and math.copysign(1.0, f) < 0:
            return "__-0__"
        return f
    if isinstance(v, (np.complexfloating, complex)):
        return {"__complex__": [enc(v.real), enc(v.imag)]}
    if isinstance(v, np.ndarray):
        if v.ndim == 0:
            return enc(v.item())
        return [enc(x) for x in v.tolist()]
    if isinstance(v, (list, tuple)):
        return [enc(x) for x in v]
    return v


def main() -> None:
    a3 = np.array([[[1, 0], [1, 1]], [[0, 0], [1, 1]]])
    m23 = np.array([[1, 2, 0], [4, 0, 6]])
    empty_2x0 = np.empty((2, 0), dtype=float)

    # Linear algebra systems for leftDivide (\)
    sq_A = np.array([[3.0, 2.0, -1.0], [2.0, -2.0, 4.0], [-1.0, 0.5, -1.0]])
    sq_b = np.array([1.0, -2.0, 0.0])
    sq_B = np.array([[1.0, 4.0], [-2.0, 0.0], [0.0, -2.0]])
    tall_A = np.array([[1.0, 1.0], [1.0, 2.0], [1.0, 3.0], [1.0, 4.0]])
    tall_b = np.array([2.1, 3.9, 6.2, 8.0])
    tall_B = np.array([[2.1, 1.0], [3.9, 2.0], [6.2, 3.0], [8.0, 4.0]])
    wide_A = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    wide_b = np.array([1.0, 2.0])
    rankdef_A = np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0], [1.0, 0.0, 1.0]])
    rankdef_b = np.array([6.0, 12.0, 2.0])

    # Swapbytes reference vectors
    sb_u16 = np.array([0x0001, 0x1234, 0xABCD, 0xFFFF], dtype=np.uint16)
    sb_i16 = np.array([1, -1, 0x1234, -32768], dtype=np.int16)
    sb_u32 = np.array([0x00000001, 0x12345678, 0xDEADBEEF], dtype=np.uint32)
    sb_i32 = np.array([1, -1, 0x12345678], dtype=np.int32)
    sb_f32 = np.array([1.0, -2.5, 3.1415927], dtype=np.float32)
    sb_f64 = np.array([0.0, 1.0, -3.5, 1e100], dtype=np.float64)
    sb_i64 = np.array([1, 0x0102030405060708, -1], dtype=np.int64)
    sb_u64 = np.array([1, 0x0102030405060708], dtype=np.uint64)

    # Exact decimal rounding checks for MATLAB TieBreaker modes
    def dec_round(s: str, q: str, mode: str) -> float:
        d = Decimal(s)
        m = {
            "fromzero": ROUND_HALF_UP,
            "tozero": ROUND_HALF_DOWN,
            "even": ROUND_HALF_EVEN,
        }[mode]
        return float(d.quantize(Decimal(q), rounding=m))

    # Complex arrays for iscomplex/isreal/isclose/nan_to_num
    c_arr = np.array([1 + 1j, 1 + 0j, 4.5 + 0j, complex(1.0, np.nan)])
    inf_arr = np.array([-np.inf, -1.0, 0.0, np.nan, 1.0, np.inf])

    data = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
        },
        "all": {
            "scalar_0": enc(np.all(0)),
            "scalar_5": enc(np.all(5)),
            "scalar_nan": enc(np.all(np.nan)),
            "empty_1d": enc(np.all([])),
            "empty_2x0_axis0": enc(np.all(empty_2x0, axis=0)),
            "empty_2x0_axis1": enc(np.all(empty_2x0, axis=1)),
            "empty_2x0_axis1_kd": enc(np.all(empty_2x0, axis=1, keepdims=True)),
            "m23_all": enc(np.all(m23)),
            "m23_axis0": enc(np.all(m23, axis=0)),
            "m23_axis1": enc(np.all(m23, axis=1)),
            "m23_axis_neg1": enc(np.all(m23, axis=-1)),
            "m23_axis0_kd": enc(np.all(m23, axis=0, keepdims=True)),
            "a3_axis_0_2": enc(np.all(a3, axis=(0, 2))),
            "a3_axis_0_2_kd": enc(np.all(a3, axis=(0, 2), keepdims=True)),
            "a3_axis_empty_tuple": enc(np.all(a3, axis=())),
            "a3_all_kd": enc(np.all(a3, axis=None, keepdims=True)),
            "with_nan": enc(np.all([1.0, np.nan, -3.0])),
            "with_zero_nan": enc(np.all([0.0, np.nan])),
            "complex_nonzero": enc(np.all([0 + 1j, 2 + 0j])),
            "complex_zero": enc(np.all([0 + 0j, 2 + 0j])),
        },
        "any": {
            "scalar_0": enc(np.any(0)),
            "scalar_5": enc(np.any(5)),
            "scalar_nan": enc(np.any(np.nan)),
            "empty_1d": enc(np.any([])),
            "empty_2x0_axis0": enc(np.any(empty_2x0, axis=0)),
            "empty_2x0_axis1": enc(np.any(empty_2x0, axis=1)),
            "m23_axis0": enc(np.any(m23, axis=0)),
            "m23_axis1": enc(np.any(m23, axis=1)),
            "a3_axis_0_2": enc(np.any(a3, axis=(0, 2))),
            "a3_axis_0_2_kd": enc(np.any(a3, axis=(0, 2), keepdims=True)),
            "a3_all_kd": enc(np.any(a3, axis=None, keepdims=True)),
            "zeros_and_nan": enc(np.any([0.0, np.nan])),
            "all_zeros": enc(np.any([0.0, -0.0, False])),
        },
        "nonzero": {
            "v1d": enc(np.nonzero([0, 1, 0, np.nan, -2])),
            "m23": enc(np.nonzero(m23)),
            "empty_1d": enc(np.nonzero([])),
            "empty_2x0": enc(np.nonzero(empty_2x0)),
            "all_zero": enc(np.nonzero([[0, 0], [0, 0]])),
        },
        "where": {
            "1arg_m23": enc(np.where(m23)),
            "3arg_scalar": enc(np.where(True, 10, 20)),
            "3arg_1d": enc(np.where([True, False, True], [1, 2, 3], [10, 20, 30])),
            "3arg_broadcast": enc(np.where([[True], [False]], [1, 2, 3], 0)),
            "3arg_nan_cond": enc(np.where([0.0, np.nan, 1.0], [10, 20, 30], [-1, -2, -3])),
        },
        "select": {
            "basic": enc(
                np.select(
                    [[True, False, False], [False, True, False]],
                    [[1, 2, 3], [10, 20, 30]],
                    default=-1,
                )
            ),
            "priority": enc(
                np.select(
                    [[True, True], [True, False]],
                    [[100, 200], [1, 2]],
                    default=0,
                )
            ),
            "broadcast": enc(
                np.select(
                    [[[True], [False]], [[False], [True]]],
                    [[1, 2, 3], 99],
                    default=-5,
                )
            ),
        },
        "choose": {
            "basic_1d": enc(np.choose([2, 0, 1], [[0, 1, 2], [10, 11, 12], [20, 21, 22]])),
            "scalar_idx": enc(np.choose(1, [10, 20, 30])),
            "broadcast": enc(np.choose([[0, 1], [1, 0]], [[10, 20], 99])),
            "wrap": enc(np.choose([-1, 3, 4], [10, 20, 30], mode="wrap")),
            "clip": enc(np.choose([-5, 1, 9], [10, 20, 30], mode="clip")),
        },
        "clip": {
            "scalar": enc(np.clip(5.0, 0.0, 3.0)),
            "inverted_bounds": enc(np.clip(5.0, 10.0, 2.0)),
            "array_bounds": enc(np.clip([1, 5, 9], [0, 6, 2], [3, 4, 8])),
            "broadcast_2d": enc(np.clip(np.array([[1, 5], [9, 2]]), [2, 3], [[4], [8]])),
            "min_only": enc(np.clip([-3, 0, 5], 0, None)),
            "max_only": enc(np.clip([-3, 0, 5], None, 2)),
            "none_both": enc(np.clip([1, 2, 3], None, None)),
            "nan_in_x": enc(np.clip([np.nan, 5.0], 0.0, 3.0)),
            "nan_in_bounds": enc(np.clip([1.0, 2.0], [np.nan, 0.0], [3.0, np.nan])),
            "inf_vals": enc(np.clip([-np.inf, np.inf], -10.0, 10.0)),
        },
        "extrema": {
            "maximum_1d": enc(np.maximum([2, 3, 4], [1, 5, 2])),
            "maximum_broadcast": enc(np.maximum([[1, 5], [3, 2]], [2, 4])),
            "maximum_nan": enc(np.maximum([np.nan, 1.0, 2.0], [1.0, np.nan, 3.0])),
            "minimum_1d": enc(np.minimum([2, 3, 4], [1, 5, 2])),
            "minimum_broadcast": enc(np.minimum([[1, 5], [3, 2]], [2, 4])),
            "minimum_nan": enc(np.minimum([np.nan, 1.0, 2.0], [1.0, np.nan, 3.0])),
            "fmax_nan": enc(np.fmax([np.nan, 1.0, np.nan, 2.0], [1.0, np.nan, np.nan, 3.0])),
            "fmin_nan": enc(np.fmin([np.nan, 1.0, np.nan, 2.0], [1.0, np.nan, np.nan, 3.0])),
            "fmax_broadcast": enc(np.fmax([[np.nan], [2.0]], [1.0, np.nan])),
            "fmin_broadcast": enc(np.fmin([[np.nan], [2.0]], [1.0, np.nan])),
        },
        "isclose": {
            "basic": enc(np.isclose([1e10, 1e-7], [1.00001e10, 1e-8])),
            "tight": enc(np.isclose([1e10, 1e-8], [1.00001e10, 1e-9])),
            "asymmetry_a": enc(np.isclose(1e-8, 0.0)),
            "asymmetry_b": enc(np.isclose(0.0, 1e-8)),
            "asymmetry_rel_a": enc(np.isclose(1.0 + 1e-5, 1.0, rtol=1e-5, atol=0.0)),
            "asymmetry_rel_b": enc(np.isclose(1.0, 1.0 + 1e-5, rtol=1e-5, atol=0.0)),
            "infs": enc(np.isclose([np.inf, -np.inf, np.inf, np.inf], [np.inf, -np.inf, -np.inf, 1.0])),
            "nans_false": enc(np.isclose([1.0, np.nan], [1.0, np.nan], equal_nan=False)),
            "nans_true": enc(np.isclose([1.0, np.nan], [1.0, np.nan], equal_nan=True)),
            "broadcast": enc(np.isclose([[1.0, 2.0], [3.0, 4.0]], [1.0 + 1e-9, 2.1])),
            "complex": enc(
                np.isclose(
                    [1 + 1e-9j, 1 + 1e-4j, complex(np.inf, 0), complex(np.inf, 1), complex(np.nan, 1)],
                    [1 + 0j, 1 + 0j, complex(np.inf, 0), complex(np.inf, 2), complex(np.nan, 2)],
                    equal_nan=True,
                )
            ),
        },
        "allclose": {
            "true_case": enc(np.allclose([1e10, 1e-8], [1.00001e10, 1e-9])),
            "false_case": enc(np.allclose([1e10, 1e-7], [1.00001e10, 1e-8])),
            "nan_false": enc(np.allclose([1.0, np.nan], [1.0, np.nan])),
            "nan_true": enc(np.allclose([1.0, np.nan], [1.0, np.nan], equal_nan=True)),
            "empty": enc(np.allclose([], [])),
            "broadcast_true": enc(np.allclose([[1.0, 2.0], [1.0, 2.0]], [1.0 + 1e-12, 2.0 - 1e-12])),
        },
        "nan_to_num": {
            "default": enc(np.nan_to_num([np.nan, np.inf, -np.inf, 1.5, -0.0])),
            "custom": enc(np.nan_to_num([np.nan, np.inf, -np.inf, 2.0], nan=-1.0, posinf=999.0, neginf=-999.0)),
            "complex": enc(np.nan_to_num(complex(np.nan, np.inf), nan=0.0, posinf=1e6, neginf=-1e6)),
        },
        "array_equal_equiv": {
            "equal_same": enc(np.array_equal([1, 2, 3], [1, 2, 3])),
            "equal_diff_shape": enc(np.array_equal([1, 2], [[1, 2]])),
            "equal_nan_false": enc(np.array_equal([1.0, np.nan], [1.0, np.nan], equal_nan=False)),
            "equal_nan_true": enc(np.array_equal([1.0, np.nan], [1.0, np.nan], equal_nan=True)),
            "equal_complex_nan": enc(
                np.array_equal(complex(np.nan, 1), complex(np.nan, 2), equal_nan=True)
            ),
            "equiv_broadcast_true": enc(np.array_equiv([1, 2], [[1, 2], [1, 2]])),
            "equiv_broadcast_false": enc(np.array_equiv([1, 2], [[1, 2], [1, 3]])),
            "equiv_incompat": enc(np.array_equiv([1, 2], [1, 2, 3])),
            "equiv_scalar": enc(np.array_equiv(5, [[5, 5], [5, 5]])),
            "equiv_nan": enc(np.array_equiv([np.nan], [np.nan])),
        },
        "predicates": {
            "isinf": enc(np.isinf(inf_arr)),
            "isposinf": enc(np.isposinf(inf_arr)),
            "isneginf": enc(np.isneginf(inf_arr)),
            "isinf_complex": enc(
                np.isinf([complex(np.inf, 0), complex(0, -np.inf), complex(np.nan, np.inf), 1 + 2j])
            ),
            "iscomplex": enc(np.iscomplex(c_arr)),
            "isreal": enc(np.isreal(c_arr)),
            "iscomplexobj_c": enc(np.iscomplexobj([1 + 0j])),
            "iscomplexobj_r": enc(np.iscomplexobj([1.0, 2.0])),
            "isrealobj_c": enc(np.isrealobj([1 + 0j])),
            "isrealobj_r": enc(np.isrealobj([1.0, 2.0])),
        },
        "left_divide": {
            "square_vec": enc(np.linalg.solve(sq_A, sq_b)),
            "square_mat": enc(np.linalg.solve(sq_A, sq_B)),
            "tall_vec": enc(np.linalg.lstsq(tall_A, tall_b, rcond=None)[0]),
            "tall_mat": enc(np.linalg.lstsq(tall_A, tall_B, rcond=None)[0]),
            "wide_vec": enc(np.linalg.lstsq(wide_A, wide_b, rcond=None)[0]),
            "rankdef_vec": enc(np.linalg.lstsq(rankdef_A, rankdef_b, rcond=None)[0]),
            "dot_broadcast": enc(np.divide([[10.0, 20.0], [30.0, 40.0]], [2.0, 5.0])),
            "dot_complex": enc(np.divide(10 + 5j, 1 + 2j)),
        },
        "swapbytes": {
            "uint16": enc(sb_u16.byteswap()),
            "int16": enc(sb_i16.byteswap()),
            "uint32": enc(sb_u32.byteswap()),
            "int32": enc(sb_i32.byteswap()),
            "float32": enc(sb_f32.byteswap()),
            "float64": enc(sb_f64.byteswap()),
            "int64": [str(int(x)) for x in sb_i64.byteswap()],
            "uint64": [str(int(x)) for x in sb_u64.byteswap()],
        },
        "round_decimal_ref": {
            "2.5_fromzero": dec_round("2.5", "1", "fromzero"),
            "2.5_tozero": dec_round("2.5", "1", "tozero"),
            "2.5_even": dec_round("2.5", "1", "even"),
            "3.5_even": dec_round("3.5", "1", "even"),
            "-2.5_fromzero": dec_round("-2.5", "1", "fromzero"),
            "-2.5_tozero": dec_round("-2.5", "1", "tozero"),
            "-2.5_even": dec_round("-2.5", "1", "even"),
            "1.005_2_fromzero": dec_round("1.005", "0.01", "fromzero"),
            "1.25_1_even": dec_round("1.25", "0.1", "even"),
            "1.35_1_even": dec_round("1.35", "0.1", "even"),
        },
        "sympy_exact": {
            "frac_gt_true": bool(sympy.Rational(2, 3) > sympy.Rational(3, 5) > sympy.Rational(1, 2)),
            "frac_gt_false": bool(sympy.Rational(2, 3) > sympy.Rational(2, 3)),
            "frac_ge_true": bool(sympy.Rational(2, 3) >= sympy.Rational(2, 3) >= sympy.Rational(1, 2)),
            "frac_lt_true": bool(sympy.Rational(1, 3) < sympy.Rational(1, 2) < sympy.Rational(2, 3)),
            "frac_le_true": bool(sympy.Rational(1, 3) <= sympy.Rational(1, 3) <= sympy.Rational(1, 2)),
        },
    }

    out_path = Path(__file__).with_name("numpy-ref-1608.json")
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
