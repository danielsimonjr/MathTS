"""Reference derivatives for throughput-1649.test.ts.

Run with sympy 1.14.0 and mpmath 1.3.0:
    python throughput-1649-ref.py
Writes throughput-1649-ref.json next to this file. SymPy differentiates each formula;
mpmath evaluates the value and the derivatives with 40 digits.
"""

import json
from pathlib import Path

import mpmath
import sympy as sp

VERSIONS = {"sympy": sp.__version__, "mpmath": mpmath.__version__}
mpmath.mp.dps = 40

x, y, a, b, c, d = sp.symbols("x y a b c d")
FORMULAS = {
    "a * x + b": a * x + b,
    "a * sin(b * x + c) * exp(-d * y ^ 2)": a * sp.sin(b * x + c) * sp.exp(-(d * y**2)),
    "(a * x - b) / (c + d * y ^ 2)": (a * x - b) / (c + d * y**2),
    "sqrt(a + x ^ 2) + ln(b + y ^ 2) - tanh(c * x * y)": sp.sqrt(a + x**2)
    + sp.log(b + y**2)
    - sp.tanh(c * x * y),
    # The same subexpression three times.
    "cos(a * x) * (cos(a * x) + b / (cos(a * x) ^ 2 + c))": sp.cos(a * x)
    * (sp.cos(a * x) + b / (sp.cos(a * x) ** 2 + c)),
    "(x ^ 2 + a) ^ (b * y)": (x**2 + a) ** (b * y),
}
POINT = {a: "0.75", b: "1.25", c: "0.5", d: "0.375"}
ROWS = [("-1.5", "0.25"), ("0.5", "1.75"), ("2.25", "-0.5"), ("0.125", "3")]

cases = []
for source, formula in FORMULAS.items():
    parameters = [p for p in (a, b, c, d) if formula.has(p)]
    rows = []
    for vx, vy in ROWS:
        at = {x: mpmath.mpf(vx), y: mpmath.mpf(vy)}
        at |= {p: mpmath.mpf(POINT[p]) for p in parameters}

        def number(expression):
            free = sorted(expression.free_symbols, key=str)
            return float(sp.lambdify(free, expression, "mpmath")(*[at[s] for s in free]))

        rows.append(
            {
                "value": number(formula),
                "byParameter": [number(sp.diff(formula, p)) for p in parameters],
                "byVariable": [number(sp.diff(formula, v)) for v in (x, y)],
            }
        )
    cases.append({"source": source, "parameters": [str(p) for p in parameters], "rows": rows})

Path(__file__).with_suffix(".json").write_text(
    json.dumps(
        {
            **VERSIONS,
            "point": {str(k): float(v) for k, v in POINT.items()},
            "x": [float(r[0]) for r in ROWS],
            "y": [float(r[1]) for r in ROWS],
            "cases": cases,
        }
    )
    + "\n"
)
