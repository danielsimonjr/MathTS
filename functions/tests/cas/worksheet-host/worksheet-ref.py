#!/usr/bin/env python3
"""Reference values for the worksheet tests (#1711), written to worksheet-ref.json.

Mathcad Prime does not run here. The stand-ins are SymPy (closed forms, limits), mpmath (30-digit
derivatives and integrals), NumPy (arrays, indexes from 0), Pint (units) and the Python standard
library (csv, fractions, datetime, cmath). Every worksheet text is a hand-written Mathcad-style
region; its expected value comes from the engine named in the case.

Run: python worksheet-ref.py
"""

import cmath
import csv
import io
import json
import platform
from datetime import timedelta
from fractions import Fraction
from math import floor
from pathlib import Path

import mpmath as mp
import numpy as np
import pint
import scipy
import sympy as sp

mp.mp.dps = 30
ureg = pint.UnitRegistry()
x, a, b, t, k, n = sp.symbols("x a b t k n")


def number(v):
    v = complex(v)
    return v.real if v.imag == 0 else {"re": v.real, "im": v.imag}


cases = []


def case(row, sheet, expected, engine, tol=1e-12):
    cases.append(
        {"row": row, "sheet": sheet, "expected": expected, "engine": engine, "tol": tol}
    )


# Rows 1, 2: numeric derivative and prime of any function, to order 4
FUNCTIONS = {
    "sin(x)*exp(x/2)": lambda u: mp.sin(u) * mp.exp(u / 2),
    "1/(1 + x^2)": lambda u: 1 / (1 + u**2),
    "x^5 - 3 x^2": lambda u: u**5 - 3 * u**2,
}
for text, f in FUNCTIONS.items():
    for at in ("0.7", "2"):
        for order in (1, 2, 3):
            value = float(mp.diff(f, mp.mpf(at), order))
            tol = {1: 1e-10, 2: 1e-8, 3: 1e-6}[order]
            case(1, f"x := {at}; ∂({text}, x, {order})", value, "mpmath", tol)
            primes = "'" * order
            case(1, f"f(x) := {text}; f{primes}({at})", value, "mpmath", tol)
q = 0.5 * 9.81 * ureg.m / ureg.s**2
speed = (2 * q * 3 * ureg.s).to("km/hour").magnitude
case(1, "fall(t) := 9.81 m/s^2 * t^2 / 2; (fall'(3 s) to km/hour) / (1 km/hour)", speed, "pint", 1e-9)

# Row 5: integrals by every method, at infinite limits and with units
INTEGRALS = [
    ("exp(-x^2)", "0", "Infinity", lambda u: mp.exp(-u * u), 0, mp.inf, ["adaptive"]),
    ("1/(1 + x^2)", "-Infinity", "Infinity", lambda u: 1 / (1 + u * u), -mp.inf, mp.inf, ["infinite limit"]),
    ("1/sqrt(x)", "0", "1", lambda u: 1 / mp.sqrt(u), 0, 1, ["singular endpoint"]),
    ("sin(x)*exp(-x)", "0", "2", lambda u: mp.sin(u) * mp.exp(-u), 0, 2,
     ["adaptive", "Romberg", "Simpson", "gauss", "tanhSinh"]),
]
for text, lo, hi, f, p, r, methods in INTEGRALS:
    value = float(mp.quad(f, [p, (p + r) / 2, r] if mp.isfinite(r) else [p, 0, r] if p else [p, 1, r]))
    for method in methods:
        case(5, f'∫({text}, x, {lo}, {hi}, "{method}")', value, "mpmath", 1e-9)
work = (np.trapezoid([0, 6], [0, 2]) * ureg.N * ureg.m).to("J").magnitude
case(5, "F(x) := 3 N/m * x; ∫(F(x), x, 0, 2 m) / (1 J)", work, "pint", 1e-9)

# Rows 2, 6: range variables
case(2, "i := 1..5; i^2 =", [int(v) for v in np.arange(1, 6) ** 2], "numpy")
case(2, "i := 1..4; y[i] := i^2 + 1; y", [int(v) for v in np.arange(1, 5) ** 2 + 1], "numpy")
fib = [1, 1]
while len(fib) < 10:
    fib.append(fib[-1] + fib[-2])
