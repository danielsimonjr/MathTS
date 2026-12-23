#!/usr/bin/env python3
"""Reference values for the worksheet syntax (#1711), written to worksheet-ref.json.

Mathcad Prime does not run here. NumPy (ranges, arrays with the first index 0, elementwise
functions) and plain Python programs are the stand-ins.

Run: python worksheet-ref.py
"""

import cmath
import json
import platform
from math import gcd
from pathlib import Path

import numpy as np

cases = []


def case(row, text, expected):
    if isinstance(expected, (np.ndarray, np.generic)):
        expected = expected.tolist()
    if isinstance(expected, complex):
        expected = {"re": expected.real, "im": expected.imag}
    cases.append({"row": row, "text": text, "expected": expected})


i = np.arange(1, 7)
case(2, "i := 1..6; i^2 - i =", i**2 - i)
case(2, "i := 1..3; j := 1..2; T[i, j] := 10*i + j; T", 10 * np.arange(1, 4)[:, None] + np.arange(1, 3))
case(2, "x := [2]; i := 1..5; x[i+1] := x[i]*3 - 1; x", [2, 5, 14, 41, 122, 365])
case(6, "0, 0.1..1", np.linspace(0, 1, 11))
case(6, "3..-1", np.arange(3, -2, -1))
case(6, "0, 0.3..1", np.arange(4) * 0.3)


def hanoi(n):
    return 0 if n == 0 else 2 * hanoi(n - 1) + 1


case(3, "h(n) := if(n == 0, 0, 2*h(n - 1) + 1); h(10)", hanoi(10))
case(3, "gcd(a, b) := if(b == 0, a, gcd(b, mod(a, b))); gcd(1071, 462)", gcd(1071, 462))
case(10, "x := 7; program { x := 1; x := x + 1; x } + x", 2 + 7)

sieve = [p for p in range(2, 60) if all(p % q for q in range(2, p))]
case(15, """primes(n) := program {
  P := []
  for p ∈ 2..n {
    isPrime := 1
    for q ∈ 2..p {
      if q*q > p { break }
      if mod(p, q) == 0 { isPrime := 0; break }
    }
    if isPrime == 0 { continue }
    P[end + 1] := p
  }
  return P
}
primes(59)""", sieve)
r = 1.0
while abs(r * r - 2) > 1e-14:
    r = (r + 2 / r) / 2
case(15, "program { r := 1; while abs(r*r - 2) > 1e-14 { r := (r + 2/r)/2 }; r }", r)

v = np.array([0.5, 1.0, 2.5])
case(4, "v := [0.5, 1, 2.5]; vectorize(v^2 / (1 + sin(v)))", v**2 / (1 + np.sin(v)))
case(4, "sin([0.5, 1, 2.5])", np.sin(v))
case(8, "ORIGIN := 0; A := [1, 2, 3; 4, 5, 6]; A[1, 2]", np.arange(1, 7).reshape(2, 3)[1, 2])
case(21, "ORIGIN := 0; i := 0..4; q[i] := i^2; q[4] - q[0]", (np.arange(5) ** 2)[4])
case(8, "v := [5, 6, 7, 8]; v[2:3]", np.arange(5, 9)[1:3])
case(11, "∑(k^2, k, 1, 100)", sum(k * k for k in range(1, 101)))
case(11, "∏(k, k, 1, 10)", int(np.prod(np.arange(1, 11))))
case(16, "2∠(pi/3)", cmath.rect(2, cmath.pi / 3))
case(14, "25% + 1", 1.25)

# The same functions in plain `evaluate`, with the default scope of the package
evaluated = [
    {"text": "1:4", "expected": np.arange(1, 5).tolist()},
    {"text": "0:0.5:2", "expected": np.arange(0, 2.5, 0.5).tolist()},
    {"text": "sin([1, 2])", "expected": np.sin([1, 2]).tolist()},
    {"text": "exp([[0, 1], [2, 3]])", "expected": np.exp([[0, 1], [2, 3]]).tolist()},
    {"text": "[1, 2, 3] * 2 + 1", "expected": (np.array([1, 2, 3]) * 2 + 1).tolist()},
    {"text": "[1, 2] .* [3, 4]", "expected": (np.array([1, 2]) * np.array([3, 4])).tolist()},
    {"text": "[4, 9] ./ [2, 3]", "expected": (np.array([4, 9]) / np.array([2, 3])).tolist()},
    {"text": "[1, 2, 3] .^ 2", "expected": (np.array([1, 2, 3]) ** 2).tolist()},
]

path = Path(__file__).with_suffix(".json")
engines = {"python": platform.python_version(), "numpy": np.__version__}
data = {"engines": engines, "cases": cases, "evaluate": evaluated}
path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
