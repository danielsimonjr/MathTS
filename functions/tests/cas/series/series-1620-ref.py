#!/usr/bin/env python3
"""
Reference values for issue #1620: series and limits (rows 1, 4, 5, 7, 8, 9, 11, 12, 13, 23, 40-42, 57).

SymPy 1.14.0. A series is pinned as its value (known terms only) at two points and as its exact
rational coefficients.
Run: python3 functions/tests/cas/series/series-1620-ref.py
"""
import json
from pathlib import Path

import sympy as sp

x = sp.Symbol('x', positive=True)
a = sp.Symbol('a', positive=True)
n = sp.Symbol('n', integer=True, positive=True)
NS = {'x': x, 'a': a, 'n': n, 'log': sp.log, 'e': sp.E, 'Infinity': sp.oo}
S = lambda t: sp.sympify(t.replace('^', '**'), locals=NS)
num = lambda v: float(sp.N(v, 20))

out = {'sympy': sp.__version__, 'a': 1.7, 'series': []}


def terms(f, x0, order):
    """Known terms with powers <= order, as an expression in x."""
    e = S(f)
    if x0 == 'Infinity':
        t = sp.Symbol('t', positive=True)
        s = sp.series(e.subs(x, 1 / t), t, 0, order + 1).removeO()
        return sp.expand(s).subs(t, 1 / x)
    c = S(x0)
    s = sp.series(e.subs(x, x + c), x, 0, order + 3).removeO()
    s = sp.expand(sp.expand(s))
    keep = [t for t in sp.Add.make_args(s) if sp.degree_of(t) <= order] if hasattr(sp, 'degree_of') else [
        t for t in sp.Add.make_args(s) if t.as_coeff_exponent(x)[1] <= order]
    return sp.Add(*keep).subs(x, x - c)


for f, x0, order in [
    ('1/sin(x)', '0', 3), ('exp(x)', '0', 6), ('1/x + exp(x)', '0', 3), ('sqrt(x)*exp(x)', '0', 2),
    ('log(1 + x)/x^2', '0', 4), ('tan(x)', '0', 9), ('cot(x)^2', '0', 4), ('sin(x)', 'pi/6', 4),
    ('sqrt(1 + 1/x)', 'Infinity', 5), ('x/(exp(x) - 1)', '0', 8), ('gamma(x)', '0', 2),
    ('1/(x^2 - 1)', '1', 4), ('exp(a*x)', '0', 4), ('sqrt(sin(x))', '0', 4), ('asin(x)', '0', 7),
    ('erf(x)', '0', 7), ('log(x)', '1', 5), ('cos(sqrt(x))', '0', 4), ('atan(x)', 'Infinity', 5),
    ('1/(1 - x - x^2)', '0', 10),
]:
    s = terms(f, x0, order)
    base = 0 if x0 == 'Infinity' else float(S(x0))
    pts = [3.5, 8.25] if x0 == 'Infinity' else [base + 0.4, base + 1.1]
    out['series'].append({'f': f, 'x0': x0, 'n': order, 'at': pts,
                          'values': [num(s.subs(a, sp.Float('1.7', 30)).subs(x, sp.Float(p, 30))) for p in pts]})

out['coefficients'] = [
    {'f': f, 'power': p, 'value': str(sp.series(S(f), x, 0, 12).removeO().expand().coeff(x, p))}
    for f, p in [('exp(x)', 10), ('1/sin(x)', -1), ('1/sin(x)', 7), ('tan(x)', 11), ('1/(1 - x - x^2)', 9),
                 ('x/(exp(x) - 1)', 10), ('log(1 + x)', 0)]]

compose = [('exp(x)', 'sin(x)', 6), ('log(1 + x)', 'x/(1 - x)', 5), ('1/(1 - x)', 'x + x^2', 6)]
out['compose'] = []
for f, g, m in compose:
    p = sp.Poly(sp.series(S(f).subs(x, S(g)), x, 0, m + 1).removeO(), x)
    out['compose'].append({'f': f, 'g': g, 'n': m, 'c': [str(p.coeff_monomial(x**k)) for k in range(m + 1)]})

# Inverse series: Lagrange inversion.
out['inverse'] = []
for f, m in [('sin(x)', 7), ('x*exp(x)', 6), ('x + x^2', 6), ('log(1 + x)', 5), ('2*x + 3*x^2', 4)]:
    e = S(f)
    c = ['0']
    for k in range(1, m + 1):
        inner = sp.series((x / e)**k, x, 0, k + 1).removeO().expand()
        c.append(str(sp.nsimplify(inner.coeff(x, k - 1) / k)))
    out['inverse'].append({'f': f, 'n': m, 'c': c})


def value(v):
    if v == sp.oo:
        return 'Infinity'
    if v == -sp.oo:
        return '-Infinity'
    return num(v.subs(a, sp.Float('1.7', 30)))


y = sp.Symbol('x', real=True)
R = lambda t: sp.sympify(t.replace('^', '**'), locals={**NS, 'x': y})
out['limits'] = []
for f, at, side in [
    ('sin(x)/x', '0', '+-'), ('(1 + a/x)^x', 'Infinity', '+'), ('(1 - cos(x))/x^2', '0', '+-'),
    ('x^x', '0', '+'), ('x*log(x)', '0', '+'), ('(exp(x) - 1 - x)/x^2', '0', '+-'),
    ('sqrt(x^2 + x) - x', 'Infinity', '+'), ('x^5/exp(x)', 'Infinity', '+'), ('log(x)/x^(1/10)', 'Infinity', '+'),
    ('1/x', '0', '+'), ('1/x', '0', '-'), ('tan(x)', 'pi/2', '-'), ('atan(x)', '-Infinity', '+'),
    ('(tan(x) - sin(x))/x^3', '0', '+-'), ('exp(x + exp(-x)) - exp(x)', 'Infinity', '+'),
    ('log(log(x*exp(x*exp(x)) + 1)) - exp(exp(log(log(x)) + 1/x))', 'Infinity', '+'),
    ('gamma(x)*x', '0', '+-'), ('(x^3 - 8)/(x - 2)', '2', '+-'), ('exp(1/x)', '0', '-'), ('x^2*exp(-x)', 'Infinity', '+'),
]:
    e = R(f)
    p = S(at)
    v = sp.limit(e.subs(y, x) if at == 'Infinity' else e, x if at == 'Infinity' else y, p,
                 '+' if side in ('+-', '+') else '-')
    if side == '+-':
        assert sp.simplify(v - sp.limit(e, y, p, '-')) == 0, f
    out['limits'].append({'f': f, 'at': at, 'side': {'+-': 'both', '+': 'right', '-': 'left'}[side],
                          'value': value(v)})

out['sequences'] = [{'f': f, 'value': value(sp.limit(S(f), n, sp.oo))} for f in [
    '(1 + 1/n)^n', 'n^(1/n)', 'log(n)/n', '(n + 1)/(2*n - 3)', 'sqrt(n + 1) - sqrt(n)', '2^n/n^3',
    'gamma(n + 1)/n^n']]

path = Path(__file__).with_name('series-1620-ref.json')
path.write_text(json.dumps(out, indent=1) + '\n')
