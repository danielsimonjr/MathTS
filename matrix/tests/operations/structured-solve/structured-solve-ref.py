#!/usr/bin/env python3
"""Pinned SciPy fixtures for the banded, circulant and Toeplitz solvers, the orthogonal factors and
the matrix functions of issue #1704 (LINALG-1-p2).

Run from the repo root:
    python3 matrix/tests/operations/structured-solve/structured-solve-ref.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import scipy
import scipy.linalg as la


def enc(x):
    x = np.asarray(x)
    if np.iscomplexobj(x):
        return {"re": x.real.tolist(), "im": x.imag.tolist()}
    return x.astype(float).tolist()


def ortho(rng, m):
    q, _ = np.linalg.qr(rng.standard_normal((m, m)))
    return q


def main() -> None:
    rng = np.random.default_rng(1704)
    out: dict = {"meta": {"issue": 1704, "numpy": np.__version__, "scipy": scipy.__version__}}

    # eigh_tridiagonal, eigvalsh_tridiagonal
    out["tridiagonal"] = []
    for n in (1, 2, 5, 12, 40):
        d = rng.standard_normal(n)
        e = rng.standard_normal(n - 1)
        if n == 12:
            e[5] = 0
        w, v = la.eigh_tridiagonal(d, e)
        case = {"d": enc(d), "e": enc(e), "values": enc(w), "vectors": enc(v)}
        if n == 12:
            case["index"] = enc(la.eigvalsh_tridiagonal(d, e, select="i", select_range=(2, 5)))
            case["value"] = enc(la.eigvalsh_tridiagonal(d, e, select="v", select_range=(-1, 0.5)))
        out["tridiagonal"].append(case)

    # eig_banded, eigvals_banded
    out["banded"] = []
    for n, u, cplx in ((6, 1, False), (9, 3, False), (5, 4, False), (4, 2, True), (8, 2, True), (3, 0, True)):
        ab = rng.standard_normal((u + 1, n))
        if cplx:
            ab = ab + 1j * rng.standard_normal((u + 1, n))
            ab[0] = ab[0].real
        for i in range(1, u + 1):
            ab[i, n - i:] = 0
        w = la.eig_banded(ab, lower=True, eigvals_only=True)
        up = np.zeros_like(ab)
        for i in range(u + 1):
            for j in range(n - i):
                up[u - i, j + i] = np.conj(ab[i, j])
        out["banded"].append({"lower": enc(ab), "upper": enc(up), "values": enc(w),
                              "index": enc(la.eigvals_banded(ab, lower=True, select="i", select_range=(1, 2)))})

    # pinvh
    out["pinvh"] = []
    for cplx in (False, True):
        g = rng.standard_normal((5, 3))
        if cplx:
            g = g + 1j * rng.standard_normal((5, 3))
        a = g @ np.diag([1.0, -2.0, 3.0]) @ g.conj().T
        b, r = la.pinvh(a, return_rank=True)
        out["pinvh"].append({"A": enc(a), "B": enc(b), "rank": int(r)})

    # solve_circulant
    c = rng.standard_normal(6)
    cc = c + 1j * rng.standard_normal(6)
    b = rng.standard_normal((6, 2))
    stack = rng.standard_normal((3, 6))
    out["circulant"] = [
        {"c": enc(c), "b": enc(b[:, 0]), "x": enc(la.solve_circulant(c, b[:, 0]))},
        {"c": enc(c), "b": enc(b), "x": enc(la.solve_circulant(c, b))},
        {"c": enc(cc), "b": enc(b), "x": enc(la.solve_circulant(cc, b))},
        {"c": enc(stack[:, None, :]), "b": enc(b[None]), "options": {"caxis": -1, "baxis": 1, "outaxis": -1},
         "x": enc(la.solve_circulant(stack[:, None, :], b[None], caxis=-1, baxis=1, outaxis=-1))},
        {"c": [1.0, 1.0, 0.0, 0.0], "b": [1.0, 2.0, 3.0, 4.0], "options": {"singular": "lstsq"},
         "x": enc(la.solve_circulant([1, 1, 0, 0], [1, 2, 3, 4], singular="lstsq"))},
    ]

    # matmul_toeplitz
    out["toeplitz"] = []
    for m, n, k, cplx in ((4, 4, None, False), (3, 7, 2, False), (6, 2, 3, True), (5, 5, None, True)):
        c, r = rng.standard_normal(m), rng.standard_normal(n)
        x = rng.standard_normal(n if k is None else (n, k))
        if cplx:
            c = c + 1j * rng.standard_normal(m)
            x = x + 1j * rng.standard_normal(x.shape)
        out["toeplitz"].append({"c": enc(c), "r": enc(r), "x": enc(x), "y": enc(la.matmul_toeplitz((c, r), x))})
    c = np.array([1 + 1j, 2 - 1j, 0.5j])
    out["toeplitzHermitian"] = {"c": enc(c), "x": [1.0, 2.0, 3.0], "y": enc(la.matmul_toeplitz(c, [1.0, 2.0, 3.0]))}

    # solveh_banded
    out["solveh"] = []
    for n, u, k, cplx in ((6, 1, None, False), (7, 3, 2, False), (5, 2, None, True), (4, 1, 2, True)):
        ab = rng.standard_normal((u + 1, n))
        if cplx:
            ab = ab + 1j * rng.standard_normal((u + 1, n))
        ab[0] = 12 + ab[0].real
        for i in range(1, u + 1):
            ab[i, n - i:] = 0
        b = rng.standard_normal(n if k is None else (n, k))
        out["solveh"].append({"ab": enc(ab), "b": enc(b), "x": enc(la.solveh_banded(ab, b, lower=True))})

    # cossin
    out["cossin"] = []
    for m, p, q in ((4, 2, 2), (5, 2, 3), (6, 4, 4), (6, 1, 3), (7, 5, 2), (3, 2, 1)):
        x = ortho(rng, m)
        _, cs, _ = la.cossin(x, p=p, q=q)
        _, cs2, _ = la.cossin(x, p=p, q=q, swap_sign=True)
        _, theta, _ = la.cossin(x, p=p, q=q, separate=True)
        out["cossin"].append({"X": enc(x), "p": p, "q": q, "CS": enc(cs), "CSswap": enc(cs2), "theta": enc(theta)})

    # diagsvd
    out["diagsvd"] = [{"s": [3.0, 2.0], "M": M, "N": N, "S": enc(la.diagsvd([3.0, 2.0], M, N))} for M, N in ((2, 2), (4, 2), (2, 3))]

    # orthogonal_procrustes
    out["procrustes"] = []
    for cplx in (False, True):
        a, b = rng.standard_normal((6, 3)), rng.standard_normal((6, 3))
        if cplx:
            a = a + 1j * rng.standard_normal((6, 3))
            b = b + 1j * rng.standard_normal((6, 3))
        r, s = la.orthogonal_procrustes(a, b)
        out["procrustes"].append({"A": enc(a), "B": enc(b), "R": enc(r), "scale": float(s)})

    # qr_multiply: the products cq r and |r| do not depend on the signs of the columns of q
    out["qrMultiply"] = []
    for m, n in ((5, 3), (4, 4), (3, 5)):
        a = rng.standard_normal((m, n))
        k = min(m, n)
        c, d = rng.standard_normal((2, m)), rng.standard_normal((k, 2))
        right, r = la.qr_multiply(a, c, "right")
        left, _ = la.qr_multiply(a, d, "left")
        rp, r3, p = la.qr_multiply(a, c[0], "right", pivoting=True)
        out["qrMultiply"].append({"A": enc(a), "c": enc(c), "d": enc(d), "right": enc(right), "left": enc(left),
                                  "R": enc(r), "Rpivot": enc(r3), "P": p.tolist(), "vector": enc(rp)})

    # matrix_balance
    out["balance"] = []
    for case in range(60):
        n = 3 + case % 6
        a = rng.standard_normal((n, n)) * 10.0 ** rng.integers(-4, 5, (n, n))
        a[rng.random((n, n)) < [0.0, 0.3, 0.5, 0.7][case % 4]] = 0
        for permute, scale in ((True, True), (True, False), (False, True)):
            b, (s, p) = la.matrix_balance(a, permute=permute, scale=scale, separate=True)
            _, t = la.matrix_balance(a, permute=permute, scale=scale)
            out["balance"].append({"A": enc(a), "permute": permute, "scale": scale, "B": enc(b),
                                   "scaling": enc(s), "perm": p.tolist(), "T": enc(t)})

    # expm_frechet, expm_cond, one case for each Pade degree and one with squaring
    out["frechet"] = []
    for norm in (0.005, 0.1, 0.5, 1.5, 4.0, 30.0):
        a = rng.standard_normal((4, 4))
        a *= norm / np.linalg.norm(a, 1)
        e = rng.standard_normal((4, 4))
        x, l = la.expm_frechet(a, e)
        out["frechet"].append({"A": enc(a), "E": enc(e), "expm": enc(x), "L": enc(l), "cond": float(la.expm_cond(a))})

    # coshm, sinhm, tanhm, tanm
    out["functions"] = []
    for cplx in (False, True):
        a = rng.standard_normal((4, 4)) * 0.6
        if cplx:
            a = a + 0.4j * rng.standard_normal((4, 4))
        out["functions"].append({"A": enc(a), "coshm": enc(la.coshm(a)), "sinhm": enc(la.sinhm(a)),
                                 "tanhm": enc(la.tanhm(a)), "tanm": enc(la.tanm(a))})

    path = Path(__file__).with_name("structured-solve-ref.json")
    path.write_text(json.dumps(out) + "\n")
    print("wrote", path)


if __name__ == "__main__":
    main()
