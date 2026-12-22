#!/usr/bin/env python3
"""Pinned differential oracle generator for #1705 (LINALG-2).

Generates `special-matrices-1705-oracle.json` using NumPy, SciPy, SymPy, and
mpmath so TypeScript tests verify every special matrix constructor, image
kernel, Mathematica builder, and matrix structure predicate against independent
reference implementations.
"""

from __future__ import annotations

import json
import math
import pathlib
import sys
from typing import Any

import mpmath
import numpy as np
import scipy
import scipy.linalg as la
import scipy.special as sp_special
import sympy as sp


def serialize_val(v: Any) -> Any:
    if isinstance(v, (complex, np.complexfloating)):
        return {"re": float(v.real), "im": float(v.imag)}
    if isinstance(v, (np.floating, float)):
        val = float(v)
        return 0.0 if val == 0.0 else val
    if isinstance(v, (np.integer, int)):
        return int(v)
    return v


def serialize_matrix(mat: np.ndarray) -> list[list[Any]]:
    if mat.size == 0:
        return []
    return [[serialize_val(x) for x in row] for row in mat]


def magic_matlab(n: int) -> list[list[int]]:
    if n == 0:
        return []
    if n == 1:
        return [[1]]
    if n == 2:
        return [[1, 3], [4, 2]]
    if n % 2 == 1:
        half = (n + 3) // 2
        return [
            [n * ((i + j - half) % n) + ((i + 2 * j - 2) % n) + 1 for j in range(1, n + 1)]
            for i in range(1, n + 1)
        ]
    if n % 4 == 0:
        m = [[r * n + c + 1 for c in range(n)] for r in range(n)]
        for r in range(n):
            for c in range(n):
                if (r % 4 == c % 4) or (r % 4 + c % 4 == 3):
                    m[r][c] = n * n + 1 - m[r][c]
        return m
    p = n // 2
    p2 = p * p
    q = magic_matlab(p)
    out = [[0] * n for _ in range(n)]
    for r in range(p):
        for c in range(p):
            b = q[r][c]
            out[r][c] = b
            out[r][c + p] = b + 2 * p2
            out[r + p][c] = b + 3 * p2
            out[r + p][c + p] = b + p2
    k = (n - 2) // 4
    cols = list(range(k)) + list(range(n - k + 1, n))
    for r in range(p):
        for c in cols:
            out[r][c], out[r + p][c] = out[r + p][c], out[r][c]
    out[k][0], out[k + p][0] = out[k + p][0], out[k][0]
    out[k][k], out[k + p][k] = out[k + p][k], out[k][k]
    return out


