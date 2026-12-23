#!/usr/bin/env python3
"""Reference data for issue #1664 (combinatorics and discrete math, part 2/2).

Run by hand from any directory; tests read only the JSON file:

    python3 functions/tests/combinatorics/discrete-math-1664-ref.py

Engines (versions are written to the JSON):
- SymPy `Permutation`, `PermutationGroup` and `satisfiable(all_models=True)`.
- Brute force over `itertools` for the coset representatives, the Boolean functions, the
  subset patterns and the list splittings. Wolfram has no free kernel, so these use only the
  documented definition.
- A direct Turing-machine simulation on a dict tape with the rule table written out by hand
  for the published universal 2-state 3-color machine (Wolfram, "A New Kind of Science",
  p. 709; proved universal by A. Smith), and NKS rule numbers decoded with `divmod`.
"""

import itertools
import json
import random
import sys
from pathlib import Path

import sympy
from sympy.combinatorics import Permutation, PermutationGroup
from sympy.logic.boolalg import And, Equivalent, Implies, Not, Or, Xor
from sympy.logic.inference import satisfiable

rng = random.Random(1664)


def cyc(p):
    """Canonical cycles: each starts at its smallest point, sorted."""
    out = []
    for c in p.cyclic_form:
        if len(c) > 1:
            m = c.index(min(c))
            out.append(list(c[m:] + c[:m]))
    return sorted(out)


def rand_perm(n):
    a = list(range(n))
    rng.shuffle(a)
    return a


def permutations():
    cases = []
    samples = [[], [0], [0, 1, 2], [1, 0, 2, 3], [2, 0, 1, 4, 3, 5]]
    samples += [rand_perm(n) for n in (6, 9, 12, 20, 30)]
    for a in samples:
        p = Permutation(a)
        s = sorted(p.support())
        cases.append(
            {
                "list": a,
                "cycles": cyc(p),
                "order": str(p.order()),
                "support": s,
                "powers": [[e, (p**e).array_form] for e in (-7, -1, 0, 1, 2, 5, 60)] if a else [],
            }
        )
    products = []
    for _ in range(8):
        ps = [rand_perm(8) for _ in range(3)]
        prod = Permutation(ps[0]) * Permutation(ps[1]) * Permutation(ps[2])
        # Conjugate q^-1 p q, which is `p` with its points relabelled by q.
        p, q = Permutation(ps[0]), Permutation(ps[1])
        products.append({"perms": ps, "product": prod.array_form, "conjugate": cyc(~q * p * q)})
    return {"cases": cases, "products": products}


def cosets():
    out = []
    groups = [
        (5, [[[0, 1]], [[1, 2]]]),
        (6, [[[0, 1, 2, 3]], [[0, 2]]]),
        (6, [[[0, 1], [2, 3]], [[0, 2], [1, 3]]]),
        (7, [[[1, 3, 5]], [[2, 4, 6]], [[1, 2], [3, 4], [5, 6]]]),
    ]
    for n, gens in groups:
        g = PermutationGroup([Permutation(c, size=n) for c in gens])
        elements = [e.array_form for e in g.elements]
        reps = []
        for _ in range(6):
            x = rand_perm(n)
            coset = [[x[h[i]] for i in range(n)] for h in elements]
            reps.append({"perm": x, "rep": cyc(Permutation(min(coset)))})
        # Number of right cosets of G in S_n.
        out.append({"degree": n, "generators": gens, "order": str(g.order()), "reps": reps})
    return out


