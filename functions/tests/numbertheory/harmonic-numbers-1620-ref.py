#!/usr/bin/env python3
"""
Reference values for issue #1620 (rows 27, 28, 45, 50, 55): sums and products with exact Python
fractions, and mpmath 1.3.0 for orders that are not integers.
Run: python3 functions/tests/numbertheory/harmonic-numbers-1620-ref.py
"""
import json
from fractions import Fraction as F
from itertools import combinations
from math import prod
from pathlib import Path

import mpmath as mp
import sympy as sp

mp.mp.dps = 30
out = {'mpmath': mp.__version__, 'sympy': sp.__version__}
fact = [1]
for k in range(1, 41):
    fact.append(fact[-1] * k)
out['alternatingFactorial'] = [str(sum((-1)**(n - k) * fact[k] for k in range(1, n + 1))) for n in range(31)]
out['fibonorial'] = [str(prod(int(sp.fibonacci(k)) for k in range(1, n + 1))) for n in range(25)]
out['alternatingHarmonic'] = [
    {'n': n, 'r': r, 'value': float(mp.fsum((-1)**(k + 1) / mp.mpf(k)**mp.mpf(str(r)) for k in range(1, n + 1)))}
    for n, r in [(0, 1), (1, 1), (4, 1), (1000, 1), (50, 2), (20, 0.5), (7, -2), (9, 0)]]


def hyper(n, r):
    row = [F(1, k) for k in range(1, n + 1)]
    for _ in range(r):
        total = F(0)
        nxt = []
        for v in row:
            total += v
            nxt.append(total)
        row = nxt
    return row[-1]


out['hyperHarmonic'] = [{'n': n, 'r': r, 'value': float(hyper(n, r))}
                        for n, r in [(1, 1), (4, 1), (4, 2), (10, 3), (25, 7), (3, 12), (60, 2), (5, 0)]]
out['multiple'] = [
    {'n': n, 's': s, 'value': float(sum((prod(F(1, k**e) if e >= 0 else F(k**-e) for k, e in zip(reversed(c), s))
                                         for c in combinations(range(1, n + 1), len(s))), F(0)))}
    for n, s in [(3, [1, 1]), (10, [2, 1]), (10, [1, 2]), (9, [1, 1, 1]), (12, [3, 1, 2]), (2, [1, 1, 1]), (6, []),
                 (8, [2, -1])]]
path = Path(__file__).with_name('harmonic-numbers-1620-ref.json')
path.write_text(json.dumps(out, indent=1) + '\n')
