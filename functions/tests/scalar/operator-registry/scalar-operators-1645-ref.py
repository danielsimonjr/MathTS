"""Run with Python, SymPy 1.14.0, and SciPy 1.18.1 to regenerate the adjacent oracle.

Generates `scalar-operators-1645-ref.golden.json` with high-precision primal values
and exact analytical derivatives for every smooth and safe `*_abs` operator added
in issue #1645 (PySR 2.7.3 / SymbolicRegression.jl 2.7.2 parity).
"""

import json
import math
from pathlib import Path

import scipy
import scipy.special as sc
import sympy as sp

assert sp.__version__ == "1.14.0", f"expected SymPy 1.14.0, got {sp.__version__}"
assert scipy.__version__ == "1.18.1", f"expected SciPy 1.18.1, got {scipy.__version__}"

x = sp.Symbol("x", real=True)
y = sp.Symbol("y", real=True)
a = sp.Symbol("a", real=True)
b = sp.Symbol("b", real=True)


def eval_sympy(expr: sp.Expr, subs: dict[sp.Symbol, float]) -> float:
    return float(expr.subs(subs).evalf(50))


def unary_rows(
    expr_pos: sp.Expr,
    points: list[float],
    expr_neg: sp.Expr | None = None,
) -> list[dict[str, float]]:
    d_pos = sp.diff(expr_pos, x)
    d_neg = sp.diff(expr_neg, x) if expr_neg is not None else d_pos
    rows: list[dict[str, float]] = []
    for pt in points:
        expr = expr_neg if (expr_neg is not None and pt < 0) else expr_pos
        dexpr = d_neg if (expr_neg is not None and pt < 0) else d_pos
        pt_rat = sp.nsimplify(pt, rational=True)
        val = float(expr.subs(x, pt_rat).evalf(50))
        drv = float(dexpr.subs(x, pt_rat).evalf(50))
        rows.append({"x": pt, "value": val, "deriv": drv})
    return rows


unary_specs: dict[str, list[dict[str, float]]] = {
    "inv": unary_rows(1 / x, [-4.2, -1.5, -0.25, 0.25, 1.5, 4.2]),
    "square": unary_rows(x**2, [-3.5, -0.5, 0.0, 0.5, 3.5]),
    "cube": unary_rows(x**3, [-3.5, -0.5, 0.0, 0.5, 3.5]),
    "cbrt": unary_rows(
        sp.root(x, 3),
        [-8.0, -2.5, -0.125, 0.125, 2.5, 8.0],
        expr_neg=-sp.root(-x, 3),
    ),
    "neg": unary_rows(-x, [-3.5, -0.5, 0.0, 0.5, 3.5]),
    "asin": unary_rows(sp.asin(x), [-0.9, -0.5, 0.0, 0.4, 0.9]),
    "acos": unary_rows(sp.acos(x), [-0.9, -0.5, 0.0, 0.4, 0.9]),
    "asinh": unary_rows(sp.asinh(x), [-5.0, -1.2, 0.0, 0.7, 5.0]),
    "acosh": unary_rows(sp.acosh(x), [1.05, 1.5, 2.5, 5.0, 10.0]),
    "atanh": unary_rows(sp.atanh(x), [-0.85, -0.4, 0.0, 0.4, 0.85]),
    "erf": unary_rows(sp.erf(x), [-3.0, -1.5, -0.5, 0.0, 0.5, 1.0, 1.5, 3.0]),
    "erfc": unary_rows(sp.erfc(x), [-3.0, -1.5, -0.5, 0.0, 0.5, 1.0, 1.5, 3.0, 5.0]),
    "gamma": unary_rows(
        sp.gamma(x), [-2.3, -1.5, -0.5, 0.25, 0.5, 1.0, 1.5, 2.4, 5.0, 10.5]
    ),
    "log1p": unary_rows(sp.log(1 + x), [-0.8, -0.25, 0.0, 1e-8, 0.5, 3.0]),
    "sqrt_abs": unary_rows(
        sp.sqrt(x), [-9.0, -2.25, -0.25, 0.25, 2.25, 9.0], expr_neg=sp.sqrt(-x)
    ),
    "log_abs": unary_rows(
        sp.log(x), [-5.0, -1.5, -0.25, 0.25, 1.5, 5.0], expr_neg=sp.log(-x)
    ),
    "log2_abs": unary_rows(
        sp.log(x, 2), [-8.0, -1.5, -0.25, 0.25, 1.5, 8.0], expr_neg=sp.log(-x, 2)
    ),
    "log10_abs": unary_rows(
        sp.log(x, 10),
        [-100.0, -1.5, -0.25, 0.25, 1.5, 100.0],
        expr_neg=sp.log(-x, 10),
    ),
    "log1p_abs": unary_rows(
        sp.log(x + 1), [-5.0, -1.0, -0.25, 0.25, 1.0, 5.0], expr_neg=sp.log(-x + 1)
    ),
    "acosh_abs": unary_rows(
        sp.acosh(x + 1), [-5.0, -1.5, -0.25, 0.25, 1.5, 5.0], expr_neg=sp.acosh(-x + 1)
    ),
}

