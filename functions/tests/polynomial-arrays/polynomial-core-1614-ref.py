#!/usr/bin/env python3
"""
Differential oracle fixture generator for GitHub issue #1614 (FN-POLY-1):
Polynomial core: roots of any degree and power-basis series arithmetic.

Generates `polynomial-core-1614-ref.json` using:
- NumPy (`numpy.polynomial.polynomial` and legacy `numpy.roots`/`poly`/`polyfit`/`poly1d`/`vander`)
- SciPy (`scipy.linalg.eig` for `polyeig`, `scipy.signal.deconvolve`)
- SymPy (exact symbolic checks for product/quotient derivatives and polynomial identities)

Run from repo root:
    python3 functions/tests/polynomial-arrays/polynomial-core-1614-ref.py
"""
from __future__ import annotations

import json
from pathlib import Path
import numpy as np
import numpy.polynomial.polynomial as P
import scipy
import scipy.linalg
import scipy.signal
import sympy as sp


def enc_complex(z) -> dict[str, float]:
    c = complex(z)
    re = 0.0 if c.real == 0.0 else float(c.real)
    im = 0.0 if c.imag == 0.0 else float(c.imag)
    return {"re": re, "im": im}


def enc_complex_list(arr) -> list[dict[str, float]]:
    return [enc_complex(z) for z in arr]


def matlab_conv(u: list[float], v: list[float], shape: str = "full") -> list[float]:
    ua = np.asarray(u, dtype=float)
    va = np.asarray(v, dtype=float)
    if ua.size == 0 or va.size == 0:
        return []
    full = np.convolve(ua, va, mode="full")
    if shape == "full":
        return full.tolist()
    if shape == "same":
        start = va.size // 2
        return full[start : start + ua.size].tolist()
    if shape == "valid":
        if ua.size < va.size:
            return []
        return full[va.size - 1 : ua.size].tolist()
    raise ValueError(shape)


def matlab_deconv_lsq(
    u: list[float], v: list[float], shape: str = "full", reg: float = 0.0
) -> dict[str, list[float]]:
    ua = np.asarray(u, dtype=float)
    va = np.asarray(v, dtype=float)
    nu, nv = ua.size, va.size
    if shape == "full":
        nq = nu - nv + 1
        offset = 0
    elif shape == "same":
        nq = nu
        offset = nv // 2
    elif shape == "valid":
        nq = nu + nv - 1
        offset = nv - 1
    else:
        raise ValueError(shape)

    T = np.zeros((nu, nq), dtype=float)
    for i in range(nu):
        for j in range(nq):
            k = i + offset - j
            if 0 <= k < nv:
                T[i, j] = va[k]

    if reg > 0.0:
        A = np.vstack([T, np.sqrt(reg) * np.eye(nq)])
        b = np.concatenate([ua, np.zeros(nq)])
    else:
        A = T
        b = ua

    q, *_ = np.linalg.lstsq(A, b, rcond=None)
    recon = np.asarray(matlab_conv(q.tolist(), v, shape), dtype=float)
    r = ua - recon
    return {"quotient": q.tolist(), "remainder": r.tolist()}


def solve_polyeig_scipy(mats: list[list[list[float]]]) -> list[dict[str, float]]:
    arrs = [np.asarray(m, dtype=float) for m in mats]
    p = len(arrs) - 1
    n = arrs[0].shape[0]
    dim = p * n
    C0 = np.zeros((dim, dim), dtype=float)
    C1 = np.zeros((dim, dim), dtype=float)
    for k in range(p - 1):
        C0[k * n : (k + 1) * n, (k + 1) * n : (k + 2) * n] = np.eye(n)
        C1[k * n : (k + 1) * n, k * n : (k + 1) * n] = np.eye(n)
    for k in range(p):
        C0[(p - 1) * n :, k * n : (k + 1) * n] = -arrs[k]
    C1[(p - 1) * n :, (p - 1) * n :] = arrs[p]
    vals = scipy.linalg.eigvals(C0, C1)
    out = []
    for z in vals:
        if np.isinf(z) or abs(z) > 1e12:
            out.append({"re": "inf", "im": 0.0})
        else:
            out.append(enc_complex(z))
    return out


