"""Reference values of the Z-transform, the generating functions and the symbolic sums (#1622).

The expected values are the defining sums and products, computed by mpmath at 30 digits: by direct
summation, by `nsum` for slow series, and by Taylor coefficients for the inverse Z-transform.

    python sums-1622-ref.py   # writes sums-1622-ref.json
"""

import json
import os
import platform
import sys

import mpmath as mp

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'integral-transforms'))
from oracle_names import INF, NAMES, fn, pair  # noqa: E402

mp.mp.dps = 30
P = {'a': 0.7, 'w': 1.3, 'm': 4.5}
NAMES['y'] = lambda n: 1 / (n + 2) ** 2  # an arbitrary sequence for the shift rules
CASES = []


def case(name, args, samples, engine='mpmath'):
    CASES.append({'fn': name, 'args': args, 'engine': engine, 'samples': samples})


def total(f, x, start=0, count=700):
    return mp.fsum(f(mp.mpf(n)) * x ** n for n in range(start, count))


# --- Z-transform and generating functions --------------------------------------------------------
Z = ['1', 'n', 'n^2', 'a^n', 'n*a^n', 'sin(w*n)', 'cos(n)', 'sin(a*n+w)', '1/factorial(n)', 'heaviside(n-3)',
     'unitStep(n-3)', 'kroneckerDelta(n,0)', 'kroneckerDelta(n,2)', 'binomial(n,2)', '(-1)^n', '1/(n+1)',
     '1/(2*n+1)', 'harmonicNumber(n)', '(n+1)*2^n', 'n^3+n']
for text in Z:
    f = fn(text, 'n', **P)
    samples = [{'at': {'z': z, **P}, 'value': pair(total(f, 1 / mp.mpf(z)))} for z in (2.75, -3.5)]
    case('ZTransform', [text, 'n', 'z'], samples)
    case('ztrans', [text], samples)

GENERATING = ['n^2', '1/(n+1)', '1/(n+1)^2', '2^n+3^n', 'fibonacci(n)', 'catalan(n)', 'binomial(2*n,n)', '1/factorial(n)',
              'n^2/factorial(n)', '(-1)^n/(2*n+1)', '(-1)^n/factorial(2*n+1)', 'binomial(m,n)', 'binomial(n+3,n)',
              '1/factorial(n)^2', 'harmonicNumber(n)', 'cos(n)/2^n']
for text in GENERATING:
    f = fn(text, 'n', **P)
    samples = [{'at': {'x': x, **P}, 'value': pair(total(f, mp.mpf(x)))} for x in (0.125, -0.1875)]
    case('GeneratingFunction', [text, 'n', 'x'], samples)
for text in ['1', 'n^2', '2^n', 'a^n*n', 'cos(n)', 'n*3^n', '1/(n+1)', 'factorial(n)', 'fibonacci(n)', 'binomial(n,2)']:
    f = fn(text, 'n', **P)
    samples = [{'at': {'x': x, **P}, 'value': pair(mp.fsum(f(mp.mpf(n)) * mp.mpf(x) ** n / mp.factorial(n) for n in range(150)))}
               for x in (0.375, -0.5)]
    case('ExponentialGeneratingFunction', [text, 'n', 'x'], samples)

INVERSE_Z = ['z/(z-1)', 'z/(z-1)^2', 'z*(z+1)/(z-1)^3', 'z/(z-a)', 'z^2/(z^2+1)', 'z*sin(w)/(z^2-2*z*cos(w)+1)', 'z/(z^2-z+1)',
             'z/(z^2+4)', '1/(z-2)', 'z^(-3)*z/(z-1)', 'exp(1/z)', 'log(z/(z-1))', 'z/((z-1)*(z-2)^2)', 'z/(z^2+2*z+5)',
             'z^2/(z^2+1)^2', '1/z^2', '1']
