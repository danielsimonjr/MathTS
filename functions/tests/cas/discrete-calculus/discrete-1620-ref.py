#!/usr/bin/env python3
"""
Reference values for issue #1620: discrete calculus (rows 14, 15, 17, 30, 31, 33, 34, 37, 43, 51, 52,
54, 56, 58, 59, 60).

Every value comes from the definition: sums, contour integrals and products with mpmath 1.3.0,
arithmetic functions from SymPy 1.14.0, eigenvalues from NumPy 2.5.5.
Run: python3 functions/tests/cas/discrete-calculus/discrete-1620-ref.py
"""
import json
from fractions import Fraction as F
from pathlib import Path

import mpmath as mp
import numpy as np
import sympy as sp
from sympy.functions.combinatorial.numbers import divisor_sigma, mobius, totient, primeomega

mp.mp.dps = 30
pair = lambda v: [float(mp.re(v)), float(mp.im(v))]
out = {'mpmath': mp.__version__, 'sympy': sp.__version__, 'numpy': np.__version__}
step = lambda n: 1 if n >= 0 else 0
delta = lambda n: 1 if n == 0 else 0
A, B = mp.mpf('0.6'), mp.mpf('0.35')
out['parameters'] = {'a': 0.6, 'b': 0.35, 'w': 0.8}
W = mp.mpf('0.8')

BOTH = [
    ('2^(-n)*UnitStep(n)', 'UnitStep(n)', lambda n: mp.mpf(2)**-n * step(n), step),
    ('2^(-n)*UnitStep(n)', '3^(-n)*UnitStep(n)', lambda n: mp.mpf(2)**-n * step(n), lambda n: mp.mpf(3)**-n * step(n)),
    ('a^n*UnitStep(n)', 'b^n*UnitStep(n)', lambda n: A**n * step(n), lambda n: B**n * step(n)),
    ('a^n*UnitStep(n)', 'a^n*UnitStep(n)', lambda n: A**n * step(n), lambda n: A**n * step(n)),
    ('(1/2)^abs(n)', '(1/2)^abs(n)', lambda n: mp.mpf(2)**-abs(n), lambda n: mp.mpf(2)**-abs(n)),
    ('DiscreteDelta(n - 2)', 'n^2', lambda n: delta(n - 2), lambda n: n * n),
    ('UnitStep(n)*UnitStep(3 - n)', 'n*UnitStep(n)', lambda n: step(n) * step(3 - n), lambda n: n * step(n)),
]
out['convolve'] = [
    {'f': f, 'g': g, 'm': list(range(-4, 7)),
     'values': [float(mp.fsum(p(k) * q(m - k) for k in range(-160, 161))) for m in range(-4, 7)]}
    for f, g, p, q in BOTH]
ONE = [('n', '1', lambda n: n, lambda n: 1), ('n^2', '2^n', lambda n: n * n, lambda n: 2**n),
       ('sin(n)', '1', mp.sin, lambda n: 1), ('a^n', 'b^n', lambda n: A**n, lambda n: B**n),
       ('n', 'n', lambda n: n, lambda n: n)]
out['unilateral'] = [
    {'f': f, 'g': g, 'values': [float(mp.fsum(p(k) * q(m - k) for k in range(m + 1))) for m in range(9)]}
    for f, g, p, q in ONE]

# Bilateral z-transform at a point inside the ring of convergence.
Z = [
    ('(1/2)^abs(n)', lambda n: mp.mpf(2)**-abs(n), 0.9),
    ('n*a^n*UnitStep(n)', lambda n: n * A**n * step(n), 1.6),
    ('cos(w*n)*UnitStep(n)', lambda n: mp.cos(W * n) * step(n), 2.1),
    ('UnitStep(n)*UnitStep(3 - n)', lambda n: step(n) * step(3 - n), 1.4),
    ('DiscreteDelta(n + 1)', lambda n: delta(n + 1), 0.7),
    ('2^n*UnitStep(-n - 1) + 3^(-n)*UnitStep(n - 1)',
     lambda n: mp.mpf(2)**n * step(-n - 1) + mp.mpf(3)**-n * step(n - 1), 0.8),
]
out['bilateral'] = [{'f': f, 'z': [r * 0.6, r * 0.8], 'radius': r,
                     'value': pair(mp.fsum(g(n) * mp.mpc(r * 0.6, r * 0.8)**-n for n in range(-400, 401)))}
                    for f, g, r in Z]


