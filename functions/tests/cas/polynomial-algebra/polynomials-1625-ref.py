#!/usr/bin/env python3
"""
Reference values for the polynomial rows of issue #1625 (9-11, 46-48, 51, 56-58, 70, 73, 74, 76, 77,
82, 84-89).

SymPy 1.14.0. Run: python3 functions/tests/cas/polynomial-algebra/polynomials-1625-ref.py
"""
import json
from pathlib import Path

import sympy as sp
from sympy.polys.polyfuncs import symmetrize

x, y, z, a, b, c, t = sp.symbols('x y z a b c t')
NS = {'x': x, 'y': y, 'z': z, 'a': a, 'b': b, 'c': c, 't': t}


def S(text):
    return sp.sympify(text.replace('^', '**'), locals=NS)


def T(e):
    return str(sp.expand(e)).replace('**', '^')


def V(names):
    return [NS[n] for n in names]


out = {'sympy': sp.__version__}

# p*a + q*b = gcd: the cofactors of least degree are unique.
out['extendedGcd'] = []
for p, q, m in [('2*x^5 - 2*x', '(x^2 - 1)^2', 0), ('x^3 - 1', 'x^2 - 1', 0),
                ('x^4 + 2*x^3 - 3*x^2 - 4*x + 4', 'x^3 - x^2 - x + 1', 0), ('x^3 + 2*x + 1', 'x^2 + 1', 0),
                ('x^4 + x + 1', 'x^3 + x', 2), ('x^5 + 3*x + 2', 'x^3 + 4*x + 1', 7), ('3*x + 1', '5', 0)]:
    kw = {'modulus': m, 'symmetric': False} if m else {}
    s, u, g = sp.gcdex(S(p), S(q), x, **kw)
    out['extendedGcd'].append({'p': p, 'q': q, 'modulus': m, 'gcd': T(g), 's': T(s), 't': T(u)})

out['quotientRemainder'] = []
for p, q, m in [('x^5 - 3*x^2 + 1', '2*x^2 + 3', 0), ('x^3', 'x + a', 0), ('x^2', '5*x + 1', 7),
                ('a*x^3 + b*x + 1', 'x^2 - c', 0), ('x', 'x^2 + 1', 0), ('4*x^4 + 1', '3*x^2 + x', 11)]:
    kw = {'modulus': m, 'symmetric': False} if m else {}
    d, r = sp.div(S(p), S(q), x, **kw)
    out['quotientRemainder'].append({'p': p, 'q': q, 'modulus': m, 'quotient': T(d), 'remainder': T(r)})

out['reduce'] = []
ORDERS = {'lex': 'lex', 'grlex': 'grlex', 'grevlex': 'grevlex'}
for p, F, names in [('x^2*y + x*y^2 + y^2', ['x*y - 1', 'y^2 - 1'], 'xy'), ('x^3 + y^3', ['x + y^2'], 'xy'),
                    ('x^3*y - 2*x*z^2 + y', ['x*y - z', 'z^2 - x'], 'xyz'),
                    ('4*x^2*y^2 + 3*y - 1/2', ['2*x*y - 3', 'y^2 + x'], 'xy')]:
    for order in ORDERS:
        Q, r = sp.reduced(S(p), [S(f) for f in F], *V(names), order=ORDERS[order])
        out['reduce'].append({'p': p, 'polys': F, 'vars': list(names), 'order': order,
                              'quotients': [T(q) for q in Q], 'remainder': T(r)})

out['modulus'] = [{'p': p, 'm': m, 'result': str(sp.Poly(S(p), modulus=m, symmetric=False).as_expr() if m > 2 else
                                               sp.Poly(sp.Poly(S(p), modulus=2), sp.Symbol('x')).as_expr() % 2)
                   .replace('**', '^')} for p, m in [('3*x^2 + 7*x + 11', 5), ('x^3 - x + 9', 7)]]

# Term lists in the monomial orders.
out['terms'] = []
for p, names in [('(x + y + 1)^3', 'xy'), ('x*z^2 + y^3 + x^2*y - 7*z + 1/3', 'xyz'), ('a*x^2 + b*x*y + c', 'xy')]:
    for order in ORDERS:
        P = sp.Poly(S(p), *V(names))
        out['terms'].append({'p': p, 'vars': list(names), 'order': order,
                             'rules': [[list(m), T(k)] for m, k in P.terms(order=ORDERS[order])]})