for text in INVERSE_Z:
    X = fn(text, 'z', **P)
    # The coefficients of X(1/x) in x, by the discrete Cauchy integral on a small circle.
    points, radius = 256, mp.mpf(1) / 8
    values = [X(1 / (radius * mp.expjpi(mp.mpf(2) * j / points))) for j in range(points)]
    samples = []
    # The answer for the logarithm is unitStep(n - 1)/n, which has no value at n = 0.
    for n in ((1, 2, 3, 7) if 'log' in text else (0, 1, 2, 3, 7)):
        c = mp.fsum(v * mp.expjpi(-mp.mpf(2) * j * n / points) for j, v in enumerate(values)) / points / radius ** n
        samples.append({'at': {'n': n, **P}, 'value': pair(mp.re(c))})
    case('InverseZTransform', [text, 'z', 'n'], samples)
    case('iztrans', [text], samples)

SEQUENCE = ['unitStep(n)*(1/2)^n', '(1/2)^abs(n)', 'a^abs(n)', 'kroneckerDelta(n,0)', 'unitStep(n)-unitStep(n-4)',
            'n*unitStep(n)*(1/2)^n', '2^n*unitStep(-n)', 'unitStep(n+2)*(1/3)^n']
for text in SEQUENCE:
    f = fn(text, 'n', **P)
    samples = [{'at': {'w': w, 'a': P['a']}, 'value': pair(mp.fsum(f(mp.mpf(n)) * mp.expj(-n * mp.mpf(w)) for n in range(-300, 301)))}
               for w in (0.375, -1.625)]
    case('FourierSequenceTransform', [text, 'n', 'w'], samples)

# --- Finite sums and products --------------------------------------------------------------------
PARAMETERS = {'x': 0.375, 'a': 1.25, 'm': 3}
FINITE = [('k', 1), ('k^7', 1), ('x^k', 0), ('k*2^k', 1), ('1/(k*(k+1))', 1), ('1/(k*(k+2))', 1), ('1/k', 1), ('1/k^2', 1),
          ('k*factorial(k)', 1), ('binomial(n,k)', 0), ('k*binomial(n,k)', 0), ('binomial(n,k)*x^k', 0), ('sin(k)', 1), ('k*cos(a*k)', 0),
          ('k^2*x^k', 0), ('(-1)^k*k', 0), ('binomial(k,m)', 'm'), ('harmonicNumber(k)', 1), ('1/(k+a)', 0), ('log(k)', 1),
          ('binomial(n,k)^2', 0), ('binomial(n,k)*binomial(m,k)', 0), ('(-1)^k*binomial(n,k)', 0)]
for text, start in FINITE:
    f = fn(text, 'k', 'n', **PARAMETERS)
    first = 3 if start == 'm' else start
    samples = [{'at': {'n': n, **PARAMETERS}, 'value': pair(mp.fsum(f(mp.mpf(k), mp.mpf(n)) for k in range(first, n + 1)))}
               for n in (4, 9)]
    case('symsum', [text, 'k', start, 'n'], samples)

INFINITE = [('1/k^2', 1), ('1/k^3', 1), ('1/2^k', 0), ('x^k/factorial(k)', 0), ('(-1)^k/(2*k+1)', 0), ('(-1)^(k+1)/k', 1),
            ('1/(k*(k+1))', 1), ('1/(k^2+1)', 0), ('1/(k^2+a^2)', 1), ('k^2/2^k', 0), ('1/(k*2^k)', 1), ('1/(2*k+1)^2', 0),
            ('(-1)^k/k^2', 1), ('k/factorial(k)', 1), ('1/factorial(2*k)', 0), ('1/(k*(2*k+1))', 1), ('x^k', 0), ('sin(k)/k', 1),
            ('cos(k)/k^2', 1), ('1/(k^2-1/4)', 1)]
