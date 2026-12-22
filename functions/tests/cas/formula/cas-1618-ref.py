#!/usr/bin/env python3
"""
Generate pinned SymPy 1.14.0 reference fixtures for Issue #1618 (FN-CAS-1):
CAS simplify engine and formula manipulation.

Run from repo root:
  python3 functions/tests/cas/formula/cas-1618-ref.py
"""
import json
from pathlib import Path
import sympy as sp
from sympy import (
    symbols, sin, cos, tan, sinh, cosh, exp, log, sqrt, pi, atan, asin, asinh,
    atanh, erf, erfc, besselj, besselk, besseli, bessely, meijerg, Rational, I,
    simplify, apart, cancel, together, horner, expand, factor, collect,
    trigsimp, expand_trig, powsimp, logcombine, Poly, divisors
)

x, y, z, a, b, c = symbols('x y z a b c', real=True)
xp, yp = symbols('x y', positive=True)

PTS = [
    {'x': 1.35, 'y': 0.72, 'z': 2.15, 'a': 0.85, 'b': 1.45, 'c': 0.65},
    {'x': 2.41, 'y': 1.63, 'z': 0.55, 'a': 1.92, 'b': 0.43, 'c': 1.18},
    {'x': 0.62, 'y': 2.18, 'z': 1.29, 'a': 0.37, 'b': 2.05, 'c': 0.91},
]

def eval_pts(expr, pts=PTS):
    sym_map = {'x': x, 'y': y, 'z': z, 'a': a, 'b': b, 'c': c}
    out = []
    for p in pts:
        val = expr.subs({sym_map[k]: sp.Float(str(v)) for k, v in p.items()}).evalf(20)
        out.append(float(val))
    return out

def to_caret(s):
    return str(s).replace('**', '^')

data = {
    'sympy': sp.__version__,
    'points': PTS,
    'simplify': [],
    'trigReduce': [],
    'trigExpand': [],
    'trigFactor': [],
    'powerExpand': [],
    'apart': [],
    'rationalCancel': [],
    'together': [],
    'horner': [],
    'combine': [],
    'meijerG': [],
}

# 1. Simplify cases (numeric evaluation oracle + SymPy canonical form)
simplify_cases = [
    ('(x^2 - 1)/(x - 1)', (x**2 - 1)/(x - 1)),
    ('(x^2 - y^2)/(x - y)', (x**2 - y**2)/(x - y)),
    ('(x^3 - 1)/(x - 1)', (x**3 - 1)/(x - 1)),
    ('sin(x)^2 + cos(x)^2', sin(x)**2 + cos(x)**2),
    ('3*sin(x)^2 + 3*cos(x)^2', 3*sin(x)**2 + 3*cos(x)**2),
    ('1 - sin(x)^2', 1 - sin(x)**2),
    ('1 - cos(x)^2', 1 - cos(x)**2),
    ('cosh(x)^2 - sinh(x)^2', cosh(x)**2 - sinh(x)**2),
    ('exp(log(x))', exp(log(xp)).subs(xp, x)),
    ('1/2*x + 1/3*x', Rational(1, 2)*x + Rational(1, 3)*x),
    ('0.5*x + 0.25*x', sp.Rational(1, 2)*x + sp.Rational(1, 4)*x),
    ('sin(x)/cos(x)', sin(x)/cos(x)),
    ('sin(-x) + sin(x)', sin(-x) + sin(x)),
    ('cos(-x) - cos(x)', cos(-x) - cos(x)),
]
for src, expr in simplify_cases:
    data['simplify'].append({
        'source': src,
        'expected': to_caret(simplify(expr)),
        'values': eval_pts(expr),
    })

# 2. TrigReduce cases
trig_reduce_cases = [
    ('sin(x)^2', sin(x)**2),
    ('cos(x)^2', cos(x)**2),
    ('sin(x)^3', sin(x)**3),
    ('cos(x)^3', cos(x)**3),
    ('sin(x)*cos(x)', sin(x)*cos(x)),
    ('sin(x)*cos(y)', sin(x)*cos(y)),
    ('cos(x)*cos(y)', cos(x)*cos(y)),
    ('sin(x)*sin(y)', sin(x)*sin(y)),
    ('sin(x)^2 + cos(x)^2', sin(x)**2 + cos(x)**2),
    ('cos(x)^2 - sin(x)^2', cos(x)**2 - sin(x)**2),
    ('sin(x)^2*cos(x)^2', sin(x)**2 * cos(x)**2),
    ('sinh(x)^2', sinh(x)**2),
    ('cosh(x)^2', cosh(x)**2),
]
for src, expr in trig_reduce_cases:
    data['trigReduce'].append({
        'source': src,
        'values': eval_pts(expr),
    })

