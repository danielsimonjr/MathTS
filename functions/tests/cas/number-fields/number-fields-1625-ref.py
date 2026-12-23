#!/usr/bin/env python3
"""
Reference values for the algebraic numbers of issue #1625 (rows 19, 45, 71, 80) and `ToNumberField`
(#1626 row 1), and for the exact minimal polynomials.

SymPy 1.14.0. Run: python3 functions/tests/cas/number-fields/number-fields-1625-ref.py
"""
import json
from pathlib import Path

import sympy as sp

x = sp.Symbol('x')


def S(text):
    return sp.sympify(text.replace('^', '**'), locals={'i': sp.I})


def pair(v):
    v = complex(sp.N(v, 25))
    return [0 if abs(r) < 1e-20 else r for r in (v.real, v.imag)]


out = {'sympy': sp.__version__}
out['minimal'] = []
for e in ['sqrt(2) + sqrt(3)', '2^(1/3) + sqrt(2)', '(1 + sqrt(5))/2', 'sqrt(1 + sqrt(2))', 'i + sqrt(2)', '1/(1 + 2^(1/3))',
          'sqrt(2) + sqrt(3) + sqrt(5)', '3/7', 'sqrt(5 + 2*sqrt(6)) - sqrt(2) - sqrt(3)', '2^(1/5) - 1/2']:
    P = sp.Poly(sp.minimal_polynomial(S(e), x), x)
    out['minimal'].append({'expr': e, 'value': pair(S(e)), 'coefficients': [int(c) for c in P.all_coeffs()[::-1]]})

# Coordinates in the powers of the generator.
out['field'] = []
for e, g in [('sqrt(2)', 'sqrt(2) + sqrt(3)'), ('sqrt(6)', 'sqrt(2) + sqrt(3)'), ('1/(1 + 2^(1/3))', '2^(1/3)'),
             ('i', 'i + sqrt(2)'), ('sqrt(5)', '(1 + sqrt(5))/2'), ('7/3', 'sqrt(2)')]:
    r = sp.to_number_field(S(e), S(g))
    out['field'].append({'expr': e, 'theta': g, 'value': pair(S(e)), 'theta_value': pair(S(g)),
                         'coeffs': [str(c) for c in r.native_coeffs()[::-1]] if hasattr(r, 'native_coeffs') else
                         [str(c) for c in r.coeffs()[::-1]]})
out['quadratic'] = [{'expr': e, 'result': sp.Poly(sp.minimal_polynomial(S(e), x), x).degree() == 2 and bool(S(e).is_real)}
                    for e in ['sqrt(2)', '(1 + sqrt(5))/2', '2^(1/3)', '3/7', 'sqrt(4)', 'sqrt(3 + 2*sqrt(2))', '1 + i',
                              'sqrt(2) + sqrt(3)', '1/(2 - sqrt(7))']]
out['real'] = [{'expr': e, 'value': str(sp.N(S(e), 30))} for e in
               ['sqrt(2)', '-(7^(1/3))', 'sqrt(2) + sqrt(3)', '10*sqrt(2)', 'sqrt(1/1000)']]
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1, default=int) + '\n')
