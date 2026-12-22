#!/usr/bin/env python3
"""
Generate pinned SymPy 1.14.0 / SciPy 1.18.1 / OEIS oracle reference data for
MathTS parity issue #1663 (Combinatorics and discrete math, part 1/2).

Run manually when updating fixtures:
    python3 functions/tests/combinatorics/combinatorics-1663-sympy-ref.py

Tests NEVER invoke Python at runtime; they read the checked-in JSON fixture.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path

import scipy
import scipy.cluster.hierarchy as sch
import scipy.spatial.distance as ssd
import sympy
from sympy import bell, factorint, partition, symbols
from sympy.combinatorics import Permutation, PermutationGroup
from sympy.combinatorics.named_groups import (
    AbelianGroup,
    AlternatingGroup,
    CyclicGroup,
    DihedralGroup,
    SymmetricGroup,
)
from sympy.logic.boolalg import (
    ANFform,
    And,
    Equivalent,
    Implies,
    Nand,
    Nor,
    Not,
    Or,
    POSform,
    SOPform,
    Xor,
    simplify_logic,
    truth_table,
)
from sympy.logic.inference import satisfiable


def canonical_cycles(p: Permutation) -> list[list[int]]:
    cycs = [c for c in p.cyclic_form if len(c) > 1]
    out = []
    for c in cycs:
        m = min(range(len(c)), key=lambda i: c[i])
        out.append(c[m:] + c[:m])
    out.sort(key=lambda c: c[0])
    return out


def main() -> None:
    # 1. Partial and complete Bell polynomials (SymPy bell)
    x1, x2, x3, x4, x5, x6 = symbols("x1:7")
    xs_vals = {x1: 2, x2: 3, x3: 5, x4: 7, x5: 11, x6: 13}
    bell_partial = []
    for n in range(0, 7):
        for k in range(0, n + 1):
            val = int(bell(n, k, (x1, x2, x3, x4, x5, x6)).subs(xs_vals))
            bell_partial.append({"n": n, "k": k, "value": str(val)})

    bell_complete = []
    for n in range(0, 7):
        # Complete Bell polynomial B_n(x1..xn) = sum_{k=0}^n B_{n,k}(x)
        total = sum(int(bell(n, k, (x1, x2, x3, x4, x5, x6)).subs(xs_vals)) for k in range(0, n + 1))
        bell_complete.append({"n": n, "value": str(total)})

    # 2. Permutations (SymPy Permutation)
    perm_cases = []
    raw_perms = [
        [0, 1, 2, 3],
        [1, 2, 0, 3],
        [2, 0, 3, 1],
        [3, 2, 1, 0],
        [4, 2, 0, 5, 1, 3],
    ]
    for arr in raw_perms:
        p = Permutation(arr)
        inv = ~p
        perm_cases.append(
            {
                "array": arr,
                "cycles": canonical_cycles(p),
                "inverse": list(inv.array_form),
                "signature": int(p.signature()),
            }
        )

    # 3. Permutation groups (SymPy PermutationGroup)
    rubik_2x2_sub = PermutationGroup(
        Permutation([[0, 1, 2, 3], [4, 5, 6, 7]]),
        Permutation([[1, 5, 9, 6], [2, 4, 8, 7]]),
    )
    # SymPy docs Rubik-like / wreath-like test group on 8 points (order 384 = 2^4 * 4!)
    octahedral_b4 = PermutationGroup(
        Permutation([[0, 1], [2, 3]]),
        Permutation([[0, 2, 4, 6], [1, 3, 5, 7]]),
        Permutation([[0, 2], [1, 3]]),
    )
    # Mathieu M11-like / Frobenius F20 on 5 points (order 20)
    f20 = PermutationGroup(
        Permutation([[0, 1, 2, 3, 4]]),
        Permutation([[1, 2, 4, 3]]),
    )
    named_groups = {
        "C6": CyclicGroup(6),
        "D3": DihedralGroup(3),
        "D4": DihedralGroup(4),
        "D6": DihedralGroup(6),
        "A4": AlternatingGroup(4),
        "A5": AlternatingGroup(5),
        "A6": AlternatingGroup(6),
        "S4": SymmetricGroup(4),
        "S5": SymmetricGroup(5),
        "Ab_2_2": AbelianGroup(2, 2),
        "Ab_2_4": AbelianGroup(2, 4),
        "Ab_3_3_2": AbelianGroup(3, 3, 2),
        "F20": f20,
        "B4_signed": octahedral_b4,
        "RubikSub": rubik_2x2_sub,
    }
    group_cases = {}
    for label, grp in named_groups.items():
        orbits = sorted([sorted(list(o)) for o in grp.orbits()], key=lambda o: o[0])
        stab0 = grp.stabilizer(0)
        entry = {
            "degree": int(grp.degree),
            "generators": [canonical_cycles(g) for g in grp.generators],
            "order": str(int(grp.order())),
            "orbits": orbits,
            "stabilizer0Order": str(int(stab0.order())),
        }
        if grp.order() <= 120:
            # Centralizer of first non-identity generator
            g0 = grp.generators[0]
            cent = grp.centralizer(g0)
            entry["centralizerGen0Order"] = str(int(cent.order()))
        group_cases[label] = entry

    # 4. Boolean algebra (SymPy sympy.logic)
    a, b, c, d = symbols("a b c d")
    bool_formulas = [
        ("a && b", And(a, b), [a, b]),
        ("a || b", Or(a, b), [a, b]),
        ("a -> b", Implies(a, b), [a, b]),
        ("a <-> b", Equivalent(a, b), [a, b]),
        ("Nand(a, b)", Nand(a, b), [a, b]),
        ("Nor(a, b)", Nor(a, b), [a, b]),
        ("(a && b) || (!a && c) || (b && c)", Or(And(a, b), And(Not(a), c), And(b, c)), [a, b, c]),
        ("a ^ b ^ c", Xor(a, b, c), [a, b, c]),
        ("(a -> b) && (b -> c) -> (a -> c)", Implies(And(Implies(a, b), Implies(b, c)), Implies(a, c)), [a, b, c]),
        ("a && !a", And(a, Not(a)), [a]),
        (
            "(a && !b && c) || (a && b && c) || (!a && b && c) || (!a && !b && !c)",
            Or(
                And(a, Not(b), c),
                And(a, b, c),
                And(Not(a), b, c),
                And(Not(a), Not(b), Not(c)),
            ),
            [a, b, c],
        ),
        (
            "(a && b) || (c && d)",
            Or(And(a, b), And(c, d)),
            [a, b, c, d],
        ),
    ]
    boolean_cases = []
    for expr_str, sym_expr, vs in bool_formulas:
        tt_asc = [bool(val) for _, val in truth_table(sym_expr, vs)]
        tt_wolfram = list(reversed(tt_asc))
        sat = satisfiable(sym_expr) is not False
        taut = satisfiable(Not(sym_expr)) is False
        # Compute Wolfram rule index (bit m = tt_asc[m])
        rule_idx = 0
        for m, bit in enumerate(tt_asc):
            if bit:
                rule_idx |= 1 << m
        # Verify SOPform / POSform / ANFform truth tables agree
        minterms = [m for m, bit in enumerate(tt_asc) if bit]
        maxterms = [m for m, bit in enumerate(tt_asc) if not bit]
        dnf_sym = simplify_logic(sym_expr, form="dnf")
        cnf_sym = simplify_logic(sym_expr, form="cnf")
        anf_sym = ANFform(vs, [int(x) for x in tt_asc])
        assert [bool(val) for _, val in truth_table(dnf_sym, vs)] == tt_asc
        assert [bool(val) for _, val in truth_table(cnf_sym, vs)] == tt_asc
        assert [bool(val) for _, val in truth_table(anf_sym, vs)] == tt_asc
        boolean_cases.append(
            {
                "expr": expr_str,
                "vars": [str(v) for v in vs],
                "truthTableAscending": tt_asc,
                "truthTableWolfram": tt_wolfram,
                "ruleIndex": str(rule_idx),
                "minterms": minterms,
                "maxterms": maxterms,
                "satisfiable": sat,
                "tautology": taut,
            }
        )

    # 5. FiniteAbelianGroupCount (OEIS A000688) via Fundamental Theorem
    abelian_counts = []
    for n in list(range(1, 65)) + [72, 96, 128, 256, 360, 1024, 3600]:
        fac = factorint(n)
        cnt = 1
        for _, e in fac.items():
            cnt *= int(partition(e))
        abelian_counts.append({"n": n, "count": str(cnt)})

    # 6. Pólya necklace (C_n) and bracelet (D_n) counts for cycleIndexPolynomial
    polya_necklaces = []
    for n in range(1, 9):
        for k in [2, 3]:
            # Burnside / Pólya exact formula for C_n acting on n points
            c_cnt = sum(int(sympy.totient(d)) * (k ** (n // d)) for d in sympy.divisors(n)) // n
            # Exact Pólya count from DihedralGroup(n)'s faithful permutation action
            dn = DihedralGroup(n)
            d_deg = dn.degree
            d_cnt = (
                sum(k ** (len(g.cyclic_form) + (d_deg - sum(len(c) for c in g.cyclic_form))) for g in dn.elements)
                // int(dn.order())
            )
            if n >= 3:
                # Cross-check against closed-form n-gon bracelet formula
                expected_bracelet = (
                    (c_cnt + k ** ((n + 1) // 2)) // 2
                    if n % 2 == 1
                    else (c_cnt + (k ** (n // 2) + k ** (n // 2 + 1)) // 2) // 2
                )
                assert d_cnt == expected_bracelet
            polya_necklaces.append({"n": n, "k": k, "cyclic": str(c_cnt), "dihedral": str(d_cnt)})

    # 7. ClusteringTree (SciPy 1.18.1 hierarchical linkage)
    cluster_points = [
        [0.0, 0.0],
        [0.4, 0.3],
        [3.0, 4.0],
        [3.2, 4.5],
        [10.0, 0.0],
        [10.5, 1.2],
    ]
    clustering_cases = {}
    for method in ["single", "complete", "average", "ward", "centroid"]:
        Z = sch.linkage(cluster_points, method=method, metric="euclidean")
        clustering_cases[method] = [
            {
                "clusterA": int(row[0]),
                "clusterB": int(row[1]),
                "distance": float(row[2]),
                "size": int(row[3]),
            }
            for row in Z
        ]

    # 8. Exact TSP (brute-force optimum on 7 asymmetric/Euclidean points)
    tsp_points = [
        [0.0, 0.0],
        [2.0, 0.5],
        [4.0, 0.0],
        [4.5, 3.0],
        [2.5, 4.0],
        [0.5, 3.5],
        [1.5, 1.8],
    ]
    n_tsp = len(tsp_points)
    dmat = [
        [math.hypot(tsp_points[i][0] - tsp_points[j][0], tsp_points[i][1] - tsp_points[j][1]) for j in range(n_tsp)]
        for i in range(n_tsp)
    ]
    best_len = float("inf")
    for perm in itertools.permutations(range(1, n_tsp)):
        tour = (0,) + perm + (0,)
        length = sum(dmat[tour[i]][tour[i + 1]] for i in range(n_tsp))
        if length < best_len:
            best_len = length

    # 9. Hamming / MatchingDissimilarity (SciPy scipy.spatial.distance.hamming)
    hamming_pairs = [
        ([1, 0, 1, 1, 0], [1, 1, 1, 0, 0]),
        ([0, 0, 0, 0], [0, 0, 0, 0]),
        ([1, 2, 3, 4], [4, 3, 2, 1]),
    ]
    hamming_cases = [
        {
            "u": u,
            "v": v,
            "distance": int(sum(1 for a_i, b_i in zip(u, v) if a_i != b_i)),
            "dissimilarity": float(ssd.hamming(u, v)),
        }
        for u, v in hamming_pairs
    ]

    # 10. Sporadic group orders verified against factorint
    sporadic_orders = {
        "babyMonsterGroupB": 4154781481226426191177580544000000,
        "conwayGroupCo1": 4157776806543360000,
        "conwayGroupCo2": 42305421312000,
        "conwayGroupCo3": 495766656000,
        "fischerGroupFi22": 64561751654400,
        "fischerGroupFi23": 4089470473293004800,
        "fischerGroupFi24Prime": 1255205709190661721292800,
        "haradaNortonGroupHN": 273030912000000,
        "heldGroupHe": 4030387200,
        "higmanSimsGroupHS": 44352000,
        "jankoGroupJ1": 175560,
        "jankoGroupJ2": 604800,
        "jankoGroupJ3": 50232960,
        "jankoGroupJ4": 86775571046077562880,
    }
    sporadic_oracle = {
        name: {
            "order": str(order),
            "factorization": [[str(p), int(e)] for p, e in sorted(factorint(order).items())],
        }
        for name, order in sporadic_orders.items()
    }

    payload = {
        "meta": {
            "issue": 1663,
            "sympy": sympy.__version__,
            "scipy": scipy.__version__,
            "oeis": ["A000001", "A000688", "A000108", "A001003", "A010060", "A003849"],
        },
        "bellPartial": bell_partial,
        "bellComplete": bell_complete,
        "permutations": perm_cases,
        "groups": group_cases,
        "boolean": boolean_cases,
        "abelianGroupCounts": abelian_counts,
        "polyaNecklaces": polya_necklaces,
        "clustering": {
            "points": cluster_points,
            "methods": clustering_cases,
        },
        "tsp": {
            "points": tsp_points,
            "optimalLength": best_len,
        },
        "hamming": hamming_cases,
        "sporadic": sporadic_oracle,
    }

    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