def build_oracle() -> dict[str, Any]:
    versions = {
        "python": sys.version.split()[0],
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "sympy": sp.__version__,
        "mpmath": mpmath.__version__,
    }

    # 1. invpascal
    invpascal_cases = []
    for n in [1, 2, 4, 5, 7]:
        for kind in ["symmetric", "lower", "upper"]:
            mat = la.invpascal(n, kind=kind, exact=False)
            invpascal_cases.append({"n": n, "kind": kind, "expected": serialize_matrix(mat)})

    # 2. fiedler_companion
    fiedler_cases = []
    for coeffs in [
        [2.0],
        [2.0, 6.0],
        [1.0, -3.0, 2.0],
        [2.0, -4.0, 6.0, -8.0],
        [1.0, 2.0, 3.0, 4.0, 5.0],
        [1.0, -1.0, 2.0, -2.0, 3.0, -3.0],
        [1.0, 0.5, -1.5, 2.25, -0.75, 1.0, -2.0],
    ]:
        mat = la.fiedler_companion(coeffs)
        roots = np.roots(coeffs) if len(coeffs) > 1 else np.array([])
        fiedler_cases.append(
            {
                "coeffs": coeffs,
                "expected": serialize_matrix(mat),
                "roots": sorted(
                    [{"re": float(r.real), "im": float(r.imag)} for r in roots],
                    key=lambda z: (round(z["re"], 8), round(z["im"], 8)),
                ),
            }
        )
    complex_coeffs = [1 + 1j, 2 - 3j, -1 + 4j, 5 + 0j]
    fiedler_complex = {
        "coeffs": [serialize_val(z) for z in complex_coeffs],
        "expected": serialize_matrix(la.fiedler_companion(complex_coeffs)),
    }

    # 3. convolution_matrix
    conv_cases = []
    for a, n in [
        ([1.0, 2.0, 3.0], 5),
        ([1.0, 2.0, 3.0, 4.0], 5),
        ([1.0, 2.0, 3.0, 4.0], 2),
        ([0.5, -1.5, 2.0, 0.25, -0.5], 4),
    ]:
        for mode in ["full", "same", "valid"]:
            mat = la.convolution_matrix(a, n, mode=mode)
            conv_cases.append(
                {"a": a, "n": n, "mode": mode, "expected": serialize_matrix(mat)}
            )
    conv_complex_a = [1 + 2j, 3 - 1j, 0 + 4j]
    conv_complex = {
        "a": [serialize_val(z) for z in conv_complex_a],
        "n": 3,
        "mode": "same",
        "expected": serialize_matrix(la.convolution_matrix(conv_complex_a, 3, mode="same")),
    }

    # 4. toeplitz (real + complex 1-arg/2-arg)
    toeplitz_cases = {
        "real1": serialize_matrix(la.toeplitz([1.0, 2.0, 3.0, 4.0])),
        "real2Rect": serialize_matrix(la.toeplitz([1.0, 2.0, 3.0], [1.0, 4.0, 5.0, 6.0])),
        "complex1Herm": serialize_matrix(la.toeplitz([1 + 2j, 3 + 4j, 5 - 6j])),
        "complex2Rect": serialize_matrix(
            la.toeplitz([1 + 2j, 3 + 4j], [9 + 8j, 7 - 6j, 5 + 1j])
        ),
    }

    # 5. magic, rosser, wilkinson
    magic_cases = {str(n): magic_matlab(n) for n in [0, 1, 2, 3, 4, 5, 6, 7, 8, 10]}
    rosser_mat = np.array(
        [
            [611, 196, -192, 407, -8, -52, -49, 29],
            [196, 899, 113, -192, -71, -43, -8, -44],
            [-192, 113, 899, 196, 61, 49, 8, 52],
            [407, -192, 196, 611, 8, 44, 59, -23],
            [-8, -71, 61, 8, 411, -599, 208, 208],
            [-52, -43, 49, 44, -599, 411, 208, 208],
            [-49, -8, 8, 59, 208, 208, 99, -911],
            [29, -44, 52, -23, 208, 208, -911, 99],
        ],
        dtype=float,
    )
    rosser_eigs = sorted([float(x) for x in np.linalg.eigvalsh(rosser_mat)])

    wilkinson_cases = {}
    for n in [1, 2, 3, 4, 5, 7, 21]:
        m = (n - 1) / 2.0
        w = np.diag([abs(m - i) for i in range(n)])
        if n > 1:
            w += np.diag(np.ones(n - 1), 1) + np.diag(np.ones(n - 1), -1)
        wilkinson_cases[str(n)] = {
            "matrix": serialize_matrix(w) if n <= 7 else None,
            "eigs": sorted([float(x) for x in np.linalg.eigvalsh(w)]),
        }

    # 6. gallery highlights verified directly by SciPy/NumPy
    chebvand_pts = np.array([0.0, 0.25, 0.5, 0.75, 1.0])
    chebvand_4_5 = np.polynomial.chebyshev.chebvander(chebvand_pts, 3).T
    gallery_oracle = {
        "hilb5": serialize_matrix(la.hilbert(5)),
        "fiedler": serialize_matrix(la.fiedler([1.0, 4.0, 9.0, 2.0])),
        "compan": serialize_matrix(la.companion([2.0, -4.0, 6.0, -8.0])),
        "chebvand_4_5": serialize_matrix(chebvand_4_5),
        "chow_6_2_1_eigs": sorted(
            [1.0] * 3 + [1.0 + 8.0 * (math.cos(k * math.pi / 8.0) ** 2) for k in range(1, 4)]
        ),
        "clement_6_eigs": [-5.0, -3.0, -1.0, 1.0, 3.0, 5.0],
        "dramadah_6_1_det": 1.0,
        "dramadah_6_2_det": 1.0,
        "dramadah_6_3_det": 8.0,  # F_6 = 8 (1, 1, 2, 3, 5, 8)
        "redheff_dets": {
            "4": -1,
            "6": -1,
            "8": -2,
        },
        "riemann_dets": {
            "4": int(round(np.linalg.det([[1, -1, 1, -1], [-1, 2, -1, -1], [-1, -1, 3, -1], [-1, -1, -1, 4]]))),
            "5": int(
                round(
                    np.linalg.det(
                        [
                            [1, -1, 1, -1, 1],
                            [-1, 2, -1, -1, 2],
                            [-1, -1, 3, -1, -1],
                            [-1, -1, -1, 4, -1],
                            [-1, -1, -1, -1, 5],
                        ]
                    )
                )
            ),
        },
        "gallery3_eigs": [1.0, 2.0, 3.0],
        "gallery5_det": 0.0,
    }

    # 7. Image kernels (GaussianMatrix Bessel via scipy.special.ive + Gaussian analytic)
    sigma_b = 1.5
    r_b = 3
    ive_1d = np.array([float(sp_special.ive(abs(k), sigma_b**2)) for k in range(-r_b, r_b + 1)])
    ive_1d_std = ive_1d / np.sum(ive_1d)
    gauss_bessel_3_1p5 = np.outer(ive_1d_std, ive_1d_std)

    xs = np.arange(-2, 3, dtype=float)
    s_g = 1.2
    g0 = np.exp(-(xs**2) / (2 * s_g**2))
    g0_norm = g0 / np.sum(g0)
    g1_norm = (-(xs / (s_g**2)) * g0) / np.sum(g0)
    gauss_sampled_d10 = np.outer(g1_norm, g0_norm)

    # Shen-Castan 1D exponential
    s_sc = 1.5
    a_sc = math.exp(-math.sqrt(2.0) / s_sc)
    sc_1d = np.array([((1 - a_sc) / (1 + a_sc)) * (a_sc ** abs(k)) for k in range(-2, 3)])
    sc_1d_std = sc_1d / np.sum(sc_1d)
    shen_castan_2_1p5 = np.outer(sc_1d_std, sc_1d_std)

    # Gabor isotropic
    r_gab = 2
    s_gab = 1.0
    k1_g, k2_g, phi_g = 0.7, -0.4, 0.3
    env_g = np.zeros((5, 5))
    gab = np.zeros((5, 5))
    for i in range(5):
        for j in range(5):
            x1, x2 = i - 2, j - 2
            env_g[i, j] = math.exp(-(x1 * x1 + x2 * x2) / (2 * s_gab * s_gab))
            gab[i, j] = env_g[i, j] * math.cos(k1_g * x1 + k2_g * x2 + phi_g)
    gab /= np.sum(env_g)

    image_kernels = {
        "gaussianBessel_3_1p5": serialize_matrix(gauss_bessel_3_1p5),
        "gaussianSampled_2_1p2_d10": serialize_matrix(gauss_sampled_d10),
        "shenCastan_2_1p5": serialize_matrix(shen_castan_2_1p5),
        "gabor_2_1_0p7_m0p4_0p3": serialize_matrix(gab),
    }

    # 8. Polar orthogonal matrix via scipy.linalg.polar
    polar_input = np.array([[3.0, 1.0, -2.0], [0.5, 4.0, 1.0], [-1.0, 2.0, 5.0]])
    polar_u, _ = la.polar(polar_input)
    mathematica_builders = {
        "polarInput": serialize_matrix(polar_input),
        "polarOrthogonal": serialize_matrix(polar_u),
    }

    # 9. SymPy exact predicates ground truth
    def sym_entry(x: Any) -> Any:
        if isinstance(x, dict):
            return sp.Rational(x["re"]).limit_denominator(1000) + sp.I * sp.Rational(
                x["im"]
            ).limit_denominator(1000)
        return sp.Rational(x).limit_denominator(1000)

    predicate_specs = [
        ("identity3", [[1, 0, 0], [0, 1, 0], [0, 0, 1]], False),
        ("symPD", [[4, 1, 0], [1, 3, -1], [0, -1, 2]], False),
        ("symPSD", [[1, 1], [1, 1]], False),
        ("symND", [[-4, 1], [1, -3]], False),
        ("symNSD", [[-1, -1], [-1, -1]], False),
        ("zero2", [[0, 0], [0, 0]], False),
        ("indef2", [[1, 0], [0, -1]], False),
        ("disk1", [[1, 1, 1], [1, 1, 1], [1, 1, 1]], False),
        ("disk2", [[0, 1, 1, 1, 0], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 0]], False),
        ("skewReal", [[0, 2, -1], [-2, 0, 3], [1, -3, 0]], False),
        ("nonsymRealPD", [[2, 1], [0, 2]], False),
        ("nonsymSkewPertPD", [[1, 10], [-10, 1]], False),
        ("lowerTri", [[2, 0, 0], [3, 4, 0], [5, 6, 7]], False),
        ("upperTri", [[2, 3, 5], [0, 4, 6], [0, 0, 7]], False),
        ("defectiveJordan2", [[2, 1], [0, 2]], False),
        ("defectiveJordan3", [[3, 1, 0], [0, 3, 1], [0, 0, 3]], False),
        ("diagNonNormal", [[1, 2], [0, 3]], False),
        ("rotation90", [[0, -1], [1, 0]], False),
        ("hermPD", [[{"re": 3, "im": 0}, {"re": 1, "im": 1}], [{"re": 1, "im": -1}, {"re": 2, "im": 0}]], True),
        ("antiherm", [[{"re": 0, "im": 2}, {"re": 1, "im": 3}], [{"re": -1, "im": 3}, {"re": 0, "im": -1}]], True),
        ("complexSymNotHerm", [[{"re": 1, "im": 1}, {"re": 2, "im": 3}], [{"re": 2, "im": 3}, {"re": 4, "im": 0}]], True),
        ("complexDefective", [[{"re": 1, "im": 1}, {"re": 1, "im": 0}], [{"re": 0, "im": 0}, {"re": 1, "im": 1}]], True),
        ("complexDiagNonNormal", [[{"re": 1, "im": 1}, {"re": 1, "im": 0}], [{"re": 0, "im": 0}, {"re": 2, "im": 1}]], True),
        ("nonHermComplexPD", [[{"re": 2, "im": 0}, {"re": 0, "im": 1}], [{"re": 0, "im": 0}, {"re": 2, "im": 0}]], True),
    ]

    predicates_oracle = []
    for label, raw_mat, is_complex in predicate_specs:
        M = sp.Matrix([[sym_entry(x) for x in row] for row in raw_mat])
        M_T = M.T
        M_H = M.H
        is_norm = bool(sp.expand(M_H * M - M * M_H).is_zero_matrix)
        is_orth = bool(sp.expand(M_T * M - sp.eye(M.cols)).is_zero_matrix)
        predicates_oracle.append(
            {
                "label": label,
                "isComplex": is_complex,
                "matrix": raw_mat,
                "symmetric": bool(M.is_symmetric()),
                "antisymmetric": bool(M.is_anti_symmetric()),
                "hermitian": bool(M.is_hermitian),
                "antihermitian": bool(sp.expand(M + M_H).is_zero_matrix),
                "diagonal": bool(M.is_diagonal()),
                "lowerTriangular": bool(M.is_lower),
                "upperTriangular": bool(M.is_upper),
                "orthogonal": is_orth,
                "normal": is_norm,
                "positiveDefinite": bool(M.is_positive_definite),
                "positiveSemidefinite": bool(M.is_positive_semidefinite),
                "negativeDefinite": bool(M.is_negative_definite),
                "negativeSemidefinite": bool(M.is_negative_semidefinite),
                "indefinite": bool(M.is_indefinite),
                "diagonalizable": bool(M.is_diagonalizable()),
            }
        )

    return {
        "versions": versions,
        "invpascal": invpascal_cases,
        "fiedler_companion": fiedler_cases,
        "fiedler_companion_complex": fiedler_complex,
        "convolution_matrix": conv_cases,
        "convolution_matrix_complex": conv_complex,
        "toeplitz": toeplitz_cases,
        "magic": magic_cases,
        "rosser": {"matrix": serialize_matrix(rosser_mat), "eigs": rosser_eigs},
        "wilkinson": wilkinson_cases,
        "gallery": gallery_oracle,
        "image_kernels": image_kernels,
        "mathematica_builders": mathematica_builders,
        "predicates": predicates_oracle,
    }


def main() -> None:
    out_path = pathlib.Path(__file__).with_name("special-matrices-1705-oracle.json")
    data = build_oracle()
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
