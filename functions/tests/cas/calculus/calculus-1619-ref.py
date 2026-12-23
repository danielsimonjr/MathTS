#!/usr/bin/env python3
"""Reference values for the calculus and differential-equation tests of issue #1619.

Every value comes from mpmath, SciPy or SymPy, or from a formula written out here; no value comes
from MathTS. Run: python calculus-1619-ref.py  (writes calculus-1619-ref.json next to this file).
"""
import json
import os
import re
import sys

import mpmath as mp
import numpy as np
import scipy
import scipy.integrate as si
import scipy.optimize as so
import scipy.special as sp
import scipy.stats as st
import sympy as sy

mp.mp.dps = 30

NS = {k: getattr(mp, k) for k in
      'sin cos tan exp log sqrt sinh cosh tanh asin acos atan asinh acosh atanh gamma erf erfi erfc'.split()}
NS.update(pi=mp.pi, e=mp.e, abs=abs, factorial=mp.factorial, binomial=mp.binomial, besselJ=mp.besselj,
          airyAi=mp.airyai, mpf=mp.mpf)


def E(src, **v):
    """Evaluate a MathTS expression with mpmath."""
    t = re.sub(r'(?<![\w.])(\d+\.?\d*)(?![\w.])', r'mpf("\1")', src.replace('^', '**'))
    return eval(t, dict(NS), {k: mp.mpf(x) if isinstance(x, (int, float)) else x for k, x in v.items()})


def F(x):
    return float(mp.re(x))


ref = {'versions': {'python': sys.version.split()[0], 'mpmath': mp.__version__, 'scipy': scipy.__version__,
                    'numpy': np.__version__, 'sympy': sy.__version__}}

# --- Indefinite integrals: ∫_a^b f by quadrature, against F(b) - F(a)
INDEF = [
    ('x^3*exp(x)', .3, 1.4), ('x*sin(x)^2', .2, 1.5), ('exp(x)*cos(2*x)', .1, 1.7), ('log(x)^3', .4, 2.2),
    ('x^2*atan(x)', .1, 1.9), ('1/(x^4+1)', .1, 2.1), ('1/(x^3+x+1)', .1, 1.8), ('sqrt(1-x^2)', .1, .8),
    ('sqrt(x^2+2*x+5)', .1, 1.9), ('1/(x*sqrt(x^2+1))', .3, 2.3), ('tan(x)', .1, 1.2), ('1/cos(x)', .1, 1.1),
    ('sin(x)^3*cos(x)^4', .1, 1.3), ('1/(2+cos(x))', .1, 2.4), ('exp(x)/(exp(2*x)+1)', .1, 1.4),
    ('x*exp(x)/(x+1)^2', .1, 1.6), ('log(x)/x^2', .5, 2.5), ('exp(-x^2)', .1, 1.4), ('sin(x)/x', .3, 2.7),
    ('exp(x)/x', .3, 1.7), ('sin(x^2)', .1, 1.8), ('exp(sqrt(x))', .2, 2.2), ('cos(log(x))', .5, 2.5),
    ('asin(x)', .1, .8), ('x^2/sqrt(4-x^2)', .1, 1.5), ('(x^2+1)/(x^4-5*x^2+4)', .1, .8),
    ('1/(1+exp(x))', .1, 1.9), ('sinh(x)*x', .1, 1.4), ('tanh(x)^2', .1, 1.9), ('x^5/(x^3+1)^2', .1, 1.9),
    ('x*log(x, 2)', .5, 2.5), ('x^2*exp(-x^2)', .1, 1.8), ('1/(sqrt(x)+x)', .3, 2.4),
    ('log(1-x)/x', .1, .8), ('sqrt((1-x)/(1+x))', .1, .8), ('((x+2)/(x+1))^(1/3)', .1, .8), ('abs(x-1)', .2, 2.6), ('sqrt(tan(x))', .2, 1.1), ('exp(x)*(x-1)^2/(x^2+1)^2', .1, 1.9),
]
NS['log'] = lambda x, b=None: mp.log(x) if b is None else mp.log(x) / mp.log(b)
ref['indefinite'] = [{'f': f, 'a': a, 'b': b,
                      'value': F(mp.quad(lambda x: E(f, x=x), sorted({a, 1.0 if a < 1 < b else a, b})))}
                     for f, a, b in INDEF]

