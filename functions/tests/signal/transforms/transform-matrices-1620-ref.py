#!/usr/bin/env python3
"""
Reference values for issue #1620 (rows 6, 22, 32, 36, 39, 44, 46, 47): SciPy 1.18.1, NumPy 2.5.5 and
PyWavelets. The matrices carry the scale factors of the Wolfram documentation, applied to
`scipy.fft.dct` and `scipy.fft.dst`.
Run: python3 functions/tests/signal/transforms/transform-matrices-1620-ref.py
"""
import json
from pathlib import Path

import numpy as np
import pywt
import scipy
import scipy.fft as fft
import scipy.linalg as la
import scipy.signal as sg

rng = np.random.default_rng(1620)
out = {'scipy': scipy.__version__, 'numpy': np.__version__, 'pywt': pywt.__version__}

x = rng.standard_normal(20).round(4)
f, p = sg.periodogram(x, window='boxcar', detrend=False, scaling='density', return_onesided=False, nfft=32)
out['periodogram'] = {'x': x.tolist(), 'nfft': 32, 'twosided': p.tolist()}

out['trig'] = []
for n in (2, 5, 8):
    I = np.eye(n)
    r = np.sqrt(n)
    # SciPy: type 1 = x0 + (-1)^k*x_last + 2*sum, 2 and 3 with factor 2, 4 with factor 2.
    dct = {1: fft.dct(I, 1, axis=0) / np.sqrt(2 * (n - 1)), 2: fft.dct(I, 2, axis=0) / (2 * r),
           3: fft.dct(I, 3, axis=0) / r, 4: fft.dct(I, 4, axis=0) / np.sqrt(2 * n)}
    dst = {1: fft.dst(I, 1, axis=0) / np.sqrt(2 * (n + 1)), 2: fft.dst(I, 2, axis=0) / (2 * r),
           3: fft.dst(I, 3, axis=0) / r, 4: fft.dst(I, 4, axis=0) / np.sqrt(2 * n)}
    for t in (1, 2, 3, 4):
        out['trig'].append({'n': n, 'type': t, 'dct': dct[t].tolist(), 'dst': dst[t].tolist()})

H = la.hadamard(8)
changes = [int(np.sum(np.diff(row) != 0)) for row in H]
walsh = H[np.argsort(changes)]
out['hadamard'] = {'natural': H.tolist(), 'walsh': walsh.tolist()}
v = rng.standard_normal(8).round(4)
M = rng.standard_normal((4, 8)).round(4)
W4 = la.hadamard(4)
W4 = W4[np.argsort([np.sum(np.diff(r) != 0) for r in W4])]
out['transform'] = {'v': v.tolist(), 'walsh': (walsh @ v / np.sqrt(8)).tolist(),
                    'hadamard': (H @ v / np.sqrt(8)).tolist(), 'M': M.tolist(),
                    'both': (W4 @ M @ walsh.T / np.sqrt(32)).tolist()}

out['czt'] = []
split = lambda z: {'re': np.real(z).tolist(), 'im': np.imag(z).tolist()}
one = lambda z: {'re': float(np.real(z)), 'im': float(np.imag(z))}
for n, m, w, a in [(7, None, None, 1), (7, 12, None, 1), (9, 5, 0.97 * np.exp(-0.3j), 1.1 * np.exp(0.2j)),
                   (90, 70, np.exp(-0.05j), np.exp(0.4j)), (100, 100, None, 1)]:
    z = (rng.standard_normal(n) + 1j * rng.standard_normal(n)).round(4)
    y = sg.czt(z, m=m, a=a, **({} if w is None else {'w': w}))
    out['czt'].append({'x': split(z), 'points': m, 'ratio': None if w is None else one(w), 'start': one(a),
                       'y': split(y)})

out['packets'] = []
for name, n, levels in [('haar', 8, 3), ('db2', 16, 3), ('sym4', 32, 2), ('coif1', 24, 3)]:
    z = rng.standard_normal(n).round(4)
    wp = pywt.WaveletPacket(z, name, mode='periodization', maxlevel=levels)
    nodes = []
    for level in range(1, levels + 1):
        for node in wp.get_level(level, 'natural'):
            nodes.append({'path': node.path, 'values': node.data.tolist()})
    out['packets'].append({'wavelet': name, 'levels': levels, 'x': z.tolist(), 'nodes': nodes})

# Real cepstrum of the frames: irfft(log|fft|).
z = rng.standard_normal(40).round(4)
w = sg.get_window('hann', 16)
frames = [np.fft.ifft(np.log(np.abs(np.fft.fft(z[s:s + 16] * w)))).real[:9].tolist() for s in range(0, 25, 8)]
out['cepstrogram'] = {'x': z.tolist(), 'frame': 16, 'hop': 8, 'values': frames}

path = Path(__file__).with_name('transform-matrices-1620-ref.json')
path.write_text(json.dumps(out) + '\n')
