"""Reference values of the asymptotic sums and the convergence tests (#1622).

`AsymptoticSum` cases hold the exact sum at two large `n`, computed by mpmath, so that the test can
measure the order of the error. The convergence table comes from SymPy's `is_convergent` where it
answers, and from the named classical test elsewhere.

    python asymptotics-1622-ref.py   # writes asymptotics-1622-ref.json
"""

import json
import os
import platform

import mpmath as mp
import sympy as sp

mp.mp.dps = 40
N = (200, 800)
PRODUCT_N = (40, 100)  # n^n must stay below the largest double


def finite(f, start):
    return [str(mp.fsum(f(mp.mpf(k)) for k in range(start, n + 1))) for n in N]


def tail(f):
    return [str(mp.nsum(f, [n, mp.inf], method='e')) for n in N]


def product(f, start):
    # The logarithm keeps large products in range.
    return [str(mp.fsum(mp.log(f(mp.mpf(k))) for k in range(start, n + 1))) for n in PRODUCT_N]


SUMS = [
    ('1/k', 1, finite(lambda k: 1 / k, 1)), ('k', 1, finite(lambda k: k, 1)), ('1/k^2', 1, finite(lambda k: k ** -2, 1)),
    ('sqrt(k)', 1, finite(mp.sqrt, 1)), ('log(k)', 1, finite(mp.log, 1)), ('k*log(k)', 1, finite(lambda k: k * mp.log(k), 1)),
    ('1/sqrt(k)', 1, finite(lambda k: 1 / mp.sqrt(k), 1)), ('1/(k^2+1)', 0, finite(lambda k: 1 / (k * k + 1), 0)),
]
TAILS = [('1/k^3', tail(lambda k: k ** -3)), ('1/sqrt(k^3+1)', tail(lambda k: 1 / mp.sqrt(k ** 3 + 1)))]
PRODUCTS = [
    ('k', 1, product(lambda k: k, 1)), ('1+1/k', 1, product(lambda k: 1 + 1 / k, 1)), ('1+1/k^2', 1, product(lambda k: 1 + k ** -2, 1)),
    ('2*k-1', 1, product(lambda k: 2 * k - 1, 1)), ('sqrt(k)', 1, product(mp.sqrt, 1)), ('1+1/(2*k)', 1, product(lambda k: 1 + 1 / (2 * k), 1)),
]

n = sp.symbols('n', integer=True, positive=True)
CONVERGENCE = []
for text in ['1/n^2', '1/n', '(-1)^n/n', '1/(n*log(n+1))', '1/n^(3/2)', '1/sqrt(n)', '2^n/factorial(n)', 'n/2^n', '(-1)^n', 'n',
             '1/(n^2+1)', 'factorial(n)/n^n', 'log(n)/n^2', '3^n/n^2', '(-1)^n/sqrt(n)', '(n+1)/(n^3+2)']:
    f = sp.sympify(text.replace('^', '**'), locals={'n': n})
    CONVERGENCE.append({'expr': text, 'converges': bool(sp.Sum(f, (n, 1, sp.oo)).is_convergent()), 'engine': 'sympy'})
for text, value, reason in [
    ('sin(n)/n', True, 'Dirichlet test'), ('cos(n)/sqrt(n)', True, 'Dirichlet test'), ('sin(n)', False, 'the terms do not tend to 0'),
    ('exp(-sqrt(n))', True, 'comparison with 1/n^2'), ('n^n/factorial(n)', False, 'ratio e'),
    ('binomial(2*n,n)/4^n', False, 'terms like 1/sqrt(pi n)'), ('1/(n*log(n)^2)', True, 'integral test'), ('1/(n*log(n))', False, 'integral test'),
    ('log(1+1/n^2)', True, 'comparison with 1/n^2'), ('1', False, 'the terms do not tend to 0'), ('0', True, 'all terms are 0'),
]:
    CONVERGENCE.append({'expr': text, 'converges': value, 'engine': reason})

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'asymptotics-1622-ref.json')
with open(path, 'w') as file:
    json.dump({'versions': {'python': platform.python_version(), 'mpmath': mp.__version__, 'sympy': sp.__version__}, 'n': N, 'productN': PRODUCT_N,
               'sums': SUMS, 'tails': TAILS, 'products': PRODUCTS, 'convergence': CONVERGENCE}, file, indent=1)