# --- Definite integrals; parameters get the values in P
DEF = [
    ('x^2', '0', '1', {}), ('exp(-x^2)', '-Infinity', 'Infinity', {}), ('exp(-a*x^2)', '-Infinity', 'Infinity', {'a': 1.7}),
    ('sin(x)/x', '0', 'Infinity', {}), ('1/(x^2+a^2)', '0', 'Infinity', {'a': 1.7}), ('log(x)^2', '0', '1', {}),
    ('x^3/(exp(x)-1)', '0', 'Infinity', {}), ('1/(2+cos(x))', '0', '2*pi', {}), ('1/(5-4*cos(x))', '0', '2*pi', {}),
    ('exp(-a*x)*cos(b*x)', '0', 'Infinity', {'a': 1.7, 'b': .9}), ('sqrt(a^2-x^2)', '0', 'a', {'a': 1.7}),
    ('sin(x)', 'a', 'b', {'a': .4, 'b': 1.9}), ('1/(x^4+1)', '0', 'Infinity', {}), ('log(1-x)/x', '0', '1', {}),
    ('cos(x)/(x^2+1)', '-Infinity', 'Infinity', {}), ('exp(-x)*log(x)', '0', 'Infinity', {}),
    ('log(sin(x))', '0', 'pi/2', {}), ('exp(-x)/sqrt(x)', '0', 'Infinity', {}), ('1/(x^3+1)', '0', 'Infinity', {}),
    ('1/(1+sin(x)^2)', '0', 'pi', {}), ('abs(sin(x))', '0', '2*pi', {}), ('x^x', '0', '1', {}),
    ('sin(sin(x))', '0', '1', {}), ('x^(s-1)*exp(-x)', '0', 'Infinity', {'s': 2.3}),
]


def num(s, p):
    return {'Infinity': mp.inf, '-Infinity': -mp.inf}.get(s) or E(s, **p) if s != '0' else mp.mpf(0)


def dquad(f, a, b, p):
    g = lambda x: E(f, x=x, **p)
    if f == 'sin(x)/x':
        return mp.quadosc(g, [0, mp.inf], omega=1)
    if f == 'cos(x)/(x^2+1)':
        return 2 * mp.quadosc(g, [0, mp.inf], omega=1)
    lo, hi = num(a, p), num(b, p)
    mids = [mp.pi / 2, mp.pi, 3 * mp.pi / 2] if hi == 2 * mp.pi else [mp.mpf(1), mp.mpf(4), mp.mpf(16)] if hi == mp.inf else []
    if lo == -mp.inf:
        mids = [mp.mpf(0)]
    return mp.quad(g, [lo, *[m for m in mids if lo < m < hi], hi])


ref['definite'] = [{'f': f, 'a': a, 'b': b, 'p': p, 'value': F(dquad(f, a, b, p))} for f, a, b, p in DEF]

# --- Vector calculus: SymPy derivatives at a point
X, Y, Z, T = sy.symbols('x y z t', real=True)
PT = {X: sy.Rational(7, 10), Y: sy.Rational(-13, 10), Z: sy.Rational(11, 10)}
val = lambda e: float(sy.N(sy.sympify(e).subs(PT), 20))
S = lambda s: sy.sympify(s.replace('^', '**'), locals={'x': X, 'y': Y, 'z': Z, 't': T})
field = ['x^2*y*z', 'sin(x*y)+z^2', 'exp(x)*z-y']
scalar = 'x^3*y^2*z+exp(x*y)*cos(z)'
fs, V = [S(f) for f in field], [X, Y, Z]
ref['vector'] = {
    'point': {'x': .7, 'y': -1.3, 'z': 1.1}, 'field': field, 'scalar': scalar,
    'jacobian': [[val(sy.diff(f, v)) for v in V] for f in fs],
    'divergence': val(sum(sy.diff(f, v) for f, v in zip(fs, V))),
    'curl': [val(sy.diff(fs[2], Y) - sy.diff(fs[1], Z)), val(sy.diff(fs[0], Z) - sy.diff(fs[2], X)),
             val(sy.diff(fs[1], X) - sy.diff(fs[0], Y))],
    'laplacian': val(sum(sy.diff(S(scalar), v, 2) for v in V)),
    'hessian': [[val(sy.diff(S(scalar), a, b)) for b in V] for a in V],
}


