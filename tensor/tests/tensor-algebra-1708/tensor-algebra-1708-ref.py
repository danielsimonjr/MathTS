#!/usr/bin/env python3
"""
Differential oracle generator for GitHub issue #1708 (TENSOR-2: ndarray methods,
einsum string notation & einsum_path, Wolfram tensor symmetry & tensor algebra).

Uses NumPy 2.5.5 and SymPy 1.14.0 to generate pinned expected values in
`tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.json`.

Run from repo root:
    python3 tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.py
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path
import numpy as np
import sympy as sp


def encode_val(v):
    if isinstance(v, (bool, np.bool_)):
        return bool(v)
    if isinstance(v, (int, np.integer)):
        return int(v)
    if isinstance(v, (complex, np.complexfloating)):
        return {"re": encode_val(float(v.real)), "im": encode_val(float(v.imag))}
    if isinstance(v, (float, np.floating)):
        fv = float(v)
        if math.isnan(fv):
            return "NaN"
        if math.isinf(fv):
            return "Infinity" if fv > 0 else "-Infinity"
        if fv == 0.0 and math.copysign(1.0, fv) < 0:
            return "-0"
        return fv
    if isinstance(v, np.ndarray):
        return encode_val(v.tolist())
    if isinstance(v, list):
        return [encode_val(x) for x in v]
    if isinstance(v, tuple):
        return [encode_val(x) for x in v]
    return v


def build_levi_civita(d: int) -> np.ndarray:
    arr = np.zeros((d,) * d, dtype=np.float64)
    for idx in itertools.product(range(d), repeat=d):
        arr[idx] = float(sp.LeviCivita(*idx))
    return arr


def build_hodge_dual(tensor: np.ndarray, d: int | None = None) -> np.ndarray:
    r = tensor.ndim
    dim = d if r == 0 else tensor.shape[0]
    assert dim is not None
    eps = build_levi_civita(dim)
    out_rank = dim - r
    out = np.zeros((dim,) * out_rank, dtype=np.float64)
    inv_fact = 1.0 / math.factorial(r)
    for perm in itertools.permutations(range(dim)):
        sign = float(sp.LeviCivita(*perm))
        in_idx = perm[:r]
        out_idx = perm[r:]
        val = float(tensor) if r == 0 else float(tensor[in_idx])
        if out_rank == 0:
            out[...] += sign * val
        else:
            out[out_idx] += sign * val
    return out * inv_fact


def main() -> None:
    m23 = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]], dtype=np.float64)
    t234 = np.arange(1, 25, dtype=np.float64).reshape(2, 3, 4)
    m_mix = np.array([[0.0, 2.0, -3.0], [4.0, 0.0, 6.0]], dtype=np.float64)
    m_nan = np.array([[1.0, np.nan, 3.0], [4.0, 5.0, np.nan]], dtype=np.float64)
    v_sort = np.array([3.5, -1.0, np.nan, 2.0, 2.0, -0.0, 0.0, np.nan, -5.0], dtype=np.float64)
    c_sort = np.array(
        [
            2 + 1j,
            1 + 5j,
            complex(1, np.nan),
            complex(np.nan, 0),
            complex(np.nan, np.nan),
            1 + 2j,
            complex(2, np.nan),
            complex(np.nan, -1),
        ],
        dtype=np.complex128,
    )

    # Einsum operands
    A23 = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]], dtype=np.float64)
    B34 = np.array(
        [[1.0, -1.0, 2.0, 0.5], [0.0, 3.0, -2.0, 1.5], [2.5, 1.0, 0.0, -1.0]],
        dtype=np.float64,
    )
    C42 = np.array([[2.0, -1.0], [0.5, 3.0], [-2.0, 1.0], [4.0, 0.25]], dtype=np.float64)
    D23 = np.array([[1.5, -0.5, 2.0], [3.0, 1.0, -1.5]], dtype=np.float64)
    S33 = np.array([[2.0, -1.0, 4.0], [0.5, 3.0, -2.0], [1.0, 2.5, 5.0]], dtype=np.float64)
    T333 = np.arange(1, 28, dtype=np.float64).reshape(3, 3, 3)
    batchA = np.arange(1, 25, dtype=np.float64).reshape(2, 1, 3, 4)
    batchB = np.arange(1, 25, dtype=np.float64).reshape(1, 3, 4, 2) * 0.5
    cA = np.array([[1 + 2j, 3 - 1j], [0 + 4j, -2 + 1j]], dtype=np.complex128)
    cB = np.array([[2 - 1j, 1 + 0j], [-1 + 3j, 4 - 2j]], dtype=np.complex128)

    # Hodge dual inputs
    v2 = np.array([3.0, -4.0], dtype=np.float64)
    v3 = np.array([2.0, -5.0, 7.0], dtype=np.float64)
    u3 = np.array([1.0, 3.0, -2.0], dtype=np.float64)
    a3 = np.array([[0.0, 7.0, 5.0], [-7.0, 0.0, 2.0], [-5.0, -2.0, 0.0]], dtype=np.float64)
    f4 = np.array(
        [
            [0.0, 1.5, -2.0, 3.0],
            [-1.5, 0.0, 0.5, -4.0],
            [2.0, -0.5, 0.0, 2.5],
            [-3.0, 4.0, -2.5, 0.0],
        ],
        dtype=np.float64,
    )

    # Put test array
    put_raise = np.array([10.0, 20.0, 30.0, 40.0, 50.0])
    put_raise.put([-1, 1, 3], [99.0, 88.0])
    put_wrap = np.array([10.0, 20.0, 30.0, 40.0])
    put_wrap.put([5, -6], [7.0, 8.0], mode="wrap")
    put_clip = np.array([10.0, 20.0, 30.0, 40.0])
    put_clip.put([-5, 10], [1.0, 9.0], mode="clip")

    # Round inputs
    round_vals = np.array([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.14159, -3.14159], dtype=np.float64)
    round_big = np.array([-135.0, -125.0, 125.0, 135.0, 1250.0, 1350.0], dtype=np.float64)

    # Searchsorted inputs
    ss_base = np.array([1.0, 2.0, 2.0, 3.0, 5.0, np.nan, np.nan], dtype=np.float64)
    ss_q = np.array([[0.0, 2.0, 2.5], [5.0, 6.0, np.nan]], dtype=np.float64)
    ss_unsorted = np.array([40.0, 10.0, 30.0, 20.0, 20.0], dtype=np.float64)
    ss_sorter = np.argsort(ss_unsorted, kind="stable")

    fixture = {
        "engines": {
            "numpy": np.__version__,
            "sympy": sp.__version__,
        },
        "transpose": {
            "m23_T": encode_val(m23.T),
            "t234_T": encode_val(t234.T),
            "t234_mT": encode_val(t234.mT),
            "t234_swap_0_2": encode_val(np.swapaxes(t234, 0, 2)),
            "t234_swap_neg": encode_val(np.swapaxes(t234, -3, -1)),
        },
        "boolReductions": {
            "all_mix_global": encode_val(m_mix.all()),
            "all_mix_axis0": encode_val(m_mix.all(axis=0)),
            "all_mix_axis1_keep": encode_val(m_mix.all(axis=1, keepdims=True)),
            "any_mix_global": encode_val(m_mix.any()),
            "any_mix_axis0": encode_val(m_mix.any(axis=0)),
            "all_nan_truthy": encode_val(np.all([1.0, np.nan, -2.0])),
            "any_nan_truthy": encode_val(np.any([0.0, -0.0, np.nan])),
            "all_empty": encode_val(np.all(np.array([], dtype=np.float64))),
            "any_empty": encode_val(np.any(np.array([], dtype=np.float64))),
        },
        "argExtremum": {
            "argmax_flat": encode_val(m_mix.argmax()),
            "argmin_flat": encode_val(m_mix.argmin()),
            "argmax_axis0": encode_val(m_mix.argmax(axis=0)),
            "argmin_axis1_keep": encode_val(m_mix.argmin(axis=1, keepdims=True)),
            "argmax_nan_flat": encode_val(m_nan.argmax()),
            "argmin_nan_flat": encode_val(m_nan.argmin()),
            "argmax_nan_axis1": encode_val(m_nan.argmax(axis=1)),
            "argmin_nan_axis0": encode_val(m_nan.argmin(axis=0)),
            "argmax_ties": encode_val(np.argmax([2.0, 5.0, 5.0, 1.0, 5.0])),
            "argmin_ties": encode_val(np.argmin([2.0, -3.0, -3.0, 1.0])),
            "argmax_complex": encode_val(np.argmax([1 + 5j, 2 + 1j, 2 + 3j, 2 + 3j])),
            "argmax_complex_nan": encode_val(np.argmax([1 + 5j, complex(1, np.nan), 9 + 0j])),
        },
        "sorting": {
            "v_sort_sorted": encode_val(np.sort(v_sort)),
            "v_sort_argsort": encode_val(np.argsort(v_sort, kind="stable")),
            "c_sort_sorted": encode_val(np.sort(c_sort)),
            "c_sort_argsort": encode_val(np.argsort(c_sort, kind="stable")),
            "m_mix_sort_ax0": encode_val(np.sort(m_mix, axis=0)),
            "m_mix_argsort_ax1": encode_val(np.argsort(m_mix, axis=1, kind="stable")),
            "m_mix_argsort_flat": encode_val(np.argsort(m_mix, axis=None, kind="stable")),
            "partition_1d_k2": encode_val(np.partition([7.0, 2.0, 5.0, 1.0, 9.0, 3.0, 6.0], 2)),
            "partition_multi_k": encode_val(
                np.partition([7.0, 2.0, 5.0, 1.0, 9.0, 3.0, 6.0], [1, 4])
            ),
            "partition_neg_k": encode_val(np.partition([7.0, 2.0, 5.0, 1.0, 9.0], -2)),
            "searchsorted_left": encode_val(np.searchsorted(ss_base, ss_q, side="left")),
            "searchsorted_right": encode_val(np.searchsorted(ss_base, ss_q, side="right")),
            "searchsorted_sorter_left": encode_val(
                np.searchsorted(ss_unsorted, [5.0, 20.0, 35.0, 50.0], side="left", sorter=ss_sorter)
            ),
            "searchsorted_sorter_right": encode_val(
                np.searchsorted(ss_unsorted, [5.0, 20.0, 35.0, 50.0], side="right", sorter=ss_sorter)
            ),
            "nonzero_2d": [encode_val(a) for a in np.nonzero(m_mix)],
            "nonzero_nan": [encode_val(a) for a in np.nonzero([0.0, -0.0, np.nan, 3.0])],
        },
        "elementwise": {
            "clip_both": encode_val(np.clip(m_mix, -1.0, 4.0)),
            "clip_min_only": encode_val(np.clip(m_mix, 1.0, None)),
            "clip_max_only": encode_val(np.clip(m_mix, None, 2.0)),
            "clip_min_gt_max": encode_val(np.clip(m_mix, 5.0, 2.0)),
            "clip_nan": encode_val(np.clip(m_nan, 2.0, 4.0)),
            "clip_broadcast": encode_val(
                np.clip(m23, np.array([[2.0], [5.0]]), np.array([2.5, 4.5, 5.5]))
            ),
            "round_0": encode_val(np.round(round_vals, 0)),
            "round_2": encode_val(np.round(round_vals, 2)),
            "round_neg1": encode_val(np.round(round_big, -1)),
            "round_neg2": encode_val(np.round(round_big, -2)),
            "round_int32_neg1": encode_val(np.array([-135, -125, 125, 135], dtype=np.int32).round(-1)),
            "round_complex": encode_val(np.round(np.array([1.5 + 2.5j, -0.5 - 3.5j]))),
            "conj_complex": encode_val(np.conj(cA)),
        },
        "cumulativeAndStats": {
            "cumsum_flat": encode_val(m23.cumsum()),
            "cumsum_ax0": encode_val(m23.cumsum(axis=0)),
            "cumsum_ax1": encode_val(m23.cumsum(axis=1)),
            "cumprod_flat": encode_val(m23.cumprod()),
            "cumprod_ax0": encode_val(m23.cumprod(axis=0)),
            "cumprod_ax1": encode_val(m23.cumprod(axis=1)),
            "cumsum_complex": encode_val(cA.cumsum(axis=1)),
            "cumprod_complex": encode_val(cA.cumprod(axis=0)),
            "var_global": encode_val(t234.var()),
            "var_ddof1": encode_val(t234.var(ddof=1)),
            "var_ax1": encode_val(t234.var(axis=1)),
            "var_axes_02_keep": encode_val(t234.var(axis=(0, 2), ddof=1, keepdims=True)),
            "std_global": encode_val(t234.std()),
            "std_ddof1": encode_val(t234.std(ddof=1)),
            "std_ax0": encode_val(t234.std(axis=0)),
            "var_complex": encode_val(cA.var()),
            "std_complex_ax1": encode_val(cA.std(axis=1)),
        },
        "indexing": {
            "choose_raise": encode_val(
                np.choose(
                    [[0, 1, 2], [2, 0, 1]],
                    [[10.0, 20.0, 30.0], [40.0, 50.0, 60.0], [70.0, 80.0, 90.0]],
                )
            ),
            "choose_wrap": encode_val(np.choose([-1, 3, 2], [[10.0, 20.0, 30.0], [40.0, 50.0, 60.0]], mode="wrap")),
            "choose_clip": encode_val(np.choose([-5, 0, 9], [[10.0, 20.0, 30.0], [40.0, 50.0, 60.0]], mode="clip")),
            "compress_flat": encode_val(np.compress([False, True, False, True, True], m23)),
            "compress_ax1": encode_val(np.compress([True, False, True], m23, axis=1)),
            "compress_ax0_trailing_false": encode_val(np.compress([False, True, False, False], m23, axis=0)),
            "put_raise": encode_val(put_raise),
            "put_wrap": encode_val(put_wrap),
            "put_clip": encode_val(put_clip),
            "repeat_flat_scalar": encode_val(np.repeat(m23, 2)),
            "repeat_ax0_vec": encode_val(np.repeat(m23, [2, 3], axis=0)),
            "repeat_ax1_vec": encode_val(np.repeat(m23, [1, 0, 2], axis=1)),
            "resize_larger": encode_val(np.resize(m23, (3, 3))),
            "resize_smaller": encode_val(np.resize(m23, (2, 2))),
            "resize_empty_src": encode_val(np.resize(np.array([], dtype=np.float64), (2, 2))),
            "take_flat_2d": encode_val(np.take(m23, [[0, -1], [2, 3]])),
            "take_ax1_2d": encode_val(np.take(m23, [[2, 0], [1, -1]], axis=1)),
            "take_wrap": encode_val(np.take([10.0, 20.0, 30.0], [-4, 5], mode="wrap")),
            "take_clip": encode_val(np.take([10.0, 20.0, 30.0], [-4, 5], mode="clip")),
        },
        "einsum": {
            "matmul_explicit": encode_val(np.einsum("ij,jk->ik", A23, B34)),
            "matmul_implicit": encode_val(np.einsum("ij,jk", A23, B34)),
            "chain3": encode_val(np.einsum("ij,jk,kl->il", A23, B34, C42)),
            "chain4": encode_val(np.einsum("ij,jk,kl,lm->im", A23, B34, C42, D23)),
            "trace_explicit": encode_val(np.einsum("ii->", S33)),
            "trace_implicit": encode_val(np.einsum("ii", S33)),
            "diag_2d": encode_val(np.einsum("ii->i", S33)),
            "diag_3d": encode_val(np.einsum("iii->i", T333)),
            "partial_diag": encode_val(np.einsum("iij->ij", T333)),
            "transpose_implicit": encode_val(np.einsum("ji", A23)),
            "marginal_sum": encode_val(np.einsum("ij->i", A23)),
            "total_sum": encode_val(np.einsum("ij->", A23)),
            "hadamard": encode_val(np.einsum("ij,ij->ij", A23, D23)),
            "outer": encode_val(np.einsum("i,j->ij", [1.0, 2.0, 3.0], [4.0, 5.0])),
            "hyperedge_sum": encode_val(np.einsum("i,i,i->", [1.0, 2.0, 3.0], [4.0, 5.0, 6.0], [0.5, 1.0, 2.0])),
            "hyperedge_keep": encode_val(np.einsum("i,i,i->i", [1.0, 2.0, 3.0], [4.0, 5.0, 6.0], [0.5, 1.0, 2.0])),
            "ellipsis_batch_explicit": encode_val(np.einsum("...ij,...jk->...ik", batchA, batchB)),
            "ellipsis_batch_implicit": encode_val(np.einsum("...ij,...jk", batchA, batchB)),
            "ellipsis_trace": encode_val(np.einsum("...ii->...", T333)),
            "size1_broadcast": encode_val(np.einsum("i,i->i", [2.5], [1.0, 2.0, 3.0])),
            "complex_matmul": encode_val(np.einsum("ij,jk->ik", cA, cB)),
            "complex_trace": encode_val(np.einsum("ii->", cA)),
        },
        "wolfram": {
            "leviCivita1": encode_val(build_levi_civita(1)),
            "leviCivita2": encode_val(build_levi_civita(2)),
            "leviCivita3": encode_val(build_levi_civita(3)),
            "leviCivita4": encode_val(build_levi_civita(4)),
            "hodge_d2_r1": encode_val(build_hodge_dual(v2)),
            "hodge_d2_r1_double": encode_val(build_hodge_dual(build_hodge_dual(v2))),
            "hodge_d3_r0": encode_val(build_hodge_dual(np.array(3.5), 3)),
            "hodge_d3_r1": encode_val(build_hodge_dual(v3)),
            "hodge_d3_r2": encode_val(build_hodge_dual(a3)),
            "hodge_d3_r3": encode_val(build_hodge_dual(build_levi_civita(3))),
            "hodge_d3_wedge_cross": encode_val(build_hodge_dual(np.outer(u3, v3) - np.outer(v3, u3))),
            "hodge_d3_cross_ref": encode_val(np.cross(u3, v3)),
            "hodge_d4_r2": encode_val(build_hodge_dual(f4)),
            "hodge_d4_r2_double": encode_val(build_hodge_dual(build_hodge_dual(f4))),
            "inner_3d_2d": encode_val(np.tensordot(t234, C42, axes=([2], [0]))),
            "tensor_transpose_numpy_3cycle": encode_val(np.transpose(t234, (1, 2, 0))),
            "tensor_transpose_wolfram_3cycle": encode_val(np.transpose(t234, (2, 0, 1))),
        },
    }

    out_path = Path(__file__).with_name("tensor-algebra-1708-ref.json")
    out_path.write_text(json.dumps(fixture, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