out['degrees'] = [{'p': p, 'vars': list(v), 'degree': int(sp.Poly(S(p), *V(v)).total_degree())} for p, v in
                  [('x^3 + x*y^4', 'xy'), ('x^3 + x*y^4', 'x'), ('(x + y)^5 - x^5', 'xy'), ('a*x^2 + a^7', 'x'), ('7', 'x')]]
out['cyclotomic'] = [{'n': n, 'poly': T(sp.cyclotomic_poly(n, x)), 'at2': str(sp.cyclotomic_poly(n, 2))}
                     for n in [1, 2, 3, 4, 6, 12, 15, 30, 105]]

# Factor lists. The factors of a square free list are monic here, the test compares up to a constant.
out['squareFree'] = []
for p in ['(x^2 - 5)^3*(x + 1)*(x + 2)*2', 'x^5 - x^3 - x^2 + 1', '(3*x - 1)^4*(x^2 + x + 1)^2', 'x^3 + 2*x + 5']:
    k, L = sp.sqf_list(S(p), x)
    out['squareFree'].append({'p': p, 'constant': str(k), 'factors': [[T(f), m] for f, m in L]})
out['apartSquareFree'] = [
    # The partial fractions over the square free parts, from the definition.
    {'expr': '10/((x - 1)^2*(x^2 - 5))', 'x': 3.7,
     'terms': [[T(q), m] for q, m in sp.sqf_list(S('(x - 1)^2*(x^2 - 5)'), x)[1]]},
    {'expr': '(x^5 + 1)/(x^2*(x^2 + 3*x + 2)^3)', 'x': 1.3,
     'terms': [[T(q), m] for q, m in sp.sqf_list(S('x^2*(x^2 + 3*x + 2)^3'), x)[1]]}]
out['irreducible'] = (
    [{'p': p, 'modulus': 0, 'extension': '', 'result': bool(sp.Poly(S(p), x).is_irreducible)}
     for p in ['x^4 + 1', 'x^4 + 4', 'x^2 - 2', '2*x + 6', 'x^5 - x - 1', 'x^6 + x^3 + 1', 'x^4 + x^2 + 1']]
    + [{'p': p, 'modulus': m, 'extension': '', 'result': bool(sp.Poly(S(p), x, modulus=m).is_irreducible)}
       for p in ['x^4 + 1', 'x^4 + x + 1', 'x^3 + x + 1', 'x^2 + 1'] for m in [2, 3, 5, 7]]
    + [{'p': p, 'modulus': 0, 'extension': e,
        'result': bool(sp.Poly(S(p), x, extension=S(e)).is_irreducible)}
       for p, e in [('x^4 + 1', 'sqrt(2)'), ('x^2 + 1', 'sqrt(2)'), ('x^2 - 6', 'sqrt(2) + sqrt(3)'), ('x^3 - 2', 'sqrt(5)')]])
out['content'] = [{'p': p, 'content': str(sp.Poly(S(p)).content()), 'primitive': T(sp.Poly(S(p)).primitive()[1].as_expr())}
                  for p in ['4*x + 6*y', '12*x^2*y - 18*x*y^2 + 30', 'x^2/3 + x/2']]


def psc(p, q, j):
    """The principal subresultant coefficient of index j: a minor of the Sylvester matrix."""
    P, Q = sp.Poly(p, x).all_coeffs(), sp.Poly(q, x).all_coeffs()
    m, n = len(P) - 1, len(Q) - 1
    size = m + n - 2 * j
    M = sp.zeros(size, size)
    for r in range(n - j):
        for k, v in enumerate(P):
            if r + k < size:
                M[r, r + k] = v
    for r in range(m - j):
        for k, v in enumerate(Q):
            if r + k < size:
                M[n - j + r, r + k] = v
    return M.det() if size else sp.Integer(1)


