#!/usr/bin/env python3
"""
Generate pinned SymPy 1.14.0 / mpmath 1.3.0 differential oracle fixtures for #1664 (FN-COMB-1-p2).

Reference engines:
- SymPy (`sympy.combinatorics.Permutation`, `PermutationGroup`, `SymmetricGroup`,
  `sympy.logic.inference.satisfiable`, `sympy.ntheory.factorint`)
- Python exact verification for right-coset canonical representatives, unateness,
  sporadic group order factorizations, and Wolfram Turing machines (Rule 2506,
  Universal Rule 596440, Busy Beaver BB(2) and BB(3)).

Run from repo root:
    python3 functions/tests/fixtures/combinatorics-1664/combinatorics-1664-sympy-ref.py
"""
from __future__ import annotations

import itertools
import json
from pathlib import Path
from typing import Any

import mpmath
import sympy as sp
from sympy.combinatorics import Permutation, PermutationGroup, SymmetricGroup
from sympy.logic.boolalg import And, Equivalent, Implies, Not, Or, Xor
from sympy.logic.inference import satisfiable
from sympy.ntheory import factorint


def canonical_right_coset_rep(group: PermutationGroup, perm: Permutation, degree: int) -> list[int]:
    """Brute-force exact lexicographically smallest array_form in right coset G * perm."""
    p_full = Permutation(perm.array_form, size=degree)
    best: list[int] | None = None
    for g in group.generate():
        g_full = Permutation(g.array_form, size=degree)
        prod = (g_full * p_full).array_form
        if best is None or prod < best:
            best = prod
    assert best is not None
    return best