# 3. TrigExpand cases
trig_expand_cases = [
    ('sin(2*x)', sin(2*x)),
    ('cos(2*x)', cos(2*x)),
    ('sin(3*x)', sin(3*x)),
    ('cos(3*x)', cos(3*x)),
    ('sin(x + y)', sin(x + y)),
    ('sin(x - y)', sin(x - y)),
    ('cos(x + y)', cos(x + y)),
    ('cos(x - y)', cos(x - y)),
    ('tan(x + y)', tan(x + y)),
    ('sinh(x + y)', sinh(x + y)),
    ('cosh(2*x)', cosh(2*x)),
]
for src, expr in trig_expand_cases:
    data['trigExpand'].append({
        'source': src,
        'expected': to_caret(expand_trig(expr)),
        'values': eval_pts(expr),
    })

# 4. TrigFactor cases
trig_factor_cases = [
    ('sin(a) + sin(b)', sin(a) + sin(b)),
    ('sin(a) - sin(b)', sin(a) - sin(b)),
    ('cos(a) + cos(b)', cos(a) + cos(b)),
    ('cos(a) - cos(b)', cos(a) - cos(b)),
    ('1 + cos(x)', 1 + cos(x)),
    ('1 - cos(x)', 1 - cos(x)),
    ('sin(x)^2 + 2*sin(x) + 1', sin(x)**2 + 2*sin(x) + 1),
    ('sinh(a) + sinh(b)', sinh(a) + sinh(b)),
    ('cosh(a) - cosh(b)', cosh(a) - cosh(b)),
]
for src, expr in trig_factor_cases:
    data['trigFactor'].append({
        'source': src,
        'values': eval_pts(expr),
    })

# 5. PowerExpand cases (positive domain)
power_expand_cases = [
    ('log(x*y)', log(xp*yp)),
    ('log(x/y)', log(xp/yp)),
    ('log(x^3)', log(xp**3)),
    ('sqrt(x^2)', sqrt(xp**2)),
    ('sqrt(x*y)', sqrt(xp*yp)),
    ('(x*y)^3', (xp*yp)**3),
    ('(x^2)^3', (xp**2)**3),
    ('log(exp(x))', log(exp(xp))),
]
for src, expr in power_expand_cases:
    data['powerExpand'].append({
        'source': src,
        'values': eval_pts(expr.subs({xp: x, yp: y})),
    })

# 6. Apart / PartialFractions cases (including repeated linear & irreducible quadratic!)
apart_cases = [
    ('1/(x^2 - 1)', 1/(x**2 - 1)),
    ('1/((x - 1)^2*(x + 2))', 1/((x - 1)**2*(x + 2))),
    ('(x + 3)/(x - 1)^2', (x + 3)/(x - 1)**2),
    ('(x^3 + 1)/((x - 1)*(x^2 + 1))', (x**3 + 1)/((x - 1)*(x**2 + 1))),
    ('(2*x + 3)/((x + 1)^3)', (2*x + 3)/((x + 1)**3)),
    ('(x^2 + 1)/(2*x + 2)', (x**2 + 1)/(2*x + 2)),
    ('1/((x^2 + 1)^2)', 1/((x**2 + 1)**2)),
]
for src, expr in apart_cases:
    data['apart'].append({
        'source': src,
        'expected': to_caret(apart(expr, x)),
        'values': eval_pts(expr),
    })

# 7. Univariate & multivariate cancel / simplifyFraction
cancel_cases = [
    ('(x^2 - 1)/(x - 1)', (x**2 - 1)/(x - 1)),
    ('(x^2 - y^2)/(x - y)', (x**2 - y**2)/(x - y)),
    ('(x^3 - y^3)/(x - y)', (x**3 - y**3)/(x - y)),
    ('(x^2 + 2*x*y + y^2)/(x + y)', (x**2 + 2*x*y + y**2)/(x + y)),
    ('(a*x + a*y)/(b*x + b*y)', (a*x + a*y)/(b*x + b*y)),
    ('((x^2 - 1)*(x + 2))/((x - 1)*(x^2 - 4))', ((x**2 - 1)*(x + 2))/((x - 1)*(x**2 - 4))),
]
for src, expr in cancel_cases:
    data['rationalCancel'].append({
        'source': src,
        'expected': to_caret(cancel(expr)),
        'values': eval_pts(expr),
    })