# Cross-check special functions against SciPy 1.18.1 before pinning.
for row in unary_specs["erf"]:
    assert math.isclose(row["value"], float(sc.erf(row["x"])), rel_tol=1e-14, abs_tol=1e-15)
for row in unary_specs["erfc"]:
    assert math.isclose(row["value"], float(sc.erfc(row["x"])), rel_tol=1e-14, abs_tol=1e-15)
for row in unary_specs["gamma"]:
    sc_g = float(sc.gamma(row["x"]))
    sc_dg = sc_g * float(sc.digamma(row["x"]))
    assert math.isclose(row["value"], sc_g, rel_tol=1e-13, abs_tol=1e-14)
    assert math.isclose(row["deriv"], sc_dg, rel_tol=1e-13, abs_tol=1e-14)

pow_abs_points = [
    (-4.0, 0.5),
    (-2.0, 3.0),
    (-1.5, -2.0),
    (-0.5, 2.5),
    (0.5, -1.5),
    (2.0, 3.0),
    (3.5, 0.25),
]
pow_abs_rows: list[dict[str, float]] = []
for px, py in pow_abs_points:
    expr = (-x) ** y if px < 0 else x**y
    dx = sp.diff(expr, x)
    dy = sp.diff(expr, y)
    rx = sp.nsimplify(px, rational=True)
    ry = sp.nsimplify(py, rational=True)
    pow_abs_rows.append(
        {
            "x": px,
            "y": py,
            "value": float(expr.subs({x: rx, y: ry}).evalf(50)),
            "dLeft": float(dx.subs({x: rx, y: ry}).evalf(50)),
            "dRight": float(dy.subs({x: rx, y: ry}).evalf(50)),
        }
    )

# Composite multi-parameter gradient checks (evaluated at x > 0 and x < 0).
composites: list[dict[str, object]] = []
comp1 = sp.erf(a * x) + 1 / (b + x**2)
composites.append(
    {
        "id": "erf_ax_plus_inv_b_plus_square_x",
        "x": 0.75,
        "a": 1.2,
        "b": 2.5,
        "value": eval_sympy(comp1, {x: sp.Rational(3, 4), a: sp.Rational(6, 5), b: sp.Rational(5, 2)}),
        "gradA": eval_sympy(
            sp.diff(comp1, a),
            {x: sp.Rational(3, 4), a: sp.Rational(6, 5), b: sp.Rational(5, 2)},
        ),
        "gradB": eval_sympy(
            sp.diff(comp1, b),
            {x: sp.Rational(3, 4), a: sp.Rational(6, 5), b: sp.Rational(5, 2)},
        ),
    }
)
# At x = -1.5, a = 1.2 => a*x = -1.8 < 0; b = 0.5 => b*x = -0.75 < 0.
comp2 = (-(a * x)) ** b + sp.acosh(-(b * x) + 1)
composites.append(
    {
        "id": "pow_abs_ax_b_plus_acosh_abs_bx",
        "x": -1.5,
        "a": 1.2,
        "b": 0.5,
        "value": eval_sympy(
            comp2, {x: sp.Rational(-3, 2), a: sp.Rational(6, 5), b: sp.Rational(1, 2)}
        ),
        "gradA": eval_sympy(
            sp.diff(comp2, a),
            {x: sp.Rational(-3, 2), a: sp.Rational(6, 5), b: sp.Rational(1, 2)},
        ),
        "gradB": eval_sympy(
            sp.diff(comp2, b),
            {x: sp.Rational(-3, 2), a: sp.Rational(6, 5), b: sp.Rational(1, 2)},
        ),
    }
)
# At x = -2.0, a = 1.5 => a + 2 = 3.5; b = 0.75 => b*x = -1.5 < 0.
comp3 = sp.gamma(a + 2) * sp.log(-(b * x) + 1)
composites.append(
    {
        "id": "gamma_a_plus_2_times_log1p_abs_bx",
        "x": -2.0,
        "a": 1.5,
        "b": 0.75,
        "value": eval_sympy(
            comp3, {x: sp.Integer(-2), a: sp.Rational(3, 2), b: sp.Rational(3, 4)}
        ),
        "gradA": eval_sympy(
            sp.diff(comp3, a),
            {x: sp.Integer(-2), a: sp.Rational(3, 2), b: sp.Rational(3, 4)},
        ),
        "gradB": eval_sympy(
            sp.diff(comp3, b),
            {x: sp.Integer(-2), a: sp.Rational(3, 2), b: sp.Rational(3, 4)},
        ),
    }
)

output = {
    "sympy": sp.__version__,
    "scipy": scipy.__version__,
    "pysrReference": "PySR 2.7.3 (SymbolicRegression.jl 2.7.2)",
    "unary": unary_specs,
    "pow_abs": pow_abs_rows,
    "composites": composites,
}

out_path = Path(__file__).with_suffix(".golden.json")
out_path.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {out_path} ({len(unary_specs)} unary ops, {len(pow_abs_rows)} pow_abs rows, {len(composites)} composites)")