def curvature(comps, t0):
    r = sy.Matrix([S(c) for c in comps] + [0] * (3 - len(comps)))
    d, d2 = r.diff(T), r.diff(T, 2)
    return float(sy.N((d.cross(d2).norm() / d.norm() ** 3).subs(T, t0), 20))


ref['curvature'] = [{'r': r, 't': t, 'value': curvature(r, sy.Rational(str(t)))} for r, t in
                    [(['3*cos(t)', '2*sin(t)'], .4), (['cos(t)', 'sin(t)', 't/2'], 1.2), (['t', 't^2', 't^3'], .8),
                     (['t-sin(t)', '1-cos(t)'], 1.7)]]

# --- Curve and surface integrals by quadrature of the pulled-back integrand
q1 = lambda f, a, b: F(mp.quad(f, [a, b]))
q2 = lambda f, a, b, c, d: F(mp.quad(f, [a, b], [c, d]))
s, c, P = mp.sin, mp.cos, mp.pi
ref['curve'] = {
    # helix (cos t, sin t, t/2) on [0, 2*pi]
    'scalar': q1(lambda t: (c(t) ** 2 + t / 2) * mp.sqrt(mp.mpf(5) / 4), 0, 2 * P),
    'vector': q1(lambda t: -s(t) * (s(t) * t / 2) + c(t) * c(t) + s(t) * mp.mpf(1) / 2, 0, 2 * P),
    # paraboloid z = x^2 + y^2, r <= 1, with the upward normal
    'surface': q2(lambda r, t: r ** 2 * r * mp.sqrt(1 + 4 * r ** 2), 0, 1, 0, 2 * P),
    'flux': q2(lambda r, t: (r * c(t) * (-2 * r * r * c(t)) + r * s(t) * (-2 * r * r * s(t)) + r ** 2 * r), 0, 1, 0, 2 * P),
    'paraboloidArea': q2(lambda r, t: r * mp.sqrt(1 + 4 * r ** 2), 0, 1, 0, 2 * P),
    'torusArea': F(4 * P ** 2 * 3 * 1),
    'coneVolume': F(P * 4 * 5 / 3),
}