# 8. Multivariate together
together_cases = [
    ('1/x + 1/y', 1/x + 1/y),
    ('1/x + 1/y + 1/z', 1/x + 1/y + 1/z),
    ('a/b - c/a', a/b - c/a),
    ('1/(x - 1) + 1/(x + 1)', 1/(x - 1) + 1/(x + 1)),
]
for src, expr in together_cases:
    data['together'].append({
        'source': src,
        'expected': to_caret(together(expr)),
        'values': eval_pts(expr),
    })

# 9. Horner
horner_cases = [
    ('x^3 - 6*x^2 + 11*x - 6', x**3 - 6*x**2 + 11*x - 6),
    ('2*x^3 + 3*x^2 + 4*x + 5', 2*x**3 + 3*x**2 + 4*x + 5),
    ('a*x^2 + b*x + c', a*x**2 + b*x + c),
    ('x^4 + 1', x**4 + 1),
]
for src, expr in horner_cases:
    data['horner'].append({
        'source': src,
        'expected': to_caret(horner(expr, x)),
        'values': eval_pts(expr),
    })

# 10. Combine (log, exp, power, sincos, atan)
combine_cases = [
    ('log(x) + log(y)', 'log', log(xp) + log(yp)),
    ('log(x) - log(y)', 'log', log(xp) - log(yp)),
    ('2*log(x) + log(y)', 'log', 2*log(xp) + log(yp)),
    ('exp(a)*exp(b)', 'exp', exp(a)*exp(b)),
    ('exp(a)/exp(b)', 'exp', exp(a)/exp(b)),
    ('x^a*x^b', 'power', xp**a * xp**b),
    ('x^a*y^a', 'power', xp**a * yp**a),
    ('2*sin(x)*cos(x)', 'sincos', 2*sin(x)*cos(x)),
    ('atan(0.3) + atan(0.2)', 'atan', atan(sp.Float('0.3')) + atan(sp.Float('0.2'))),
]
for src, target, expr in combine_cases:
    data['combine'].append({
        'source': src,
        'target': target,
        'values': eval_pts(expr.subs({xp: x, yp: y})),
    })

# 11. MeijerG numeric oracle at x = 0.6
xv = sp.Float('0.6')
mg_cases = [
    ('exp(-x)', exp(-x), meijerg([[], []], [[0], []], x)),
    ('exp(x)', exp(x), meijerg([[], []], [[0], []], -x)),
    ('sin(x)', sin(x), sqrt(pi)*meijerg([[], []], [[Rational(1, 2)], [0]], x**2/4)),
    ('cos(x)', cos(x), sqrt(pi)*meijerg([[], []], [[0], [Rational(1, 2)]], x**2/4)),
    ('cosh(x)', cosh(x), sqrt(pi)*meijerg([[], []], [[0], [Rational(1, 2)]], -x**2/4)),
    ('log(1 + x)', log(1 + x), meijerg([[1, 1], []], [[1], [0]], x)),
    ('1/(1 + x)', 1/(1 + x), meijerg([[0], []], [[0], []], x)),
    ('atan(x)', atan(x), meijerg([[Rational(1, 2), 1], []], [[Rational(1, 2)], [0]], x**2)/2),
    ('asinh(x)', asinh(x), meijerg([[1, 1], []], [[Rational(1, 2)], [0]], x**2)/(2*sqrt(pi))),
    ('erf(x)', erf(x), meijerg([[1], []], [[Rational(1, 2)], [0]], x**2)/sqrt(pi)),
    ('erfc(x)', erfc(x), meijerg([[], [1]], [[0, Rational(1, 2)], []], x**2)/sqrt(pi)),
    ('besselJ(0, x)', besselj(0, x), meijerg([[], []], [[0], [0]], x**2/4)),
    ('besselK(1, x)', besselk(1, x), meijerg([[], []], [[Rational(1, 2), -Rational(1, 2)], []], x**2/4)/2),
    ('sin(x)/x', sin(x)/x, sqrt(pi)/2*meijerg([[], []], [[0], [-Rational(1, 2)]], x**2/4)),
]
for src, expr, mg in mg_cases:
    v_expr = complex(expr.subs(x, xv).evalf(20))
    v_mg = complex(mg.subs(x, xv).evalf(20))
    assert abs(v_expr - v_mg) < 1e-13, f'MeijerG mismatch on {src}: {v_expr} vs {v_mg}'
    data['meijerG'].append({
        'source': src,
        'x': 0.6,
        'value': v_expr.real,
    })

out_path = Path(__file__).parent / 'cas-1618-ref.golden.json'
out_path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
print(f'Wrote {out_path} (SymPy {sp.__version__})')
