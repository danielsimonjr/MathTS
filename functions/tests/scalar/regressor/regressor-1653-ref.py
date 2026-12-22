#!/usr/bin/env python3
"""
Differential reference generator for Issue #1653 (FN-SR-11: SymbolicRegressor,
variable gradients / eval_diff_tree_array, R^2 score, and symbolic/code exports).

Uses NumPy and SymPy (versions recorded in the JSON output) to generate pinned
reference values checked into `scalar-regressor-1653.test.ts` (no live Python
is executed during vitest runs).

Run:
    python3 functions/tests/scalar/regressor/regressor-1653-ref.py
"""

from __future__ import annotations

import json
import sys
import numpy as np
import sympy as sp


def r2_score_ref(y_true: list[float], y_pred: list[float]) -> float:
    yt = np.asarray(y_true, dtype=np.float64)
    yp = np.asarray(y_pred, dtype=np.float64)
    ss_res = float(np.sum((yt - yp) ** 2))
    mean_y = float(np.mean(yt))
    ss_tot = float(np.sum((yt - mean_y) ** 2))
    if ss_tot == 0.0:
        return 1.0 if ss_res == 0.0 else 0.0
    return float(1.0 - ss_res / ss_tot)


def eval_sympy_expr_and_grad(
    expr: sp.Expr,
    var_syms: list[sp.Symbol],
    param_subs: dict[sp.Symbol, float],
    points: list[list[float]],
) -> dict[str, object]:
    bound = expr.subs(param_subs)
    partials = [sp.diff(bound, v) for v in var_syms]
    f_val = sp.lambdify(var_syms, bound, modules=["numpy"])
    f_grads = [sp.lambdify(var_syms, d, modules=["numpy"]) for d in partials]

    values: list[float] = []
    grads: list[list[float]] = []
    for pt in points:
        values.append(float(f_val(*pt)))
        grads.append([float(fg(*pt)) for fg in f_grads])
    return {
        "values": values,
        "grads": grads,
        "sympy": str(bound),
    }


def main() -> None:
    x, y, z = sp.symbols("x y z", real=True)
    a, b = sp.symbols("a b", real=True)

    # 1. R^2 score test cases (exact, noisy, negative, constant exact, constant non-exact, multi-target)
    r2_cases = {
        "exact_quadratic": {
            "y_true": [0.0, 2.0, 6.0, 12.0, 20.0],
            "y_pred": [0.0, 2.0, 6.0, 12.0, 20.0],
        },
        "noisy_linear": {
            "y_true": [1.0, 2.9, 5.2, 6.8, 9.1, 11.0],
            "y_pred": [1.0, 3.0, 5.0, 7.0, 9.0, 11.0],
        },
        "worse_than_mean": {
            "y_true": [1.0, 2.0, 3.0, 4.0],
            "y_pred": [4.0, 3.0, 2.0, 1.0],
        },
        "constant_exact": {
            "y_true": [5.0, 5.0, 5.0, 5.0],
            "y_pred": [5.0, 5.0, 5.0, 5.0],
        },
        "constant_inexact": {
            "y_true": [5.0, 5.0, 5.0, 5.0],
            "y_pred": [4.5, 5.0, 5.5, 5.0],
        },
    }
    r2_results = {
        name: {**data, "r2": r2_score_ref(data["y_true"], data["y_pred"])}
        for name, data in r2_cases.items()
    }
    r2_results["multitarget_mean"] = {
        "r2_t0": r2_results["exact_quadratic"]["r2"],
        "r2_t1": r2_results["noisy_linear"]["r2"],
        "mean_r2": float(
            np.mean([r2_results["exact_quadratic"]["r2"], r2_results["noisy_linear"]["r2"]])
        ),
    }

    # 2. Variable gradient cases (eval_diff_tree_array / compileScalarVariableGradient)
    pts_2d = [[0.5, 1.2], [1.7, 0.4], [-0.8, 2.1], [2.3, -0.6]]
    pts_3d_pos = [[0.7, 1.3, 2.2], [1.9, 0.5, 0.9], [2.4, 2.1, 1.4]]

    grad_cases = {
        "trig_exp_poly_2d": {
            "variables": ["x", "y"],
            "parameters": {"a": 1.75, "b": -0.6},
            "points": pts_2d,
            **eval_sympy_expr_and_grad(
                a * sp.sin(x * y) + sp.exp(b * x) + (x**2) / (1 + y**2),
                [x, y],
                {a: 1.75, b: -0.6},
                pts_2d,
            ),
        },
        "logs_powers_3d": {
            "variables": ["x", "y", "z"],
            "parameters": {"a": 2.25},
            "points": pts_3d_pos,
            **eval_sympy_expr_and_grad(
                a * (x**1.5) * sp.log(z + 2)
                + sp.log(x**2 + 1, 10)
                + sp.log(y + 3, 2)
                + sp.sqrt(z + 4),
                [x, y, z],
                {a: 2.25},
                pts_3d_pos,
            ),
        },
        "hyperbolic_trig_abs_2d": {
            "variables": ["x", "y"],
            "parameters": {},
            "points": [[0.4, 0.9], [-0.3, 1.1], [0.8, -0.5]],
            **eval_sympy_expr_and_grad(
                sp.tan(x)
                + sp.sinh(y)
                - sp.cosh(x)
                + sp.tanh(x * y)
                + sp.atan(x + y)
                + sp.Abs(x - sp.Rational(1, 2)),
                [x, y],
                {},
                [[0.4, 0.9], [-0.3, 1.1], [0.8, -0.5]],
            ),
        },
    }

    # 3. Verify toSympySource syntax expressions directly via SymPy parser
    sympy_source_checks = {
        "expr1": "((1.75 * sin((x * y))) + (exp(((-0.6) * x)) + ((x ** 2) / (1 + (y ** 2)))))",
        "expr2": "(log((x + 2), 10) + (log((y + 3), 2) + Abs((x - 1.5))))",
    }
    sympy_parsed = {}
    for k, src in sympy_source_checks.items():
        parsed = sp.sympify(src, locals={"x": x, "y": y, "Abs": sp.Abs})
        val = float(parsed.subs({x: 1.25, y: 0.75}).evalf(17))
        sympy_parsed[k] = {"source": src, "at_1_25_0_75": val}

    payload = {
        "versions": {
            "python": sys.version.split()[0],
            "numpy": np.__version__,
            "sympy": sp.__version__,
        },
        "r2": r2_results,
        "gradients": grad_cases,
        "sympy_checks": sympy_parsed,
    }
    print(json.dumps(payload, indent=2))


if __name__ == "__main__":
    main()
