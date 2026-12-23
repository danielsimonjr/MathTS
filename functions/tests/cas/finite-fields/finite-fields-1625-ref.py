#!/usr/bin/env python3
"""
Reference values for the finite fields of issue #1625 (rows 59-68, 79, 90): arithmetic modulo a
polynomial over GF(p) with the dense `gf_*` functions of SymPy 1.14.0.

Run: python3 functions/tests/cas/finite-fields/finite-fields-1625-ref.py
"""
import json
from pathlib import Path

import sympy
from sympy.ntheory import factorint
from sympy.polys.domains import ZZ
from sympy.polys.galoistools import (gf_add, gf_gcdex, gf_irreducible_p, gf_mul, gf_pow_mod, gf_rem, gf_sub)

out = {'sympy': sympy.__version__, 'fields': [], 'polynomials': []}


def low(c, d=None):
    """Coefficients from the lowest degree, filled up to the length d."""
    c = [int(v) for v in c[::-1]]
    return c + [0] * (d - len(c)) if d else c


def order(a, m, p, n):
    """The multiplicative order of a."""
    e = n
    for q, k in factorint(n).items():
        for _ in range(k):
            if gf_pow_mod(a, e // q, m, p, ZZ) == [1]:
                e //= q
            else:
                break
    return e


for p, m, a, b in [(2, [1, 0, 1, 1], [1, 1, 0], [1, 1]), (3, [1, 0, 1], [1, 1], [2, 1]), (5, [1, 0, 2], [4, 3], [1, 0]),
                   (7, [1, 0, 0, 2], [3, 0, 5], [2, 6]), (2, [1, 0, 0, 0, 1, 1, 0, 1, 1], [1, 0, 1, 0, 0, 1, 1], [1, 1, 1, 0, 0, 1])]:
    d = len(m) - 1
    n = p**d - 1
    assert gf_irreducible_p(m, p, ZZ)
    inv = gf_rem(gf_gcdex(b, m, p, ZZ)[0], m, p, ZZ)
    conj = [gf_pow_mod(a, p**k, m, p, ZZ) for k in range(d)]
    norm, trace = [1], []
    for c in conj:
        norm = gf_rem(gf_mul(norm, c, p, ZZ), m, p, ZZ)
        trace = gf_add(trace, c, p, ZZ)
    out['fields'].append({
        'p': p, 'modulus': low(m), 'a': low(a), 'b': low(b), 'order': n + 1,
        'sum': low(gf_add(a, b, p, ZZ), d), 'difference': low(gf_sub(a, b, p, ZZ), d),
        'product': low(gf_rem(gf_mul(a, b, p, ZZ), m, p, ZZ), d),
        'quotient': low(gf_rem(gf_mul(a, inv, p, ZZ), m, p, ZZ), d),
        'power': low(gf_pow_mod(a, 13, m, p, ZZ), d), 'frobenius': low(conj[1 % d], d),
        'norm': int(norm[0]), 'trace': int(trace[0]) if trace else 0,
        'primitive': [order(a, m, p, n) == n, order(b, m, p, n) == n],
        'index': sum(int(c) * p**k for k, c in enumerate(a[::-1]))})

for p, c in [(2, [1, 0, 0, 1, 1]), (2, [1, 1, 1, 1, 1]), (2, [1, 0, 1]), (3, [1, 0, 1]), (3, [1, 1, 2]), (5, [1, 0, 2]),
             (5, [1, 1, 2]), (7, [1, 0, 0, 2]), (2, [1, 0, 0, 0, 1, 1, 0, 1, 1]), (2, [1, 0, 0, 0, 1, 1, 1, 0, 1]), (7, [2, 3])]:
    d = len(c) - 1
    monic = [v * pow(c[0], -1, p) % p for v in c]
    root = gf_rem([1, 0], monic, p, ZZ)
    irreducible = gf_irreducible_p(monic, p, ZZ)
    out['polynomials'].append({'p': p, 'poly': low(c), 'irreducible': bool(irreducible),
                               'primitive': bool(irreducible and order(root, monic, p, p**d - 1) == p**d - 1)})

Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1) + '\n')
