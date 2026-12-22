#!/usr/bin/env python3
"""Generate pinned NumPy 2.5.5 / SciPy 1.18.1 / SymPy 1.14.0 / mpmath 1.3.0
oracle fixtures for issue #1703 (LINALG-1-p1).

Run from repo root:
    python3 matrix/tests/operations/decompositions-1703/linalg-1703-oracle-ref.py
"""

from __future__ import annotations

import json
from pathlib import Path
import mpmath
import numpy as np
import scipy
import scipy.linalg as la
import scipy.sparse.linalg as spla
import sympy as sp


def to_list(x: np.ndarray) -> list:
    return np.asarray(x, dtype=float).tolist()


def main() -> None:
    fixtures: dict = {
        "meta": {
            "issue": 1703,
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mpmath.__version__,
        }
    }

    # --- 1. Cholesky, cho_factor/cho_solve, banded Cholesky ---
    A_spd = np.array([[4.0, 2.0, -2.0], [2.0, 10.0, 4.0], [-2.0, 4.0, 9.0]])
    b_spd = np.array([2.0, 18.0, 11.0])
    B_spd = np.array([[2.0, 1.0], [18.0, -3.0], [11.0, 5.0]])
    L_spd = la.cholesky(A_spd, lower=True)
    U_spd = la.cholesky(A_spd, lower=False)
    c_low, low_flag = la.cho_factor(A_spd, lower=True)
    c_up, up_flag = la.cho_factor(A_spd, lower=False)
    x_cho = la.cho_solve((c_low, low_flag), b_spd)
    X_cho = la.cho_solve((c_up, up_flag), B_spd)

    # Banded SPD (pentadiagonal, bandwidth 2, n=5)
    ab_upper = np.array([
        [0.0, 0.0, 0.5, 0.25, -0.5],
        [0.0, -1.0, -0.5, 1.0, -1.0],
        [6.0, 7.0, 8.0, 9.0, 10.0],
    ])
    ab_lower = np.array([
        [6.0, 7.0, 8.0, 9.0, 10.0],
        [-1.0, -0.5, 1.0, -1.0, 0.0],
        [0.5, 0.25, -0.5, 0.0, 0.0],
    ])
    b_band = np.array([1.0, -2.0, 3.0, 0.5, -1.5])
    cb_upper = la.cholesky_banded(ab_upper, lower=False)
    cb_lower = la.cholesky_banded(ab_lower, lower=True)
    x_band_upper = la.cho_solve_banded((cb_upper, False), b_band)
    x_band_lower = la.cho_solve_banded((cb_lower, True), b_band)

    fixtures["cholesky"] = {
        "A_spd": to_list(A_spd),
        "b_spd": to_list(b_spd),
        "B_spd": to_list(B_spd),
        "L": to_list(L_spd),
        "U": to_list(U_spd),
        "x_cho": to_list(x_cho),
        "X_cho": to_list(X_cho),
        "ab_upper": to_list(ab_upper),
        "ab_lower": to_list(ab_lower),
        "b_band": to_list(b_band),
        "cb_upper": to_list(cb_upper),
        "cb_lower": to_list(cb_lower),
        "x_band_upper": to_list(x_band_upper),
        "x_band_lower": to_list(x_band_lower),
    }

    # --- 2. lu_factor, qr modes, qr_update / qr_insert / qr_delete, planerot ---
    A_lu = np.array([[2.0, 5.0, 8.0], [5.0, 2.0, 2.0], [7.0, 5.0, 6.0]])
    lu_packed, lu_piv = la.lu_factor(A_lu)

    A_tall = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0], [7.0, 9.0]])
    Q_red, R_red = np.linalg.qr(A_tall, mode="reduced")
    Q_cmp, R_cmp = np.linalg.qr(A_tall, mode="complete")
    R_only = np.linalg.qr(A_tall, mode="r")
    h_raw, tau_raw = np.linalg.qr(A_tall, mode="raw")

    # qr_update: A + u v^T
    A_qr = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0], [7.0, 8.0, 10.0], [2.0, -1.0, 3.0]])
    Q0, R0 = la.qr(A_qr, mode="full")
    u_upd = np.array([1.0, -2.0, 0.5, 3.0])
    v_upd = np.array([2.0, 1.0, -1.5])
    Q_upd, R_upd = la.qr_update(Q0, R0, u_upd, v_upd)
    col_ins = np.array([2.0, -1.0, 4.0, 0.5])
    row_ins = np.array([3.0, -2.0, 1.0])
    Q_insc, R_insc = la.qr_insert(Q0, R0, col_ins, 1, which="col")
    Q_insr, R_insr = la.qr_insert(Q0, R0, row_ins, 2, which="row")
    Q_delc, R_delc = la.qr_delete(Q0, R0, 1, 1, which="col")
    Q_delr, R_delr = la.qr_delete(Q0, R0, 2, 1, which="row")

    fixtures["lu_qr"] = {
        "A_lu": to_list(A_lu),
        "lu_packed": to_list(lu_packed),
        "lu_piv": lu_piv.tolist(),
        "A_tall": to_list(A_tall),
        "Q_red": to_list(Q_red),
        "R_red": to_list(R_red),
        "Q_cmp": to_list(Q_cmp),
        "R_cmp": to_list(R_cmp),
        "R_only": to_list(R_only),
        "h_raw": to_list(h_raw),
        "tau_raw": to_list(tau_raw),
        "A_qr": to_list(A_qr),
        "Q0": to_list(Q0),
        "R0": to_list(R0),
        "u_upd": to_list(u_upd),
        "v_upd": to_list(v_upd),
        "A_updated": to_list(A_qr + np.outer(u_upd, v_upd)),
        "R_upd_abs_diag": np.abs(np.diag(R_upd)).tolist(),
        "col_ins": to_list(col_ins),
        "row_ins": to_list(row_ins),
        "A_insc": to_list(np.insert(A_qr, 1, col_ins, axis=1)),
        "A_insr": to_list(np.insert(A_qr, 2, row_ins, axis=0)),
        "A_delc": to_list(np.delete(A_qr, 1, axis=1)),
        "A_delr": to_list(np.delete(A_qr, 2, axis=0)),
    }

    # --- 3. SVD, cond(p), lstsq, lsqminnorm, lscov ---
    A_cond = np.array([[4.0, 1.0, -2.0], [2.0, 5.0, 1.0], [-1.0, 3.0, 6.0]])
    cond_norms = {
        "2": float(np.linalg.cond(A_cond, 2)),
        "-2": float(np.linalg.cond(A_cond, -2)),
        "1": float(np.linalg.cond(A_cond, 1)),
        "-1": float(np.linalg.cond(A_cond, -1)),
        "inf": float(np.linalg.cond(A_cond, np.inf)),
        "-inf": float(np.linalg.cond(A_cond, -np.inf)),
        "fro": float(np.linalg.cond(A_cond, "fro")),
    }
    A_ls = np.array([[1.0, 1.0], [1.0, 2.0], [1.0, 3.0], [1.0, 4.0]])
    b_ls = np.array([1.0, 2.0, 2.0, 4.0])
    x_ls, res_ls, rank_ls, s_ls = np.linalg.lstsq(A_ls, b_ls, rcond=None)
    A_rd = np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0], [1.0, 0.0, 1.0]])
    b_rd = np.array([1.0, 2.0, 3.0])
    x_rd, res_rd, rank_rd, s_rd = np.linalg.lstsq(A_rd, b_rd, rcond=None)

    # lscov oracle (WLS and GLS)
    w_lscov = np.array([1.0, 2.0, 4.0, 0.5])
    W_half = np.diag(np.sqrt(w_lscov))
    Aw, bw = W_half @ A_ls, W_half @ b_ls
    x_wls, _, _, _ = np.linalg.lstsq(Aw, bw, rcond=None)
    rss_wls = float(np.sum((bw - Aw @ x_wls) ** 2))
    mse_wls = rss_wls / (4 - 2)
    S_wls = mse_wls * np.linalg.inv(Aw.T @ Aw)
    stdx_wls = np.sqrt(np.diag(S_wls))

    V_gls = np.array([
        [2.0, 0.5, 0.0, 0.0],
        [0.5, 2.0, 0.5, 0.0],
        [0.0, 0.5, 2.0, 0.5],
        [0.0, 0.0, 0.5, 2.0],
    ])
    V_inv = np.linalg.inv(V_gls)
    S_gls_base = np.linalg.inv(A_ls.T @ V_inv @ A_ls)
    x_gls = S_gls_base @ (A_ls.T @ V_inv @ b_ls)
    r_gls = b_ls - A_ls @ x_gls
    mse_gls = float((r_gls.T @ V_inv @ r_gls) / (4 - 2))
    S_gls = mse_gls * S_gls_base
    stdx_gls = np.sqrt(np.diag(S_gls))

    fixtures["svd_cond_ls"] = {
        "A_cond": to_list(A_cond),
        "cond_norms": cond_norms,
        "svdvals_tall": to_list(la.svdvals(A_tall)),
        "A_ls": to_list(A_ls),
        "b_ls": to_list(b_ls),
        "x_ls": to_list(x_ls),
        "res_ls": to_list(res_ls),
        "rank_ls": int(rank_ls),
        "s_ls": to_list(s_ls),
        "A_rd": to_list(A_rd),
        "b_rd": to_list(b_rd),
        "x_rd": to_list(x_rd),
        "rank_rd": int(rank_rd),
        "w_lscov": to_list(w_lscov),
        "x_wls": to_list(x_wls),
        "mse_wls": mse_wls,
        "stdx_wls": to_list(stdx_wls),
        "S_wls": to_list(S_wls),
        "V_gls": to_list(V_gls),
        "x_gls": to_list(x_gls),
        "mse_gls": mse_gls,
        "stdx_gls": to_list(stdx_gls),
        "S_gls": to_list(S_gls),
    }

    # --- 4. Eigen, eigh, generalized, condeig, Schur / ordschur / ordqz / rsf2csf / cdf2rdf ---
    A_sym = np.array([
        [5.0, 1.0, 0.0, -1.0],
        [1.0, 4.0, 2.0, 0.0],
        [0.0, 2.0, 3.0, 1.0],
        [-1.0, 0.0, 1.0, 2.0],
    ])
    B_sym = np.array([
        [3.0, 0.5, 0.0, 0.0],
        [0.5, 2.5, 0.2, 0.0],
        [0.0, 0.2, 2.0, 0.1],
        [0.0, 0.0, 0.1, 1.5],
    ])
    w_eigh = la.eigvalsh(A_sym)
    w_eigh_idx = la.eigvalsh(A_sym, subset_by_index=[1, 2])
    w_eigh_val = la.eigvalsh(A_sym, subset_by_value=[2.0, 5.0])
    w_gen1 = la.eigvalsh(A_sym, B_sym, type=1)
    w_gen2 = la.eigvalsh(A_sym, B_sym, type=2)
    w_gen3 = la.eigvalsh(A_sym, B_sym, type=3)

    A_ns = np.array([[1.0, 2.0, 0.0], [-2.0, 1.0, 1.0], [0.0, 0.0, -3.0]])
    B_ns = np.array([[2.0, 0.0, 1.0], [0.0, 3.0, 0.0], [0.0, 0.0, 1.5]])
    w_ns, vl_ns, vr_ns = la.eig(A_ns, left=True, right=True)
    # Eigenvalue condition numbers s_i = 1 / |y_i^H x_i|
    condeig_map = sorted(
        [(float(np.real(w_ns[i])), float(np.imag(w_ns[i])), float(1.0 / abs(np.vdot(vl_ns[:, i], vr_ns[:, i])))) for i in range(3)],
        key=lambda t: (round(t[0], 6), round(t[1], 6)),
    )
    w_gen_ns = la.eigvals(A_ns, B_ns)

    # GSVD generalized singular values for A (3x2), B (2x2): sqrt(eig(A^T A, B^T B))
    A_gsvd = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])
    B_gsvd = np.array([[2.0, 0.0], [1.0, 3.0]])
    gsvd_ratios = np.sqrt(np.sort(np.real(la.eigvals(A_gsvd.T @ A_gsvd, B_gsvd.T @ B_gsvd))))

    # Real & complex Schur + ordqz
    T_r, Z_r = la.schur(A_ns, output="real")
    T_c, Z_c = la.schur(A_ns, output="complex")
    AA_qz, BB_qz, alpha_qz, beta_qz, Q_qz, Z_qz = la.ordqz(A_ns, B_ns, sort="lhp")

    fixtures["eigen_schur"] = {
        "A_sym": to_list(A_sym),
        "B_sym": to_list(B_sym),
        "w_eigh": to_list(w_eigh),
        "w_eigh_idx": to_list(w_eigh_idx),
        "w_eigh_val": to_list(w_eigh_val),
        "w_gen1": to_list(w_gen1),
        "w_gen2": to_list(w_gen2),
        "w_gen3": to_list(w_gen3),
        "A_ns": to_list(A_ns),
        "B_ns": to_list(B_ns),
        "condeig_sorted": condeig_map,
        "w_gen_ns_re": sorted([float(np.real(v)) for v in w_gen_ns]),
        "w_gen_ns_im": sorted([float(np.imag(v)) for v in w_gen_ns]),
        "A_gsvd": to_list(A_gsvd),
        "B_gsvd": to_list(B_gsvd),
        "gsvd_ratios": to_list(gsvd_ratios),
        "T_r_diag_eigs_re": sorted([float(np.real(v)) for v in la.eigvals(T_r)]),
        "T_c_diag_re": sorted([float(np.real(v)) for v in np.diag(T_c)]),
        "T_c_diag_im": sorted([float(np.imag(v)) for v in np.diag(T_c)]),
        "ordqz_lhp_first_re": float(np.real(alpha_qz[0] / beta_qz[0])),
    }

    # --- 5. Structured decompositions, exact SymPy invariants, powers, expmv ---
    # Defective 2x2 with eigenvalue 4 (Row 10!)
    A_def4 = sp.Matrix([[5, -1], [1, 3]])
    P_j4, J_j4 = A_def4.jordan_form()

    # Exact adjugate, minors, permanent via SymPy
    A_int3 = sp.Matrix([[1, 2, 3], [0, 4, 5], [1, 0, 6]])
    A_int4 = sp.Matrix([[1, 2, 0, 1], [3, 1, 2, 0], [0, 1, 3, 2], [2, 0, 1, 4]])
    adj3 = [[int(v) for v in row] for row in A_int3.adjugate().tolist()]
    perm3 = int(A_int3.per())
    perm4 = int(A_int4.per())

    # 2x2 minors of A_int3 (Mathematica ascending index order)
    minors2_3 = []
    for r_i in range(3):
        for r_j in range(r_i + 1, 3):
            row_m = []
            for c_i in range(3):
                for c_j in range(c_i + 1, 3):
                    sub = A_int3.extract([r_i, r_j], [c_i, c_j])
                    row_m.append(int(sub.det()))
            minors2_3.append(row_m)

    # Bandwidth via scipy.linalg.bandwidth
    A_bw = np.array([
        [1.0, 2.0, 0.0, 0.0],
        [3.0, 4.0, 5.0, 0.0],
        [6.0, 7.0, 8.0, 9.0],
        [0.0, 1.0, 2.0, 3.0],
    ])
    bw_lo, bw_hi = la.bandwidth(A_bw)

    # mpower & expmv
    A_pow = np.array([[4.0, 1.0], [1.0, 3.0]])
    A_pow_half = np.real(la.fractional_matrix_power(A_pow, 0.5))
    A_pow_m2 = np.linalg.matrix_power(A_pow, -2)
    b_expmv = np.array([1.0, -2.0])
    expmv_t05 = spla.expm_multiply(0.5 * A_pow, b_expmv)
    expmv_t15 = spla.expm_multiply(1.5 * A_pow, b_expmv)

    fixtures["structured_utils"] = {
        "A_def4": [[5, -1], [1, 3]],
        "J_def4": [[int(v) for v in row] for row in J_j4.tolist()],
        "A_int3": [[1, 2, 3], [0, 4, 5], [1, 0, 6]],
        "adj3": adj3,
        "perm3": perm3,
        "A_int4": [[1, 2, 0, 1], [3, 1, 2, 0], [0, 1, 3, 2], [2, 0, 1, 4]],
        "perm4": perm4,
        "minors2_3": minors2_3,
        "A_bw": to_list(A_bw),
        "bw": [int(bw_lo), int(bw_hi)],
        "A_pow": to_list(A_pow),
        "A_pow_half": to_list(A_pow_half),
        "A_pow_m2": to_list(A_pow_m2),
        "b_expmv": to_list(b_expmv),
        "expmv_t05": to_list(expmv_t05),
        "expmv_t15": to_list(expmv_t15),
    }

    # --- 6. Norms, trace offset, inner, outer ---
    A_norm = np.array([[1.0, -2.0, 3.0], [-4.0, 5.0, -6.0]])
    norm_vals = {
        "fro": float(np.linalg.norm(A_norm, "fro")),
        "nuc": float(np.linalg.norm(A_norm, "nuc")),
        "1": float(np.linalg.norm(A_norm, 1)),
        "-1": float(np.linalg.norm(A_norm, -1)),
        "2": float(np.linalg.norm(A_norm, 2)),
        "-2": float(np.linalg.norm(A_norm, -2)),
        "inf": float(np.linalg.norm(A_norm, np.inf)),
        "-inf": float(np.linalg.norm(A_norm, -np.inf)),
        "axis0_2": to_list(np.linalg.norm(A_norm, 2, axis=0)),
        "axis1_1": to_list(np.linalg.norm(A_norm, 1, axis=1)),
        "axis1_inf_keepdims": to_list(np.linalg.norm(A_norm, np.inf, axis=1, keepdims=True)),
    }
    A_tr = np.arange(1.0, 13.0).reshape(3, 4)
    T_tr3 = np.arange(1.0, 25.0).reshape(2, 3, 4)
    fixtures["norms_trace_inner"] = {
        "A_norm": to_list(A_norm),
        "norm_vals": norm_vals,
        "A_tr": to_list(A_tr),
        "tr_0": float(np.trace(A_tr, offset=0)),
        "tr_1": float(np.trace(A_tr, offset=1)),
        "tr_m1": float(np.trace(A_tr, offset=-1)),
        "T_tr3": to_list(T_tr3),
        "tr3_a1_2": to_list(np.trace(T_tr3, offset=1, axis1=1, axis2=2)),
        "inner_2d": to_list(np.inner([[1.0, 2.0], [3.0, 4.0]], [[5.0, 6.0], [7.0, 8.0]])),
        "outer_2d": to_list(np.outer([1.0, 2.0, 3.0], [4.0, 5.0])),
    }

    # --- 7. Batched & page linear algebra ---
    batch_A = np.array([
        [[4.0, 1.0], [1.0, 3.0]],
        [[6.0, 2.0], [2.0, 5.0]],
    ])
    batch_B = np.array([
        [[1.0, 2.0], [3.0, 4.0]],
        [[2.0, -1.0], [0.0, 3.0]],
    ])
    batch_b = np.array([[5.0, 4.0], [8.0, 7.0]])
    batch_cross_a = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    batch_cross_b = np.array([[4.0, 5.0, 6.0], [1.0, 0.0, -1.0]])

    fixtures["batched"] = {
        "batch_A": to_list(batch_A),
        "batch_B": to_list(batch_B),
        "batch_b": to_list(batch_b),
        "det": to_list(np.linalg.det(batch_A)),
        "inv": to_list(np.linalg.inv(batch_A)),
        "solve_vec": to_list(np.linalg.solve(batch_A, batch_b[..., None])[..., 0]),
        "solve_mat": to_list(np.linalg.solve(batch_A, batch_B)),
        "mrdivide": to_list(np.linalg.solve(batch_A.swapaxes(-1, -2), batch_B.swapaxes(-1, -2)).swapaxes(-1, -2)),
        "chol": to_list(np.linalg.cholesky(batch_A)),
        "matmul": to_list(np.matmul(batch_A, batch_B)),
        "svdvals": to_list(np.linalg.svd(batch_A, compute_uv=False)),
        "eigvals": [sorted(np.real(np.linalg.eigvals(batch_A[k])).tolist()) for k in range(2)],
        "cross_a": to_list(batch_cross_a),
        "cross_b": to_list(batch_cross_b),
        "cross": to_list(np.cross(batch_cross_a, batch_cross_b)),
        "pagenorm_fro": [float(np.linalg.norm(batch_A[k], "fro")) for k in range(2)],
    }

    out_path = Path(__file__).with_name("linalg-1703-oracle-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} (NumPy {np.__version__}, SciPy {scipy.__version__}, SymPy {sp.__version__}, mpmath {mpmath.__version__})")


if __name__ == "__main__":
    main()
