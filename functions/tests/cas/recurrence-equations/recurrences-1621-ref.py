#!/usr/bin/env python3
"""
Reference values for issue #1621: recurrences (rows 10, 24, 26).

Sequences are iterated with exact Python fractions. The growth values are logarithms of exact terms
from mpmath 1.3.0.
Run: python3 functions/tests/cas/recurrence-equations/recurrences-1621-ref.py
"""
import json
from fractions import Fraction as F
from pathlib import Path

import mpmath as mp

mp.mp.dps = 40
N = 14
out = {'mpmath': mp.__version__, 'sequences': []}


def run(step, start, count, first=0):
    a = [F(v) for v in start]
    while len(a) < count:
        n = first + len(a) - len(start)
        a.append(F(step(n, *a[len(a) - len(start):])))
    return a


CASES = [
    ('a(n+1) = 3*a(n)', 1, ['7'], lambda n, a: 3 * a),
    ('a(n+1) = 2*a(n) + 1', 0, ['0'], lambda n, a: 2 * a + 1),
    ('a(n+2) = a(n+1) + a(n)', 0, ['0', '1'], lambda n, a, b: a + b),
    ('a(n) = a(n-1) + a(n-2)', 0, ['2', '1'], lambda n, a, b: a + b),
    ('a(n+2) = 4*a(n+1) - 4*a(n)', 0, ['1', '3'], lambda n, a, b: 4 * b - 4 * a),
    ('a(n+2) = -a(n)', 0, ['1', '1'], lambda n, a, b: -a),
    ('a(n+1) = 2*a(n) + n*2^n', 0, ['1'], lambda n, a: 2 * a + n * 2**n),
    ('a(n+1) = (n + 1)*a(n)', 0, ['1'], lambda n, a: (n + 1) * a),
    ('a(n+2) = 2*a(n+1) - 2*a(n) + n', 0, ['1', '0'], lambda n, a, b: 2 * b - 2 * a + n),
    ('a(n+1) = (2*n + 1)/(n + 1)*a(n)', 0, ['1'], lambda n, a: F(2 * n + 1, n + 1) * a),
    ('a(n+3) = 6*a(n+2) - 11*a(n+1) + 6*a(n)', 0, ['1', '0', '2'], lambda n, a, b, c: 6 * c - 11 * b + 6 * a),
    ('a(n+2) = a(n+1) + 6*a(n) + n^2 + 3^n', 0, ['1/2', '1'], lambda n, a, b: b + 6 * a + n * n + 3**n),
    ('a(n+1) = a(n) + n^3', 1, ['1'], lambda n, a: a + n**3),
]
for eq, first, start, step in CASES:
    a = run(step, start, N, first)
    out['sequences'].append({'eq': eq, 'first': first, 'start': start, 'values': [str(v) for v in a]})

newton = [F(1)]
for _ in range(5):
    newton.append((newton[-1] + 2 / newton[-1]) / 2)
out['newton'] = [str(v) for v in newton]

# log|a(n)| of a solution that the first (dominant) solution describes.
out['growth'] = []


def growth(eq, constant, order, seq, points, first=0):
    out['growth'].append({'eq': eq, 'constant': constant, 'order': order, 'points': points,
                          'log': [float(mp.log(mp.mpf(seq[p - first].numerator) / seq[p - first].denominator))
                                  for p in points]})


top = 241
growth('(n+1)*a(n+1) = (4*n + 2)*a(n)', 'C1', 4,
       run(lambda n, a: F(4 * n + 2, n + 1) * a, ['1'], top), [60, 240])
growth('a(n+2) = a(n+1) + (n+1)*a(n)', 'C1', 3,
       run(lambda n, a, b: b + (n + 1) * a, ['1', '1'], top), [80, 160])
growth('(n+2)^2*a(n+2) = (7*n^2 + 21*n + 16)*a(n+1) + 8*(n+1)^2*a(n)', 'C1', 3,
       run(lambda n, a, b: ((7 * n * n + 21 * n + 16) * b + 8 * (n + 1)**2 * a) / F((n + 2)**2), ['1', '2'], top),
       [60, 240])
growth('(n+2)*a(n+2) = (2*n+4)*a(n+1) - (n+1)*a(n)', 'C1', 2,
       run(lambda n, a, b: ((2 * n + 4) * b - (n + 1) * a) / F(n + 2), ['1', '2'], 1001), [400, 1000])

path = Path(__file__).with_name('recurrences-1621-ref.json')
path.write_text(json.dumps(out, indent=1) + '\n')
