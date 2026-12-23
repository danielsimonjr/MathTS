#!/usr/bin/env python3
"""
Reference values for issue #1621: differential equations (rows 2, 3, 8, 9, 20).

Initial value problems are integrated with mpmath 1.3.0 `odefun` (Taylor series, 30 digits), so the
values do not depend on a symbolic solver. The series coefficients are derivatives of a solution at
the start point, by repeated differentiation of the equation in SymPy 1.14.0. Boundary value
problems use closed forms.
Run: python3 functions/tests/cas/differential-equations/ode-1621-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
import sympy as sp

mp.mp.dps = 25
x = sp.Symbol('x')
Y = sp.symbols('Y0:6')
NS = {'x': x, 'log': sp.log, 'i': sp.I}

# equation text, highest derivative as text in x, y0 (y), y1 (y') ..., x0, initial values, x1
IVPS = [
    ("y'' + y = 0", '-y0', '0', ['2', '-1'], 1.5),
    ("y' = -2*y", '-2*y0', '0', ['3'], 0.8),
    ("y' = 2*x*y", '2*x*y0', '0', ['3'], 0.9),
    ("y'' - 3*y' + 2*y = exp(x)", 'exp(x)+3*y1-2*y0', '0', ['1', '0'], 0.7),
    ("y'' + y = sin(x)", 'sin(x)-y0', '0', ['1', '1'], 1.3),
    ("y'' + 2*y' + y = x^2", 'x**2-2*y1-y0', '0', ['0', '1'], 1.1),
    ("y''' - y = 0", 'y0', '0', ['1', '0', '2'], 0.9),
    ("y'' + y = tan(x)", 'tan(x)-y0', '0', ['1', '0'], 0.8),
    ("y' + y/x = x", 'x-y0/x', '1', ['2'], 1.9),
    ("y' = y^2", 'y0**2', '0', ['1/2'], 0.9),
    ("y' = x/y", 'x/y0', '0', ['2'], 1.4),
    ("y' = y*(1 - y)", 'y0*(1-y0)', '0', ['1/2'], 1.7),
    ("y' = y + y^3", 'y0+y0**3', '0', ['1/2'], 0.4),
    ("y' = (x + y)/x", '(x+y0)/x', '1', ['2'], 1.8),
    ("y' = (x^2 + y^2)/(x*y)", '(x**2+y0**2)/(x*y0)', '1', ['2'], 1.6),
    ("2*x*y + (x^2 + 1)*y' = 0", '-2*x*y0/(x**2+1)', '0', ['3'], 1.2),
    ("x^2*y'' + x*y' - 4*y = 0", '(4*y0-x*y1)/x**2', '1', ['1', '3'], 1.7),
    ("x^2*y'' - 3*x*y' + 4*y = 0", '(3*x*y1-4*y0)/x**2', '1', ['2', '1'], 1.7),
    ("x^2*y'' + x*y' + y = log(x)", '(log(x)-x*y1-y0)/x**2', '1', ['1', '1'], 1.9),
    ("x*y'' + y' = 0", '-y1/x', '1', ['1', '2'], 2.2),
    ("y' = (x + y)^2", '(x+y0)**2', '0', ['0'], 0.7),
    ("y'' = y'^2", 'y1**2', '0', ['1', '1/2'], 1.1),
    ("y' = 3*y + 2", '3*y0+2', '0', ['1'], 0.5),
    ("y' = cos(x)*y + cos(x)", 'cos(x)*(y0+1)', '0', ['1'], 1.2),
    ("y'''' + 4*y = 0", '-4*y0', '0', ['1', '0', '0', '1'], 1.1),
    ("y'' + 9*y = cos(3*x)", 'cos(3*x)-9*y0', '0', ['0', '1'], 1.4),
    ("y'' + x*y' + y = 0", '-x*y1-y0', '0', ['1', '0'], 1.0),
    ("y'' - y' - 2*y = x*exp(2*x)", 'x*exp(2*x)+y1+2*y0', '0', ['1', '0'], 0.6),
    ("(1 - x^2)*y'' - 2*x*y' + 2*y = 0", '(2*x*y1-2*y0)/(1-x**2)', '0', ['1', '2'], 0.6),
    ("y'' = x*y", 'x*y0', '0', ['1', '0'], 1.3),
    ("x^2*y'' + x*y' + (x^2 - 4)*y = 0", '-(x*y1+(x**2-4)*y0)/x**2', '1', ['1', '0'], 2.0),
]


def integrate(rhs, x0, init, x1):
    names = sp.symbols('y0:%d' % len(init))
    f = sp.lambdify((x,) + names, sp.sympify(rhs, locals={'x': x, **{str(n): n for n in names}}), 'mpmath')
    start = [mp.mpf(sp.Rational(v).p) / sp.Rational(v).q for v in init]
    sol = mp.odefun(lambda t, v: list(v[1:]) + [f(t, *v)], mp.mpf(x0), start)
    return [float(v) for v in sol(mp.mpf(repr(x1)))]


out = {'mpmath': mp.__version__, 'sympy': sp.__version__, 'ivps': []}
for eq, rhs, x0, init, x1 in IVPS:
    out['ivps'].append({'eq': eq, 'x0': x0, 'init': init, 'x1': x1, 'values': integrate(rhs, x0, init, x1)})

# Systems: x' = f, y' = g with constant and simple forced terms.
out['systems'] = []
for eqs, rhs, init in [
    (["x' = y", "y' = -x"], lambda t, v: [v[1], -v[0]], [1, 2]),
    (["x' = x + 2*y", "y' = 2*x + y"], lambda t, v: [v[0] + 2 * v[1], 2 * v[0] + v[1]], [1, 0]),
    (["x' = 2*x + y", "y' = 2*y + t"], lambda t, v: [2 * v[0] + v[1], 2 * v[1] + t], [1, 1]),
    (["x' = -x + y", "y' = -x - y"], lambda t, v: [-v[0] + v[1], -v[0] - v[1]], [2, 1]),
]:
    sol = mp.odefun(rhs, 0, [mp.mpf(v) for v in init])
    out['systems'].append({'eqs': eqs, 'init': init, 't': 0.8, 'values': [float(v) for v in sol(mp.mpf('0.8'))]})

# Numeric solutions of problems without a closed form.
lorenz = mp.odefun(lambda t, v: [10 * (v[1] - v[0]), v[0] * (28 - v[2]) - v[1], v[0] * v[1] - mp.mpf(8) / 3 * v[2]],
                   0, [mp.mpf(1), mp.mpf(1), mp.mpf(1)])
out['numeric'] = {
    'pendulum': integrate('-sin(y0)', '0', ['1', '0'], 3.0),
    'vanDerPol': integrate('(1-y0**2)*y1-y0', '0', ['2', '0'], 4.0),
    'riccati': integrate('x**2+y0**2', '0', ['0'], 1.5),
    'lorenz': [float(v) for v in lorenz(mp.mpf(1))],
    'parametric': [{'a': a, 'b': b, 'value': integrate(f'-{a}*sin(y0)', '0', [str(b), '0'], 2.0)[0]}
                   for a, b in [(1, 1), (4, 2), (9, '1/2')]],
}

# Taylor coefficients of the solution at x0 (exact), from repeated differentiation.


def taylor(rhs, init, n):
    names = sp.symbols('y0:%d' % len(init))
    f = sp.sympify(rhs, locals={'x': x, **{str(v): v for v in names}})
    m = len(init)
    derivatives = [sp.Rational(v) for v in init]
    e = f
    for _ in range(m, n + 1):
        point = dict(zip(names, derivatives[:m]))
        derivatives.append(sp.nsimplify(e.subs(point).subs(x, 0)))
        e = sp.diff(e, x) + sum(sp.diff(e, names[k]) * names[k + 1] for k in range(m - 1)) + \
            sp.diff(e, names[m - 1]) * f
    return [str(d / sp.factorial(k)) for k, d in enumerate(derivatives[:n + 1])]


out['taylor'] = [
    {'eq': "y' = x^2 + y^2", 'init': ['1'], 'c': taylor('x**2+y0**2', ['1'], 6)},
    {'eq': "y'' = -sin(y)", 'init': ['0', '1'], 'c': taylor('-sin(y0)', ['0', '1'], 7)},
    {'eq': "y'' = x*y", 'init': ['1', '2'], 'c': taylor('x*y0', ['1', '2'], 7)},
    {'eq': "(1 + x^2)*y'' + x*y' = y", 'init': ['1', '1'], 'c': taylor('(y0-x*y1)/(1+x**2)', ['1', '1'], 7)},
    {'eq': "y'' = y'*y + x", 'init': ['1/2', '1'], 'c': taylor('y1*y0+x', ['1/2', '1'], 6)},
]
# J0 and Y0 at a small point, for the solution with a logarithm at a singular point.
out['bessel'] = {'x': 0.05, 'j0': float(mp.besselj(0, mp.mpf('0.05'))), 'y0': float(mp.bessely(0, mp.mpf('0.05')))}

path = Path(__file__).with_name('ode-1621-ref.json')
path.write_text(json.dumps(out, indent=1) + '\n')
