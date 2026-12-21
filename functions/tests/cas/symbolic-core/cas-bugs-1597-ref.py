"""Run with SymPy 1.14.0 to regenerate the #1597 reference expressions."""
import json
from pathlib import Path
import sympy as s


def text(expr):
    return str(expr).replace("**", "^")


x = s.Symbol("x")
cases = {
    "simplify": ["-(x^2+x+1)", "(x+1)^2-(x^2+2*x+1)", "-(x-(y+1))",
                 "x-(y-(x-3))", "-(sin(x+1)+x)", "(x+1)^2-(x^2+1)"],
    "decimal": ["2.1*x", "3.0*x+1", "y + 2.0*x", "x*1.25+0.1", "0.01*x + 1.0*y",
                "x^1.5+0.25", "2.0+0.1*x", "1e-3*x + 2.1e-2*y", "0*(x+y)+2.1*x"],
    "collect": ["x*y + x", "x*y + 2*x", "a*x^2+b*x^2+x", "x*(a-b)+y+x^2*(a+b)",
                "a*x-x*a+y", "x*y*x + b*x^2 - x + a*b", "xx*x + xx + x/2"],
}
out = {"sympy": s.__version__}
for key, inputs in cases.items():
    rows = []
    for source in inputs:
        expr = s.sympify(source, rational=True)
        result = s.collect(s.expand(expr), x) if key == "collect" else s.simplify(expr)
        rows.append({"source": source, "expected": text(result)})
    out[key] = rows

# Apply the generating function operator -z*d/dz to the geometric series.
z, a = s.symbols("z a")
rows = []
for base in (1, 2, a):
    result = z / (z - base)
    for k in range(6):
        source = "n^" + str(k)
        if base != 1:
            source = f"{base}^n*{source}"
        rows.append({"source": source, "expected": text(s.factor(result))})
        result = s.cancel(-z * s.diff(result, z))
out["transforms"] = rows
Path(__file__).with_suffix(".golden.json").write_text(json.dumps(out, indent=2) + "\n", encoding="utf8")
