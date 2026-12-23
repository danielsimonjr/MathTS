"""Reference values of `cumulantGeneratingFunction` (#1622): `log E[exp(t X)]` by mpmath, from the
sum over the probabilities or the integral over the density.

    python cgf-1622-ref.py   # writes cgf-1622-ref.json
"""

import json
import os
import platform

import mpmath as mp

mp.mp.dps = 30
f = mp.mpf


def discrete(p, last):
    return lambda t: mp.log(mp.fsum(p(k) * mp.exp(t * k) for k in range(last + 1)))


def continuous(density, points):
    return lambda t: mp.log(mp.quad(lambda x: density(x) * mp.exp(t * x), points))


chi2 = lambda k: lambda x: x ** (f(k) / 2 - 1) * mp.exp(-x / 2) / (2 ** (f(k) / 2) * mp.gamma(f(k) / 2))
gamma = lambda a, b: lambda x: b ** a * x ** (a - 1) * mp.exp(-b * x) / mp.gamma(a)
invgauss = lambda m, l: lambda x: mp.sqrt(l / (2 * mp.pi * x ** 3)) * mp.exp(-l * (x - m) ** 2 / (2 * m ** 2 * x)) if x > 0 else f(0)
normal = lambda m, s: lambda x: mp.npdf(x, m, s)
half_line = [0, 1, 4, 16, 64, 256, mp.inf]
SPECS = [
    ('normalDist', [1.5, 2], continuous(normal(f(1.5), 2), [-mp.inf, -20, 0, 20, mp.inf]), [-1.5, -1e-3, 0.25, 2]),
    ('poissonDist', [3.5], discrete(lambda k: mp.exp(-f(3.5)) * f(3.5) ** k / mp.factorial(k), 300), [-4, -1e-6, 0.5, 2]),
    ('binomialDist', [12, 0.3], discrete(lambda k: mp.binomial(12, k) * f(0.3) ** k * (1 - f(0.3)) ** (12 - k), 12), [-90, -1, -1e-9, 0.25, 3, 900]),
    ('binomialDist', [5, 0.999], discrete(lambda k: mp.binomial(5, k) * f(0.999) ** k * (1 - f(0.999)) ** (5 - k), 5), [-40, -3, 1, 900]),
    ('binomialDist', [4, 1], discrete(lambda k: f(1 if k == 4 else 0), 4), [-900, 1, 900]),
    ('negativeBinomialDist', [3, 0.4], discrete(lambda k: mp.binomial(k + 2, k) * f(0.4) ** 3 * (1 - f(0.4)) ** k, 4000), [-2, -0.125, 0.25, 0.4375]),
    ('chiSquaredDist', [5], continuous(chi2(5), half_line), [-3, -1e-4, 0.125, 0.375]),
    ('gammaDist', [2.5, 1.5], continuous(gamma(f(2.5), f(1.5)), half_line), [-2, 0.5, 1]),
    ('exponentialDist', [2], continuous(lambda x: 2 * mp.exp(-2 * x), half_line), [-3, 0.5, 1.5]),
    ('invGaussDist', [1.5, 2], continuous(invgauss(f(1.5), f(2)), [0, 0.1, 0.5, 1, 2, 4, 16, 64, 256, mp.inf]), [-2, 0.125, 0.375]),
    ('uniformDist', [-1, 3], continuous(lambda x: f(1) / 4, [-1, 3]), [-1, 1e-10, 1e-3, 0.5, 3]),
]
cases = []
for name, args, cgf, points in SPECS:
    cases.append({'dist': name, 'args': args, 't': points, 'values': [float(cgf(f(t))) for t in points]})

# Arguments at which E[exp(t X)] itself is above the largest double.
large = [
    ['normalDist', [1, 2], 40, float(f(40) + 2 * f(40) ** 2)],
    ['poissonDist', [2], 8, float(2 * mp.expm1(8))],
    ['uniformDist', [0, 2], 500, float(mp.log(mp.expm1(1000) / 1000))],
    ['uniformDist', [-2, 1], -800, float(mp.log((mp.exp(1600) - mp.exp(-800)) / 2400))],
]
mix = lambda t: mp.log(f(0.25) * mp.exp(-t + t ** 2 / 2) + f(0.75) * mp.exp(2 * t + 9 * t ** 2 / 2))
mixture = [[t, float(mix(f(t)))] for t in (-3, 0.5, 40)]
shifted = [[t, float(5 * f(t) + 3 * f(t) + (2 * 3 * f(t)) ** 2 / 2)] for t in (-1.5, 0.25, 30)]

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cgf-1622-ref.json')
with open(path, 'w') as file:
    json.dump({'versions': {'python': platform.python_version(), 'mpmath': mp.__version__}, 'cases': cases, 'large': large,
               'mixture': mixture, 'shifted': shifted}, file, indent=1)
