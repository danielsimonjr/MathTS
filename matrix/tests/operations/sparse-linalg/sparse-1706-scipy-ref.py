#!/usr/bin/env python3
"""Generate pinned SciPy 1.18.1 / NumPy 2.5.5 oracle fixtures for issue #1706 (MATRIX-1).

Run from repo root:
    python3 matrix/tests/operations/sparse-linalg/sparse-1706-scipy-ref.py
"""

from __future__ import annotations

import json
from pathlib import Path
import numpy as np
import scipy
import scipy.linalg as la
import scipy.sparse as sp
import scipy.sparse.csgraph as csgraph
import scipy.sparse.linalg as spla


def to_list(x: np.ndarray) -> list:
    return np.asarray(x, dtype=float).tolist()


def main() -> None:
    fixtures: dict = {
        "meta": {
            "issue": 1706,
            "scipy": scipy.__version__,
            "numpy": np.__version__,
        }
    }

    # 1. Formats & conversions
    A_rect = np.array(
        [
            [0.0, 2.5, 0.0, -1.0],
            [3.0, 0.0, 0.0, 4.0],
            [0.0, -0.5, 5.0, 0.0],
        ],
        dtype=float,
    )
    csr_rect = sp.csr_matrix(A_rect)
    csc_rect = csr_rect.tocsc()
    coo_dup = sp.coo_matrix(
        ([1.5, 2.0, -0.5, 3.0], ([0, 0, 0, 2], [1, 1, 1, 0])), shape=(3, 3)
    )
    bsr_src = np.array(
        [
            [1.0, 2.0, 0.0, 0.0],
            [3.0, 4.0, 0.0, 0.0],
            [0.0, 0.0, 5.0, 6.0],
            [0.0, 0.0, 7.0, 8.0],
        ],
        dtype=float,
    )
    bsr_m = sp.bsr_matrix(bsr_src, blocksize=(2, 2))
    dia_data = np.array([[1, 2, 3, 4, 5], [10, 20, 30, 40, 50]], dtype=float)
    dia_tall = sp.dia_matrix((dia_data, [0, -1]), shape=(5, 3))
    dia_wide = sp.dia_matrix((dia_data, [0, 2]), shape=(3, 5))

    x4 = np.array([1.0, -2.0, 3.0, 0.5])
    y3 = np.array([2.0, -1.0, 4.0])
    fixtures["formats"] = {
        "A_rect": A_rect.tolist(),
        "x4": x4.tolist(),
        "y3": y3.tolist(),
        "csr_data": csr_rect.data.tolist(),
        "csr_indices": csr_rect.indices.tolist(),
        "csr_indptr": csr_rect.indptr.tolist(),
        "csc_data": csc_rect.data.tolist(),
        "csc_indices": csc_rect.indices.tolist(),
        "csc_indptr": csc_rect.indptr.tolist(),
        "matvec": (csr_rect @ x4).tolist(),
        "rmatvec": (csr_rect.T @ y3).tolist(),
        "coo_dup_dense": coo_dup.toarray().tolist(),
        "bsr_dense": bsr_m.toarray().tolist(),
        "bsr_indptr": bsr_m.indptr.tolist(),
        "bsr_indices": bsr_m.indices.tolist(),
        "bsr_matvec": (bsr_m @ x4).tolist(),
        "bsr_rmatvec": (bsr_m.T @ x4).tolist(),
        "dia_tall": dia_tall.toarray().tolist(),
        "dia_wide": dia_wide.toarray().tolist(),
    }

    # 2. Constructors
    diags_multi = sp.diags(
        [[1.0, 2.0, 3.0, 4.0], [-1.0, -1.0, -1.0], [0.5, 0.5]],
        [0, -1, 2],
        shape=(4, 4),
    )
    diags_scalar = sp.diags([1.0, -2.0, 1.0], [-1, 0, 1], shape=(4, 5))
    spdiags_data = np.array(
        [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]], dtype=float
    )
    spdiags_mat = sp.spdiags(spdiags_data, [0, -1, 2], 4, 4)
    eye_rect_k1 = sp.eye(3, 5, k=1)
    eye_rect_km1 = sp.eye(4, 3, k=-1)
    K_A = sp.csr_matrix([[1.0, 2.0], [0.0, 3.0]])
    K_B = sp.csr_matrix([[4.0, 0.0], [5.0, 6.0]])
    bmat_res = sp.bmat([[K_A, None], [None, K_B]])
    find_r, find_c, find_v = sp.find(csr_rect)

    fixtures["constructors"] = {
        "diags_multi": diags_multi.toarray().tolist(),
        "diags_scalar": diags_scalar.toarray().tolist(),
        "spdiags_mat": spdiags_mat.toarray().tolist(),
        "eye_rect_k1": eye_rect_k1.toarray().tolist(),
        "eye_rect_km1": eye_rect_km1.toarray().tolist(),
        "block_diag": sp.block_diag([K_A, K_B]).toarray().tolist(),
        "kron": sp.kron(K_A, K_B).toarray().tolist(),
        "kronsum": sp.kronsum(K_A, K_B).toarray().tolist(),
        "hstack": sp.hstack([K_A, K_B]).toarray().tolist(),
        "vstack": sp.vstack([K_A, K_B]).toarray().tolist(),
        "bmat": bmat_res.toarray().tolist(),
        "find": {
            "rows": find_r.tolist(),
            "cols": find_c.tolist(),
            "values": find_v.tolist(),
        },
    }

    # 3. Structural ordering & graph analysis
    # High-bandwidth symmetric graph (permuted 1D chain of length 10)
    chain = sp.diags([1.0, 4.0, 1.0], [-1, 0, 1], shape=(10, 10)).tocsr()
    perm_scramble = [0, 5, 1, 6, 2, 7, 3, 8, 4, 9]
    chain_scrambled = chain[perm_scramble, :][:, perm_scramble]
    rcm_p = csgraph.reverse_cuthill_mckee(chain_scrambled)
    rcm_reordered = chain_scrambled[rcm_p, :][:, rcm_p]

    # Directed graph for weak vs strong connected components
    dir_g = sp.csr_matrix(
        [
            [0, 1, 0, 0, 0],
            [0, 0, 1, 0, 0],
            [1, 0, 0, 1, 0],
            [0, 0, 0, 0, 1],
            [0, 0, 0, 0, 0],
        ],
        dtype=float,
    )
    n_weak, lbl_weak = csgraph.connected_components(dir_g, directed=True, connection="weak")
    n_strong, lbl_strong = csgraph.connected_components(dir_g, directed=True, connection="strong")

    # Bandwidth & triangularity test matrices
    M_bw = sp.csr_matrix(
        [[1.0, 2.0, 0.0, 0.0], [0.0, 3.0, 4.0, 0.0], [5.0, 0.0, 6.0, 0.0], [0.0, 0.0, 0.0, 7.0]]
    )
    M_low = sp.tril(M_bw)
    M_up = sp.triu(M_bw)

    fixtures["ordering"] = {
        "chain_scrambled": chain_scrambled.toarray().tolist(),
        "chain_bw_before": list(spla.spbandwidth(chain_scrambled)),
        "chain_bw_after_scipy_rcm": list(spla.spbandwidth(rcm_reordered)),
        "dir_graph": dir_g.toarray().tolist(),
        "weak_count": int(n_weak),
        "weak_labels": lbl_weak.tolist(),
        "strong_count": int(n_strong),
        "M_bw": M_bw.toarray().tolist(),
        "M_bw_bandwidth": list(spla.spbandwidth(M_bw)),
        "M_bw_tri": [bool(v) for v in spla.is_sptriangular(M_bw)],
        "M_low_tri": [bool(v) for v in spla.is_sptriangular(M_low)],
        "M_up_tri": [bool(v) for v in spla.is_sptriangular(M_up)],
    }

    # 4. Direct sparse solvers & matrix functions
    A_nonsym = sp.csc_matrix(
        [
            [4.0, -1.0, 0.0, 0.5, 0.0],
            [0.2, 5.0, -1.5, 0.0, 0.0],
            [0.0, 0.5, 6.0, -2.0, 0.0],
            [1.0, 0.0, 0.3, 4.5, -1.0],
            [0.0, -0.4, 0.0, 0.8, 3.5],
        ],
        dtype=float,
    )
    b5 = np.array([1.0, -2.0, 3.5, 0.5, -1.5])
    B5_2 = np.column_stack([b5, np.array([2.0, 1.0, 0.0, -1.0, 3.0])])
    x_spsolve = spla.spsolve(A_nonsym, b5)
    X_spsolve_2 = spla.spsolve(A_nonsym, B5_2)
    lu_nonsym = spla.splu(A_nonsym)
    x_trans = lu_nonsym.solve(b5, trans="T")

    L_tri = sp.csr_matrix(
        [
            [2.0, 0.0, 0.0, 0.0],
            [-1.0, 3.0, 0.0, 0.0],
            [0.5, 0.0, 4.0, 0.0],
            [0.0, 2.0, -1.5, 5.0],
        ],
        dtype=float,
    )
    U_tri = L_tri.T.tocsr()
    b4 = np.array([2.0, 5.0, -1.0, 7.0])
    x_tri_L = spla.spsolve_triangular(L_tri, b4, lower=True)
    x_tri_L_unit = spla.spsolve_triangular(L_tri, b4, lower=True, unit_diagonal=True)
    x_tri_U = spla.spsolve_triangular(U_tri, b4, lower=False)

    A_small = sp.csc_matrix(
        [[2.0, -0.5, 0.0], [0.25, 1.5, -0.25], [0.0, 0.5, 3.0]], dtype=float
    )

    fixtures["direct"] = {
        "A_nonsym": A_nonsym.toarray().tolist(),
        "b5": b5.tolist(),
        "B5_2": B5_2.tolist(),
        "x_spsolve": x_spsolve.tolist(),
        "X_spsolve_2": X_spsolve_2.tolist(),
        "x_spsolve_T": x_trans.tolist(),
        "L_tri": L_tri.toarray().tolist(),
        "U_tri": U_tri.toarray().tolist(),
        "b4": b4.tolist(),
        "x_tri_L": x_tri_L.tolist(),
        "x_tri_L_unit": x_tri_L_unit.tolist(),
        "x_tri_U": x_tri_U.tolist(),
        "norms_nonsym": {
            "fro": float(spla.norm(A_nonsym, "fro")),
            "1": float(spla.norm(A_nonsym, 1)),
            "-1": float(spla.norm(A_nonsym, -1)),
            "inf": float(spla.norm(A_nonsym, np.inf)),
            "-inf": float(spla.norm(A_nonsym, -np.inf)),
        },
        "A_small": A_small.toarray().tolist(),
        "inv_small": spla.inv(A_small).toarray().tolist(),
        "pow_m2_small": np.linalg.matrix_power(A_small.toarray(), -2).tolist(),
        "pow_3_small": spla.matrix_power(A_small, 3).toarray().tolist(),
        "expm_small": spla.expm(A_small).toarray().tolist(),
    }

    # 5. Operators & LaplacianNd
    lap_2d_neu = spla.LaplacianNd((3, 2), boundary_conditions="neumann")
    lap_1d_dir = spla.LaplacianNd((4,), boundary_conditions="dirichlet")
    lap_1d_per = spla.LaplacianNd((4,), boundary_conditions="periodic")
    v6 = np.array([1.0, -1.0, 2.0, 0.5, -0.5, 3.0])

    fixtures["operators"] = {
        "lap_2d_neu_mat": lap_2d_neu.toarray().tolist(),
        "lap_2d_neu_eigs": lap_2d_neu.eigenvalues().tolist(),
        "lap_2d_neu_eigs_top3": lap_2d_neu.eigenvalues(3).tolist(),
        "lap_2d_neu_matvec": (lap_2d_neu @ v6).tolist(),
        "v6": v6.tolist(),
        "lap_1d_dir_mat": lap_1d_dir.toarray().tolist(),
        "lap_1d_dir_eigs": lap_1d_dir.eigenvalues().tolist(),
        "lap_1d_per_mat": lap_1d_per.toarray().tolist(),
        "lap_1d_per_eigs": lap_1d_per.eigenvalues().tolist(),
    }

    # 6. Iterative Krylov & least-squares solvers
    # SPD 8x8 1D Laplacian (positive definite)
    A_spd = sp.diags([-1.0, 4.0, -1.0], [-1, 0, 1], shape=(8, 8)).tocsr()
    b8 = np.array([1.0, 2.0, -1.0, 0.5, 3.0, -2.0, 1.5, 0.25])
    x_spd = spla.spsolve(A_spd.tocsc(), b8)

    # Symmetric indefinite 6x6
    A_sym_indef = sp.diags([1.0, -2.0, 1.0], [-1, 0, 1], shape=(6, 6)).tocsr()
    A_sym_indef = A_sym_indef + sp.diags([5.0, -4.0, 3.0, -5.0, 4.0, -3.0], 0)
    b6 = np.array([1.0, -2.0, 3.0, -1.0, 2.0, 0.5])
    x_sym_indef = spla.spsolve(A_sym_indef.tocsc(), b6)

    # Overdetermined 7x4 & underdetermined 3x6 least-squares
    A_over = sp.csr_matrix(
        [
            [2.0, 0.0, -1.0, 0.0],
            [0.0, 3.0, 0.0, 1.0],
            [1.0, -1.0, 2.0, 0.0],
            [0.0, 2.0, 0.5, -1.5],
            [-1.0, 0.0, 3.0, 2.0],
            [0.5, 1.0, 0.0, 2.5],
            [1.5, -0.5, 1.0, -1.0],
        ],
        dtype=float,
    )
    b_over = np.array([1.0, 2.0, -1.0, 0.5, 3.0, -2.0, 1.5])
    lsqr_over = spla.lsqr(A_over, b_over, atol=1e-12, btol=1e-12)
    lsqr_damp = spla.lsqr(A_over, b_over, damp=0.5, atol=1e-12, btol=1e-12)
    lsmr_over = spla.lsmr(A_over, b_over, atol=1e-12, btol=1e-12)
    lsmr_damp = spla.lsmr(A_over, b_over, damp=0.5, atol=1e-12, btol=1e-12)

    A_under = sp.csr_matrix(
        [
            [1.0, 2.0, 0.0, -1.0, 0.0, 0.5],
            [0.0, -1.0, 3.0, 0.0, 2.0, 0.0],
            [2.0, 0.0, 1.0, 1.5, -0.5, 1.0],
        ],
        dtype=float,
    )
    b_under = np.array([1.0, -2.0, 3.0])
    lsqr_under = spla.lsqr(A_under, b_under, atol=1e-12, btol=1e-12)
    lsmr_under = spla.lsmr(A_under, b_under, atol=1e-12, btol=1e-12)

    fixtures["krylov"] = {
        "A_spd": A_spd.toarray().tolist(),
        "b8": b8.tolist(),
        "x_spd": x_spd.tolist(),
        "A_sym_indef": A_sym_indef.toarray().tolist(),
        "b6": b6.tolist(),
        "x_sym_indef": x_sym_indef.tolist(),
        "A_over": A_over.toarray().tolist(),
        "b_over": b_over.tolist(),
        "lsqr_over_x": lsqr_over[0].tolist(),
        "lsqr_over_r1norm": float(lsqr_over[3]),
        "lsqr_damp_x": lsqr_damp[0].tolist(),
        "lsqr_damp_r2norm": float(lsqr_damp[4]),
        "lsmr_over_x": lsmr_over[0].tolist(),
        "lsmr_over_normr": float(lsmr_over[3]),
        "lsmr_damp_x": lsmr_damp[0].tolist(),
        "A_under": A_under.toarray().tolist(),
        "b_under": b_under.tolist(),
        "lsqr_under_x": lsqr_under[0].tolist(),
        "lsmr_under_x": lsmr_under[0].tolist(),
    }

    # 7. Matrix actions, norm estimation & sparse eigensolvers
    expm_vec = spla.expm_multiply(A_nonsym, b5)
    expm_mat = spla.expm_multiply(A_nonsym, B5_2)
    expm_seq = spla.expm_multiply(A_small, np.array([1.0, 2.0, -1.0]), start=0.0, stop=1.0, num=5)
    sqrtm_spd_b8 = (la.sqrtm(A_spd.toarray()) @ b8).real

    # LOBPCG standard & generalized on 12x12 SPD tridiagonal
    A_12 = sp.diags([-1.0, 4.0, -1.0], [-1, 0, 1], shape=(12, 12)).tocsr()
    B_12 = sp.diags([0.2, 2.0, 0.2], [-1, 0, 1], shape=(12, 12)).tocsr()
    eigs_12 = la.eigvalsh(A_12.toarray())
    eigs_12_gen = la.eigvalsh(A_12.toarray(), B_12.toarray())

    # Nonsymmetric 8x8 with complex conjugate eigenvalues for eigsSparse
    A_complex_eigs = np.zeros((8, 8), dtype=float)
    for i in range(8):
        A_complex_eigs[i, i] = (i + 1) * 1.5
    # Add 2x2 skew blocks creating complex eigenvalues
    A_complex_eigs[0, 1] = 2.0
    A_complex_eigs[1, 0] = -2.0
    A_complex_eigs[4, 5] = 3.0
    A_complex_eigs[5, 4] = -3.0
    A_complex_eigs[2, 3] = 0.5
    A_complex_eigs[6, 7] = 1.0
    A_complex_eigs[7, 6] = -0.5
    eigs_ns = la.eigvals(A_complex_eigs)
    eigs_ns_lm = sorted(eigs_ns, key=lambda z: abs(z), reverse=True)
    eigs_ns_sm = sorted(eigs_ns, key=lambda z: abs(z))
    eigs_ns_near_5 = sorted(eigs_ns, key=lambda z: abs(z - 5.0))

    fixtures["actions_and_eigen"] = {
        "onenorm_nonsym": float(spla.norm(A_nonsym, 1)),
        "expm_multiply_vec": expm_vec.tolist(),
        "expm_multiply_mat": expm_mat.tolist(),
        "expm_multiply_seq": expm_seq.tolist(),
        "sqrtm_spd_b8": sqrtm_spd_b8.tolist(),
        "A_12": A_12.toarray().tolist(),
        "B_12": B_12.toarray().tolist(),
        "eigs_12_largest3": eigs_12[-3:][::-1].tolist(),
        "eigs_12_smallest3": eigs_12[:3].tolist(),
        "eigs_12_gen_smallest2": eigs_12_gen[:2].tolist(),
        "A_complex_eigs": A_complex_eigs.tolist(),
        "eigs_ns_lm3": [{"re": float(z.real), "im": float(z.imag)} for z in eigs_ns_lm[:3]],
        "eigs_ns_sm2": [{"re": float(z.real), "im": float(z.imag)} for z in eigs_ns_sm[:2]],
        "eigs_ns_sigma5_2": [{"re": float(z.real), "im": float(z.imag)} for z in eigs_ns_near_5[:2]],
    }

    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} (scipy {scipy.__version__}, numpy {np.__version__})")


if __name__ == "__main__":
    main()
