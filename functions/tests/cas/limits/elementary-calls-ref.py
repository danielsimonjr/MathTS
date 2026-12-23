#!/usr/bin/env python3
"""
One-sided and infinite limits of the elementary functions that the exact method of `limit` rewrites
(hypot, cbrt, nthRoot, log2, log1p, expm1, the reciprocal and inverse families, sign, min, max,
floor, ceil, round).

SymPy computes every limit from the written-out form in the second column. A row is
``[expression, point, direction, value]``; ``nan`` stands for "no limit".

Run from the repository root:
    python3 functions/tests/cas/limits/elementary-calls-ref.py
"""
import json
from pathlib import Path

import sympy as sp

x = sp.symbols("x", real=True)
p = sp.symbols("x", positive=True)
oo = sp.oo
R = sp.Rational

# expression of MathTS, SymPy form, point, direction. `p` marks a limit from the right at 0 or at
# infinity, where the symbol is positive.
CASES = [
    ("hypot(x^0.001, 0)*log(x)/log(x)", sp.sqrt((p ** R(1, 1000)) ** 2) * sp.log(p) / sp.log(p), 0, "right"),
    ("cbrt(x)/abs(x)^(1/3)", -(p ** R(1, 3)) / p ** R(1, 3), 0, "left-as-right"),
    ("nthRoot(x,5)/x^(1/5)", p ** R(1, 5) / p ** R(1, 5), 0, "right"),
    ("(cbrt(1+x)-1)/x", ((1 + x) ** R(1, 3) - 1) / x, 0, "both"),
    ("log2(1+x)/x", sp.log(1 + x, 2) / x, 0, "both"),
    ("log1p(x)/x", sp.log(1 + x) / x, 0, "both"),
    ("expm1(x)/x", (sp.exp(x) - 1) / x, 0, "both"),
    ("log10(x)", sp.log(p, 10), 0, "right"),
    # SymPy 1.14 gives oo for coth(x) - 1/x; the common denominator gives 0.
    ("coth(x)-1/x", (x * sp.cosh(x) - sp.sinh(x)) / (x * sp.sinh(x)), 0, "both"),
    ("csc(x)-cot(x)", sp.csc(x) - sp.cot(x), 0, "both"),
    ("asec(x)", sp.acos(1 / p), oo, "both"),
    ("x*acot(x)", p * sp.atan(1 / p), oo, "both"),
    ("x*acsch(x)", p * sp.asinh(1 / p), oo, "both"),
    ("x*acoth(x)", p * sp.log((p + 1) / (p - 1)) / 2, oo, "both"),
    ("asech(x)", sp.log(1 / p + sp.sqrt(1 / p**2 - 1)), 0, "right"),
    ("asinh(x)-log(x)", sp.log(p + sp.sqrt(p**2 + 1)) - sp.log(p), oo, "both"),
    ("hypot(x,1)-x", sp.sqrt(p**2 + 1) - p, oo, "both"),
    ("log(x)/hypot(x,1)", sp.log(p) / sp.sqrt(p**2 + 1), oo, "both"),
    ("min(x,x^2)/x", p**2 / p, 0, "right"),
    ("sign(x)*x", sp.sign(x) * x, 0, "both"),
    ("x*sin(1/x)", x * sp.sin(1 / x), 0, "both"),
    ("sin(1/x)", sp.sin(1 / x), 0, "right"),
    ("sin(x)/x+cos(x)/x^2", sp.sin(p) / p + sp.cos(p) / p**2, oo, "both"),
    ("exp(sin(x)/x)", sp.exp(sp.sin(p) / p), oo, "both"),
    ("x+sin(x)", p + sp.sin(p), oo, "both"),
    ("floor(x)/x", sp.floor(p) / p, oo, "both"),
    ("ceil(x)", sp.ceiling(x), 2, "right"),
    ("round(x)", sp.floor(x + R(1, 2)), 2.5, "left"),
    ("hypot(x,3,4)", sp.sqrt(x**2 + 25), 0, "both"),
]


def number(v):
    if v is sp.nan or isinstance(v, sp.AccumBounds):
        return "nan"
    if v in (oo, -oo):
        return "Infinity" if v == oo else "-Infinity"
    return repr(float(sp.N(v, 30)))


rows = []
for expression, form, point, direction in CASES:
    symbol = p if p in form.free_symbols else x
    at = sp.nsimplify(point)
    if point == oo:
        value = sp.limit(form, symbol, oo)
    elif direction == "both" and symbol is x:
        left, right = sp.limit(form, symbol, at, "-"), sp.limit(form, symbol, at, "+")
        assert sp.simplify(left - right) == 0, (expression, left, right)
        value = right
    else:
        value = sp.limit(form, symbol, at, "-" if direction == "left" else "+")
    side = "left" if direction == "left-as-right" else direction
    rows.append([expression, "Infinity" if point == oo else point, side, number(value)])
    print(rows[-1])

out = Path(__file__).resolve().parent / "elementary-calls-ref.json"
out.write_text(json.dumps({"versions": {"sympy": sp.__version__}, "rows": rows}, indent=1) + "\n")
