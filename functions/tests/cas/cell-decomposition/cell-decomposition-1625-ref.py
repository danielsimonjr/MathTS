#!/usr/bin/env python3
"""
Reference values for cylindrical decompositions and quantifier elimination of issue #1625
(rows 14, 17, 49, 52, 69, 83).

SymPy 1.14.0. The solution sets of inequalities in one variable come from its solver. A formula with
quantifiers and free parameters is decided at rational values of the parameters, where SymPy solves
the inequality in the one variable that is left.
Run: python3 functions/tests/cas/cell-decomposition/cell-decomposition-1625-ref.py
"""
import itertools
import json
from pathlib import Path

import sympy as sp

x, a, b, c = sp.symbols('x a b c', real=True)
NS = {'x': x, 'a': a, 'b': b, 'c': c}


def S(text):
    return sp.sympify(text.replace('^', '**'), locals=NS)


def solution(text):
    """The set of real x with a conjunction of relations."""
    out = sp.S.Reals
    for part in text.split('&&'):
        rel = S(part) if '==' not in part else sp.Eq(*[S(s) for s in part.split('==')])
        if rel in (sp.true, sp.false):
            out = out if rel == sp.true else sp.S.EmptySet
        elif isinstance(rel, sp.Eq):
            p = sp.expand(rel.lhs - rel.rhs)
            roots = sp.S.Reals if p == 0 else sp.FiniteSet(*(sp.real_roots(p, x) if p.has(x) else []))
            out = out.intersect(roots) if out != sp.S.Reals else roots
        else:
            out = out.intersect(sp.solve_univariate_inequality(rel, x, relational=False))
    return out


def pieces(s):
    parts = s.args if isinstance(s, sp.Union) else [s]
    out = []
    for p in parts:
        if isinstance(p, sp.FiniteSet):
            out += [[float(v), float(v), False, False] for v in p]
        elif p is not sp.S.EmptySet:
            lo, hi = [None if v.is_infinite else float(v) for v in (p.start, p.end)]
            out.append([lo, hi, bool(p.left_open), bool(p.right_open)])
    return sorted(out, key=lambda r: -1e9 if r[0] is None else r[0])


out = {'sympy': sp.__version__}
out['intervals'] = [{'formula': f, 'pieces': pieces(solution(f))} for f in [
    'x^3 - x > 0', 'x^2 < 2', 'x^4 - 5*x^2 + 5 <= 0', '(x - 1)/(x + 2) >= 0', 'x^2 + 1 < 0', 'x^2 - 2*x + 1 <= 0',
    'x^2 > 2 && x < 5', 'x^3 - 3*x + 1 == 0', 'abs(x) > 2', 'abs(x - 1) <= abs(x + 3)', 'sqrt(x) > 2', 'x^2 < pi',
    'sqrt(x + 3) > x - 3', '1/x < 1/2', 'x^2 >= 0']]

VALUES = [sp.Rational(k, 2) for k in range(-4, 5)]
out['exists'] = []
for f, params in [('x^2 + b*x + c == 0', 'bc'), ('a*x^2 + b*x + 1 < 0', 'ab'), ('x^2 + a*x + b <= 0 && x > 1', 'ab'),
                  ('x^3 + a*x + b == 0 && x > 0', 'ab'), ('a*x > b && x^2 < 1', 'ab')]:
    rows = []
    for vals in itertools.product(VALUES, repeat=len(params)):
        text = f
        for name, v in zip(params, vals):
            text = text.replace(name, f'({v})')
        rows.append([[float(v) for v in vals], solution(text) != sp.S.EmptySet])
    out['exists'].append({'formula': f, 'parameters': list(params), 'rows': rows})
Path(__file__).with_suffix('.json').write_text(json.dumps(out) + '\n')
