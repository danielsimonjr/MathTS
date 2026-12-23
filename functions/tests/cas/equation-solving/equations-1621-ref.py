#!/usr/bin/env python3
"""
Reference values for issue #1621: equation solving (rows 1, 4-7, 12, 14, 16, 18, 19, 23, 25).

SymPy 1.14.0 and mpmath 1.3.0. Run: python3 functions/tests/cas/equation-solving/equations-1621-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
import sympy as sp

mp.mp.dps = 30
x, y, z, a, b, c = sp.symbols('x y z a b c')
NS = {'x': x, 'y': y, 'z': z, 'a': a, 'b': b, 'c': c, 'log': sp.log, 'i': sp.I}
PARAMS = {'a': 1.7, 'b': 0.6, 'c': 2.3}


def S(text):
    if '=' in text:
        left, right = text.split('=')
        return S(left) - S(right)
    return sp.sympify(text.replace('^', '**'), locals=NS)


def pair(v):
    v = complex(sp.N(v, 25))
    return [v.real, v.imag]


def at(e):
    return pair(e.subs({NS[k]: sp.Float(v, 25) for k, v in PARAMS.items()}))


out = {'sympy': sp.__version__, 'mpmath': mp.__version__, 'parameters': PARAMS}

# Every complex root with its multiplicity.
polys = ['x^3 = 2*x^2', 'x^5 = 1', 'x^3 - 3*x + 1', 'x^4 + x + 1', 'x^3 - 2', '2*x^2 + 3*x + 5',
         'x^6 - 5*x^3 + 6', 'x^4 - 10*x^2 + 1', '(x^2 + x + 1)^2*(x - 4)', 'x^3 + x^2 - 2*x - 1',
         'x^8 = 3', '7*x - 3', 'x^4 = x^2']
out['polynomials'] = [
    {'eq': p, 'roots': [pair(r) for r in sp.Poly(sp.expand(S(p)), x).all_roots(radicals=False)]
     if sp.Poly(sp.expand(S(p)), x).degree() else []}
    for p in polys]
quintic = 'x^5 - x - 1'
out['quintic'] = {'eq': quintic, 'roots': [pair(r) for r in sp.Poly(S(quintic), x).nroots(n=25)]}
out['parametric'] = [
    {'eq': e, 'roots': [at(r) for r in sp.solve(S(e), x)]}
    for e in ['a*x^2 + b*x + c', 'x^3 = a', 'a*x + b = c', 'x^4 - a*x^2 + b']]

# Equations of one unknown with a finite set of real solutions.
out['transcendental'] = [
    {'eq': e, 'roots': [pair(r) for r in roots]} for e, roots in [
        ('x*exp(x) = 2', [sp.LambertW(2)]),
        ('exp(2*x) - 3*exp(x) + 2', [0, sp.log(2)]),
        ('log(x) + log(x - 1) = 1', [r for r in sp.solve(x * (x - 1) - sp.E, x) if sp.N(r) > 1]),
        ('sqrt(x + 3) = x - 3', sp.solve(sp.sqrt(x + 3) - x + 3, x)),
        ('2^x = 7', sp.solve(2**x - 7, x)),
        ('abs(x - 2) = 3', [-1, 5]),
        ('log(x)^2 = 4', sp.solve(sp.log(x)**2 - 4, x)),
    ]]
for t in out['transcendental']:
    e = S(t['eq'].replace('abs', 'Abs'))
    for r in t['roots']:
        assert abs(complex(sp.N(e.subs(x, sp.Float(r[0], 25)), 20))) < 1e-13, (t['eq'], r)

out['systems'] = []
for eqs, names in [
    (['x + y = 3', 'x*y = 2'], ['x', 'y']),
    (['x^2 + y^2 = 5', 'x*y = 1'], ['x', 'y']),
    (['x + y + z = 6', 'x - y + 2*z = 5', '3*x + y - z = 2'], ['x', 'y', 'z']),
    (['x^2 = y', 'y^2 = x'], ['x', 'y']),
    (['x*y = 2', 'x + z = 0', 'y^2 = 1'], ['x', 'y', 'z']),
]:
    vs = [NS[n] for n in names]
    sols = sp.solve([S(e) for e in eqs], vs, dict=True)
    out['systems'].append({'eqs': eqs, 'names': names,
                           'solutions': [[pair(s[v]) for v in vs] for s in sols]})
out['linearParametric'] = {
    'eqs': ['a*x + y = 1', 'x + a*y = b'], 'names': ['x', 'y'],
    'solution': [at(v) for v in sp.linsolve([a * x + y - 1, x + a * y - b], x, y).args[0]]}

# Inequalities: the truth of the condition at sample points.
SAMPLES = [-7.25, -3, -2.5, -2, -1.5, -1, -0.4, 0, 0.3, 0.75, 1, 1.4, 1.9, 2, 2.6, 3, 4.1, 9.5]
out['samples'] = SAMPLES
out['inequalities'] = []
for e in ['x^2 > 4', 'x^2 <= 4', '(x - 1)/(x + 2) >= 0', 'x^3 - x < 0', 'x^2 + 1 > 0', 'x^2 != 1',
          'exp(x) < 5', 'abs(x - 1) < 2', '1/x > 1', 'x^2 < 0']:
    r = sp.sympify(e.replace('^', '**').replace('abs', 'Abs'), locals=NS) if '!=' not in e else sp.Ne(x**2, 1)
    truth = []
    for s in SAMPLES:
        v = sp.nsimplify(s)
        try:
            t = r.subs(x, v)
            truth.append(bool(t) if t in (sp.true, sp.false) else bool(sp.simplify(t)))
        except TypeError:
            truth.append(False)
    out['inequalities'].append({'condition': e, 'truth': truth})

# Radicals and minimal polynomials (primitive, positive leading coefficient, ascending).
out['minimalPolynomials'] = []
for e in ['sqrt(2) + sqrt(3)', 'sqrt(5 + 2*sqrt(6)) - sqrt(3)', 'cos(2*pi/7)', '2^(1/3) + 1',
          '(1 + sqrt(5))/2', 'sqrt(2)*i', '3/7', 'sqrt(1 + sqrt(2))', 'sin(pi/5)', '1/(1 + 2^(1/3))',
          'tan(pi/8)']:
    v = S(e.replace('2^(1/3)', 'Rational(2)^Rational(1,3)').replace('i', 'i') if '1/3' in e else e)
    p = sp.Poly(sp.minimal_polynomial(v, x), x).primitive()[1]
    out['minimalPolynomials'].append({'value': e, 'poly': [int(k) for k in p.all_coeffs()[::-1]],
                                      'number': pair(v)})

# isolate and finverse: values at points.
out['isolate'] = [
    {'eq': 'a*x + b = c', 'target': 'x', 'value': at((c - b) / a)},
    {'eq': 'x^2 = 2', 'target': 'x', 'value': pair(sp.sqrt(2))},
    {'eq': 'a*exp(x) = c', 'target': 'x', 'value': at(sp.log(c / a))},
    {'eq': 'a/x + b = c', 'target': 'x', 'value': at(a / (c - b))},
    {'eq': 'a*sin(q) = b*sin(q) + 3', 'target': 'sin(q)', 'value': at(3 / (a - b))},
]
out['inverses'] = []
for f, p in [('exp(2*x) + 1', 0.7), ('(x + 1)/(x - 1)', 2.2), ('x^3 + 1', 1.3), ('log(x) + 2', 2.4),
             ('x^2', 1.9), ('tan(x)', 0.6), ('sinh(x)', 0.8), ('x*exp(x)', 0.9), ('sqrt(x - 1)', 3.1),
             ('2*x + 3', -1.4)]:
    out['inverses'].append({'f': f, 'x': p, 'fx': float(S(f).subs(x, sp.Float(p, 25)))})

out['poles'] = []
for f, where in [('1/(x*(x - 1)^2)', [0, 1]), ('1/(x^2 + 1)', [sp.I, -sp.I]), ('exp(x)/x^3', [0]),
                 ('sin(x)/x', []), ('(x - 1)/(x^2 - 1)', [-1]), ('1/(x^2 - 2)', [sp.sqrt(2), -sp.sqrt(2)]),
                 ('1/sin(x)', [-sp.pi, 0, sp.pi]), ('1/(exp(x) - 1)', [0]), ('gamma(1)/x^2 + 3/x', [0])]:
    e = S(f)
    rows = []
    for p in where:
        k = 1
        while sp.limit(e * (x - p)**k, x, p) in (sp.oo, -sp.oo, sp.zoo):
            k += 1
        rows.append({'pole': pair(p), 'order': k, 'residue': pair(sp.residue(e, x, p))})
    out['poles'].append({'f': f, 'interval': [-4, 4] if 'sin' in f or 'exp(x) ' in f else None, 'rows': rows})

A = sp.Matrix([[a, 1], [1, a]])
out['symLinsolve'] = [at(v) for v in A.LUsolve(sp.Matrix([1, 0]))]
A = sp.Matrix([[a, 1, 2], [b, c, 1], [1, 1, 1]])
out['symLinsolve3'] = [at(v) for v in A.LUsolve(sp.Matrix([1, b, 3]))]

path = Path(__file__).with_name('equations-1621-ref.json')
path.write_text(json.dumps(out, indent=1) + '\n')