# --- Asymptotics: exact values at a large parameter
ref['laplace'] = [
    {'f': 'exp(-s*t)/(1 + t)', 'range': ['t', 0, 'Infinity'], 's': 50, 'terms': 4,
     'value': F(mp.quad(lambda t: mp.exp(-50 * t) / (1 + t), [0, .1, .5, 1, 5]))},
    {'f': 'exp(s*cos(t))', 'range': ['t', '-pi', 'pi'], 's': 60, 'terms': 3, 'value': F(2 * mp.pi * mp.besseli(0, 60))},
    {'f': 'exp(-s*t^2)*cos(t)', 'range': ['t', '-Infinity', 'Infinity'], 's': 40, 'terms': 3,
     'value': F(mp.sqrt(mp.pi / 40) * mp.exp(-mp.mpf(1) / 160))},
    {'f': 'exp(-s*t)*sin(t)', 'range': ['t', 0, 'Infinity'], 's': 30, 'terms': 3, 'value': float(1 / (1 + 900))},
]
pois = lambda m, f: float(st.poisson(m).expect(f))
ref['expectation'] = [
    {'f': 'x^4', 'd': ['Poisson', 'm'], 'n': 200, 'terms': 4, 'value': pois(200, lambda k: k ** 4)},
    {'f': '1/(1 + x)', 'd': ['Exponential', 'm'], 'n': 80, 'terms': 4,
     'value': F(mp.quad(lambda x: 80 * mp.exp(-80 * x) / (1 + x), [0, .05, .2, 1, 3]))},
    {'f': 'cos(x)', 'd': ['Normal', 0, '1/m'], 'n': 20, 'terms': 3, 'value': float(np.exp(-1 / 800))},
    {'f': 'x^2', 'd': ['StudentT', 'm'], 'n': 100, 'terms': 4, 'value': 100 / 98},
]
ref['probability'] = [
    {'e': 'x > m', 'd': ['Normal', 0, 1], 'n': 12, 'terms': 4, 'value': float(st.norm.sf(12))},
    {'e': 'x > m', 'd': ['Gamma', 3, 1], 'n': 40, 'terms': 3, 'value': float(st.gamma(3).sf(40))},
    {'e': 'x > m', 'd': ['Cauchy', 0, 1], 'n': 50, 'terms': 3, 'value': float(st.cauchy.sf(50))},
]
ref['discrete'] = [
    {'f': 'factorial(n)/(sqrt(2*pi*n)*(n/e)^n)', 'n': 60, 'terms': 4,
     'value': F(mp.factorial(60) / (mp.sqrt(120 * mp.pi) * (60 / mp.e) ** 60))},
    {'f': 'binomial(2*n, n)/4^n', 'n': 60, 'terms': 3, 'value': F(mp.binomial(120, 60) / mp.mpf(4) ** 60)},
    {'f': 'sum(sqrt(k), k, 1, n)', 'n': 100, 'terms': 4, 'value': F(sum(mp.sqrt(k) for k in range(1, 101)))},
    {'f': 'sum(1/k, k, 1, n)', 'n': 100, 'terms': 4, 'value': F(mp.harmonic(100))},
]

# --- Arbitrary precision, as text
mp.mp.dps = 70
D = lambda x, n: mp.nstr(x, n, strip_zeros=True)
ref['vpaintegral'] = [
    {'f': 'exp(-x^2)', 'a': '-Infinity', 'b': 'Infinity', 'digits': 32, 'value': D(mp.sqrt(mp.pi), 32)},
    {'f': 'log(x)*cos(x)', 'a': 0, 'b': 1, 'digits': 50, 'value': D(-mp.si(1), 50)},
    {'f': 'x^x', 'a': 0, 'b': 1, 'digits': 60, 'value': D(-mp.nsum(lambda n: (-n) ** (-n), [1, 45]), 60)},
    {'f': 'erf(x)', 'a': 0, 'b': 1, 'digits': 32, 'value': D(mp.erf(1) + (mp.exp(-1) - 1) / mp.sqrt(mp.pi), 32)},
    {'f': 'exp(-1000*x)', 'a': 0, 'b': 1, 'digits': 32, 'value': D((1 - mp.exp(-1000)) / 1000, 32)},
]
ref['vpasum'] = [
    {'f': '1/k^2', 'a': 1, 'b': 'Infinity', 'digits': 32, 'value': D(mp.zeta(2), 32)},
    {'f': '(-1)^k/(2*k+1)', 'a': 0, 'b': 'Infinity', 'digits': 40, 'value': D(mp.pi / 4, 40)},
    {'f': 'log(k)/k^2', 'a': 1, 'b': 'Infinity', 'digits': 32, 'value': D(-mp.zeta(2, derivative=1), 32)},
    {'f': '1/factorial(k)', 'a': 0, 'b': 'Infinity', 'digits': 60, 'value': D(mp.e, 60)},
    {'f': '1/k', 'a': 1, 'b': 1000, 'digits': 32, 'value': D(mp.harmonic(1000), 32)},
]
mp.mp.dps = 30


# --- Domains: where the double value is a finite real number
def real_at(f, x):
    try:
        v = E(f, x=x)
    except (ZeroDivisionError, ValueError):
        return False
    return bool(mp.isfinite(v) and abs(mp.im(v)) < 1e-20)