def contour(F_, n, r):
    # Trapezoidal rule on the circle: exponentially exact for an analytic ring.
    m = 512
    return mp.fsum(F_(r * mp.expjpi(mp.mpf(2) * k / m)) * (r * mp.expjpi(mp.mpf(2) * k / m))**n for k in range(m)) / m


INV = [
    ('z/(z - 2)', lambda z: z / (z - 2), 5), ('z/(z - 2)', lambda z: z / (z - 2), 1),
    ('z/(z - 1)^2', lambda z: z / (z - 1)**2, 3), ('1/(z - a)', lambda z: 1 / (z - A), 2),
    ('z^2/(z^2 + 1)', lambda z: z**2 / (z**2 + 1), 3), ('exp(1/z)', lambda z: mp.exp(1 / z), 1),
    ('log(1 - a/z)', lambda z: mp.log(1 - A / z), 2), ('z^2 + 3 + 1/z^2', lambda z: z**2 + 3 + z**-2, 1),
    ('-3*z/((z - 2)*(2*z - 1))', lambda z: -3 * z / ((z - 2) * (2 * z - 1)), 1),
]
out['inverseBilateral'] = [{'F': t, 'radius': r, 'n': list(range(-4, 6)),
                            'values': [pair(contour(f, n, mp.mpf(r))) for n in range(-4, 6)]} for t, f, r in INV]
E = mp.expj
SEQ = [('1/(1 - exp(-i*w)/2)', lambda w: 1 / (1 - E(-w) / 2)), ('cos(w)', mp.cos),
       ('1/(5 - 4*cos(w))', lambda w: 1 / (5 - 4 * mp.cos(w))), ('1/(1 - a*exp(-i*w))', lambda w: 1 / (1 - A * E(-w))),
       ('i*sin(2*w) + 3', lambda w: 1j * mp.sin(2 * w) + 3)]
out['inverseSequence'] = [
    {'F': t, 'n': list(range(-3, 5)),
     'values': [pair(mp.fsum(f(2 * mp.pi * k / 256) * E(2 * mp.pi * k * n / 256) for k in range(256)) / 256)
                for n in range(-3, 5)]} for t, f in SEQ]

# Dirichlet convolution and series.
liouville = lambda n: (-1)**int(primeomega(n))
FN = {'1': lambda n: 1, 'n': lambda n: n, 'n^2': lambda n: n * n, 'eulerPhi(n)': lambda n: int(totient(n)),
      'moebiusMu(n)': lambda n: int(mobius(n)), 'divisorSigma(n, 1)': lambda n: int(divisor_sigma(n, 1)),
      'liouvilleLambda(n)': liouville, 'moebiusMu(n)^2': lambda n: int(mobius(n))**2,
      'n*moebiusMu(n)': lambda n: n * int(mobius(n)), 'DiscreteDelta(n - 1)': lambda n: delta(n - 1),
      '(-1)^n': lambda n: (-1)**n, 'divisorSigma(n, 0)': lambda n: int(divisor_sigma(n, 0))}
