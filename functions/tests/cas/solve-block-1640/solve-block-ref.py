"""Reference values for solve-block-1640.test.ts (issue #1640, Mathcad solve blocks).

Mathcad is not available, so each block is stated again for the engine that solves the same problem:
scipy.optimize for find, minerr, minimize and maximize, scipy.integrate for odesolve, SymPy for the
symbolic find, and Pint for the unit conversions.

Run: python solve-block-ref.py > solve-block-ref.json
"""

import json
import sys

import numpy as np
import pint
import scipy
import sympy as sp
from scipy.integrate import solve_bvp, solve_ivp
from scipy.optimize import least_squares, linprog, minimize, root

out = {
    "engines": {
        "scipy": scipy.__version__,
        "sympy": sp.__version__,
        "pint": pint.__version__,
        "numpy": np.__version__,
    }
}


def solve(f, x0):
    res = root(f, x0, method="hybr", tol=1e-15)
    return [float(v) for v in res.x]


out["find"] = {
    # x^2 + y^2 = r^2, y = 2 x
    "circle": {
        str(r): solve(lambda v: [v[0] ** 2 + v[1] ** 2 - r * r, v[1] - 2 * v[0]], [1, 1])
        for r in (5, 10)
    },
    # exp(-x) = y, sin(x) + z = y^2, x y z = 0.1
    "transcendental": solve(
        lambda v: [
            np.exp(-v[0]) - v[1],
            np.sin(v[0]) + v[2] - v[1] ** 2,
            v[0] * v[1] * v[2] - 0.05,
        ],
        [0.1, 0.9, 0.7],
    ),
    # Colebrook with Re = 1e5, eps/D = 1e-4
    "colebrook": solve(
        lambda v: [1 / np.sqrt(v[0]) + 2 * np.log10(1e-4 / 3.7 + 2.51 / (1e5 * np.sqrt(v[0])))],
        [0.02],
    )[0],
}

# An overdetermined block: circles around three points, with and without the bound x <= 1.
CENTRES = [(0, 0, 2.0), (3, 0, 1.5), (1, 3, 2.2)]


def circles(v):
    return [np.hypot(v[0] - a, v[1] - b) - r for a, b, r in CENTRES]


free = least_squares(circles, [1, 1], xtol=1e-15, ftol=1e-15, gtol=1e-15)
bound = least_squares(
    circles, [0.5, 1], bounds=([-np.inf, -np.inf], [1, np.inf]), xtol=1e-15, ftol=1e-15, gtol=1e-15
)
# At the bound the point is the minimum over y alone.
edge = least_squares(lambda y: circles([1, y[0]]), [bound.x[1]], xtol=1e-15, ftol=1e-15, gtol=1e-15)
out["minerr"] = {
    "free": [float(v) for v in free.x],
    "freeNorm": float(np.linalg.norm(free.fun)),
    "bounded": [1.0, float(edge.x[0])],
    "boundedNorm": float(np.linalg.norm(edge.fun)),
}

# Hock-Schittkowski 71
hs = minimize(
    lambda x: x[0] * x[3] * (x[0] + x[1] + x[2]) + x[2],
    [1, 5, 5, 1],
    method="SLSQP",
    bounds=[(1, 5)] * 4,
    constraints=[
        {"type": "ineq", "fun": lambda x: np.prod(x) - 25},
        {"type": "eq", "fun": lambda x: np.dot(x, x) - 40},
    ],
    options={"ftol": 1e-15, "maxiter": 500},
)


def hs_kkt(v):
    """Stationarity on x2, x3, x4 with x1 = 1 and both constraints active."""
    x = np.array([1.0, *v[:3]])
    grad = np.array([x[3], x[3] + 1, x[0] + x[1] + x[2]])
    grad_product = 25 / x[1:]
    return [
        *(grad - v[3] * grad_product - v[4] * 2 * x[1:]),
        np.prod(x) - 25,
        np.dot(x, x) - 40,
    ]


# SLSQP finds the active set; the KKT equations give the point to full precision.
hs_x = [1.0, *solve(hs_kkt, [*hs.x[1:], 0.55, -0.16])[:3]]
assert np.allclose(hs_x, hs.x, atol=1e-6)
lp = linprog([-3, -2], A_ub=[[1, 1], [1, 3]], b_ub=[4, 6], bounds=[(0, 3), (0, None)])
rosen = minimize(
    lambda x: (1 - x[0]) ** 2 + 100 * (x[1] - x[0] ** 2) ** 2,
    [0.5, 0.5],
    method="SLSQP",
    constraints=[{"type": "ineq", "fun": lambda x: 1.5 - x[0] ** 2 - x[1] ** 2}],
    options={"ftol": 1e-16, "maxiter": 500},
)
# Polish on the active circle, which is one-dimensional.
phi = minimize(
    lambda p: (1 - np.sqrt(1.5) * np.cos(p[0])) ** 2
    + 100 * (np.sqrt(1.5) * np.sin(p[0]) - 1.5 * np.cos(p[0]) ** 2) ** 2,
    [np.arctan2(rosen.x[1], rosen.x[0])],
    method="Newton-CG",
    jac=lambda p: [
        2 * (1 - np.sqrt(1.5) * np.cos(p[0])) * np.sqrt(1.5) * np.sin(p[0])
        + 200
        * (np.sqrt(1.5) * np.sin(p[0]) - 1.5 * np.cos(p[0]) ** 2)
        * (np.sqrt(1.5) * np.cos(p[0]) + 3 * np.cos(p[0]) * np.sin(p[0]))
    ],
    options={"xtol": 1e-15},
)
out["extremum"] = {
    "hs71": {
        "x": hs_x,
        "fun": float(hs_x[0] * hs_x[3] * (hs_x[0] + hs_x[1] + hs_x[2]) + hs_x[2]),
    },
    "lp": {"x": [float(v) for v in lp.x], "fun": float(-lp.fun)},
    "rosenDisk": {
        "x": [float(np.sqrt(1.5) * np.cos(phi.x[0])), float(np.sqrt(1.5) * np.sin(phi.x[0]))],
        "fun": float(phi.fun),
    },
}


