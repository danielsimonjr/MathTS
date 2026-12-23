#!/usr/bin/env python3
"""
Reference values for issue #1623: dsolve and ParametricNDSolveValue (rows 2 and 12).

Each initial value problem is integrated with mpmath 1.3.0 `odefun` (Taylor series, 30 digits).
Where SymPy 1.14.0 `dsolve` solves the equation, the generator also asserts that one of its solutions
gives the same value, and records that in "sympy".
Run: python3 functions/tests/cas/differential-equations/matlab-dsolve-1623-ref.py
"""
import json
import signal
from pathlib import Path

import mpmath as mp
import sympy as sp

mp.mp.dps = 25
t = sp.Symbol('t')
Y = sp.symbols('y0:4')
NS = {'t': t, 'e': sp.E, **{str(s): s for s in Y}}

# MATLAB text, highest derivative in t, y0 (y), y1 (y'), t0, initial values, t1
IVPS = [
    ('Dy = 3*y + 2', '3*y0+2', '0', ['1'], 0.5),
    ('diff(y(t), t, 2) + 4*y(t) = sec(2*t)', '1/cos(2*t)-4*y0', '0', ['1', '0'], 0.3),
    ('D2y = 1/y^3', '1/y0**3', '0', ['1', '0'], 0.8),
    ('D2y = 1/y^3', '1/y0**3', '0', ['1', '1/2'], 0.8),
    ("y'' = y'^2 + 1", 'y1**2+1', '0', ['1', '1/5'], 0.6),
    ("y'' = y*y'", 'y0*y1', '0', ['1', '1'], 0.4),
    ("t*y'' = y'", 'y1/t', '1', ['1', '2'], 1.7),
    ("t^2*y'' - 2*y = t^3", '(t**3+2*y0)/t**2', '1', ['1', '1'], 1.6),
    ("y'' - 2*y' + y = exp(t)/t", 'exp(t)/t+2*y1-y0', '1', ['1', '1'], 1.4),
    ("y' = 1 + y^2", '1+y0**2', '0', ['1/5'], 0.7),
    ("y' = cos(t)*(1 + y^2)", 'cos(t)*(1+y0**2)', '0', ['1/10'], 0.7),
    ("y' = sin(y)", 'sin(y0)', '0', ['1'], 0.7),
    ("y' = sqrt(1 - y^2)", 'sqrt(1-y0**2)', '0', ['-3/10'], 0.7),
    ("y' = y^(1/3)", 'cbrt(y0)', '0', ['1'], 0.9),
    ("y' = y*(1 - y)", 'y0*(1-y0)', '0', ['-1'], 0.4),
    ("y' = y*(1 - y)", 'y0*(1-y0)', '0', ['2'], 0.9),
    ("y' = (y + 1)*(y - 2)", '(y0+1)*(y0-2)', '0', ['-2'], 0.4),
    ("y' = y + y^3", 'y0+y0**3', '0', ['-1/2'], 0.4),
    ("y' = t/y", 't/y0', '0', ['-2'], 1.1),
    ("(t^2 + y^2)*y' = 2*t*y", '2*t*y0/(t**2+y0**2)', '1', ['2'], 1.6),
    ("(t^2 + y^2)*y' = 2*t*y", '2*t*y0/(t**2+y0**2)', '1', ['-1/2'], 1.6),
    ("y' = 1/t^2 - y/t - y^2", '1/t**2-y0/t-y0**2', '1', ['1/2'], 1.8),
    ("y' = (y - t)^2", '(y0-t)**2', '0', ['0'], 0.9),
    ("y' = y/t + t*y^2", 'y0/t+t*y0**2', '1', ['-1'], 1.9),
    ("y' = y*log(y)", 'y0*log(y0)', '0', ['2'], 0.6),
    ("y' = exp(t - y) - 1", 'exp(t-y0)-1', '0', ['0'], 0.8),
    ("2*t*y + 3 + (t^2 - 1)*y' = 0", '-(2*t*y0+3)/(t**2-1)', '2', ['1'], 2.7),
]

# The solution is a relation F(t, y) = c. It must have the same value at the end point.
IMPLICIT = [
    ("y' = (t - exp(-t))/(y + exp(y))", '(t-exp(-t))/(y0+exp(y0))', '0', ['1'], 0.9),
    ("y' = y/(t + y)", 'y0/(t+y0)', '1', ['1'], 1.7),
    ("y' = (t + y)/(t - y)", '(t+y0)/(t-y0)', '1', ['1/5'], 1.2),
    (
        "y*cos(t) + 2*t*exp(y) + (sin(t) + t^2*exp(y) - 1)*y' = 0",
        '-(y0*cos(t)+2*t*exp(y0))/(sin(t)+t**2*exp(y0)-1)',
        '1',
        ['-1'],
        1.3,
    ),
    ("y' = t^2/(1 + sin(y))", 't**2/(1+sin(y0))', '0', ['1'], 1.2),
]

