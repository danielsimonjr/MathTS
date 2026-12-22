#!/usr/bin/env python3
"""
Differential oracle generator for GitHub Issue #1624 (FN-CAS-7-p1):
Symbolic core, polynomial algebra, orthogonal/Bernstein polynomials,
symbolic linear algebra, defective Jordan normal forms, domains, and logic/CAD.

Records exact reference library versions (SymPy, mpmath, NumPy, SciPy) and
prints canonical JSON reference values pinned in:
  - functions/tests/parity-1624-cas-core.test.ts
  - functions/tests/jordan-form-defective.test.ts

No live Python is executed at test time; re-run this script only to audit or
regenerate pinned reference fixtures.
"""

from __future__ import annotations

import json
import sys
import mpmath
import numpy as np
import scipy
import scipy.linalg
import sympy as sp


def generate_oracle() -> dict:
    """Compute pinned SymPy, mpmath, NumPy, and SciPy reference values for Issue #1624."""
    x, y, z, a, b, c, d, t = sp.symbols("x y z a b c d t")
    p, q, r, s = sp.symbols("p q r s")

    out: dict = {
        "versions": {
            "python": sys.version.split()[0],
            "sympy": sp.__version__,
            "mpmath": mpmath.__version__,
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "polynomials": {},
        "orthogonal_bernstein": {},
        "solving": {},
        "symbolic_matrix": {},
        "jordan_defective": {},
        "vpa_precision": {},
        "logic_cad": {},
    }

    # --- Polynomial algebra (rows 1-7, 9, 11-12, 18, 34, 38, 41, 48-49) ---
    poly1 = sp.Poly(3 * x**3 + a * x**2 - 5 * x + b, x)
    out["polynomials"]["coefficient_list_symbolic"] = [str(v) for v in reversed(poly1.all_coeffs())]
    out["polynomials"]["coefficient_x2"] = str(poly1.nth(2))
    out["polynomials"]["exponent"] = int(poly1.degree())

    # Discriminant
    out["polynomials"]["discriminant_quadratic"] = str(sp.discriminant(sp.Poly(a * x**2 + b * x + c, x)))
    out["polynomials"]["discriminant_cubic_depressed"] = str(
        sp.discriminant(sp.Poly(x**3 + p * x + q, x))
    )
    out["polynomials"]["discriminant_numeric_cubic"] = int(
        sp.discriminant(sp.Poly(x**3 - 3 * x + 2, x))
    )

    # Resultant
    out["polynomials"]["resultant_symbolic"] = str(
        sp.resultant(sp.Poly(a * x + b, x), sp.Poly(c * x + d, x), x)
    )
    out["polynomials"]["resultant_quadratic_linear"] = str(
        sp.resultant(sp.Poly(x**2 + a * x + b, x), sp.Poly(x - c, x), x)
    )

    # PolynomialGCD
    out["polynomials"]["gcd_multivariate"] = str(
        sp.gcd(x**2 - y**2, x**2 + 2 * x * y + y**2)
    )
    out["polynomials"]["gcd_parametric"] = str(
        sp.gcd((x - a) * (x + b), (x - a) * (x - c))
    )

    # Decompose: f(g(x)) = (x^2 + 1)^2 + 3*(x^2 + 1) + 5 = x^4 + 5*x^2 + 9
    f_comp, g_comp = sp.decompose(x**4 + 5 * x**2 + 9)
    out["polynomials"]["decompose_quartic"] = [str(f_comp), str(g_comp)]
    # Evaluate composition at sample x = 2.5
    out["polynomials"]["decompose_quartic_at_2p5"] = float((x**4 + 5 * x**2 + 9).subs(x, 2.5))

    # Factor over Z, F_p, Q(i), Q(sqrt(2))
    out["polynomials"]["factor_mod5"] = str(sp.factor(x**2 + 1, modulus=5))
    out["polynomials"]["factor_mod7"] = str(sp.factor(x**3 - 1, modulus=7))
    out["polynomials"]["factor_gaussian"] = str(sp.factor(x**2 + 1, gaussian=True))
    out["polynomials"]["factor_ext_sqrt2"] = str(sp.factor(x**2 - 2, extension=[sp.sqrt(2)]))
    out["polynomials"]["factor_sqf"] = str(sp.sqf((x - 1) ** 2 * (x + 2) ** 3))
    out["polynomials"]["factor_list"] = [
        [str(fac), int(mult)] for fac, mult in sp.factor_list(6 * (x**2 - 1) ** 2 * (x + 3))[1]
    ]
    out["polynomials"]["factor_list_content"] = int(
        sp.factor_list(6 * (x**2 - 1) ** 2 * (x + 3))[0]
    )

    # GroebnerBasis (lex, grlex, grevlex, modulus)
    gb_lex = sp.groebner([x**2 + y - 1, x * y - 1], x, y, order="lex")
    gb_grlex = sp.groebner([x**2 + y - 1, x * y - 1], x, y, order="grlex")
    gb_grevlex = sp.groebner([x**2 + y - 1, x * y - 1], x, y, order="grevlex")
    gb_mod5 = sp.groebner([x**2 + y, x * y - 1], x, y, order="lex", domain=sp.GF(5))
    out["polynomials"]["groebner_lex"] = [str(g) for g in gb_lex]
    out["polynomials"]["groebner_grlex"] = [str(g) for g in gb_grlex]
    out["polynomials"]["groebner_grevlex"] = [str(g) for g in gb_grevlex]
    out["polynomials"]["groebner_mod5"] = [str(g) for g in gb_mod5]

    # Convergents of pi: [3, 7, 15, 1, 292]
    cf_pi = [3, 7, 15, 1, 292]
    convs_pi = list(sp.continued_fraction_convergents(cf_pi))
    out["polynomials"]["convergents_pi"] = [[int(c.p), int(c.q)] for c in convs_pi]

    # --- Orthogonal & Bernstein polynomials (rows 28-29, 31-32, 57, 61, 72, 74, 77) ---
    mpmath.mp.dps = 30
    out["orthogonal_bernstein"] = {
        "chebyshevT_4_sym": str(sp.expand(sp.chebyshevt(4, x))),
        "chebyshevT_4_at_0p3": float(mpmath.chebyt(4, 0.3)),
        "chebyshevU_3_sym": str(sp.expand(sp.chebyshevu(3, x))),
        "chebyshevU_4_sym": str(sp.expand(sp.chebyshevu(4, x))),
        "chebyshevU_4_at_0p3": float(mpmath.chebyu(4, 0.3)),
        "hermiteH_4_sym": str(sp.expand(sp.hermite(4, x))),
        "hermiteH_4_at_0p7": float(mpmath.hermite(4, 0.7)),
        "laguerreL_3_sym": str(sp.expand(sp.laguerre(3, x))),
        "laguerreL_3_at_1p5": float(mpmath.laguerre(3, 0, 1.5)),
        "laguerreL_gen_2_1_sym": str(sp.expand(sp.assoc_laguerre(2, 1, x))),
        "laguerreL_gen_2_1_at_0p5": float(mpmath.laguerre(2, 1, 0.5)),
        "laguerreL_gen_3_2_at_1p2": float(mpmath.laguerre(3, 2, 1.2)),
        "legendreP_4_sym": str(sp.expand(sp.legendre(4, x))),
        "legendreP_4_at_0p4": float(mpmath.legendre(4, 0.4)),
        "legendreP_assoc_3_1_at_0p5": float(mpmath.legenp(3, 1, 0.5)),
        "legendreP_assoc_3_2_at_0p5": float(mpmath.legenp(3, 2, 0.5)),
        "gegenbauerC_3_1p5_sym": str(sp.expand(sp.gegenbauer(3, sp.Rational(3, 2), x))),
        "gegenbauerC_3_1p5_at_0p4": float(mpmath.gegenbauer(3, 1.5, 0.4)),
        "jacobiP_2_1_2_sym": str(sp.expand(sp.jacobi(2, 1, 2, x))),
        "jacobiP_3_0p5_0p5_at_0p5": float(mpmath.jacobi(3, 0.5, 0.5, 0.5)),
        "bernstein_3_1_sym": str(sp.expand(sp.binomial(3, 1) * x**1 * (1 - x) ** 2)),
        "bernstein_3_1_at_0p25": float(sp.binomial(3, 1) * 0.25 * 0.75**2),
        "bernsteinMatrix_3_at_0p25_0p75": [
            [float(sp.binomial(3, k) * (tv**k) * ((1 - tv) ** (3 - k))) for k in range(4)]
            for tv in [0.25, 0.75]
        ],
    }

    # --- Solving (rows 8, 10, 13-14) ---
    roots_x4_plus_1 = np.roots([1, 0, 0, 0, 1])
    roots_x5_minus_x_minus_1 = np.roots([1, 0, 0, 0, -1, -1])
    out["solving"] = {
        "linear_parametric": [str(sol) for sol in sp.solve(a * x + b, x)],
        "system_linear_2x2": {
            str(k): str(v) for k, v in sp.solve([x + y - 5, x - y - 1], [x, y]).items()
        },
        "system_poly_2x2": [
            [float(v) for v in tup] for tup in sp.solve([x + y - 3, x * y - 2], [x, y])
        ],
        "nsolve_x4_plus_1": sorted(
            [[float(z0.real), float(z0.imag)] for z0 in roots_x4_plus_1]
        ),
        "nsolve_x5_minus_x_minus_1": sorted(
            [[float(z0.real), float(z0.imag)] for z0 in roots_x5_minus_x_minus_1]
        ),
    }

    # --- Symbolic matrix ops (rows 20, 22, 33, 36-37, 39, 42-44, 47, 54, 65, 80, 82) ---
    M2 = sp.Matrix([[a, b], [c, d]])
    M3_num = sp.Matrix([[2, 1, 0], [1, 3, 1], [0, 1, 2]])
    M_chol = sp.Matrix([[4, 2], [2, 5]])
    M_expm = sp.Matrix([[a, 1], [0, a]])
    out["symbolic_matrix"] = {
        "det_2x2": str(M2.det()),
        "inv_2x2": [[str(M2.inv()[i, j]) for j in range(2)] for i in range(2)],
        "adjugate_2x2": [[str(M2.adjugate()[i, j]) for j in range(2)] for i in range(2)],
        "det_3x3_num": int(M3_num.det()),
        "chol_lower_2x2": [[str(M_chol.cholesky()[i, j]) for j in range(2)] for i in range(2)],
        "expm_jordan_2x2": [[str(M_expm.exp()[i, j]) for j in range(2)] for i in range(2)],
        "logm_2x2_num": scipy.linalg.logm(np.array([[2.0, 1.0], [0.0, 2.0]])).real.tolist(),
    }

    # --- Defective Jordan normal forms (row 73) ---
    defective_cases = {
        "jordan_2x2_block": [[2, 1], [0, 2]],
        "jordan_3x3_block": [[1, 1, 0], [0, 1, 1], [0, 0, 1]],
        "jordan_2x2_non_tri": [[5, 4], [-1, 1]],
        "jordan_4x4_two_blocks": [[2, 1, 0, 0], [0, 2, 0, 0], [0, 0, 3, 1], [0, 0, 0, 3]],
    }
    for name, mat in defective_cases.items():
        P, J = sp.Matrix(mat).jordan_form()
        out["jordan_defective"][name] = {
            "A": mat,
            "J": [[int(J[i, j]) for j in range(J.cols)] for i in range(J.rows)],
            "P_sympy": [[str(P[i, j]) for j in range(P.cols)] for i in range(P.rows)],
        }

    # --- Arbitrary-precision vpa / floatDigits (rows 17, 19) ---
    out["vpa_precision"] = {
        "pi_50": str(sp.N(sp.pi, 50)),
        "sqrt2_40": str(sp.N(sp.sqrt(2), 40)),
        "exp1_35": str(sp.N(sp.E, 35)),
        "sin_pi_over_6_30": str(sp.N(sp.sin(sp.pi / 6), 30)),
    }

    # --- Logic / CAD / Quantifiers (rows 40, 46, 52, 66, 79) ---
    out["logic_cad"] = {
        "dnf_distributive": str(sp.to_dnf((p | q) & (r | s), simplify=True)),
        "dnf_demorgan": str(sp.to_dnf(~(p & q), simplify=True)),
        "dnf_iff": str(sp.to_dnf(sp.Equivalent(p, q), simplify=True)),
        "cad_1d_open_interval_endpoints": [-1, 1],
        "cad_1d_cubic_intervals": [[-1, 0], [1, "inf"]],
    }

    return out


if __name__ == "__main__":
    print(json.dumps(generate_oracle(), indent=2))
