#!/usr/bin/env python3
"""
Reference values for issue #1620: derivatives and function analysis (rows 2, 19-21, 24-26, 29, 35,
48, 49, 53).

Derivatives come from SymPy 1.14.0, evaluated with mpmath 1.3.0. Extrema are found by brute force:
mpmath looks for sign changes of the derivative on a fine grid and polishes them, so the values do
not depend on a symbolic method. The kinks (points without a derivative) are given by hand.
Run: python3 functions/tests/cas/function-properties/function-analysis-1620-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
import sympy as sp

mp.mp.dps = 25
x, y = sp.symbols('x y')
NS = {'x': x, 'y': y, 'log': sp.log, 'besselJ': sp.besselj, 'besselY': sp.bessely, 'besselI': sp.besseli,
      'besselK': sp.besselk, 'airyAi': sp.airyai, 'airyBi': sp.airybi, 'digamma': sp.digamma, 'lgamma': sp.loggamma,
      'lambertW': sp.LambertW, 'abs': sp.Abs, 'zeta': sp.zeta, 'cbrt': sp.cbrt}
S = lambda t: sp.sympify(t.replace('^', '**'), locals=NS)

out = {'sympy': sp.__version__, 'mpmath': mp.__version__, 'x': 0.7, 'y': 1.3, 'derivatives': []}
for f, by in [
    ('erf(x)', 'x'), ('erfc(x^2)', 'x'), ('erfi(x)', 'x'), ('gamma(x)', 'x'), ('lgamma(x)', 'x'),
    ('digamma(x)', 'x'), ('besselJ(0, x)', 'x'), ('besselJ(2, 3*x)', 'xx'), ('besselY(1, x)', 'x'),
    ('besselI(0, x)', 'x'), ('besselK(1, x)', 'x'), ('airyAi(x)', 'xx'), ('airyBi(x)', 'x'),
    ('lambertW(x)', 'x'), ('x^x', 'xx'), ('sin(x*y)', 'xy'), ('x^2*y^3', 'xyy'), ('exp(-x^2)', 'xxxxx'),
    ('atan(x/y)', 'xy'), ('asinh(x)', 'x'), ('sec(x)', 'x'), ('log(x + sqrt(x^2 + 1))', 'xxx'), ('2^x', 'xxx'),
]:
    e = S(f)
    d = sp.diff(e, *[NS[c] for c in by])
    v = sp.N(d.subs({x: sp.Rational(7, 10), y: sp.Rational(13, 10)}).doit(), 20)
    out['derivatives'].append({'f': f, 'by': by, 'value': float(sp.re(v))})

out['extrema'] = []


def scan(f, lo, hi, kinks):
    """Local extrema on [lo, hi] by sampling, the ends included."""
    r = sp.Symbol('r', real=True)
    e = S(f).subs(x, r)
    g = sp.lambdify(r, e, 'mpmath')
    d = sp.lambdify(r, sp.diff(e, r), 'mpmath')
    marks = sorted([lo, hi, *kinks])
    points = [('end', lo), ('end', hi)] + [('kink', k) for k in kinks]
    for p, q in zip(marks, marks[1:]):
        m = 4001
        grid = [p + (q - p) * (mp.mpf(k) + mp.mpf('0.137')) / m for k in range(m)]
        vals = [mp.re(d(t)) for t in grid]
        for s, t, u, v in zip(grid, grid[1:], vals, vals[1:]):
            if u * v < 0:
                points.append(('zero', mp.findroot(d, (s, t), solver='anderson', tol=1e-40)))
    found = []
    h = mp.mpf('1e-6')
    for kind, p in points:
        here = g(p)
        near = [g(t) for t in (p - h, p + h) if lo <= t <= hi]
        if all(v < here for v in near):
            found.append([float(p), float(here), 'maximum'])
        elif all(v > here for v in near):
            found.append([float(p), float(here), 'minimum'])
    return sorted(found)


for f, lo, hi, kinks in [
    ('x^3 - 3*x', -3, 3, []), ('sin(x) + cos(2*x)', 0, 6, []), ('x*exp(-x)', 0, 5, []),
    ('x^4 - 4*x^3 + 4*x^2', -1, 3, []), ('abs(x^2 - 1)', -2, 3, [-1, 1]), ('x^3', -1, 2, []),
    ('log(x)/x', 1, 9, []), ('x + 2*sin(x)', -4, 7, []), ('exp(-x^2)*x', -3, 2, []), ('x^5 - 5*x + 1', -2, 2, []),
    ('sqrt(x)*(3 - x)', 0, 4, []), ('x/(x^2 + 1)', -5, 4, []),
]:
    out['extrema'].append({'f': f, 'interval': [lo, hi], 'points': scan(f, mp.mpf(lo), mp.mpf(hi), [mp.mpf(k) for k in kinks])})

path = Path(__file__).with_name('function-analysis-1620-ref.json')
path.write_text(json.dumps(out, indent=1) + '\n')