def ivp(f, span, y0, at):
    res = solve_ivp(f, span, y0, method="DOP853", rtol=1e-13, atol=1e-15, dense_output=True)
    return [[float(v) for v in res.sol(t)] for t in at]


T = [0.0, 0.7, 2.5, 5.0]
bratu = solve_bvp(
    lambda x, y: np.vstack((y[1], -np.exp(y[0]))),
    lambda a, b: np.array([a[0], b[0]]),
    np.linspace(0, 1, 11),
    np.zeros((2, 11)),
    tol=1e-12,
    max_nodes=200000,
)
# y''' = -y y''/2 is the Blasius equation; here on a finite interval.
blasius = solve_bvp(
    lambda x, y: np.vstack((y[1], y[2], -0.5 * y[0] * y[2])),
    lambda a, b: np.array([a[0], a[1], b[1] - 1]),
    np.linspace(0, 6, 31),
    np.vstack((np.linspace(0, 6, 31) ** 2 / 12, np.linspace(0, 1, 31), np.full(31, 1 / 6))),
    tol=1e-11,
    max_nodes=200000,
)
out["ode"] = {
    "at": T,
    # y'' + 0.3 y' + sin(y) = cos(2 t)
    "pendulum": ivp(
        lambda t, y: [y[1], np.cos(2 * t) - 0.3 * y[1] - np.sin(y[0])], [0, 5], [1, 0], T
    ),
    # x'' = -2 x + y, y' = x - y  (orders 2 and 1)
    "mixed": ivp(lambda t, y: [y[1], -2 * y[0] + y[2], y[0] - y[2]], [0, 5], [1, 0, -1], T),
    # Van der Pol, mu = 200, stiff
    "stiff": [
        float(v)
        for v in solve_ivp(
            lambda t, y: [y[1], 200 * (1 - y[0] ** 2) * y[1] - y[0]],
            [0, 50],
            [2, 0],
            method="Radau",
            rtol=1e-12,
            atol=1e-14,
        ).y[:, -1]
    ],
    "bratuAt": [0.25, 0.5, 0.9],
    "bratu": [[float(v) for v in bratu.sol(x)] for x in (0.25, 0.5, 0.9)],
    "blasiusSlope": float(blasius.sol(0)[2]),
    "blasiusAt3": float(blasius.sol(3)[0]),
}

r = sp.symbols("r", positive=True)
a, b, x, y = sp.symbols("a b x y")


def numeric(sols, names, values):
    rows = [[complex(s[n].subs(values)).real for n in names] for s in sols]
    return sorted(rows)


out["symbolic"] = {
    "circle": numeric(
        sp.solve([x**2 + y**2 - r**2, y - 2 * x], [x, y], dict=True), [x, y], {r: 1.7}
    ),
    "linear": numeric([sp.solve([a * x + y - 3, x - b * y - 1], [x, y])], [x, y], {a: 1.3, b: 0.4}),
    "product": numeric(
        sp.solve([x * y - a, x + y - b], [x, y], dict=True), [x, y], {a: 2.0, b: 5.0}
    ),
}

u = pint.UnitRegistry()
flow = (2 * u.liter / u.second).to("m^3/s").magnitude
v = 1.5
out["units"] = {
    # pi/4 d^2 v = 2 l/s, v = 1.5 m/s, in cm and ft/s
    "diameterCm": float((np.sqrt(4 * flow / (np.pi * v)) * u.meter).to("cm").magnitude),
    "speedFtPerS": float((v * u.meter / u.second).to("ft/s").magnitude),
    # The box of volume 2 m^3 with an open top of least area has the sides (4)^(1/3), h = side / 2.
    "boxSideCm": float((4 ** (1 / 3) * u.meter).to("cm").magnitude),
    "boxHeightIn": float((4 ** (1 / 3) / 2 * u.meter).to("inch").magnitude),
    "boxAreaM2": 3 * 4 ** (2 / 3),
    # 2 kg on 8 N/m from 10 cm: x(1 s) and x'(1 s)
    "springCm": float((0.1 * np.cos(2.0) * u.meter).to("cm").magnitude),
    "springCmPerS": float((-0.2 * np.sin(2.0) * u.meter / u.second).to("cm/s").magnitude),
}

json.dump(out, sys.stdout, indent=2)
sys.stdout.write("\n")