GRID = [-7.3, -3, -2.2, -2, -1.4, -1, -.55, 0, .35, 1, 1.6, 2, 2.45, 3.3, 4, 5.1, 9.7]
ref['domain'] = [{'f': f, 'x': GRID, 'inside': [real_at(f, x) for x in GRID]} for f in
                 ['sqrt(x^2-1)/(x-2)', '1/(x^2-4)', 'log(x)/sqrt(16-x^2)', 'asin(x)', 'log(log(x))', 'sqrt(1-exp(x))',
                  'sqrt(x^3-3*x+1)', 'x^3-x', 'sqrt(-1-x^2)', 'log(sin(x))']]
# The range of f: the extremes on a dense grid, polished
grid = np.linspace(-60, 60, 2400001)


def extremes(g, lo=-60, hi=60):
    v = g(grid)
    out = []
    for sign in (1, -1):
        i = int(np.argmin(sign * v))
        r = so.minimize_scalar(lambda x: sign * g(x), bounds=(grid[max(i - 1, 0)], grid[min(i + 1, len(grid) - 1)]),
                               method='bounded', options={'xatol': 1e-13})
        out.append(sign * float(min(r.fun, (sign * v)[i])))
    return out


ref['range'] = [{'f': f, 'min': a, 'max': b} for f, (a, b) in {
    'sin(x)+cos(x)': extremes(lambda x: np.sin(x) + np.cos(x)),
    'x/(1+x^2)': extremes(lambda x: x / (1 + x * x)),
    'sin(x)+cos(2*x)': extremes(lambda x: np.sin(x) + np.cos(2 * x)),
    'exp(sin(x))': extremes(lambda x: np.exp(np.sin(x))),
    'sin(x)*cos(x)': extremes(lambda x: np.sin(x) * np.cos(x)),
}.items()]

# --- Ordinary equations: initial value problems by mpmath's Taylor series method
def ivp(f, y0, x0, xs):
    sol = mp.odefun(f, x0, y0, tol=mp.mpf('1e-22'))
    return [F(sol(x)[0]) for x in xs]


XS = [.25, .8, 1.3]
ODES = [
    ("y' = -2*y, y(0) = 1", lambda x, y: [-2 * y[0]], [1]),
    ("y' + y = x*sin(x), y(0) = 1", lambda x, y: [x * mp.sin(x) - y[0]], [1]),
    ("y' = y*(1-y), y(0) = 1/5", lambda x, y: [y[0] * (1 - y[0])], [mp.mpf(1) / 5]),
    ("y' = x*y^2, y(0) = 1/3", lambda x, y: [x * y[0] ** 2], [mp.mpf(1) / 3]),
    ("y' + y = y^3, y(0) = 1/2", lambda x, y: [y[0] ** 3 - y[0]], [mp.mpf(1) / 2]),
    ("y'' - 3*y' + 2*y = exp(x), y(0) = 1, y'(0) = -1", lambda x, y: [y[1], 3 * y[1] - 2 * y[0] + mp.exp(x)], [1, -1]),
    ("y'' + 4*y = sin(2*x), y(0) = 0, y'(0) = 1", lambda x, y: [y[1], mp.sin(2 * x) - 4 * y[0]], [0, 1]),
    ("y'' + 2*y' + 5*y = x^2, y(0) = 1, y'(0) = 0", lambda x, y: [y[1], x ** 2 - 2 * y[1] - 5 * y[0]], [1, 0]),
    ("y''' - y = 0, y(0) = 1, y'(0) = 0, y''(0) = 2", lambda x, y: [y[1], y[2], y[0]], [1, 0, 2]),
    ("y'' + x*y' + y = 0, y(0) = 1, y'(0) = 1", lambda x, y: [y[1], -x * y[1] - y[0]], [1, 1]),
    ("y'' - 2*x*y' + 4*y = 0, y(0) = 1, y'(0) = 1", lambda x, y: [y[1], 2 * x * y[1] - 4 * y[0]], [1, 1]),
    ("y'' = x*y, y(0) = 1, y'(0) = 0", lambda x, y: [y[1], x * y[0]], [1, 0]),
    ("y'' = (y')^2, y(0) = 0, y'(0) = 1/2", lambda x, y: [y[1], y[1] ** 2], [0, mp.mpf(1) / 2]),
    ("y' = (x + y)^2, y(0) = 0", lambda x, y: [(x + y[0]) ** 2], [0]),
]
ref['ode'] = [{'eq': e, 'x': XS, 'y': ivp(f, y0, 0, XS)} for e, f, y0 in ODES]
AT1 = [1.4, 2.1, 2.9]
ref['odeAtOne'] = [{'eq': e, 'x': AT1, 'y': ivp(f, y0, 1, AT1)} for e, f, y0 in [
    ("x^2*y'' - x*y' + y = log(x), y(1) = 1, y'(1) = 0", lambda x, y: [y[1], (mp.log(x) + x * y[1] - y[0]) / x ** 2], [1, 0]),
    ("x^2*y'' + x*y' + (x^2-1)*y = 0, y(1) = 1, y'(1) = 0", lambda x, y: [y[1], -y[1] / x - (1 - 1 / x ** 2) * y[0]], [1, 0]),
    ("y' = (x^2 + y^2)/(x*y), y(1) = 1", lambda x, y: [(x * x + y[0] ** 2) / (x * y[0])], [1]),
    ("y' + y/x = x, y(1) = 2", lambda x, y: [x - y[0] / x], [2]),
]]
pend = lambda x, y: [y[1], -mp.sin(y[0])]
ref['pendulum'] = {'x': [2, 5, 10], 'y': ivp(pend, [1, 0], 0, [2, 5, 10])}
r = si.solve_ivp(lambda t, y: [y[1], 1000 * (1 - y[0] ** 2) * y[1] - y[0]], [0, 500], [2, 0], method='Radau', rtol=1e-12, atol=1e-13)
ref['vanDerPol'] = float(r.y[0, -1])


