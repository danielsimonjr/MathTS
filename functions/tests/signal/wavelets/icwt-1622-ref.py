"""Reference values of `icwt` (#1622): the weighted least-squares solution of smallest norm, from
the dense matrix of the transform and `numpy.linalg.lstsq`.

The wavelets are the formulas of SciPy 1.14 `scipy.signal.ricker` (`cwt` left SciPy in 1.15) and
the real Morlet wavelet, both with `min(round(10 a), n)` samples.

    python icwt-1622-ref.py   # writes icwt-1622-ref.json
"""

import json
import os
import platform

import numpy as np


def samples(wavelet, a, n):
    points = max(1, min(int(np.floor(10 * a + 0.5)), n))
    t = (np.arange(points) - (points - 1) / 2) / a
    if wavelet == 'ricker':
        return 2 / (np.sqrt(3 * a) * np.pi ** 0.25) * (1 - t ** 2) * np.exp(-t ** 2 / 2)
    return np.cos(5 * t) * np.exp(-t ** 2 / 2) / (np.sqrt(a) * np.pi ** 0.25)


def matrix(wavelet, a, n):
    """The columns are the `same` convolutions of the unit vectors."""
    return np.array([np.convolve(e, samples(wavelet, a, n), 'full')[(len(samples(wavelet, a, n)) - 1) // 2:][:n] for e in np.eye(n)]).T


def weights(scales):
    order = np.argsort(scales)
    logs = np.log(np.array(scales)[order])
    last = len(scales) - 1
    out = np.empty(len(scales))
    for k, i in enumerate(order):
        width = (logs[min(k + 1, last)] - logs[max(k - 1, 0)]) / 2
        out[i] = (width if width > 0 else 1) / scales[i]
    return out


rng = np.random.default_rng(1622)
cases = []
for wavelet, scales, n, noise in [('ricker', [0.5, 1, 2, 4], 16, 0), ('ricker', [1, 2, 3], 9, 0.5), ('morlet', [0.5, 1, 2], 12, 0),
                                  ('morlet', [2, 0.7, 1.4], 10, 0.25), ('ricker', [1], 8, 0.1)]:
    x = np.round(rng.normal(size=n), 3)
    blocks = [matrix(wavelet, a, n) for a in scales]
    coeffs = [np.round(A @ x + noise * rng.normal(size=n), 6) if noise else A @ x for A in blocks]
    w = np.sqrt(weights(scales))
    A = np.vstack([w[i] * B for i, B in enumerate(blocks)])
    b = np.concatenate([w[i] * c for i, c in enumerate(coeffs)])
    solution, _, rank, s = np.linalg.lstsq(A, b, rcond=None)
    cases.append({'wavelet': wavelet, 'scales': scales, 'signal': x.tolist() if noise == 0 else None, 'coeffs': [c.tolist() for c in coeffs],
                  'solution': solution.tolist(), 'rank': int(rank), 'cond': float(s[0] / s[-1])})

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icwt-1622-ref.json')
with open(path, 'w') as file:
    json.dump({'versions': {'python': platform.python_version(), 'numpy': np.__version__}, 'cases': cases}, file, indent=1)
