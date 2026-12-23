#!/usr/bin/env python3
"""
Reference values for the Mathcad symbolic keywords of issue #1625 (rows 39, 40, 43, 44, 53, 75).

SymPy 1.14.0 and mpmath 1.3.0. Run: python3 functions/tests/cas/expression-forms/expression-forms-1625-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
import sympy as sp
from sympy.ntheory.continued_fraction import continued_fraction_iterator

mp.mp.dps = 30
x, y, n = sp.symbols('x y n', positive=True)
NS = {'x': x, 'y': y, 'n': n, 'i': sp.I, 'log': sp.log, 'arg': sp.arg}
AT = {'x': 1.7, 'y': 0.6}


def S(text):
    return sp.sympify(text.replace('^', '**'), locals=NS)


def pair(v):
    v = complex(sp.N(v, 25))
    return [v.real, v.imag]


out = {'sympy': sp.__version__, 'mpmath': mp.__version__, 'point': AT}
out['fractions'] = []
for e in ['1/x + 1/y', '(x^2 - 1)/(2*x - 2)', 'x/(x + 1) + 2/(x^2 - 1)', '3/4', '(x + 1)^2/(x*y) - 1', 'x*y']:
    p, q = sp.fraction(sp.cancel(sp.together(S(e))))
    out['fractions'].append({'expr': e, 'numer': str(p).replace('**', '^'), 'denom': str(q).replace('**', '^')})

out['rectangular'] = [{'expr': e, 'value': pair(S(e).subs({NS[k]: sp.Float(v, 30) for k, v in AT.items()}))} for e in [
    'exp(2 + i*pi/4)', '1/(x + i*y)', '(-8)^(1/3)', '(x + i*y)^3', 'exp(i*x)*(1 + i)', 'sin(x + i*y)', 'cos(x + i*y)',
    'log(x + i*y)', 'sqrt(3 + 4*i)', 'sqrt(i)', '(1 + 2*i)/(3 - i)', 'abs(x + i*y)', 'cosh(x + i*y)', 'tan(i*y)', 'i^5', 'x + 1']]

out['regular'] = []
for e, k in [('355/113', 10), ('-7/3', 10), ('sqrt(2)', 8), ('pi', 8), ('(1 + sqrt(5))/2', 6), ('E', 10), ('2^(1/3)', 8)]:
    it, terms = continued_fraction_iterator(S(e)), []
    for v in it:
        terms.append(int(v))
        if len(terms) == k:
            break
    out['regular'].append({'expr': e.replace('E', 'exp(1)'), 'terms': k, 'denominators': terms})
# The coefficients of the Taylor series that the convergent of a function must have.
t = sp.Symbol('x')
out['series'] = []
for e, k in [('tan(x)', 5), ('exp(x)', 6), ('log(1 + x)', 5), ('sqrt(1 + x)', 5), ('atan(x)', 4), ('1/(1 + x^2)', 6)]:
    f = sp.sympify(e.replace('^', '**'))
    out['series'].append({'expr': e, 'terms': k, 'coefficients': [str(f.diff(t, j).subs(t, 0) / sp.factorial(j)) for j in range(12)]})


def cauchy(f, a, b):
    """
    The principal value of a real function with poles between a and b: the mean of the integrals along
    a path above the poles and its mirror image, which are complex conjugates.
    """
    return mp.re(mp.quad(f, [a, mp.mpc((a + b) / mp.mpf(2), 1), b]))


out['principal'] = [{'expr': e, 'a': a, 'b': b, 'value': float(v)} for e, a, b, v in [
    ('1/x', -1, 2, cauchy(lambda u: 1 / u, -1, 2)),
    ('1/(x^2 - 1)', 0, 3, cauchy(lambda u: 1 / (u * u - 1), 0, 3)),
    ('exp(x)/x', -1, 1, cauchy(lambda u: mp.exp(u) / u, -1, 1)),
    ('1/log(x)', 0.5, 2, cauchy(lambda u: 1 / mp.log(u), mp.mpf('0.5'), 2)),
    ('x/(x - 1)', 0, 3, cauchy(lambda u: u / (u - 1), 0, 3)),
    ('1/((x - 1)*(x - 2))', 0, 4, cauchy(lambda u: 1 / ((u - 1) * (u - 2)), 0, 4)),
    ('1/(x^3 - x)', 0.5, 2, cauchy(lambda u: 1 / (u**3 - u), mp.mpf('0.5'), 2))]]

out['rewrite'] = [{'expr': e, 'target': g, 'x': v, 'value': pair(S(e).subs(x, sp.Float(v, 30)))} for e, g, v in [
    ('factorial(x)', 'gamma', 2.4), ('gamma(x)', 'factorial', 2.4), ('binomial(5, x)', 'gamma', 2.4),
    ('asinh(x)', 'log', 1.3), ('acosh(x)', 'log', 1.3), ('erfc(x)', 'erf', 0.7), ('log(x)', 'atanh', 1.6),
    ('sin(x)', 'exp', 0.8), ('tan(x)', 'sincos', 0.8)]]
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1) + '\n')
