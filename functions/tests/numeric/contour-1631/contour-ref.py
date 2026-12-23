"""Reference values of the #1631 contour integrals, principal values and residue sums.

sympy: residue() for the residue sums and closed contours (2*pi*i times the enclosed residues). mpmath
(dps=30): antiderivative differences for open contours, and Ei, li and other closed forms for principal values.
Run: python contour-ref.py
"""
import json
import os
import sys

import mpmath as mp
import sympy as sp

mp.mp.dps = 30
z = sp.symbols("z")
I2PI = 2j * mp.pi
doc = {"engines": {"python": sys.version.split()[0], "sympy": sp.__version__, "mpmath": mp.__version__}}


def pair(v):
    v = mp.mpmathify(v)
    return [float(mp.re(v)), float(mp.im(v))]


def value(e):
    return mp.mpmathify(sp.N(e, 30))


def residue_sum(expr, poles):
    return value(sum(sp.residue(expr, z, p) for p in poles))


E = sp.exp
doc["rationalSums"] = [
    [text, pair(residue_sum(sp.sympify(text.replace("^", "**")), poles))]
    for text, poles in [
        ("(3*z+1)/(z^2-1)", [1, -1]),
        ("1/(z^2+1)", [sp.I, -sp.I]),
        ("z^5/(z^2-3*z+2)", [1, 2]),
        ("(z^2+1)/((z-1)^3*(z+2))", [1, -2]),
        ("z^3/(2*z^2+z/3-1/7)", sp.roots(sp.Poly(sp.sympify("2*z**2+z/3-1/7"), z)).keys()),
        ("z^2+3", []),
    ]
]
# Poles in the upper half plane.
doc["upperHalfPlane"] = [
    [text, pair(residue_sum(sp.sympify(text.replace("^", "**")), poles))]
    for text, poles in [
        ("1/(z^2+1)", [sp.I]),
        ("1/(z^2+1)^3", [sp.I]),
        ("z^2/(z^4+5*z^2+4)", [sp.I, 2 * sp.I]),
        ("1/(z^2-1)", []),
    ]
]
doc["listedPoles"] = [
    ["exp(z)/z^3", [[0, 0]], pair(residue_sum(E(z) / z**3, [0]))],
    ["exp(z)/((z-1)*(z+2)^2)", [[1, 0], [-2, 0]], pair(residue_sum(E(z) / ((z - 1) * (z + 2) ** 2), [1, -2]))],
    ["1/sin(z)", [[0, 0], [float(mp.pi), 0], [-float(mp.pi), 0]], pair(-1)],
]
doc["circles"] = {
    "inverse": pair(I2PI),
    "expOverCube": pair(I2PI / 2),
    "twoPoles": pair(I2PI * residue_sum(E(z) / ((z - 1) * (z + 2) ** 2), [1, -2])),
    "conjugate": pair(2j * mp.pi * 4),
}
a, b = mp.mpc(1, 1), mp.mpc(-2, 0.5)
doc["segments"] = {
    "exp": pair(mp.exp(b) - mp.exp(a)),
    "spiral": pair(mp.quad(lambda t: mp.sin(t * mp.expj(t)) * mp.expj(t) * (1 + 1j * t), mp.linspace(0, 6, 13))),
}
doc["principalValues"] = {
    "reciprocal": float(mp.log(2)),  # 1/x on (-1, 2)
    "ei": float(mp.ei(2)),  # e^x/x on (-inf, 2)
    "li": float(mp.li(3)),  # 1/ln x on (0, 3)
    "twoPoles": float((mp.log(mp.mpf(3) / 5) - mp.log(2)) / 2),  # 1/(x^2-1) on (-3, 4)
    "cubic": float((1 - mp.mpf(1) / 9) / 2),  # 1/x^3 on (-1, 3)
    "hilbert": float(-2 * mp.pi / 5),  # 1/((x^2+1)(x-2)) on (-inf, inf)
    "semiInfinite": float(-mp.exp(-1) * mp.ei(1)),  # e^-x/(x-1) on (0, inf)
}
path = os.path.splitext(os.path.abspath(__file__))[0] + ".json"
with open(path, "w") as fh:
    json.dump(doc, fh, indent=1)
    fh.write("\n")
print(path)