case(2, "F := [1, 1]; i := 1..8; F[i+2] := F[i] + F[i+1]; F", fib, "python")
case(2, "i := 1..3; j := 1..2; A[i,j] := i/j; A", (np.arange(1, 4)[:, None] / np.arange(1, 3)).tolist(), "numpy")
case(6, "r := 0, 0.25..1; r", np.linspace(0, 1, 5).tolist(), "numpy")
case(6, "r := 5..1; r", list(range(5, 0, -1)), "python")
case(6, "r := 1, 0.5..-1; r", np.linspace(1, -1, 5).tolist(), "numpy")


# Rows 3, 10, 15, 19: functions, recursion and programs
def ackermann(m, u):
    return u + 1 if m == 0 else ackermann(m - 1, 1) if u == 0 else ackermann(m - 1, ackermann(m, u - 1))


def collatz(u):
    steps = 0
    while u != 1:
        u = u // 2 if u % 2 == 0 else 3 * u + 1
        steps += 1
    return steps


case(3, "A(m, n) := if(m == 0, n + 1, if(n == 0, A(m - 1, 1), A(m - 1, A(m, n - 1)))); A(2, 3)",
     ackermann(2, 3), "python")
case(15, """c(n) := program {
  s := 0
  while n > 1 {
    if mod(n, 2) == 0 { n := n / 2 } else { n := 3*n + 1 }
    s := s + 1
  }
  return s
}
c(27)""", collatz(27), "python")
total = 0
for v in range(1, 100):
    if v % 3 == 0:
        continue
    if v > 50:
        break
    total += v
case(15, """program {
  s := 0
  for i ∈ 1..99 {
    if mod(i, 3) == 0 { continue }
    if i > 50 { break }
    s := s + i
  }
  s
}""", total, "python")
case(10, "x := 10; f(y) := program { x := y; x := x + 1; x }; f(1) + x", 12, "python")
case(19, "g(x) := try log(undefinedName) + x on error -x; g(3)", -3, "python")

# Row 4: vectorised formulas
v, w = np.array([1.0, 2.0, 4.0]), np.array([3.0, 5.0, 7.0])
case(4, "v := [1, 2, 4]; w := [3, 5, 7]; vectorize(sin(v)*w/(1 + v^2))",
     (np.sin(v) * w / (1 + v**2)).tolist(), "numpy")
M = np.array([[1, 2], [3, 4]])
case(4, "M := [1, 2; 3, 4]; vectorize(M^2)", (M**2).tolist(), "numpy")
case(4, "M := [1, 2; 3, 4]; M^2", (M @ M).tolist(), "numpy")

# Rows 7, 8, 21: definitions and the index origin
case(7, "y := 2*c; c ≡ 21; y", 42, "python")
case(8, "ORIGIN := 0; M := [1, 2; 3, 4]; M[1, 0]", int(M[1, 0]), "numpy")
case(8, "ORIGIN := -1; v := [5, 6, 7]; v[-1] + v[1]", 5 + 7, "python")
case(21, "ORIGIN := 0; i := 0..3; z[i] := 2^i; z[3]", int((2 ** np.arange(4))[3]), "numpy")

# Row 9: limits
LIMITS = [
    ("(1 + 1/x)^x", "Infinity", None, sp.limit((1 + 1 / x) ** x, x, sp.oo)),
    ("sin(3 x)/x", "0", None, sp.limit(sp.sin(3 * x) / x, x, 0)),
    ("abs(x)/x", "0", "left", sp.limit(sp.Abs(x) / x, x, 0, "-")),
    ("abs(x)/x", "0", "right", sp.limit(sp.Abs(x) / x, x, 0, "+")),
    ("sqrt(x^2 + x) - x", "Infinity", None, sp.limit(sp.sqrt(x**2 + x) - x, x, sp.oo)),
    ("(2^x + 3^x)^(1/x)", "Infinity", None, sp.limit((2**x + 3**x) ** (1 / x), x, sp.oo)),
    ("x^5*exp(-x)", "Infinity", None, sp.limit(x**5 * sp.exp(-x), x, sp.oo)),
    ("atan(x)", "-Infinity", None, sp.limit(sp.atan(x), x, -sp.oo)),
]
for text, at, side, value in LIMITS:
    tail = "" if side is None else f', "{side}"'
    case(9, f"lim({text}, x, {at}{tail})", float(value), "sympy")

