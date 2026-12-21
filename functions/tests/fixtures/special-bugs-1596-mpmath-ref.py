"""Generate mpmath reference values for functions/tests/special/integrals-and-elliptic/special-bugs-1596.test.ts.

Run: python functions/tests/fixtures/special-bugs-1596-mpmath-ref.py
Writes special-bugs-1596-mpmath-ref.json next to this script. Values are 25-significant-digit strings.
"""
import json
import os

import mpmath as mp

mp.mp.dps = 40


def s(v):
    return mp.nstr(v, 25)


out = {"mpmath": mp.__version__}

out["fresnel"] = [
    {"x": x, "c": s(mp.fresnelc(x)), "s": s(mp.fresnels(x))}
    for x in [0.5, 1, 2, 2.5, 3, 4, 5, 6, 7.5, 10, 15, 20, 30, 50, -5, -10]
]
out["sici"] = [
    {"x": x, "si": s(mp.si(x)), "ci": s(mp.ci(abs(x)))}
    for x in [0.5, 1, 4, 6, 8, 8.5, 10, 16, 20, 30, 35, 60, 100, 500, 1000, -60]
]
out["gamma"] = [{"x": x, "v": s(mp.gamma(x))} for x in [171, 171.2, 171.3, 171.31, 171.35, 171.5, 171.6, 171.62, 171.624]]
out["elliptic"] = [
    {
        "phi": phi,
        "m": m,
        "n": 0.5,
        "f": s(mp.ellipf(phi, m)),
        "e": s(mp.ellipe(phi, m)),
        "pi": s(mp.ellippi(0.5, phi, m)),
    }
    for m in [-1, 0.3, 0.5, 0.9]
    for phi in [-10, -6, -3, -1.7, 1.7, 3, 4.5, 6, 10]
]
out["hyp2f1"] = [
    {"a": a, "b": b, "c": c, "z": z, "v": s(mp.hyp2f1(a, b, c, z))}
    for (a, b, c) in [
        (1.5, 2.5, 4),
        (1, 1, 2),
        (0.5, 1, 1.5),
        (2, 3, 1.5),
        (-0.5, 1.5, 2.5),
        (0.5, 0.5, 1),
        (2, 3, 5),
        (-2, 1.3, 2.1),
        (2.5, -1.5, 0.5),
        (5, 5, 2),
        (1, 2, 4),
        (3, 1, 3),
    ]
    for z in [-0.999, -0.99, -0.7, -0.5, 0.3, 0.5, 0.75, 0.9, 0.99, 0.999]
]
out["airy"] = [
    {"x": x, "ai": s(mp.airyai(x)), "bi": s(mp.airybi(x))}
    for x in [-20, -10, -8, -5.5, -5, -2, 0, 2, 4, 5, 5.5, 8, 9.8, 10, 12, 20]
]
out["erfcx"] = [{"x": x, "v": s(mp.exp(mp.mpf(x) ** 2) * mp.erfc(x))} for x in [1, 5, 10, 20, 25, 26, 30, 40, 100]]
out["carlson"] = {
    "rd": [{"args": [1, 2, 3], "v": s(mp.elliprd(1, 2, 3))}, {"args": [0, 2, 1], "v": s(mp.elliprd(0, 2, 1))}],
    "rj": [
        {"args": [1, 2, 3, 4], "v": s(mp.elliprj(1, 2, 3, 4))},
        {"args": [2, 3, 4, 5], "v": s(mp.elliprj(2, 3, 4, 5))},
    ],
}

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "special-bugs-1596-mpmath-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, indent=1)
    fh.write("\n")
