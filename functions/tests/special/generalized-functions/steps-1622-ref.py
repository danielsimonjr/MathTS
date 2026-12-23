"""Reference values of the steps, pulses and impulses (#1622), from SymPy's `Heaviside`,
`DiracDelta` and `Piecewise`, and of `polygamma` at complex arguments, from mpmath.

    python steps-1622-ref.py   # writes steps-1622-ref.json
"""

import json
import os
import platform

import mpmath as mp
import sympy as sp

R = sp.Rational
H = lambda x, middle=R(1, 2): sp.Heaviside(x, middle)
rect = lambda a, b, x: H(x - a) - H(x - b)
tri = lambda a, b, c, x: sp.Piecewise((0, sp.Or(x <= a, x >= c)), ((x - a) / (b - a), x < b), ((c - x) / (c - b), True))
POINTS = [R(v) for v in ('-3', '-1', '-3/4', '-1/2', '-1/4', '0', '1/8', '1/2', '5/8', '1', '7/2')]
UNARY = {
    'dirac': lambda x: 0 if sp.DiracDelta(x) == 0 else sp.oo,
    'diracDelta': lambda x: 0 if sp.DiracDelta(x) == 0 else sp.oo,
    'heavisideTheta': H,
    'unitStep': lambda x: H(x, 1),
    'ramp': lambda x: x * H(x),
    'diracComb': lambda x: sp.oo if x.is_integer else 0,
    'rectangularPulse': lambda x: rect(-R(1, 2), R(1, 2), x),
    'heavisidePi': lambda x: rect(-R(1, 2), R(1, 2), x),
    'unitBox': lambda x: H(x + R(1, 2), 1) - H(x - R(1, 2), 0),
    'triangularPulse': lambda x: tri(-1, 0, 1, x),
    'unitTriangle': lambda x: tri(-1, 0, 1, x),
    'heavisideLambda': lambda x: tri(-1, 0, 1, x),
}
value = lambda v: str(v) if v in (sp.oo, -sp.oo) else float(v)

unary = {name: [value(sp.sympify(f(x))) for x in POINTS] for name, f in UNARY.items()}
rects = [[a, b, [float(rect(a, b, x)) for x in POINTS]] for a, b in ((-1, 1), (0, 1), (-3, 1), (1, -1))]
tris = [[a, b, c, [float(tri(a, b, c, x)) for x in POINTS]] for a, b, c in ((-1, 0, 1), (-3, 1, 2), (-1, 1, 3))]

mp.mp.dps = 30
poly = []
for m in (0, 1, 2, 5):
    for z in (1 + 1j, 0.25 - 3j, -2.5 + 0.125j, -7 + 1e-3j, 40 + 40j, 3 + 0j, 1e-3j):
        w = mp.psi(m, mp.mpc(z))
        poly.append([m, z.real, z.imag, float(w.real), float(w.imag)])

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'steps-1622-ref.json')
with open(path, 'w') as file:
    json.dump({'versions': {'python': platform.python_version(), 'sympy': sp.__version__, 'mpmath': mp.__version__},
               'points': [float(x) for x in POINTS], 'unary': unary, 'rectangles': rects, 'triangles': tris, 'polygamma': poly}, file, indent=1)