conv = lambda f, g, m: sum(f(d) * g(m // d) for d in range(1, m + 1) if m % d == 0)
out['dirichlet'] = [{'f': f, 'g': g, 'values': [conv(FN[f], FN[g], m) for m in range(1, 41)]} for f, g in [
    ('eulerPhi(n)', '1'), ('moebiusMu(n)', '1'), ('moebiusMu(n)', 'n'), ('1', 'n^2'), ('n', 'n'), ('1', '1'),
    ('liouvilleLambda(n)', 'moebiusMu(n)^2'), ('n', 'n*moebiusMu(n)'), ('divisorSigma(n, 1)', 'moebiusMu(n)')]]
out['dirichletNumeric'] = [{'f': f, 'g': g, 'm': 360, 'value': conv(FN[f], FN[g], 360)} for f, g in [
    ('eulerPhi(n)', 'eulerPhi(n)'), ('n^2', '(-1)^n'), ('moebiusMu(n)', 'divisorSigma(n, 0)')]]
out['dirichletSeries'] = [
    {'f': f, 's': 14, 'value': float(mp.fsum(mp.mpf(g(n)) / mp.mpf(n)**14 for n in range(1, 400)))} for f, g in FN.items()]

t = sp.Symbol('t')
out['norlund'] = []
for n, a, x0 in [(2, '1', '0'), (4, '1', '0'), (3, '2', '1/3'), (5, '-2', '1/2'), (6, '3', '-1'), (4, '1/2', '2'),
                 (12, '5/2', '3/10')]:
    e = (t / (sp.exp(t) - 1))**sp.Rational(a) * sp.exp(sp.Rational(x0) * t)
    s = sp.series(e, t, 0, n + 1).removeO().expand().coeff(t, n) * sp.factorial(n)
    out['norlund'].append({'n': n, 'a': float(sp.Rational(a)), 'x': float(sp.Rational(x0)), 'value': float(sp.nsimplify(s))})

out['fractions'] = [
    {'f': '1', 'g': '1', 'range': [1, None], 'value': float((mp.sqrt(5) - 1) / 2)},
    {'f': 'k^2', 'g': '2*k + 1', 'range': [1, None], 'value': float(4 / mp.pi - 1)},
    {'f': '1', 'g': 'k', 'range': [1, None], 'value': float(mp.besseli(1, 2) / mp.besseli(0, 2))},
    {'f': '1', 'g': '4*k - 2', 'range': [1, None], 'value': float(mp.tanh(mp.mpf(1) / 2))},
]
v = F(0)
for k in range(9, 0, -1):
    v = F(k + 1) / (2 * k + v)
out['fractionExact'] = {'f': 'k + 1', 'g': '2*k', 'range': [1, 9], 'value': str(v)}

out['sequences'] = [{'name': n, 'values': [str(v) for v in s]} for n, s in [
    ('Catalan', [sp.catalan(k) for k in range(1, 19)]), ('central binomial', [sp.binomial(2 * k, k) for k in range(1, 19)]),
    ('Fibonacci', [sp.fibonacci(k) for k in range(1, 21)]), ('factorial', [sp.factorial(k) for k in range(1, 15)]),
    ('triangular', [k * (k + 1) // 2 for k in range(1, 15)]), ('harmonic-like', [sp.Rational(k, k + 1) for k in range(1, 15)]),
    ('n*2^n', [k * 2**k for k in range(1, 15)]), ('3^n - 2^n + n', [3**k - 2**k + k for k in range(1, 19)]),
    ('squares', [k * k for k in range(1, 15)]), ('double factorial', [sp.factorial2(2 * k - 1) for k in range(1, 15)])]]

# Largest eigenvalue modulus of companion matrices of x(n+3) = p*x(n+2) + q*x(n+1) + r*x(n).
rng = np.random.default_rng(1620)
out['stability'] = []
for _ in range(60):
    p, q, r = np.round(rng.uniform(-1.2, 1.2, 3), 3)
    out['stability'].append({'p': p, 'q': q, 'r': r, 'radius': float(max(abs(np.roots([1, -p, -q, -r]))))})

path = Path(__file__).with_name('discrete-1620-ref.json')
path.write_text(json.dumps(out) + '\n')
