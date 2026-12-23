#!/usr/bin/env python3
"""
Reference values for issue #1623: differential-algebraic systems (rows 1, 3-11).

`linear`: random systems `E*y' + A*y + f(t) = 0` with E = P*diag(I, N)*Q and A = P*diag(J, I)*Q for
unimodular integer P and Q. The nilpotency index of N is the differentiation index of the system
(Weierstrass form). f is chosen so that a polynomial with rational coefficients is the solution;
"derivatives" holds its values and derivatives. All of it is exact integer and rational arithmetic
in SymPy 1.14.0.
`pendulum`: the angle form `th'' = -g/r*sin(th)` integrated with mpmath 1.3.0 `odefun`; the other
values follow from x = r*sin(th), y = -r*cos(th) and the force balance.
`vanderpol`: `y'' = (1 - y^2)*y' - y` integrated with mpmath `odefun`.
Run: python3 functions/tests/cas/dae-systems/dae-1623-ref.py
"""
import json
import random
from pathlib import Path

import mpmath as mp
import sympy as sp

mp.mp.dps = 25
random.seed(1623)
t = sp.Symbol('t')
NAMES = ['p', 'q', 'u', 'v', 'w']
TIMES = [sp.Rational(1, 5), sp.Rational(9, 10)]


def unimodular(n, steps):
    M = sp.eye(n)
    for _ in range(steps):
        i, j = random.sample(range(n), 2)
        M = sp.eye(n).elementary_row_op('n->n+km', row=i, k=random.choice([-1, 1]), row2=j) * M
    return M


def text(e):
    return str(e).replace('**', '^')


def linear(d, blocks, steps):
    """`d` differential states and nilpotent Jordan blocks of the sizes `blocks`."""
    n = d + sum(blocks)
    N = sp.diag(*[sp.Matrix(b, b, lambda i, j: 1 if j == i + 1 else 0) for b in blocks])
    J = sp.Matrix(d, d, lambda *_: random.randint(-2, 2))
    index = 1
    power = N
    while any(power):
        power = power * N
        index += 1
    P, Q = unimodular(n, steps), unimodular(n, steps)
    E = P * sp.diag(sp.eye(d), N) * Q
    A = P * sp.diag(J, sp.eye(n - d)) * Q
    assert E.det() == 0
    y = sp.Matrix([sum(random.randint(-3, 3) * t**k for k in range(4)) for _ in range(n)])
    f = (-(E * y.diff(t) + A * y)).applyfunc(sp.expand)
    names = NAMES[:n]
    equations = []
    for i in range(n):
        terms = ["%d*%s'" % (E[i, j], names[j]) for j in range(n) if E[i, j] != 0]
        terms += ['%d*%s' % (A[i, j], names[j]) for j in range(n) if A[i, j] != 0]
        equations.append(' + '.join(terms) + ' + (%s) = 0' % text(f[i]))
    return {
        'equations': equations,
        'variables': names,
        'index': index,
        'incidence': [[int(E[i, j] != 0 or A[i, j] != 0) for j in range(n)] for i in range(n)],
        'times': [float(s) for s in TIMES],
        'derivatives': [
            [[float(e.diff(t, k).subs(t, s)) for k in range(6)] for e in y] for s in TIMES
        ],
    }


def pendulum(g, r, angle, t1):
    f = mp.odefun(lambda s, y: [y[1], -g / r * mp.sin(y[0])], 0, [mp.mpf(angle), mp.mpf(0)])

    def state(s):
        th, om = f(s)
        x, y = r * mp.sin(th), -r * mp.cos(th)
        # m*r*om^2 = -T*... : the force T/r along (x, y) with m = 1 balances gravity
        T = -(r * om**2 + g * mp.cos(th))
        return [float(v) for v in [x, y, -y * om, x * om, T]]

    return {'g': g, 'r': r, 't1': t1, 'start': state(mp.mpf(0)), 'end': state(mp.mpf(t1))}


def vanderpol(t1):
    f = mp.odefun(lambda s, y: [y[1], (1 - y[0] ** 2) * y[1] - y[0]], 0, [mp.mpf(2), mp.mpf(0)])
    return {'t1': t1, 'values': [float(v) for v in f(mp.mpf(t1))]}


out = {
    'mpmath': mp.__version__,
    'sympy': sp.__version__,
    'linear': [
        linear(d, blocks, steps)
        for d, blocks, steps in [
            (1, [1], 1),
            (2, [1], 4),
            (2, [1, 1], 5),
            (1, [2], 2),
            (1, [2], 5),
            (2, [2], 6),
            (1, [2, 1], 6),
            (1, [2, 2], 5),
            (0, [3], 4),
            (1, [3], 6),
            (2, [3], 7),
            (1, [3, 1], 6),
            (1, [4], 5),
        ]
    ],
    'pendulum': pendulum(10, 2, '0.5', 1.0),
    'vanderpol': vanderpol(1.5),
}
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1) + '\n')
