#!/usr/bin/env python3
"""Pinned fixtures for the exact canonical forms and spectral forms of issue #1704 (LINALG-1-p2).

SymPy gives the determinantal divisors, the rank and LDL decompositions and the characteristic
polynomials. A Jordan or Frobenius case has a known form by construction: the matrix is
S F S^-1 with S unimodular. The Drazin inverse is A^k (A^(2k+1))^+ A^k with k = n. The Pfaffian is
its recursive expansion.

Run from the repo root:
    python3 matrix/tests/operations/exact-forms/exact-forms-ref.py
"""

from __future__ import annotations

import json
import random
from itertools import combinations
from pathlib import Path

import numpy as np
import scipy
import scipy.linalg as la
import sympy as sp

x = sp.Symbol("x")


def text(m):
    return [[str(v) for v in m.row(i)] for i in range(m.rows)]


def ints(rng, m, n, size=6, rank=None):
    def rand(a, b):
        return sp.Matrix(a, b, lambda *_: rng.randint(-size, size))

    return rand(m, n) if rank is None else rand(m, rank) * rand(rank, n)


def unimodular(rng, n):
    lower = sp.Matrix(n, n, lambda i, j: 1 if i == j else (rng.randint(-1, 1) if i > j else 0))
    upper = sp.Matrix(n, n, lambda i, j: 1 if i == j else (rng.randint(-1, 1) if i < j else 0))
    return lower * upper


def invariant_factors(m, polynomial):
    """d_k / d_(k-1), where d_k is the gcd of the minors of order k."""
    out, last = [], sp.Integer(1)
    for k in range(1, min(m.shape) + 1):
        g = sp.Integer(0)
        for r in combinations(range(m.rows), k):
            for c in combinations(range(m.cols), k):
                g = sp.gcd(g, sp.expand(m.extract(list(r), list(c)).det(method="berkowitz")))
        if g == 0:
            out.append(sp.Integer(0))
            continue
        if polynomial:
            g = sp.Poly(g, x, domain="QQ").monic().as_expr()
        out.append(sp.cancel(g / last))
        last = g
    return out


def coeffs(p):
    return [str(c) for c in reversed(sp.Poly(p, x, domain="QQ").all_coeffs())] if p != 0 else []


def pfaffian(m):
    n = m.rows
    if n == 0:
        return sp.Integer(1)
    if n % 2:
        return sp.Integer(0)
    total = sp.Integer(0)
    for j in range(1, n):
        rest = [k for k in range(1, n) if k != j]
        total += (-1) ** (j + 1) * m[0, j] * pfaffian(m.extract(rest, rest))
    return total


def companion(p):
    c = list(reversed(sp.Poly(p, x).monic().all_coeffs()))
    n = len(c) - 1
    return sp.Matrix(n, n, lambda i, j: -c[i] if j == n - 1 else (1 if i == j + 1 else 0))


def jordan(blocks):
    return sp.diag(*[sp.Matrix(k, k, lambda i, j: v if i == j else (1 if j == i + 1 else 0)) for v, k in blocks])


def main() -> None:
    rng = random.Random(1704)
    nrng = np.random.default_rng(1704)
    out: dict = {"meta": {"issue": 1704, "sympy": sp.__version__, "numpy": np.__version__, "scipy": scipy.__version__}}

    out["integer"] = []
    for m, n, rank in ((3, 3, None), (2, 4, None), (4, 2, None), (4, 4, 2), (3, 5, 2), (4, 4, None), (1, 3, None)):
        a = ints(rng, m, n, rank=rank)
        out["integer"].append({"A": text(a), "factors": [str(v) for v in invariant_factors(a, False)]})

    out["polynomial"] = []
    for m, n, rank in ((2, 2, None), (3, 3, None), (2, 3, None), (3, 2, None), (3, 3, 2)):
        def rand(a, b):
            return sp.Matrix(a, b, lambda *_: sum(rng.randint(-2, 2) * x**k for k in range(3 if rank is None else 2)))
        a = rand(m, n) if rank is None else (rand(m, rank) * rand(rank, n)).applyfunc(sp.expand)
        out["polynomial"].append({"A": [[coeffs(v) for v in a.row(i)] for i in range(m)],
                                  "factors": [coeffs(v) for v in invariant_factors(a, True)]})

    out["rank"] = []
    for m, n, rank in ((3, 3, 1), (4, 3, 2), (3, 5, 3), (4, 4, 4)):
        a = ints(rng, m, n, 3, rank=rank)
        c, f = a.rank_decomposition()
        out["rank"].append({"A": text(a), "C": text(c), "F": text(f)})

    out["ldl"] = []
    for n in (1, 3, 5):
        g = ints(rng, n, n, 3)
        a = g * g.T + sp.eye(n)
        l, d = a.LDLdecomposition()
        out["ldl"].append({"A": text(a), "L": text(l), "D": text(d)})

    out["pfaffian"] = []
    for n in (2, 4, 6, 5):
        a = ints(rng, n, n)
        a = a - a.T
        out["pfaffian"].append({"A": text(a), "pf": str(pfaffian(a))})

    out["drazin"] = []
    for blocks in ([(2, 2), (0, 2)], [(0, 3), (0, 1), (-1, 1)], [(3, 1), (1, 2)], [(0, 2), (0, 2)]):
        n = sum(k for _, k in blocks)
        s = unimodular(rng, n)
        a = s * jordan(blocks) * s.inv()
        d = a**n * (a ** (2 * n + 1)).pinv() * a**n
        out["drazin"].append({"A": text(a), "D": text(d)})

    out["jordan"] = []
    for blocks in ([(-1, 2), (2, 3)], [(0, 2), (0, 1), (5, 1)], [(1, 2), (1, 2)], [(sp.Rational(1, 2), 2), (3, 1)]):
        n = sum(k for _, k in blocks)
        s = unimodular(rng, n)
        out["jordan"].append({"A": text(s * jordan(blocks) * s.inv()), "J": text(jordan(blocks))})

    out["frobenius"] = []
    for factors in ([x**2 - 2], [x - 1, (x - 1) * (x + 2)], [x**2 + 1, (x**2 + 1) * (x - 3)], [x, x, x**2], [(x**2 + x + 1), (x**2 + x + 1) ** 2]):
        f = sp.diag(*[companion(p) for p in factors])
        s = unimodular(rng, f.rows)
        out["frobenius"].append({"A": text(s * f * s.inv()), "F": text(f)})
    a = ints(rng, 5, 5)
    out["frobenius"].append({"A": text(a), "F": text(companion(a.charpoly(x).as_expr()))})

    out["spectral"] = []
    for n in (3, 4, 6, 7):
        a, b = nrng.standard_normal((n, n)), nrng.standard_normal((n, n))
        w = sorted(la.eigvals(a), key=lambda z: (-round(abs(z), 9), z.imag))
        g = sorted(la.eigvals(a, b), key=lambda z: (-round(abs(z), 9), z.imag))
        out["spectral"].append({"A": a.tolist(), "B": b.tolist(), "values": [[z.real, z.imag] for z in w],
                                "pencil": [[z.real, z.imag] for z in g]})

    path = Path(__file__).with_name("exact-forms-ref.json")
    path.write_text(json.dumps(out) + "\n")
    print("wrote", path)


if __name__ == "__main__":
    main()