# Row 11: sums and products, by numbers and by a range variable
case(11, "∑(1/k^2, k, 1, 50)", float(sum(Fraction(1, i * i) for i in range(1, 51))), "python")
case(11, "∏((2*k)^2/((2*k)^2 - 1), k, 1, 20)",
     float(np.prod([Fraction(4 * i * i, 4 * i * i - 1) for i in range(1, 21)])), "python")
case(11, "i := 1..5; ∑(i^3, i)", sum(i**3 for i in range(1, 6)), "python")
case(11, "∑(1/k^2, k, 1, Infinity)", float(sp.summation(1 / k**2, (k, 1, sp.oo))), "sympy", 1e-9)

# Rows 14, 16, 17, 20
case(14, "20% * 150", 30, "python")
case(14, "50% + 1", 1.5, "python")
case(16, "z := 5∠30 deg; z", number(cmath.rect(5, cmath.pi / 6)), "python")
case(16, "(2∠1) * (3∠0.5)", number(cmath.rect(6, 1.5)), "python")
case(17, "T(q) := q to degF; 100 degC to T; ((100 degC to T) to degF) / (1 degF)", 212, "python")
case(17, "half(q) := q / 2; 10 to half", 5, "python")
case(20, "3 ∈ [1, 2, 3]", True, "python")
case(20, "2.5 ∈ ℤ", False, "python")

# Rows 12, 13: symbolic results, compared at sample points
symbolic = []


def formula(row, sheet, value, points):
    names = sorted(str(s) for s in value.free_symbols)
    samples = []
    for i in range(points):
        at = {name: round(0.6 + 0.5 * i + 0.3 * j, 3) for j, name in enumerate(names)}
        if "n" in at:
            at["n"] = 3 + i
        subs = {sp.Symbol(name): v for name, v in at.items()}
        samples.append({"at": at, "value": number(value.subs(subs).evalf(20))})
    symbolic.append({"row": row, "sheet": sheet, "samples": samples})


formula(12, "(x + a)^3 → expand", sp.expand((x + a) ** 3), 3)
formula(12, "x^4 - 1 → factor", x**4 - 1, 3)
formula(12, "(3 x + 5)/((x + 1) (x + 2)) → parfrac", (3 * x + 5) / ((x + 1) * (x + 2)), 3)
formula(12, "a/x + b/(x + 1) → together", a / x + b / (x + 1), 3)
formula(12, "sin(x)*x^2 → diff(x, 2)", sp.diff(sp.sin(x) * x**2, x, 2), 3)
formula(12, "exp(x) → series(x = 0, 4)", sp.series(sp.exp(x), x, 0, 5).removeO(), 3)
formula(12, "a*x^2 → substitute(x = b + 1)", a * (b + 1) ** 2, 3)
formula(12, "c := 3; f(x) := c*x^2; f(t) + 1 → diff(t)", 6 * t, 3)
formula(11, "∑(k^3, k, 1, n) →", sp.summation(k**3, (k, 1, n)), 3)
formula(11, "∏(2*k, k, 1, n) →", 2**n * sp.factorial(n), 3)
formula(11, "∑(k^2, k, 1, n) → factor", sp.summation(k**2, (k, 1, n)), 3)
formula(13, "∫(x^2*exp(x), x) →", sp.integrate(x**2 * sp.exp(x), x), 3)
formula(13, "∫(exp(-x^2), x) →", sp.integrate(sp.exp(-(x**2)), x), 3)
formula(13, "∫(x^2 + a, x, 0, b) →", sp.integrate(x**2 + a, (x, 0, b)), 3)
formula(13, "∫(exp(-x^2), x, 0, Infinity) →", sp.integrate(sp.exp(-(x**2)), (x, 0, sp.oo)), 1)
formula(13, "∫(1/(1 + x^2), x, -Infinity, Infinity) →", sp.pi, 1)
formula(13, "∫(x*exp(-x), x, 0, Infinity) →", sp.Integer(1), 1)
formula(1, "∂(x^3*log(x), x, 2) →", sp.diff(x**3 * sp.log(x), x, 2), 3)