def subresultant(p, q, j):
    """The subresultant polynomial of index j: the last column holds x^i*p and x^i*q."""
    P, Q = sp.Poly(p, x).all_coeffs(), sp.Poly(q, x).all_coeffs()
    m, n = len(P) - 1, len(Q) - 1
    size = m + n - 2 * j
    M = sp.zeros(size, size)
    for r in range(n - j):
        for k, v in enumerate(P):
            if r + k < size - 1:
                M[r, r + k] = v
        M[r, size - 1] = x**(n - j - 1 - r) * p
    for r in range(m - j):
        for k, v in enumerate(Q):
            if r + k < size - 1:
                M[n - j + r, r + k] = v
        M[n - j + r, size - 1] = x**(m - j - 1 - r) * q
    return sp.expand(M.det())


out['subresultants'] = []
for p, q in [('x^3 - 1', 'x^2 - 1'), ('x^4 - 3*x^2 + x - 2', '2*x^3 + x - 5'), ('a*x^2 + b*x + c', '2*a*x + b'),
             ('(x - 1)^2*(x - 2)*(x - 3)', '(x - 1)*(x - 2)*(x - 4)')]:
    P, Q = sp.expand(S(p)), sp.expand(S(q))
    n = sp.degree(Q, x)
    out['subresultants'].append({'p': p, 'q': q, 'coefficients': [T(psc(P, Q, j)) for j in range(n + 1)],
                                 'polynomials': [T(subresultant(P, Q, j)) for j in range(n)],
                                 'chain': [T(r) for r in sp.subresultants(P, Q, x)]})

s1, s2, s3 = sp.symbols('s1 s2 s3')
out['symmetric'] = []
for f, names in [('x^2 + y^2', 'xy'), ('x^3 + y^3 + z^3', 'xyz'), ('x^2 - y^2', 'xy'), ('(x - y)^2*(y - z)^2*(z - x)^2', 'xyz'),
                 ('x^2*y + x*y^2 + 4*x', 'xy')]:
    P, R, m = symmetrize(sp.expand(S(f)), V(names), formal=True)
    P = P.subs(dict(zip([k for k, _ in m], [s1, s2, s3])), simultaneous=True)
    out['symmetric'].append({'f': f, 'vars': list(names), 'symmetric': T(P), 'rest': T(R)})
out['elementary'] = [{'k': k, 'poly': T(sp.Add(*[sp.Mul(*s) for s in sp.utilities.iterables.subsets([x, y, z], k)]))}
                     for k in range(4)]

out['rootSum'] = []
for f, g in [('x^3 - x + 1', '1/(x + 2)'), ('x^2 - 2', 'exp(x)'), ('x^3 + x + 1', 'x^4'), ('x^5 - x - 1', 'log(x + 3)'),
             ('(x - 1)^2*(x + 2)', 'x^2')]:
    v = sum(sp.N(S(g).subs(x, r), 30) for r in sp.Poly(sp.expand(S(f)), x).nroots(n=40))
    out['rootSum'].append({'f': f, 'g': g, 'value': [float(sp.re(v)), float(sp.im(v))]})
out['solveAlways'] = []
for eqs, xs, params in [(['(a + b)*x + a - 1'], 'x', 'ab'), (['a*x^2 + (b - c)*x + c - 2'], 'x', 'abc'),
                        (['(a^2 - 1)*x + b*y'], 'xy', 'ab')]:
    conds = [k for e in eqs for k in sp.Poly(S(e), *V(xs)).coeffs()]
    sol = sp.solve(conds, V(params), dict=True)
    out['solveAlways'].append({'eqs': eqs, 'vars': list(xs),
                               'solutions': [{str(k): str(v) for k, v in s.items()} for s in sol]})

# Series of the roots y(x) from the closed forms.
out['asymptotic'] = []
for eq, sols, at, order in [('y^2 = x^3', ['x^(3/2)', '-x^(3/2)'], '0', 2),
                            ('y^2 - x - 1', ['sqrt(x + 1)', '-sqrt(x + 1)'], '0', 3),
                            ('y^2 - 2*y + x', ['1 + sqrt(1 - x)', '1 - sqrt(1 - x)'], '0', 3),
                            ('x*y^2 + y - 1', ['(-1 + sqrt(1 + 4*x))/(2*x)', '(-1 - sqrt(1 + 4*x))/(2*x)'], '0', 2)]:
    out['asymptotic'].append({'eq': eq, 'order': order, 'x': 0.01, 'series': [
        float(sp.series(S(s), x, S(at), order + 1).removeO().subs(x, sp.Rational(1, 100))) for s in sols]})

Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1, default=int) + '\n')