# --- Eigenvalues: roots of the characteristic functions
def roots(f, n, step=.05, start=1e-6):
    out, a = [], start
    while len(out) < n:
        if f(a) * f(a + step) < 0:
            out.append(so.brentq(f, a, a + step, xtol=1e-15, rtol=1e-15))
        a += step
    return out


ref['eigen'] = {
    # -u'' = k^2 u, u(0) = 0, u'(1) + 3 u(1) = 0: k cos k + 3 sin k = 0
    'robin': [k ** 2 for k in roots(lambda k: k * np.cos(k) + 3 * np.sin(k), 4)],
    'airy': [float(-v) for v in sp.ai_zeros(3)[0]],
    'bessel': [float(v ** 2) for v in sp.jn_zeros(0, 3)],
    # u'''' = k^4 u, clamped: cosh k cos k = 1
    'beam': [k ** 4 for k in roots(lambda k: np.cos(k) - 1 / np.cosh(k), 3, start=1)],
}

# --- Holonomic functions: the values and derivatives by mpmath
ref['holonomic'] = [{'f': f, 'order': n, 'x0': x0, 'initial': [F(mp.diff(lambda x: E(f, x=x), x0, k)) for k in range(n)],
                     'x': x1, 'value': F(E(f, x=x1))} for f, n, x0, x1 in [
    ('x*exp(x)', 1, 1, 2.2), ('sin(x)^2', 3, 0, 1.3), ('sin(x)*exp(-x)', 2, 0, 1.3), ('erf(x)', 2, 0, 1.3),
    ('besselJ(2,x)', 2, 1, 2.4), ('cos(sqrt(x))', 2, 1, 2.4), ('asin(x)^2', 3, 0, .7), ('log(1+x)', 2, 0, 1.3),
    ('besselJ(0,x)*sin(x)', 4, 1, 2.4), ('erf(x)*exp(x^2)', 2, 0, 1.1), ('sqrt(1+x^2)', 1, 0, 1.3), ('airyAi(x)', 2, 0, 1.5)]]

here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, 'calculus-1619-ref.json'), 'w') as fh:
    json.dump(ref, fh, indent=2)
    fh.write('\n')
