"""Reference values for #1710: scipy.constants names and the correlated propagation of errors.

There is no Wolfram kernel here. `VectorAround` / `AroundReplace` follow the first-order rule
var f = g^T C g of the Wolfram documentation; SymPy gives the exact gradient g, and mpmath the
value with 40 digits. Run: python units-1710-ref.py
"""

import json
from pathlib import Path

import numpy as np
import scipy
import scipy.constants as sc
import sympy as sp

names = ["yobi", "yocto", "yotta", "zebi", "zepto", "zetta", "year", "Julian_year"]
ref = {
    "engine": {"scipy": scipy.__version__, "sympy": sp.__version__, "numpy": np.__version__},
    "constants": {n: getattr(sc, n) for n in names},
}

x, y, z = sp.symbols("x y z")
values = [sp.Rational(3, 2), sp.Rational(5, 4), sp.Integer(-2)]
cov = sp.Matrix(
    [
        [sp.Rational(4, 100), sp.Rational(1, 100), sp.Rational(-1, 200)],
        [sp.Rational(1, 100), sp.Rational(9, 100), sp.Rational(2, 100)],
        [sp.Rational(-1, 200), sp.Rational(2, 100), sp.Rational(1, 4)],
    ]
)
ref["values"] = [float(v) for v in values]
ref["cov"] = [[float(c) for c in cov.row(i)] for i in range(3)]
ref["corr"] = [
    [float(cov[i, j] / sp.sqrt(cov[i, i] * cov[j, j])) for j in range(3)] for i in range(3)
]
at = dict(zip((x, y, z), values))
ref["propagated"] = []
for text in ("x + y + z", "x - y", "x*y/z", "sin(x)*exp(y) + z^2", "sqrt(x^2 + y^2 + z^2)"):
    f = sp.sympify(text.replace("^", "**"))
    g = sp.Matrix([f.diff(v).subs(at) for v in (x, y, z)])
    var = (g.T * cov * g)[0, 0]
    ref["propagated"].append([text, float(sp.N(f.subs(at), 40)), float(sp.N(sp.sqrt(var), 40))])

Path(__file__).with_name("units-1710-ref.json").write_text(json.dumps(ref, indent=1) + "\n")