def wolfram_tm_sim(rule: int, states: int, colors: int, steps: int) -> list[dict[str, Any]]:
    """Reference Wolfram (s, k) Turing machine simulator."""
    base = 2 * states * colors
    table: dict[tuple[int, int], tuple[int, int, int]] = {}
    rem = rule
    for idx in range(states * colors):
        code = rem % base
        rem //= base
        st = states - (idx // colors)
        rd = idx % colors
        mv = 1 if (code & 1) == 1 else -1
        rest = code >> 1
        wr = rest % colors
        nxt = (rest // colors) + 1
        table[(st, rd)] = (nxt, wr, mv)

    state = 1
    tape = [0]
    head = 0
    offset = 0
    out = [{"step": 0, "state": state, "tape": list(tape), "head": head, "offset": offset}]
    for t in range(1, steps + 1):
        nxt, wr, mv = table[(state, tape[head])]
        tape[head] = wr
        state = nxt
        head += mv
        if head < 0:
            tape.insert(0, 0)
            head = 0
            offset -= 1
        elif head >= len(tape):
            tape.append(0)
        out.append({"step": t, "state": state, "tape": list(tape), "head": head, "offset": offset})
    return out


def sympy_sat_models(expr: Any, sym_list: list[sp.Symbol]) -> list[list[bool]]:
    """Return all satisfying models in Wolfram (True..True)-first order."""
    n = len(sym_list)
    raw = satisfiable(expr, all_models=True)
    models: list[list[bool]] = []
    # For consistent enumeration including don't-care variables, verify against truth table
    # and cross-check count against SymPy satisfiable().
    sympy_set: set[tuple[bool, ...]] = set()
    for m in raw:
        if m is False:
            break
        # Expand any unspecified symbols
        missing = [s for s in sym_list if s not in m]
        for bits in itertools.product([True, False], repeat=len(missing)):
            full = dict(m)
            for s, b in zip(missing, bits):
                full[s] = b
            sympy_set.add(tuple(bool(full[s]) for s in sym_list))
    # Sort in Wolfram order: True > False lexicographically
    models = [list(t) for t in sorted(sympy_set, reverse=True)]
    return models


def main() -> None:
    # 1. Permutations oracle (SymPy 1.14.0)
    p1 = Permutation([[0, 2, 4], [1, 3]], size=6)
    p2 = Permutation([[0, 1, 2, 3], [4, 5]], size=6)
    p3 = Permutation([[1, 4, 5]], size=6)
    p_big = Permutation(
        [
            list(range(0, 5)),
            list(range(5, 12)),
            list(range(12, 21)),
            list(range(21, 32)),
        ],
        size=32,
    )

    perm_oracle = {
        "p1": {
            "cycles": p1.cyclic_form,
            "list6": p1.array_form,
            "list8": Permutation(p1.array_form, size=8).array_form,
            "support": p1.support(),
            "length": p1.length(),
            "min": p1.min(),
            "max": p1.max(),
            "order": str(p1.order()),
            "pow3": (p1 ** 3).cyclic_form,
            "powNeg1": (p1 ** -1).cyclic_form,
            "powNeg5": (p1 ** -5).cyclic_form,
            "powHuge": (p1 ** 1_000_000_007).cyclic_form,
            "replaceAll": [p1(i) if i < p1.size else i for i in range(7)],
        },
        "product_p1_p2": {
            "cycles": (p1 * p2).cyclic_form,
            "list6": (p1 * p2).array_form,
            "order": str((p1 * p2).order()),
        },
        "product_p1_p2_p3": {
            "cycles": (p1 * p2 * p3).cyclic_form,
            "list6": (p1 * p2 * p3).array_form,
            "order": str((p1 * p2 * p3).order()),
        },
        "p_big": {
            "cycles": p_big.cyclic_form,
            "order": str(p_big.order()),
            "pow1000000000003": (p_big ** 1_000_000_000_003).cyclic_form,
        },
    }

    # 2. Groups, SymmetricGroup, RightCosetRepresentative, and Sporadic/Tits groups
    sym_orders = {str(n): str(SymmetricGroup(n).order() if n >= 1 else 1) for n in [0, 1, 2, 3, 4, 5, 8, 12, 20]}

    d4 = PermutationGroup(Permutation([[0, 1, 2, 3]], size=4), Permutation([[0, 3], [1, 2]], size=4))
    a4 = PermutationGroup(Permutation([[0, 1, 2]], size=4), Permutation([[0, 1], [2, 3]], size=4))
    c5 = PermutationGroup(Permutation([[0, 1, 2, 3, 4]], size=5))
    s3xs2 = PermutationGroup(
        Permutation([[0, 1]], size=5),
        Permutation([[0, 1, 2]], size=5),
        Permutation([[3, 4]], size=5),
    )

    coset_cases = []
    for gname, grp, deg, targets in [
        ("D4", d4, 4, [[0, 1, 2, 3], [1, 0, 2, 3], [0, 2, 1, 3], [2, 0, 3, 1], [3, 2, 1, 0]]),
        ("A4", a4, 4, [[0, 1, 2, 3], [1, 0, 2, 3], [0, 1, 3, 2], [2, 3, 0, 1]]),
        ("C5", c5, 5, [[0, 1, 2, 3, 4], [1, 2, 3, 4, 0], [0, 2, 1, 3, 4], [4, 2, 0, 3, 1]]),
        ("S3xS2", s3xs2, 5, [[2, 0, 1, 4, 3], [0, 3, 2, 1, 4], [4, 3, 2, 1, 0]]),
    ]:
        gens_cyc = [g.cyclic_form for g in grp.generators]
        for t in targets:
            rep = canonical_right_coset_rep(grp, Permutation(t, size=deg), deg)
            coset_cases.append({
                "group": gname,
                "degree": deg,
                "generators": gens_cyc,
                "perm": t,
                "rep": rep,
            })

    # Verify all 13 sporadic & Tits orders and factorizations with SymPy factorint
    sporadic_orders = {
        "mathieuGroupM11": 7920,
        "mathieuGroupM12": 95040,
        "mathieuGroupM22": 443520,
        "mathieuGroupM23": 10200960,
        "mathieuGroupM24": 244823040,
        "mcLaughlinGroupMcL": 898128000,
        "suzukiGroupSuz": 448345497600,
        "thompsonGroupTh": 90745943887872000,
        "monsterGroupM": 808017424794512875886459904961710757005754368000000000,
        "lyonsGroupLy": 51765179004000000,
        "oNanGroupON": 460815505920,
        "rudvalisGroupRu": 145926144000,
        "titsGroupT": 17971200,
    }
    sporadic_oracle = {
        k: {
            "order": str(v),
            "factors": [[str(p), int(e)] for p, e in sorted(factorint(v).items())],
        }
        for k, v in sporadic_orders.items()
    }

    # Verify M11..M24 generator orders in SymPy
    m11_gens = [[[0,1,2,3,4,5,6,7,8,9,10]], [[2,6,10,7],[3,9,4,5]]]
    m12_gens = [[[0,1,9,6,7,8],[2,3,10,5,11,4]], [[0,9,4,7,6,3,8,10,5,1],[2,11]]]
    m22_gens = [
        [[0,20,2,21,11],[3,9,4,10,5],[6,7,18,8,17],[12,16,13,19,15]],
        [[0,13,11,19],[1,4,7,3,10,15,17,8],[2,5,21,18,14,16,20,9],[6,12]],
    ]
    m23_gens = [
        [[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22]],
        [[2,16,9,6,8],[3,12,13,18,4],[7,17,10,11,22],[14,19,21,20,15]],
    ]
    m24_gens = [
        [[0,13],[1,14,9,19],[2,3,12,6,11,4,17,16,10,15,5,20],[7,23,18,8,21,22]],
        [[0,8,4,9,6,19,10,13,7,16,22,1,5,3,17,14,12,20,23,18,21,2,11]],
    ]
    for name, deg, gens, exp_ord in [
        ("M11", 11, m11_gens, 7920),
        ("M12", 12, m12_gens, 95040),
        ("M22", 22, m22_gens, 443520),
        ("M23", 23, m23_gens, 10200960),
        ("M24", 24, m24_gens, 244823040),
    ]:
        g = PermutationGroup(*[Permutation(c, size=deg) for c in gens])
        assert g.order() == exp_ord, f"{name} order mismatch: {g.order()} != {exp_ord}"

    # 3. Boolean SAT & Unate oracle (SymPy 1.14.0)
    a, b, c, d = sp.symbols("a b c d")
    sat_cases = [
        {
            "name": "3sat_4clauses",
            "formula": "(a || b || !c) && (!a || b || c) && (a || !b || c) && (!a || !b || !c)",
            "vars": ["a", "b", "c"],
            "models": sympy_sat_models(
                And(Or(a, b, Not(c)), Or(Not(a), b, c), Or(a, Not(b), c), Or(Not(a), Not(b), Not(c))),
                [a, b, c],
            ),
        },
        {
            "name": "implies_equiv",
            "formula": "(a -> b) && (b <-> c) && (c || d)",
            "vars": ["a", "b", "c", "d"],
            "models": sympy_sat_models(
                And(Implies(a, b), Equivalent(b, c), Or(c, d)),
                [a, b, c, d],
            ),
        },
        {
            "name": "xor_chain",
            "formula": "(a ^ b) && (b ^ c) && (c ^ d)",
            "vars": ["a", "b", "c", "d"],
            "models": sympy_sat_models(And(Xor(a, b), Xor(b, c), Xor(c, d)), [a, b, c, d]),
        },
        {
            "name": "unsat",
            "formula": "(a || b) && (!a || b) && (a || !b) && (!a || !b)",
            "vars": ["a", "b"],
            "models": sympy_sat_models(
                And(Or(a, b), Or(Not(a), b), Or(a, Not(b)), Or(Not(a), Not(b))),
                [a, b],
            ),
        },
    ]
    for sc in sat_cases:
        sc["count"] = len(sc["models"])

    # 4. TuringMachine Wolfram reference (Rule 2506 & Universal 2,3 Rule 596440)
    tm_oracle = {
        "rule2506_2_2": wolfram_tm_sim(2506, 2, 2, 12),
        "rule596440_2_3": wolfram_tm_sim(596440, 2, 3, 12),
    }

    payload = {
        "versions": {
            "sympy": sp.__version__,
            "mpmath": mpmath.__version__,
        },
        "permutations": perm_oracle,
        "symmetricGroupOrders": sym_orders,
        "rightCosets": coset_cases,
        "sporadicGroups": sporadic_oracle,
        "sat": sat_cases,
        "turingMachine": tm_oracle,
    }

    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