def booleans():
    a, b, c, d, e = sympy.symbols("a b c d e")
    exprs = {
        "a & b": And(a, b),
        "a | b": Or(a, b),
        "a & !a": And(a, Not(a), evaluate=False),
        "(a | b) & (!b | c)": And(Or(a, b), Or(Not(b), c)),
        "a ^ b ^ c": Xor(a, b, c),
        "(a -> b) & (c <-> d)": And(Implies(a, b), Equivalent(c, d)),
        "(a & b) | (c & !d) | (d & e)": Or(And(a, b), And(c, Not(d)), And(d, e)),
        "(a | b | c) & (!a | !b) & (d -> e)": And(Or(a, b, c), Or(Not(a), Not(b)), Implies(d, e)),
        "(a & b) | (b & c) | (a & c)": Or(And(a, b), And(b, c), And(a, c)),
        "a & !b": And(a, Not(b)),
        "a | (!a & b)": Or(a, And(Not(a), b)),
    }
    out = []
    for text, ex in exprs.items():
        names = sorted({ch for ch in text if ch in "abcde"})
        syms = [sympy.Symbol(n) for n in names]
        rows = []
        for bits in itertools.product([True, False], repeat=len(names)):
            if bool(ex.subs(dict(zip(syms, bits)))):
                rows.append(list(bits))
        # The model enumerator is an independent count (it leaves free variables open).
        count = 0
        for model in satisfiable(ex, all_models=True):
            if model is not False:
                count += 2 ** (len(names) - len(model))
        assert count == len(rows), text
        true_rows = {tuple(r) for r in rows}

        def monotone(j, sign):
            for bits in itertools.product([True, False], repeat=len(names)):
                if bits[j] is sign:
                    continue
                up = bits[:j] + (sign,) + bits[j + 1 :]
                if bits in true_rows and up not in true_rows:
                    return False
            return True

        out.append(
            {
                "expr": text,
                "vars": names,
                "models": rows,
                "positive": [monotone(j, True) for j in range(len(names))],
                "negative": [monotone(j, False) for j in range(len(names))],
            }
        )
    return out


def matches(pattern, items):
    """`items` in this order match the pattern of letters, '_' and repeated names."""
    names = {}
    for p, x in zip(pattern, items):
        if p == "_":
            continue
        if p.startswith("?"):
            if names.setdefault(p, x) != x:
                return False
        elif p != x:
            return False
    return True


def subsets():
    out = []
    for text, pattern in [
        ("abbac", ["a", "b"]),
        ("abababa", ["a", "b"]),
        ("abcabca", ["?x", "?x"]),
        ("abcab", ["c", "_"]),
        ("aaaa", ["a", "a", "a"]),
        ("abc", ["d"]),
        ("", ["a"]),
        ("abcba", ["b", "?x", "?x"]),
    ]:
        k = len(pattern)
        overlapping, seen = [], set()
        for idx in itertools.permutations(range(len(text)), k):  # lexicographic order
            if frozenset(idx) not in seen and matches(pattern, [text[i] for i in idx]):
                seen.add(frozenset(idx))
                overlapping.append(list(idx))
        disjoint, used = [], set()
        while True:
            free = [i for i in range(len(text)) if i not in used]
            hit = next(
                (
                    idx
                    for idx in itertools.permutations(free, k)
                    if matches(pattern, [text[i] for i in idx])
                ),
                None,
            )
            if hit is None:
                break
            used |= set(hit)
            disjoint.append(list(hit))
        first = {min(h) for h in disjoint}
        replaced = "".join(
            "X" if i in first else "" if i in used else ch for i, ch in enumerate(text)
        )
        out.append(
            {
                "list": text,
                "pattern": pattern,
                "overlapping": overlapping,
                "disjoint": disjoint,
                "replaced": replaced,
            }
        )
    return out


def splittings():
    """ReplaceList results for {x__, y__}, {x___, y_, z___} and {_, x__, a, ___}."""
    out = {}
    s = "abcad"
    n = len(s)
    out["two"] = [[s[:i], s[i:]] for i in range(1, n)]
    out["middle"] = [[s[:i], s[i], s[i + 1 :]] for i in range(n)]
    out["marked"] = [s[1:j] for j in range(2, n) if s[j] == "a"]
    # {x__, y__, x__}: both ends equal, at least one element between.
    t = "abab"  # no match with a middle of length 0
    u = "abcab"
    out["ends"] = {
        w: [[w[:i], w[i:-i]] for i in range(1, len(w)) if 2 * i < len(w) and w[:i] == w[-i:]]
        for w in (t, u, "aaaaa")
    }
    return out


UNIVERSAL_23 = {
    (1, 2): (1, 1, -1),
    (1, 1): (1, 2, -1),
    (1, 0): (2, 1, 1),
    (2, 2): (1, 0, 1),
    (2, 1): (2, 2, 1),
    (2, 0): (1, 2, -1),
}