for text, start in INFINITE:
    f = fn(text, 'k', **PARAMETERS)
    if text == 'sin(k)/k':
        value = (mp.pi - 1) / 2  # DLMF 25.6: Im of -log(1 - exp(i))
    elif text == 'cos(k)/k^2':
        value = mp.re(mp.polylog(2, mp.expj(1)))
    else:
        value = mp.nsum(f, [start, INF])
    case('symsum', [text, 'k', start, 'Infinity'], [{'at': PARAMETERS, 'value': pair(value)}])

PRODUCTS = [('k', 1), ('2*k', 1), ('(k+1)/k', 1), ('x', 1), ('x^k', 0), ('1-1/k^2', 2), ('k^2+3*k+2', 1), ('2*k-1', 1), ('exp(k)', 1),
            ('(k+a)/(k+2)', 1), ('k^2', 1), ('2^k*k', 1)]
for text, start in PRODUCTS:
    f = fn(text, 'k', **PARAMETERS)
    samples = [{'at': {'n': n, **PARAMETERS}, 'value': pair(mp.fprod(f(mp.mpf(k)) for k in range(start, n + 1)))} for n in (4, 9)]
    case('symprod', [text, 'k', start, 'n'], samples)
for text, start in [('1-1/k^2', 2), ('1-x^2/k^2', 1), ('1+x^2/k^2', 1), ('1-1/(4*k^2)', 1), ('1+1/k^2', 1)]:
    f = fn(text, 'k', **PARAMETERS)
    value = mp.exp(mp.nsum(lambda k: mp.log(f(k)), [start, INF], method='e'))
    case('symprod', [text, 'k', start, 'Infinity'], [{'at': PARAMETERS, 'value': pair(value)}])

# --- Numeric sums and products -------------------------------------------------------------------
NUMERIC = []
for text, start, value in [
    ('1/k^2', 1, mp.zeta(2)), ('1/k^1.1', 1, mp.zeta(mp.mpf(1.1))), ('(-1)^(k+1)/k', 1, mp.log(2)),
    ('(-1)^(k+1)/sqrt(k)', 1, mp.altzeta(0.5)), ('1/factorial(k)', 0, mp.e), ('0.99^k', 0, 1 / (1 - mp.mpf(0.99))),
    ('0.9^k/k', 1, -mp.log(1 - mp.mpf(0.9))), ('sin(k)/k', 1, (mp.pi - 1) / 2), ('cos(k)/k^2', 1, mp.re(mp.polylog(2, mp.expj(1)))),
    ('log(k)/k^2', 1, -mp.zeta(2, derivative=1)), ('exp(-k^2)', 0, (mp.jtheta(3, 0, mp.exp(-1)) + 1) / 2),
    ('1/(k^2+1)', 0, (1 + mp.pi * mp.coth(mp.pi)) / 2), ('1/(k*(k+1)*(k+2))', 1, mp.mpf(1) / 4),
]:
    NUMERIC.append({'fn': 'NSum', 'args': [text, 'k', start, 'Infinity'], 'value': float(value)})
for text, start, value in [
    ('1+1/k^2', 1, mp.sinh(mp.pi) / mp.pi), ('1-1/(4*k^2)', 1, 2 / mp.pi), ('1-0.5^k', 1, mp.qp(0.5)),
    ('cos(1/k)', 1, mp.exp(mp.nsum(lambda k: mp.log(mp.cos(1 / k)), [1, INF], method='e'))),
]:
    NUMERIC.append({'fn': 'NProduct', 'args': [text, 'k', start, 'Infinity'], 'value': float(value)})

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sums-1622-ref.json')
with open(path, 'w') as file:
    file.write('{\n"versions": ' + json.dumps({'python': platform.python_version(), 'mpmath': mp.__version__}) + ',\n"cases": [\n')
    file.write(',\n'.join(json.dumps(c) for c in CASES))
    file.write('\n],\n"numeric": [\n' + ',\n'.join(json.dumps(c) for c in NUMERIC) + '\n]\n}\n')
print(len(CASES), 'cases', len(NUMERIC), 'numeric')