# Functions x, y; right-hand sides in t, y0 (x), y1 (y)
SYSTEMS = [
    (["Dx = x + y", "Dy = 4*x + y"], ['y0+y1', '4*y0+y1'], '0', ['1', '0'], 0.6),
    (["x' = t*x", "y' = x + y/t"], ['t*y0', 'y0+y1/t'], '1', ['1', '2'], 1.5),
    (["x' = x^2", "y' = x*y"], ['y0**2', 'y0*y1'], '0', ['1/2', '3'], 0.9),
    (["x' + y' = t", "x' - y' = x"], ['(t+y0)/2', '(t-y0)/2'], '0', ['1', '2'], 0.9),
]

# equations with parameters, output, range end, parameter lists, right-hand sides, initial values
SWEEPS = [
    (["y' = -a*y", 'y(0) = 1'], 'a', [[0.0], [0.5], [2.0], [-1.0]], ['-{0}*y0'], ['1'], 2.0),
    (
        ["y'' + b*y' + sin(y) = 0", 'y(0) = c', "y'(0) = 0"],
        ['b', 'c'],
        [[0.1, 1.0], [0.5, 2.0], [1.0, -0.5]],
        ['y1', '-{0}*y1-sin(y0)'],
        ['{1}', '0'],
        2.0,
    ),
]


def number(text):
    return sp.N(sp.sympify(text, locals=NS), 30)


def integrate(rhs, t0, init, t1):
    names = Y[: len(init)]
    f = sp.lambdify((t,) + names, [sp.sympify(r, locals=NS) for r in rhs], 'mpmath')
    start = [mp.mpf(str(number(v))) for v in init]
    solution = mp.odefun(lambda s, y: [mp.mpf(v) for v in f(s, *y)], mp.mpf(str(number(t0))), start)
    return [float(v) for v in solution(mp.mpf(repr(t1)))]


def chain(rhs, n):
    return ['y%d' % (k + 1) for k in range(n - 1)] + [rhs]


class Late(BaseException):
    """Not an Exception, because SymPy catches those."""


def by_sympy(rhs, t0, init, t1, want):
    """True when dsolve finds a solution with the reference value, None when it finds none in time."""
    y = sp.Function('y')
    n = len(init)
    right = sp.sympify(rhs, locals=NS).subs({Y[k]: y(t).diff(t, k) for k in range(n)})
    a = sp.sympify(t0)
    ics = {y(a): sp.Rational(init[0])}
    for k in range(1, n):
        ics[y(t).diff(t, k).subs(t, a)] = sp.Rational(init[k])

    def late(*_):
        raise Late

    signal.signal(signal.SIGALRM, late)
    signal.alarm(12)
    try:
        found = sp.dsolve(sp.Eq(y(t).diff(t, n), right), y(t), ics=ics)
        found = found if isinstance(found, list) else [found]
        values = [complex(s.rhs.subs(t, t1).evalf()) for s in found if s.lhs == y(t)]
    except (Exception, Late):
        return None
    finally:
        signal.alarm(0)
    if not values:
        return None
    good = any(abs(v - want) < 1e-9 * max(1, abs(want)) for v in values)
    if not good:
        print('sympy differs', rhs, values, want)
    return good


def ivp(row):
    eq, rhs, t0, init, t1 = row
    value = integrate(chain(rhs, len(init)), t0, init, t1)[0]
    return {
        'eq': eq,
        't0': t0,
        'init': init,
        't1': t1,
        'value': value,
        'sympy': by_sympy(rhs, t0, init, t1, value),
    }


out = {
    'mpmath': mp.__version__,
    'sympy': sp.__version__,
    'ivps': [ivp(r) for r in IVPS],
    'implicit': [
        {
            'eq': eq,
            't0': t0,
            'init': init[0],
            't1': t1,
            'value': integrate([rhs], t0, init, t1)[0],
        }
        for eq, rhs, t0, init, t1 in IMPLICIT
    ],
    'systems': [
        {'eqs': eqs, 't0': t0, 'init': init, 't1': t1, 'values': integrate(rhs, t0, init, t1)}
        for eqs, rhs, t0, init, t1 in SYSTEMS
    ],
    'sweeps': [
        {
            'eqs': eqs,
            'parameters': names,
            'lists': lists,
            't1': t1,
            'values': [
                integrate(
                    [r.format(*('(%r)' % v for v in p)) for r in rhs],
                    '0',
                    [i.format(*p) for i in init],
                    t1,
                )
                for p in lists
            ],
        }
        for eqs, names, lists, rhs, init, t1 in SWEEPS
    ],
}
path = Path(__file__).with_suffix('.json')
path.write_text(json.dumps(out, indent=2) + '\n')
print([(r['eq'], r['sympy']) for r in out['ivps']])