def decode(n, s, k, offsets=(-1, 1)):
    m = len(offsets)
    table = {}
    for i in reversed(range(s * k)):
        n, d = divmod(n, m * s * k)
        table[(i // k + 1, k - 1 - i % k)] = (d // (m * k) + 1, d // m % k, offsets[d % m])
    assert n == 0
    return table


def simulate(table, state, head, cells, background, steps, cyclic):
    """Rows (state, absolute head, {position: value}); the tape is a dict."""
    tape = dict(enumerate(cells))
    n = len(cells)
    rows = [(state, head, dict(tape))]
    for _ in range(steps):
        at = head % n if cyclic else head
        color = tape.get(at, background)
        if (state, color) not in table:
            break
        state, new, move = table[(state, color)]
        tape[at] = new
        head += move
        rows.append((state, head, dict(tape)))
    return rows


def turing():
    assert decode(596440, 2, 3) == UNIVERSAL_23
    runs = []
    specs = [
        ("596440 blank", [596440, 2, 3], None, 1, 0, [], 0, 25, False),
        ("596440 tape", [596440, 2, 3], None, 2, 2, [1, 0, 2, 1], 0, 25, False),
        ("2506 blank", [2506, 2, 2], None, 1, 0, [], 0, 20, False),
        ("1507 cyclic", [1507, 2, 2], None, 1, 3, [0, 1, 1, 0, 1], 0, 20, True),
        ("busy beaver 2", None, [[1, 0, 2, 1, 1], [1, 1, 2, 1, -1], [2, 0, 1, 1, -1], [2, 1, 0, 1, 1]], 1, 0, [], 0, 20, False),
        (
            "busy beaver 4",
            None,
            [[1, 0, 2, 1, 1], [1, 1, 2, 1, -1], [2, 0, 1, 1, -1], [2, 1, 3, 0, -1],
             [3, 0, 0, 1, 1], [3, 1, 4, 1, -1], [4, 0, 4, 1, 1], [4, 1, 1, 0, 1]],
            1, 0, [], 0, 200, False,
        ),
        ("offsets", [987654, 2, 2, [-2, 0, 3]], None, 1, 0, [1, 1], 0, 12, False),
    ]
    for name, number, explicit, state, head, cells, background, steps, cyclic in specs:
        if number is not None:
            n, s, k = number[:3]
            offsets = number[3] if len(number) > 3 else (-1, 1)
            n %= (len(offsets) * s * k) ** (s * k)
            number = [n, *number[1:]]
            table = decode(n, s, k, offsets)
        else:
            table = {(a, b): (c, d, e) for a, b, c, d, e in explicit}
        rows = simulate(table, state, head, cells, background, steps, cyclic)
        heads = [r[1] for r in rows]
        lo = 0 if cyclic else min([0, *heads])
        hi = len(cells) - 1 if cyclic else max([len(cells) - 1, *heads])
        runs.append(
            {
                "name": name,
                "number": number,
                "explicit": explicit,
                "table": [[list(a), list(b)] for a, b in sorted(table.items())],
                "init": {"state": state, "position": head, "cells": cells, "cyclic": cyclic},
                "background": background,
                "steps": steps,
                "rows": [
                    {
                        "state": st,
                        "position": (hd % len(cells) if cyclic else hd) - lo,
                        "displacement": hd - head,
                        "tape": [tp.get(x, background) for x in range(lo, hi + 1)],
                    }
                    for st, hd, tp in rows
                ],
            }
        )
    return runs


def main():
    data = {
        "engine": f"SymPy {sympy.__version__}, Python {sys.version.split()[0]}",
        "permutations": permutations(),
        "cosets": cosets(),
        "booleans": booleans(),
        "subsets": subsets(),
        "splittings": splittings(),
        "turing": turing(),
    }
    out = Path(__file__).with_suffix(".json")
    out.write_text(json.dumps(data) + "\n")
    for r in data["turing"]:
        print(r["name"], len(r["rows"]), sum(r["rows"][-1]["tape"]))


if __name__ == "__main__":
    main()
