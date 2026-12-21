"""Run with Python and SymPy 1.14.0 to regenerate the adjacent oracle."""
import json
from pathlib import Path
import sympy as s

assert s.__version__ == "1.14.0"
x = s.Symbol("x")


def expr(text):
    return s.sympify(text.replace("^", "**"))


def roots(text):
    return [[float(s.re(z)), float(s.im(z))] for z in s.nroots(expr(text))]


polys = [f"x^{n}{sign}1" for n in range(4, 13) for sign in ("-", "+")]
polys += ["x^4+4", "x^5-x-1", "x^4+0.5*x+2"]
data = {
    "sympy": s.__version__,
    "series": {text: str(s.series(expr(text), x, 0, 5).removeO()).replace("**", "^")
               for text in ["1/sin(x)", "cos(x)/sin(x)", "1/(1-cos(x))",
                            "sqrt(x)", "sin(x)", "sin(2*x)", "exp(x)/x^2"]},
    "limits": {text: float(s.limit(expr(text), x, s.oo))
               for text in ["log(x)/x", "log(2*x)/x^2", "(1+1/x)^x",
                            "(1-2/x)^(3*x)", "(2*x^3+1)/(3*x^3-5)", "1/(x+1)"]},
    "roots": {text: roots(text) for text in polys},
    "integrals": {text: float(s.integrate(expr(text), (x, 0, s.oo)))
                  for text in ["exp(-x)", "1/(1+x^2)", "x^2*exp(-x)"]},
}
Path(__file__).with_suffix(".golden.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