# Row 9: the limit function at infinity, beyond the worksheet
limits = []
for text, value in {
    "x*(sqrt(x^2 + 1) - x)": sp.limit(x * (sp.sqrt(x**2 + 1) - x), x, sp.oo),
    "cbrt(x^3 + x^2) - x": sp.limit(sp.cbrt(x**3 + x**2) - x, x, sp.oo),
    "log(x + 1) - log(x)": sp.limit(sp.log(x + 1) - sp.log(x), x, sp.oo),
    "log(x)": sp.oo,
    "log(log(x))": sp.oo,
    "x - log(x)": sp.limit(x - sp.log(x), x, sp.oo),
    "log(x)/sqrt(x)": sp.limit(sp.log(x) / sp.sqrt(x), x, sp.oo),
    "(1 + 2/x)^(3*x)": sp.limit((1 + 2 / x) ** (3 * x), x, sp.oo),
    "(exp(x) + x)^(1/x)": sp.E,
    "x^(1/x)": sp.limit(x ** (1 / x), x, sp.oo),
    "2^x/3^x": sp.limit((sp.Rational(2, 3)) ** x, x, sp.oo),
    "x*sin(1/x)": sp.limit(x * sp.sin(1 / x), x, sp.oo),
    "tanh(x)": sp.limit(sp.tanh(x), x, sp.oo),
}.items():
    limits.append({"expr": text, "value": "Infinity" if value == sp.oo else float(value)})

# Rows 23, 26, 28, 29: mixed notations
dms = []
for deg in (45.50416666666667, -0.5, 359.9999999, 12.582222, 0.0):
    minutes, seconds = divmod(round(abs(deg) * 3600, 6), 60)
    whole, minutes = divmod(int(minutes), 60)
    sec = f"{seconds:.6f}".rstrip("0").rstrip(".")
    dms.append([deg, f"{'-' if deg < 0 else ''}{whole}° {minutes}' {sec}\""])

feet = []
for inches in (76.5, 0.0, 11.999, -30.25, 0.375, 1200.015625):
    q = Fraction(round(abs(inches) * 64), 64)
    ft, rest = divmod(q, 12)
    whole = floor(rest)
    part = rest - whole
    shown = str(whole) if part == 0 else f"{whole}-{part}" if whole else str(part)
    feet.append([inches, f"{'-' if inches < 0 else ''}{ft}' {shown}\""])

clock = []
for seconds in (5415, 59, 0, 86399, 3600.5):
    text = str(timedelta(seconds=seconds))
    clock.append([seconds, text.rstrip("0") if "." in text else text])

mixed = []
for p, q in ((7, 3), (-7, 3), (1, 2), (8, 4), (0, 5), (355, 113)):
    f = Fraction(p, q)
    whole, rest = divmod(abs(f.numerator), f.denominator)
    text = " ".join(s for s in (str(whole) if whole or not rest else "",
                                f"{rest}/{f.denominator}" if rest else "") if s)
    mixed.append([p, q, ("-" if f < 0 else "") + text])

# Row 27: polar form and the j suffix
polar = []
for z in (3 + 4j, -1 + 0j, -2 - 2j, 1j):
    r, phi = cmath.polar(z)
    polar.append([z.real, z.imag, r, phi])

# Rows 30, 32: CSV
table = [["name", "x, m", 'say "hi"'], ["a\nb", 1.5, -2e-9], ["", 0.1, 12345678.9]]
out = io.StringIO()
csv.writer(out, lineterminator="\n").writerows(table)
quoted = 'a,b,c\n1,"2,5",3\n"x ""y""",,-4e3\n'

# Unit names that scipy.constants also has (bbl is the beer barrel, as in mathjs)
units = {
    "slug": ["kg", ureg("1 slug").to("kg").magnitude],
    "barrel": ["m^3", ureg("1 oil_barrel").to("m**3").magnitude],
    "bbl": ["m^3", ureg("31 gallon").to("m**3").magnitude],
    "carat": ["kg", ureg("1 carat").to("kg").magnitude],
    "micron": ["m", ureg("1 micron").to("m").magnitude],
}

result = {
    "engines": {
        "python": platform.python_version(),
        "mpmath": mp.__version__,
        "numpy": np.__version__,
        "pint": pint.__version__,
        "scipy": scipy.__version__,
        "sympy": sp.__version__,
    },
    "cases": cases,
    "symbolic": symbolic,
    "limits": limits,
    "dms": dms,
    "feet": feet,
    "clock": clock,
    "mixed": mixed,
    "polar": polar,
    "csv": {"table": table, "text": out.getvalue(), "quoted": quoted,
            "quotedCells": list(csv.reader(io.StringIO(quoted)))},
    "units": units,
}
path = Path(__file__).with_suffix(".json")
path.write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
