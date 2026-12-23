"""Reference values of the difference operators and the recurrence functions (#1622).

SymPy gives the differences, the shortest recurrences (`find_linear_recurrence`), the Taylor
coefficients and the solutions of `rsolve`; Python integers give the terms of recurrences.

    python recurrences-1622-ref.py   # writes recurrences-1622-ref.json
"""

import json
import os
import platform

import sympy as sp

n, x, h, a = sp.symbols('n x h a')
y = sp.Function('y')
POINTS = [{'n': 2, 'x': 0.375, 'h': 0.25, 'a': 1.5}, {'n': 5, 'x': 1.75, 'h': -0.5, 'a': 0.75}]


def parse(text):
    return sp.sympify(text.replace('^', '**'), locals={'n': n, 'x': x, 'h': h, 'a': a, 'factorial': sp.factorial})


def samples(f, points=POINTS):
    subs = lambda p: {n: p['n'], x: sp.Float(p['x'], 30), h: sp.Float(p['h'], 30), a: sp.Float(p['a'], 30)}
    return [float(sp.N(f.subs(subs(p)), 20)) for p in points]


def difference(f, v, order, step):
    for _ in range(order):
        f = f.subs(v, v + step) - f
    return f


deltas = []
for text, order, step in [('n^2', 1, 1), ('n^4 - 3*n', 2, 1), ('2^n', 3, 1), ('n*3^n', 1, 1), ('sin(n)', 1, 1), ('factorial(n)', 1, 1),
                          ('1/(n+1)', 2, 1), ('n^3', 1, 2), ('n^3', 2, 'a'), ('log(n)', 1, 1), ('a^n', 2, 1), ('5', 1, 1), ('n', 0, 1),
                          ('n^5', 6, 1), ('exp(-n)/n', 1, 1)]:
    f = difference(parse(text), n, order, a if step == 'a' else step)
    deltas.append({'args': [text, 'n', order, step], 'values': samples(f)})

quotients = []
for text, step, order in [('x^2', 'h', 1), ('x^3', 'h', 1), ('1/x', 'h', 1), ('sin(x)', 'h', 1), ('exp(a*x)', 'h', 2), ('x^2', 0.5, 1),
                          ('x^4', 'h', 2), ('a*x + 1', 'h', 1), ('1/(x^2+1)', 'h', 1)]:
    s = h if step == 'h' else sp.nsimplify(step)
    quotients.append({'args': [text, 'x', step, order], 'values': samples(difference(parse(text), x, order, s) / s ** order)})

find = []
for text, count in [('n^2', 10), ('n^3 + n', 12), ('2^n + 3^n', 10), ('n*2^n', 10), ('5', 8), ('(-1)^n', 8), ('n + (-1)^n', 10), ('1/2^n', 8), ('fibonacci(n)', 12),
                    ('lucas(n)', 12), ('n^2*3^n', 14)]:
    terms = [sp.nsimplify(parse(text).subs(n, k)) for k in range(count)]
    found = sp.sequence(tuple(terms), (n, 0, count - 1)).find_linear_recurrence(count)
    find.append({'expr': text, 'terms': [str(t) for t in terms], 'coeffs': [float(c) for c in found] or None})

terms = []
for kernel, init, last in [([1, 1], [1, 1], 90), ([3, -3, 1], [1, 4, 9], 30), ([-1], [2], 7), ([0, 0, 1], [1, 2, 3], 10), ([2, 5, -1], [1, 0, 7], 60)]:
    values = list(init)
    while len(values) < last:
        values.append(sum(c * values[-1 - i] for i, c in enumerate(kernel)))
    terms.append({'kernel': kernel, 'init': init, 'terms': [str(v) for v in values]})

generating = []
for text, count in [('1/(1-x-x^2)', 8), ('x/(1-x)^2', 8), ('exp(x)', 8), ('1/sqrt(1-4*x)', 9), ('(1-sqrt(1-4*x))/(2*x)', 9), ('cos(x)', 10), ('sin(x)', 10), ('log(1/(1-x))', 9),
                    ('x*exp(2*x)', 10), ('(1+x)/(1-3*x)', 8), ('1 + 2*x + 7*x^3', 9), ('1/(1-x^3)', 12)]:
    f = parse(text)
    series = sp.series(f, x, 0, count).removeO()
    small = [{'n': 0, 'x': v, 'h': 0, 'a': 0} for v in (0.0625, -0.125)]
    generating.append({'expr': text, 'terms': [str(series.coeff(x, k)) for k in range(count)], 'x': [p['x'] for p in small], 'values': samples(f, small)})

reduce = []
for text, first in [('factorial(n)', 0), ('2^n + 3^n', 0), ('n*2^n', 0), ('binomial(2*n,n)', 0), ('harmonic(n)', 0), ('1/(n+1)', 0), ('n^2 + 1', 0),
                    ('fibonacci(n)', 0), ('factorial(n) + 2^n', 0), ('factorial(n)*harmonic(n)', 0), ('(-1)^n/factorial(n)', 0), ('harmonic(n)^2', 0),
                    ('fibonacci(n)^2', 0), ('harmonic(n)*fibonacci(n)', 0)]:
    f = parse(text)
    reduce.append({'expr': text, 'terms': [str(sp.nsimplify(f.subs(n, k))) for k in range(16)]})

solutions = []
for equation, conditions in [('y(n+1) = 2*y(n)', {0: 3}), ('y(n+2) = y(n+1) + y(n)', {0: 0, 1: 1}), ('y(n+2) - 5*y(n+1) + 6*y(n) = 0', {0: 1, 1: 0}),
                             ('y(n+1) - y(n) = n^2', {0: 0}), ('y(n+1) = (n+1)*y(n)', {0: 1}), ('y(n+2) - 4*y(n+1) + 4*y(n) = 0', {0: 1, 1: 6}),
                             ('y(n+1) - 3*y(n) = 2^n', {0: 1}), ('y(n+2) + y(n) = 0', {0: 1, 1: 2})]:
    left, right = equation.split('=')
    read = lambda t: sp.sympify(t.replace('^', '**'), locals={'n': n, 'y': y})
    solved = sp.rsolve(read(left) - read(right), y(n), {y(k): v for k, v in conditions.items()})
    values = [float(sp.re(sp.N(solved.subs(n, k), 20))) for k in range(9)]
    solutions.append({'equations': [equation] + [f'y({k}) = {v}' for k, v in conditions.items()], 'values': values})

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'recurrences-1622-ref.json')
with open(path, 'w') as file:
    json.dump({'versions': {'python': platform.python_version(), 'sympy': sp.__version__}, 'points': POINTS, 'deltas': deltas, 'quotients': quotients,
               'find': find, 'terms': terms, 'generating': generating, 'reduce': reduce, 'solutions': solutions}, file, indent=1)
