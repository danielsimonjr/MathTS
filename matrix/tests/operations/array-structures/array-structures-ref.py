#!/usr/bin/env python3
"""Pinned fixtures for symmetrized arrays and wedge products of issue #1704 (LINALG-1-p2).

SymPy rationals give each expected value from the definition: the mean over all permutations, and
the sum over the shuffles for the wedge product.

Run from the repo root:
    python3 matrix/tests/operations/array-structures/array-structures-ref.py
"""

from __future__ import annotations

import json
import random
from itertools import permutations, product
from pathlib import Path

import sympy as sp
from sympy.combinatorics import Permutation


def nested(shape, f, at=()):
    if len(at) == len(shape):
        return f(at)
    return [nested(shape, f, at + (i,)) for i in range(shape[len(at)])]


def symmetrize(t, shape, slots, sign):
    """Mean over the permutations of the slots, weighted by the sign of the permutation."""
    perms = list(permutations(range(len(slots))))

    def entry(at):
        total = sp.Integer(0)
        for p in perms:
            moved = list(at)
            for k, s in enumerate(slots):
                moved[s] = at[slots[p[k]]]
            total += (Permutation(p).signature() if sign < 0 else 1) * t[tuple(moved)]
        return float(total / len(perms))

    return nested(shape, entry)


def wedge(a, ra, b, rb, d):
    """Sum over the (ra, rb) shuffles of two antisymmetric tensors."""
    def entry(at):
        total = sp.Integer(0)
        for p in permutations(range(ra + rb)):
            if list(p[:ra]) == sorted(p[:ra]) and list(p[ra:]) == sorted(p[ra:]):
                total += Permutation(p).signature() * a[tuple(at[k] for k in p[:ra])] * b[tuple(at[k] for k in p[ra:])]
        return float(total)

    return nested((d,) * (ra + rb), entry)


def main() -> None:
    rng = random.Random(1704)
    out: dict = {"meta": {"issue": 1704, "sympy": sp.__version__}, "symmetrize": [], "wedge": []}

    def rand(shape):
        return {at: sp.Integer(rng.randint(-9, 9)) for at in product(*[range(d) for d in shape])}

    def full(t, shape):
        return nested(shape, lambda at: float(t[at]))

    for shape, slots, kind in (((3, 3), (0, 1), "Symmetric"), ((3, 3, 3), (0, 1, 2), "Symmetric"),
                               ((3, 3, 3), (0, 1, 2), "Antisymmetric"), ((2, 3, 2), (0, 2), "Antisymmetric"),
                               ((2, 2, 2, 2), (0, 1, 2, 3), "Symmetric"), ((3, 2, 3), (2, 0), "Symmetric")):
        t = rand(shape)
        out["symmetrize"].append({"T": full(t, shape), "kind": kind, "slots": list(slots),
                                  "y": symmetrize(t, shape, slots, -1 if kind == "Antisymmetric" else 1)})

    def antisymmetric(d, r):
        t = rand((d,) * r)
        values = {}
        for at in t:
            key = tuple(sorted(at))
            sign = 0 if len(set(at)) < r else Permutation([sorted(at).index(i) for i in at]).signature()
            values[at] = sign * t[key]
        return values

    for d, ra, rb in ((3, 1, 1), (3, 1, 2), (4, 2, 2), (3, 0, 2), (4, 3, 1), (2, 1, 2)):
        a, b = antisymmetric(d, ra), antisymmetric(d, rb)
        out["wedge"].append({"a": full(a, (d,) * ra), "b": full(b, (d,) * rb), "y": wedge(a, ra, b, rb, d)})

    path = Path(__file__).with_name("array-structures-ref.json")
    path.write_text(json.dumps(out) + "\n")
    print("wrote", path)


if __name__ == "__main__":
    main()