def polyvalm_ref(p_desc: list[float], A: list[list[float]]) -> list[list[float]]:
    Am = np.asarray(A, dtype=float)
    n = Am.shape[0]
    R = np.zeros((n, n), dtype=float)
    if len(p_desc) > 0:
        R = p_desc[0] * np.eye(n)
        for c in p_desc[1:]:
            R = R @ Am + c * np.eye(n)
    return R.tolist()


def main() -> None:
    x_sym = sp.Symbol("x")

    # 1. conv
    conv_cases = []
    for u, v in [
        ([1.0, 2.0, 3.0], [1.0, 1.0]),
        ([1.0, 2.0, 3.0, 4.0], [1.0, 2.0]),
        ([1.0, 2.0, 3.0, 4.0, 5.0], [1.0, 1.0, 1.0]),
        ([1.0, 2.0], [1.0, 2.0, 3.0, 4.0]),
        ([2.5, -1.5, 0.5], [-0.5, 3.0, 2.0, -1.0]),
    ]:
        for shape in ("full", "same", "valid"):
            conv_cases.append({"u": u, "v": v, "shape": shape, "expected": matlab_conv(u, v, shape)})

    # 2. deconv
    deconv_long = []
    for u, v in [
        ([1.0, 3.0, 2.0], [1.0, 1.0]),
        ([1.0, 0.0, 0.0, -1.0], [1.0, -1.0]),
        ([2.0, 5.0, 3.0, 7.0], [1.0, 2.0]),
        ([1.0, -6.0, 11.0, -6.0], [1.0, -3.0, 2.0]),
    ]:
        q, r = scipy.signal.deconvolve(u, v)
        deconv_long.append({"u": u, "v": v, "quotient": q.tolist(), "remainder": r.tolist()})

    deconv_lsq = [
        {
            "u": matlab_conv([1.0, -2.0, 3.0, 0.5], [1.0, 0.5, -0.25], "full"),
            "v": [1.0, 0.5, -0.25],
            "shape": "full",
            "reg": 0.0,
            **matlab_deconv_lsq(
                matlab_conv([1.0, -2.0, 3.0, 0.5], [1.0, 0.5, -0.25], "full"),
                [1.0, 0.5, -0.25],
                "full",
                0.0,
            ),
        },
        {
            "u": [3.0, 6.0, 9.0, 7.0],
            "v": [1.0, 1.0, 1.0],
            "shape": "same",
            "reg": 0.0,
            **matlab_deconv_lsq([3.0, 6.0, 9.0, 7.0], [1.0, 1.0, 1.0], "same", 0.0),
        },
        {
            "u": [3.0, 6.0, 9.0, 7.0],
            "v": [1.0, 1.0, 1.0],
            "shape": "same",
            "reg": 0.25,
            **matlab_deconv_lsq([3.0, 6.0, 9.0, 7.0], [1.0, 1.0, 1.0], "same", 0.25),
        },
        {
            "u": [6.0, 9.0],
            "v": [1.0, 1.0, 1.0],
            "shape": "valid",
            "reg": 0.0,
            **matlab_deconv_lsq([6.0, 9.0], [1.0, 1.0, 1.0], "valid", 0.0),
        },
    ]

    # 3. polyfit
    xf = np.array([0.0, 1.0, 2.0, 3.0, 4.0, 5.0])
    yf = np.array([1.2, 2.8, 7.1, 13.0, 20.8, 31.2])
    wf = np.array([1.0, 2.0, 1.5, 2.0, 1.0, 0.5])

    c_asc, info_asc = P.polyfit(xf, yf, 2, full=True)
    c_asc_w, info_asc_w = P.polyfit(xf, yf, 2, w=wf, full=True)
    p_desc, cov_scaled = np.polyfit(xf, yf, 2, cov=True)
    p_desc_u, cov_unscaled = np.polyfit(xf, yf, 2, cov="unscaled")
    p_desc_w, cov_w_scaled = np.polyfit(xf, yf, 2, w=wf, cov=True)
    p_desc_wu, cov_w_unscaled = np.polyfit(xf, yf, 2, w=wf, cov="unscaled")

    mu0 = float(np.mean(xf))
    mu1 = float(np.std(xf, ddof=1))
    xhat = (xf - mu0) / mu1
    p_norm_desc, res_norm, rank_norm, sv_norm, rcond_norm = np.polyfit(xhat, yf, 2, full=True)
    c_exact, info_exact = P.polyfit([0.0, 1.0, 2.0], [1.0, 3.0, 7.0], 2, full=True)
    c_rankdef, info_rankdef = P.polyfit([1.0, 1.0, 1.0, 1.0], [2.0, 4.0, 6.0, 8.0], 2, full=True)

    polyfit_data = {
        "x": xf.tolist(),
        "y": yf.tolist(),
        "w": wf.tolist(),
        "ascUnweighted": {
            "deg": 2,
            "coefficients": c_asc.tolist(),
            "residuals": info_asc[0].tolist(),
            "rank": int(info_asc[1]),
            "singularValues": info_asc[2].tolist(),
            "rcond": float(info_asc[3]),
        },
        "ascWeighted": {
            "deg": 2,
            "coefficients": c_asc_w.tolist(),
            "residuals": info_asc_w[0].tolist(),
            "rank": int(info_asc_w[1]),
            "singularValues": info_asc_w[2].tolist(),
            "rcond": float(info_asc_w[3]),
        },
        "descCovScaled": {
            "deg": 2,
            "coefficients": p_desc.tolist(),
            "cov": cov_scaled.tolist(),
        },
        "descCovUnscaled": {
            "deg": 2,
            "coefficients": p_desc_u.tolist(),
            "cov": cov_unscaled.tolist(),
        },
        "descWeightedCovScaled": {
            "deg": 2,
            "coefficients": p_desc_w.tolist(),
            "cov": cov_w_scaled.tolist(),
        },
        "descWeightedCovUnscaled": {
            "deg": 2,
            "coefficients": p_desc_wu.tolist(),
            "cov": cov_w_unscaled.tolist(),
        },
        "matlabNormalized": {
            "deg": 2,
            "coefficientsDesc": p_norm_desc.tolist(),
            "mu": [mu0, mu1],
            "normr": float(np.sqrt(res_norm[0])),
            "df": int(len(xf) - 3),
        },
        "exactInterp": {
            "x": [0.0, 1.0, 2.0],
            "y": [1.0, 3.0, 7.0],
            "deg": 2,
            "coefficients": c_exact.tolist(),
            "residuals": info_exact[0].tolist(),
            "rank": int(info_exact[1]),
        },
        "rankDeficient": {
            "x": [1.0, 1.0, 1.0, 1.0],
            "y": [2.0, 4.0, 6.0, 8.0],
            "deg": 2,
            "coefficients": c_rankdef.tolist(),
            "residuals": info_rankdef[0].tolist(),
            "rank": int(info_rankdef[1]),
            "singularValues": info_rankdef[2].tolist(),
        },
    }

    # 4 & 6. polyroots (ascending) and roots (descending)
    wilk6_asc = P.polyfromroots([1.0, 2.0, 3.0, 4.0, 5.0, 6.0]).tolist()
    deg8_asc = [1.0, -2.0, 3.0, -4.0, 5.0, -6.0, 7.0, -8.0, 1.0]
    polyroots_cases = []
    for c in [
        [5.0],
        [0.0, 0.0, 0.0],
        [1.0, 2.0],
        [2.0, -3.0, 1.0],
        [1.0, 0.0, 1.0],
        [1.0, -2.0, 1.0],
        [-6.0, 11.0, -6.0, 1.0],
        [1.0, 0.0, 0.0, 0.0, 1.0],
        [0.0, 0.0, -4.0, 0.0, 1.0],
        [2.0, -3.0, 1.0, 0.0, 0.0],
        [1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
        wilk6_asc,
        deg8_asc,
        [1e-16, 0.0, 0.0, 0.0, 1.0],
    ]:
        polyroots_cases.append({"c": c, "roots": enc_complex_list(P.polyroots(c))})

    # Complex-coefficient polynomial roots
    c_complex = [1.0 + 2.0j, -3.0 + 1.0j, 2.0 - 1.0j, 1.0 + 0.0j]
    polyroots_complex_case = {
        "c": enc_complex_list(c_complex),
        "roots": enc_complex_list(P.polyroots(c_complex)),
    }

    roots_desc_cases = []
    for p in [
        [],
        [5.0],
        [0.0, 0.0],
        [2.0, 1.0],
        [1.0, -3.0, 2.0],
        [1.0, 0.0, 1.0],
        [1.0, -6.0, 11.0, -6.0],
        [1.0, 0.0, 0.0, 0.0, 1.0],
        [0.0, 0.0, 1.0, -3.0, 2.0],
        [1.0, -3.0, 2.0, 0.0, 0.0],
        list(reversed(wilk6_asc)),
        list(reversed(deg8_asc)),
    ]:
        roots_desc_cases.append({"p": p, "roots": enc_complex_list(np.roots(p))})

    # 7 & 11. poly (descending) and polyfromroots (ascending)
    poly_from_roots_cases = []
    for r in [
        [],
        [3.0],
        [1.0, 2.0],
        [1.0, 2.0, 3.0, 4.0],
        [-1.0, -1.0, 2.0, 0.0],
    ]:
        poly_from_roots_cases.append(
            {
                "roots": r,
                "asc": P.polyfromroots(r).tolist(),
                "desc": np.atleast_1d(np.poly(r)).tolist(),
            }
        )

    poly_complex_conj_roots = [1.0 + 2.0j, 1.0 - 2.0j, -3.0 + 0.0j]
    poly_complex_nonconj_roots = [1.0 + 1.0j, 2.0 + 0.0j]
    poly_complex_cases = {
        "conjugateClosed": {
            "roots": enc_complex_list(poly_complex_conj_roots),
            "ascReal": np.real(P.polyfromroots(poly_complex_conj_roots)).tolist(),
            "descReal": np.real(np.poly(poly_complex_conj_roots)).tolist(),
        },
        "nonConjugate": {
            "roots": enc_complex_list(poly_complex_nonconj_roots),
            "ascComplex": enc_complex_list(P.polyfromroots(poly_complex_nonconj_roots)),
            "descComplex": enc_complex_list(np.poly(poly_complex_nonconj_roots)),
        },
    }

    poly_matrix_cases = []
    for A in [
        [[5.0]],
        [[2.0, 1.0], [1.0, 2.0]],
        [[0.0, -1.0], [1.0, 0.0]],
        [[1.0, 2.0, 3.0], [0.0, 4.0, 5.0], [1.0, 0.0, 6.0]],
        [[2.0, -1.0, 0.0, 1.0], [1.0, 3.0, -2.0, 0.0], [0.0, 1.0, 1.0, 2.0], [-1.0, 0.0, 2.0, 4.0]],
    ]:
        poly_matrix_cases.append({"A": A, "desc": np.poly(A).tolist()})

    # 8. polyder
    polyder_cases = [
        {"c": [1.0, 2.0, 3.0], "m": 1, "scl": 1.0, "expected": P.polyder([1.0, 2.0, 3.0], m=1, scl=1.0).tolist()},
        {"c": [1.0, 2.0, 3.0, 4.0], "m": 2, "scl": 3.0, "expected": P.polyder([1.0, 2.0, 3.0, 4.0], m=2, scl=3.0).tolist()},
        {"c": [1.0, 2.0, 3.0], "m": 5, "scl": 2.0, "expected": P.polyder([1.0, 2.0, 3.0], m=5, scl=2.0).tolist()},
        {"c": [1.0, 2.0, 3.0], "m": 0, "scl": 5.0, "expected": P.polyder([1.0, 2.0, 3.0], m=0, scl=5.0).tolist()},
    ]
    polyder_2d = {
        "c": [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]],
        "axis0": P.polyder([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]], m=1, scl=2.0, axis=0).tolist(),
        "axis1": P.polyder([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]], m=1, scl=2.0, axis=1).tolist(),
    }
    # SymPy product & quotient derivative (ascending)
    a_p = 1 + 2 * x_sym + 3 * x_sym**2
    b_p = 2 - x_sym + x_sym**2
    prod_d = sp.Poly(sp.diff(a_p * b_p, x_sym), x_sym).all_coeffs()[::-1]
    q_num = sp.Poly(sp.expand(sp.diff(a_p, x_sym) * b_p - a_p * sp.diff(b_p, x_sym)), x_sym).all_coeffs()[::-1]
    q_den = sp.Poly(sp.expand(b_p**2), x_sym).all_coeffs()[::-1]
    polyder_binary = {
        "a": [1.0, 2.0, 3.0],
        "b": [2.0, -1.0, 1.0],
        "productAsc": [float(v) for v in prod_d],
        "quotientNumAsc": [float(v) for v in q_num],
        "quotientDenAsc": [float(v) for v in q_den],
    }

    # 9. polydiv
    polydiv_cases = []
    for c1, c2 in [
        ([1.0, 2.0, 1.0], [1.0, 1.0]),
        ([1.0, 2.0], [1.0, 2.0, 3.0]),
        ([3.0, -2.0, 5.0, 4.0], [1.0, 2.0]),
        ([1.0, 0.0, 0.0, 0.0, -1.0], [-1.0, 1.0]),
        ([5.0, 10.0, 15.0], [5.0]),
    ]:
        q, r = P.polydiv(c1, c2)
        qd, rd = np.polydiv(list(reversed(c1)), list(reversed(c2)))
        polydiv_cases.append(
            {
                "c1": c1,
                "c2": c2,
                "asc": {"quotient": q.tolist(), "remainder": r.tolist()},
                "desc": {"quotient": qd.tolist(), "remainder": rd.tolist()},
            }
        )

    # 10. polyeig
    polyeig_cases = []
    for name, mats in [
        ("linear", [[[2.0, 1.0], [1.0, 3.0]], [[-1.0, 0.0], [0.0, -2.0]]]),
        (
            "quadratic_damped",
            [
                [[4.0, -1.0], [-1.0, 3.0]],
                [[1.0, 0.2], [0.2, 0.5]],
                [[2.0, 0.0], [0.0, 1.0]],
            ],
        ),
        (
            "cubic_2x2",
            [
                [[1.0, 2.0], [0.0, 1.0]],
                [[-2.0, 0.0], [1.0, -1.0]],
                [[0.5, 1.0], [-0.5, 2.0]],
                [[1.0, 0.0], [0.0, 1.0]],
            ],
        ),
        (
            "singular_Ap",
            [
                [[2.0, 1.0], [1.0, 3.0]],
                [[1.0, 0.0], [0.0, 1.0]],
                [[1.0, 0.0], [0.0, 0.0]],
            ],
        ),
        (
            "both_A0_Ap_singular",
            [
                [[0.0, 0.0], [0.0, 2.0]],
                [[1.0, 1.0], [1.0, 3.0]],
                [[1.0, 0.0], [0.0, 0.0]],
            ],
        ),
    ]:
        polyeig_cases.append({"name": name, "matrices": mats, "values": solve_polyeig_scipy(mats)})

    # 12. polyint
    polyint_cases = [
        {"c": [1.0, 2.0, 3.0], "m": 1, "k": [], "lbnd": 0.0, "scl": 1.0, "expected": P.polyint([1.0, 2.0, 3.0]).tolist()},
        {"c": [1.0, 2.0, 3.0], "m": 1, "k": 5.0, "lbnd": 1.0, "scl": 2.0, "expected": P.polyint([1.0, 2.0, 3.0], m=1, k=5.0, lbnd=1.0, scl=2.0).tolist()},
        {"c": [1.0, 2.0, 3.0], "m": 2, "k": [5.0, 7.0], "lbnd": 1.0, "scl": 2.0, "expected": P.polyint([1.0, 2.0, 3.0], m=2, k=[5.0, 7.0], lbnd=1.0, scl=2.0).tolist()},
        {"c": [1.0, 2.0], "m": 2, "k": 5.0, "lbnd": 0.0, "scl": 1.0, "expected": P.polyint([1.0, 2.0], m=2, k=5.0).tolist()},
        {"c": [1.0, 2.0, 3.0], "m": 0, "k": [], "lbnd": 0.0, "scl": 1.0, "expected": P.polyint([1.0, 2.0, 3.0], m=0).tolist()},
    ]
    polyint_2d = {
        "c": [[1.0, 2.0], [3.0, 4.0]],
        "axis0": P.polyint([[1.0, 2.0], [3.0, 4.0]], m=1, k=[5.0], lbnd=1.0, scl=2.0, axis=0).tolist(),
        "axis1": P.polyint([[1.0, 2.0], [3.0, 4.0]], m=1, k=[5.0], lbnd=1.0, scl=2.0, axis=1).tolist(),
    }
    polyint_desc = {
        "p": [3.0, 2.0, 1.0],
        "m": 2,
        "k": [4.0, 5.0],
        "expected": np.polyint([3.0, 2.0, 1.0], m=2, k=[4.0, 5.0]).tolist(),
    }

    # 13, 16, 21. polysub, polyadd, polymul
    arith_cases = []
    for a, b in [
        ([1.0, 2.0], [3.0, 4.0, 5.0]),
        ([1.0, 2.0, 3.0], [1.0, 2.0, 3.0]),
        ([-2.5, 0.0, 4.0], [1.5, -3.0]),
    ]:
        arith_cases.append(
            {
                "a": a,
                "b": b,
                "add": P.polyadd(a, b).tolist(),
                "sub": P.polysub(a, b).tolist(),
                "mul": P.polymul(a, b).tolist(),
            }
        )

    # 14. polyvalm
    A_m = [[2.0, 1.0], [-1.0, 3.0]]
    A_m3 = [[1.0, 2.0, 0.0], [0.0, -1.0, 1.0], [2.0, 0.0, 3.0]]
    polyvalm_cases = [
        {"p": [1.0, -3.0, 2.0], "A": A_m, "expected": polyvalm_ref([1.0, -3.0, 2.0], A_m)},
        {"p": [2.0, -1.0, 3.0, -5.0], "A": A_m3, "expected": polyvalm_ref([2.0, -1.0, 3.0, -5.0], A_m3)},
        {"p": [7.0], "A": A_m, "expected": polyvalm_ref([7.0], A_m)},
    ]

    # 15. poly1d
    p1 = np.poly1d([1.0, -3.0, 2.0])
    p2 = np.poly1d([2.0, 1.0])
    q1d, r1d = p1 / p2
    poly1d_data = {
        "p1": p1.c.tolist(),
        "p2": p2.c.tolist(),
        "evalScalar": float(p1(4.5)),
        "evalArray": p1([0.0, 1.0, 2.0, 4.5]).tolist(),
        "add": (p1 + p2).c.tolist(),
        "sub": (p1 - p2).c.tolist(),
        "mul": (p1 * p2).c.tolist(),
        "divQ": q1d.c.tolist(),
        "divR": r1d.c.tolist(),
        "pow3": (p2**3).c.tolist(),
        "deriv1": p1.deriv(1).c.tolist(),
        "deriv2": p1.deriv(2).c.tolist(),
        "integ1": p1.integ(1, k=5.0).c.tolist(),
        "fromRoots": np.poly1d([1.0, 2.0, 3.0], r=True).c.tolist(),
    }

    # 17. polycompanion
    polycompanion_cases = [
        {"c": [1.0, 2.0], "expected": P.polycompanion([1.0, 2.0]).tolist()},
        {"c": [1.0, 2.0, 3.0], "expected": P.polycompanion([1.0, 2.0, 3.0]).tolist()},
        {"c": [2.0, 3.0, 4.0, 5.0], "expected": P.polycompanion([2.0, 3.0, 4.0, 5.0]).tolist()},
        {"c": [1.0, 2.0, 0.0], "expected": P.polycompanion([1.0, 2.0, 0.0]).tolist()},
    ]

    # 18-28. grid, line, mulx, pow, trim, val2d/3d/nd, valfromroots
    c2 = [[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]]
    c3 = [[[1.0, 2.0], [3.0, 4.0]], [[5.0, 6.0], [7.0, 8.0]]]
    c4 = np.arange(1.0, 17.0).reshape(2, 2, 2, 2).tolist()

    multivar_data = {
        "c2": c2,
        "c3": c3,
        "c4": c4,
        "polyval2dScalar": float(P.polyval2d(2.0, 3.0, c2)),
        "polyval2d1D": P.polyval2d([1.0, 2.0, -1.5], [3.0, 4.0, 0.5], c2).tolist(),
        "polyval2d2D": P.polyval2d([[1.0, 2.0], [3.0, 4.0]], [[5.0, 6.0], [7.0, 8.0]], c2).tolist(),
        "polyval3dScalar": float(P.polyval3d(2.0, 3.0, 4.0, c3)),
        "polyval3d1D": P.polyval3d([1.0, 2.0, -0.5], [3.0, 4.0, 1.5], [5.0, 6.0, -2.0], c3).tolist(),
        "polyvalnd1DScalar": float(np.asarray(P.polyvalnd([2.0], [1.0, 2.0, 3.0]))),
        "polyvalnd2DScalar": float(np.asarray(P.polyvalnd([2.0, 3.0], c2))),
        "polyvalnd2D1D": np.asarray(P.polyvalnd([[1.0, 2.0], [3.0, 4.0]], c2)).tolist(),
        "polyvalnd3D1D": np.asarray(P.polyvalnd([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]], c3)).tolist(),
        "polyvalnd4DScalar": float(np.asarray(P.polyvalnd([2.0, 3.0, 4.0, 5.0], c4))),
        "polygrid2dScalarScalar": float(np.asarray(P.polygrid2d(2.0, 3.0, c2))),
        "polygrid2d1DScalar": np.asarray(P.polygrid2d([1.0, 2.0], 3.0, c2)).tolist(),
        "polygrid2dScalar1D": np.asarray(P.polygrid2d(2.0, [3.0, 4.0], c2)).tolist(),
        "polygrid2d1D1D": np.asarray(P.polygrid2d([1.0, 2.0], [3.0, 4.0, 5.0], c2)).tolist(),
        "polygrid3dScalar1D1D": np.asarray(P.polygrid3d(2.0, [3.0, 4.0], [5.0, 6.0], c3)).tolist(),
        "polygrid3d1D1D1D": np.asarray(P.polygrid3d([1.0, 2.0], [3.0, 4.0], [5.0, 6.0], c3)).tolist(),
        "polyvalfromrootsScalar": float(P.polyvalfromroots(5.0, [1.0, 2.0, 3.0])),
        "polyvalfromroots1D": P.polyvalfromroots([0.0, 1.0, 2.0, 4.0], [1.0, 2.0, 3.0]).tolist(),
        "polyvalfromroots2DX": P.polyvalfromroots([[0.0, 1.0], [2.0, 4.0]], [1.0, 2.0, 3.0]).tolist(),
        "polyvalfromrootsEmpty": float(P.polyvalfromroots(3.5, [])),
        "polyvalfromrootsComplex": enc_complex(P.polyvalfromroots(2.0 + 1.0j, [1.0 - 1.0j, -2.0 + 3.0j])),
        "polyvalfromroots2DRTensorTrue": P.polyvalfromroots([0.0, 5.0], [[1.0, 2.0], [3.0, 4.0]], tensor=True).tolist(),
        "polyvalfromroots2DRTensorFalse": P.polyvalfromroots([0.0, 5.0], [[1.0, 2.0], [3.0, 4.0]], tensor=False).tolist(),
    }

    series_misc = {
        "polyline": [
            {"off": 3.0, "scl": 0.0, "expected": P.polyline(3.0, 0.0).tolist()},
            {"off": 3.0, "scl": 2.5, "expected": P.polyline(3.0, 2.5).tolist()},
        ],
        "polymulx": [
            {"c": [0.0], "expected": P.polymulx([0.0]).tolist()},
            {"c": [0.0, 0.0], "expected": P.polymulx([0.0, 0.0]).tolist()},
            {"c": [1.0, 2.0, 0.0], "expected": P.polymulx([1.0, 2.0, 0.0]).tolist()},
            {"c": [1.0, 2.0, 3.0], "expected": P.polymulx([1.0, 2.0, 3.0]).tolist()},
        ],
        "polypow": [
            {"c": [1.0, 1.0], "pow": 0, "expected": P.polypow([1.0, 1.0], 0).tolist()},
            {"c": [1.0, 1.0], "pow": 1, "expected": P.polypow([1.0, 1.0], 1).tolist()},
            {"c": [1.0, 1.0], "pow": 4, "expected": P.polypow([1.0, 1.0], 4).tolist()},
            {"c": [2.0, -1.0, 3.0], "pow": 3, "expected": P.polypow([2.0, -1.0, 3.0], 3).tolist()},
            {"c": [3.0], "pow": 5, "expected": P.polypow([3.0], 5).tolist()},
            {"c": [0.0], "pow": 3, "expected": P.polypow([0.0], 3).tolist()},
        ],
        "polytrim": [
            {"c": [1.0, 2.0, 0.0, 0.0], "tol": 0.0, "expected": P.polytrim([1.0, 2.0, 0.0, 0.0], 0.0).tolist()},
            {"c": [0.0, 0.0, 0.0], "tol": 0.0, "expected": P.polytrim([0.0, 0.0, 0.0], 0.0).tolist()},
            {"c": [1.0, 2.0, 1e-12, -5e-13], "tol": 1e-9, "expected": P.polytrim([1.0, 2.0, 1e-12, -5e-13], 1e-9).tolist()},
            {"c": [0.001, 0.002], "tol": 0.01, "expected": P.polytrim([0.001, 0.002], 0.01).tolist()},
        ],
    }

    # 29-31. vander, polyvander, polyvander2d, polyvander3d
    vander_data = {
        "vanderDefault": np.vander([1.0, 2.0, 3.0]).tolist(),
        "vanderIncreasing": np.vander([1.0, 2.0, 3.0], increasing=True).tolist(),
        "vanderN2Increasing": np.vander([1.0, 2.0, 3.0], N=2, increasing=True).tolist(),
        "vanderN4Decreasing": np.vander([1.0, 2.0, 3.0], N=4, increasing=False).tolist(),
        "polyvanderScalar": P.polyvander(2.0, 3).tolist(),
        "polyvander1D": P.polyvander([1.0, 2.0, -3.0], 3).tolist(),
        "polyvander2DX": P.polyvander([[1.0, 2.0], [3.0, 4.0]], 2).tolist(),
        "polyvander2dScalar": P.polyvander2d(2.0, 3.0, [1, 1]).tolist(),
        "polyvander2d1D": P.polyvander2d([1.0, 2.0], [3.0, 4.0], [1, 2]).tolist(),
        "polyvander2d2DX": P.polyvander2d([[1.0, 2.0]], [[3.0, 4.0]], [1, 1]).tolist(),
        "polyvander3dScalar": P.polyvander3d(2.0, 3.0, 4.0, [1, 1, 1]).tolist(),
        "polyvander3d1D": P.polyvander3d([1.0, 2.0], [3.0, 4.0], [5.0, 6.0], [1, 1, 2]).tolist(),
    }

    # 5. polyval descending & complex
    polyval_extra = {
        "ascScalar": float(P.polyval(2.5, [1.0, -2.0, 3.0, 0.5])),
        "descScalar": float(np.polyval([0.5, 3.0, -2.0, 1.0], 2.5)),
        "descArray": np.polyval([0.5, 3.0, -2.0, 1.0], [-1.0, 0.0, 2.5]).tolist(),
        "ascComplex": enc_complex(P.polyval(1.5 - 2.0j, [1.0, -2.0, 3.0, 0.5])),
    }

    fixture = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
        },
        "conv": conv_cases,
        "deconvLong": deconv_long,
        "deconvLeastSquares": deconv_lsq,
        "polyfit": polyfit_data,
        "polyroots": polyroots_cases,
        "polyrootsComplex": polyroots_complex_case,
        "roots": roots_desc_cases,
        "polyFromRoots": poly_from_roots_cases,
        "polyComplex": poly_complex_cases,
        "polyMatrix": poly_matrix_cases,
        "polyder": polyder_cases,
        "polyder2D": polyder_2d,
        "polyderBinary": polyder_binary,
        "polydiv": polydiv_cases,
        "polyeig": polyeig_cases,
        "polyint": polyint_cases,
        "polyint2D": polyint_2d,
        "polyintDesc": polyint_desc,
        "arith": arith_cases,
        "polyvalm": polyvalm_cases,
        "poly1d": poly1d_data,
        "polycompanion": polycompanion_cases,
        "multivar": multivar_data,
        "seriesMisc": series_misc,
        "vander": vander_data,
        "polyvalExtra": polyval_extra,
    }

    out_path = Path(__file__).with_name("polynomial-core-1614-ref.json")
    out_path.write_text(json.dumps(fixture, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
