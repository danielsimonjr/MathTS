#!/usr/bin/env python3
"""
Reference values for the symbolic matrix functions of issue #1625 (rows 1, 5, 6, 12, 20, 22, 23).

A matrix with symbols is compared at one point. SymPy 1.14.0 gives the exact reduced forms, NumPy and
SciPy the numbers. Run: python3 functions/tests/cas/symbolic-matrix/symbolic-matrix-1625-ref.py
"""
import json
from pathlib import Path

import numpy as np
import scipy
import scipy.linalg as la
import sympy as sp

POINT = {'a': 1.3, 'b': 0.7, 'c': -0.4, 'd': 2.1}


def matrix(rows):
    return sp.Matrix([[sp.sympify(str(v).replace('^', '**')) for v in r] for r in rows])


def number(rows):
    M = matrix(rows).subs({sp.Symbol(k): sp.Float(v, 40) for k, v in POINT.items()}).evalf(40)
    return np.array(M.tolist(), dtype=float)


out = {'sympy': sp.__version__, 'numpy': np.__version__, 'scipy': scipy.__version__, 'point': POINT}
out['rref'] = [{'A': A, 'rref': [[str(v) for v in r] for r in matrix(A).rref()[0].tolist()]} for A in [
    [[3, 1, 1], [1, 3, 2]], [[1, 2, 3], [4, 5, 6], [7, 8, 9]], [['1/3', '1/7'], ['7/3', 1]],
    [[0, 0, 2, 1], [0, 3, 0, 1], [0, 3, 2, 2]], [['1/10', '1/5'], ['3/10', '3/5']]]]

mats = [[[3, 1], [4, 2]], [[1, 2], [2, 4]], [[1, 2], [3, 4], [5, 6]], [['a', 'b'], ['c', 'd']],
        [[2, 0, 1], [0, 1, 1]], [['a', 1], [1, 'b']]]
out['matrices'] = []
for A in mats:
    N = number(A)
    r = np.linalg.matrix_rank(N)
    U = np.linalg.svd(N)[0][:, :r]
    out['matrices'].append({
        'A': A, 'rank': int(r), 'pinv': np.linalg.pinv(N).tolist(), 'singular': np.linalg.svd(N, compute_uv=False).tolist(),
        'projector': (U @ U.T).tolist(), 'norm1': float(np.linalg.norm(N, 1)), 'norm2': float(np.linalg.norm(N, 2)),
        'normInf': float(np.linalg.norm(N, np.inf)), 'normFro': float(np.linalg.norm(N, 'fro'))})

out['sqrtm'] = [{'A': A, 'root': la.sqrtm(number(A)).real.tolist()} for A in
                [[[4, 1], [0, 9]], [[2, 1], [1, 2]], [['a', 1], [0, 'a']], [[33, 24], [48, 57]],
                 [[5, 4, 0], [4, 5, 0], [0, 0, 2]], [[4, 1, 0], [0, 4, 1], [0, 0, 4]]]]
v = [3, -4, 12]
out['vector'] = {'v': v, 'norms': [[str(p), float(np.linalg.norm(v, p))] for p in [1, 2, 3, np.inf, -np.inf]]}
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1) + '\n')
