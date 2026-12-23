#!/usr/bin/env python3
"""
Differential oracle for GitHub issues #1615, #1616 and #1617: the Chebyshev, Legendre, Laguerre,
Hermite and HermiteE series functions and the series classes of `numpy.polynomial`.

Writes `orthogonal-series-ref.json`, which records the NumPy version. Each function case holds the
arguments of the MathTS call and the value of the NumPy function. Complex numbers are
`{"re": .., "im": ..}`; NaN and infinities are the strings "nan", "inf" and "-inf".

Run from the repo root:
    python3 functions/tests/polynomial-arrays/orthogonal-series-ref.py
"""
from __future__ import annotations

import json
import math
import platform
import warnings
from pathlib import Path

import numpy as np
from numpy.polynomial import (
    Chebyshev, Hermite, HermiteE, Laguerre, Legendre, Polynomial,
    chebyshev, hermite, hermite_e, laguerre, legendre, polyutils,
)

warnings.simplefilter("ignore")
RNG = np.random.default_rng(1615)
FAMILIES = {"cheb": chebyshev, "leg": legendre, "lag": laguerre, "herm": hermite, "herme": hermite_e}


def enc(v):
    if isinstance(v, dict):
        return {k: enc(q) for k, q in v.items()}
    if isinstance(v, (list, tuple)):
        return [enc(q) for q in v]
    if isinstance(v, np.ndarray):
        return [enc(q) for q in v] if v.ndim else enc(v.item())
    if isinstance(v, (bool, str)) or v is None:
        return v
    if isinstance(v, (complex, np.complexfloating)):
        return {"re": enc(v.real), "im": enc(v.imag)}
    v = float(v)
    if math.isnan(v):
        return "nan"
    if math.isinf(v):
        return "inf" if v > 0 else "-inf"
    return int(v) if v == int(v) and abs(v) < 2**53 else v


CASES: list[dict] = []


def case(fn, args, expected, tol=1e-12):
    CASES.append({"fn": fn, "args": enc(args), "expected": enc(expected), "tol": tol})


def coefs(*shape):
    return np.round(RNG.uniform(-3, 3, shape), 4)


def zcoefs(*shape):
    return coefs(*shape) + 1j * coefs(*shape)


def family_cases(p, m):
    f = lambda name: getattr(m, name)
    a5, b3, a9, z4, z3 = coefs(6), coefs(4), coefs(10), zcoefs(5), zcoefs(3)
    x5 = np.array([-1.5, -0.8, 0, 0.3, 1, 2.25])
    x23 = np.round(RNG.uniform(-1, 1, (2, 3)), 3)
    z = np.array([0.3 + 0.4j, -1 + 0.25j, 0.5 - 1j])

    pairs = [([1, 2, 3], [3, 2, 1]), ([1, 2, 3], [1, 2, -3]), ([0], [1, 2]), ([2], [0.5]),
             (a5, b3), (b3, a5), (z4, b3), (z4, z3), ([1, 2, 0, 0], [4, 0, 0])]
    for c1, c2 in pairs:
        for op in ("add", "sub", "mul"):
            case(p + op, [c1, c2], f(p + op)(c1, c2))
    for c1, c2 in [([1, 2, 3], [3, 2, 1]), ([1, 2], [1, 2, 3]), (a9, b3), (a5, [2]), (z4, z3),
                   (a5, z3), (a9, [0, 1, 0, 0])]:
        q, r = f(p + "div")(c1, c2)
        case(p + "div", [c1, c2], {"quotient": q, "remainder": r})
    for c in ([0], [1], [1, 2, 3], a5, z4):
        case(p + "mulx", [c], f(p + "mulx")(c))
        case(p + "2poly", [c], f(p + "2poly")(c))
        case("poly2" + p, [c], f("poly2" + p)(c))
    for c, n in [([1, 2, 3], 0), ([1, 2, 3], 1), ([1, 2, 3], 4), (b3, 5), (z3, 3), ([2], 6)]:
        case(p + "pow", [c, n], f(p + "pow")(c, n))
    case(p + "pow", [[1, 0.5], 20, 20], f(p + "pow")([1, 0.5], 20, 20))

    for x in (0.5, 0, -1.25, x5, x23, 0.5 + 0.25j, z):
        for c in ([1.5], [1, 2], a5, a9, z4):
            case(p + "val", [x, c], f(p + "val")(x, c))
    c43 = coefs(4, 3)
    case(p + "val", [x5, c43], f(p + "val")(x5, c43))
    case(p + "val", [0.5, c43], f(p + "val")(0.5, c43))
    case(p + "val", [[0.1, 0.2, 0.3], c43, False], f(p + "val")([0.1, 0.2, 0.3], c43, tensor=False))
    case(p + "val", [[[0.1], [0.2]], c43, {"tensor": False}],
         f(p + "val")([[0.1], [0.2]], c43, tensor=False))
    c322 = coefs(3, 2, 2)
    case(p + "val", [x5, c322], f(p + "val")(x5, c322))
    dom = [0, 4]
    case(p + "val", [x5, a5, {"domain": dom}], f(p + "val")(polyutils.mapdomain(x5, dom, getattr(m, p + "domain")), a5))
    case(p + "val", [x5, a5, {"domain": dom, "window": [-2, 3]}],
         f(p + "val")(polyutils.mapdomain(x5, dom, [-2, 3]), a5))

    x1, x2, x3 = (np.round(RNG.uniform(-1, 1, 4), 3) for _ in range(3))
    c34, c234 = coefs(3, 4), coefs(2, 3, 4)
    case(p + "val2d", [0.5, -0.25, c34], f(p + "val2d")(0.5, -0.25, c34))
    case(p + "val2d", [x1, x2, c34], f(p + "val2d")(x1, x2, c34))
    zc = zcoefs(2, 3)
    case(p + "val2d", [x23, x23, zc], f(p + "val2d")(x23, x23, zc))
    case(p + "val2d", [x1, x2, c234], f(p + "val2d")(x1, x2, c234))
    case(p + "val3d", [0.5, -0.25, 0.75, c234], f(p + "val3d")(0.5, -0.25, 0.75, c234))
    case(p + "val3d", [x1, x2, x3, c234], f(p + "val3d")(x1, x2, x3, c234))
    case(p + "valnd", [[x1], a5], f(p + "valnd")([x1], a5))
    case(p + "valnd", [[0.5, -0.25], c34], f(p + "valnd")([0.5, -0.25], c34))
    c2222 = coefs(2, 2, 3, 2)
    case(p + "valnd", [[x1, x2, x3, x1], c2222], f(p + "valnd")([x1, x2, x3, x1], c2222))
    case(p + "grid2d", [x1, x2[:3], c34], f(p + "grid2d")(x1, x2[:3], c34))
    case(p + "grid2d", [0.5, x2, c34], f(p + "grid2d")(0.5, x2, c34))
    case(p + "grid2d", [x23, x2, c34], f(p + "grid2d")(x23, x2, c34))
    case(p + "grid3d", [x1, x2[:3], x3[:2], c234], f(p + "grid3d")(x1, x2[:3], x3[:2], c234))

    for c in ([1, 2, 3, 4], [5], a9, z4):
        for order in (0, 1, 2, 5):
            case(p + "der", [c, order], f(p + "der")(c, order))
    case(p + "der", [a5, 2, -1.5], f(p + "der")(a5, 2, -1.5))
    case(p + "der", [c43, {"m": 2, "scl": 3, "axis": 0}], f(p + "der")(c43, 2, 3, 0))
    case(p + "der", [c43, 1, 1, 1], f(p + "der")(c43, 1, 1, 1))
    case(p + "der", [c322, 1, 1, -3], f(p + "der")(c322, 1, 1, -3))
    for c in ([1, 2, 3], [5], [0], a9, z4):
        for order in (0, 1, 3):
            case(p + "int", [c, order], f(p + "int")(c, order))
    case(p + "int", [a5, 2, [1, -2], 0.5, 3], f(p + "int")(a5, 2, [1, -2], 0.5, 3))
    case(p + "int", [a5, 3, 7], f(p + "int")(a5, 3, 7))
    case(p + "int", [[0], 2, [3, 4]], f(p + "int")([0], 2, [3, 4]))
    case(p + "int", [a5, {"m": 2, "k": [1 + 2j], "lbnd": -1}], f(p + "int")(a5 + 0j, 2, [1 + 2j], -1))
    case(p + "int", [c43, {"axis": 1, "scl": 2}], f(p + "int")(c43, axis=1, scl=2))
    case(p + "int", [c43, {"m": 2, "k": [1, 2]}], f(p + "int")(c43, 2, [1, 2]))
    zero = [[0, 0]]
    case(p + "int", [zero, {"m": 2, "k": [1]}], f(p + "int")(zero, 2, [1]))
    case(p + "int", [[[0, 1]], 1], f(p + "int")([[0, 1]], 1))

    for off, scl in ((3, 2), (3, 0), (-1, -0.5)):
        case(p + "line", [off, scl], f(p + "line")(off, scl))
    trim = [1, 2, 1e-3, 1e-5, 0]
    case(p + "trim", [trim], f(p + "trim")(trim))
    case(p + "trim", [trim, 1e-3], f(p + "trim")(trim, 1e-3))
    case(p + "trim", [trim, 5], f(p + "trim")(trim, 5))
    case(p + "trim", [[1, 1 + 1j, 1e-4 + 1e-4j], 1e-3], f(p + "trim")([1, 1 + 1j, 1e-4 + 1e-4j], 1e-3))

    rts = np.array([1.5, -0.5, 0.25, 2, -1, 0.75, 3])
    for r in ([], [2], rts, [1j, 0.5]):
        case(p + "fromroots", [r], f(p + "fromroots")(r))
    # Conjugate-closed roots give real coefficients in MathTS; NumPy keeps zero imaginary parts.
    case(p + "fromroots", [[1 + 2j, 1 - 2j, 0.5]], f(p + "fromroots")([1 + 2j, 1 - 2j, 0.5]).real)
    for c in ([1, 2], a5, a9, z3, [1, 0, 0, 2]):
        case(p + "companion", [c], f(p + "companion")(c))
    for c in ([1], [0], [1, 2], [-1, 0, 1], a5, a9, f(p + "fromroots")(rts), z4, [0, 0, 0, 0, 0, 1]):
        r = f(p + "roots")(c)
        # `np.sort` on complex roots compares the real parts first, so rounding can reorder a pair.
        r = np.array(sorted((complex(v) for v in r), key=lambda v: (round(v.real, 9), v.imag)))
        case(p + "roots", [c], r, 1e-9)

    for x in (0.5, x5, x23, z):
        for deg in (0, 1, 5):
            case(p + "vander", [x, deg], f(p + "vander")(x, deg))
    case(p + "vander", [x5, 3, {"domain": dom}],
         f(p + "vander")(polyutils.mapdomain(x5, dom, getattr(m, p + "domain")), 3))
    case(p + "vander2d", [x1, x2, [2, 3]], f(p + "vander2d")(x1, x2, [2, 3]))
    case(p + "vander2d", [x23, x23, [1, 0]], f(p + "vander2d")(x23, x23, [1, 0]))
    case(p + "vander2d", [z, z, [1, 2]], f(p + "vander2d")(z, z, [1, 2]))
    case(p + "vander3d", [x1, x2, x3, [1, 2, 3]], f(p + "vander3d")(x1, x2, x3, [1, 2, 3]))

    xs = np.round(np.linspace(-1, 1.5, 15), 6)
    ys = np.round(np.exp(-xs) * np.sin(3 * xs), 6)
    w = np.round(1 + 0.5 * np.cos(np.arange(15)), 6)
    fit = f(p + "fit")
    for deg in (0, 3, 6):
        case(p + "fit", [xs, ys, deg], fit(xs, ys, deg), 1e-9)
    case(p + "fit", [xs, ys, 4, {"w": w}], fit(xs, ys, 4, w=w), 1e-9)
    case(p + "fit", [xs, ys, [0, 3, 1]], fit(xs, ys, [0, 3, 1]), 1e-9)
    y2 = np.stack([ys, xs**2], axis=1)
    case(p + "fit", [xs, y2, 3], fit(xs, y2, 3), 1e-9)
    case(p + "fit", [xs, ys + 1j * xs, 3], fit(xs, ys + 1j * xs, 3), 1e-9)
    mapped = polyutils.mapdomain(xs, [-1, 1.5], getattr(m, p + "domain"))
    case(p + "fit", [xs, ys, 3, {"domain": [-1, 1.5]}], fit(mapped, ys, 3), 1e-9)

    def full(args, got):
        c, (res, rank, sv, rcond) = got
        case(p + "fit", args, {"coefficients": c, "residuals": res, "rank": int(rank),
                               "singularValues": sv, "rcond": rcond}, 1e-9)

    full([xs, ys, 3, {"full": True, "w": w}], fit(xs, ys, 3, full=True, w=w))
    full([xs, y2, 2, {"full": True}], fit(xs, y2, 2, full=True))
    full([xs, ys + 1j * xs, 2, {"full": True}], fit(xs, ys + 1j * xs, 2, full=True))
    full([[1, 1, 2], [1, 2, 3], 3, {"full": True}], fit([1, 1, 2], [1, 2, 3], 3, full=True))
    full([xs, ys, 5, {"full": True, "rcond": 0.4}], fit(xs, ys, 5, full=True, rcond=0.4))

    grid = np.array([[-0.9, -0.5, 0], [0.2, 0.6, 0.95]])
    for x in (0.25, grid):
        case(p + "weight", [x], f(p + "weight")(np.asarray(x, float)))


for prefix, module in FAMILIES.items():
    family_cases(prefix, module)

case("chebweight", [[1, -1, 2]], chebyshev.chebweight(np.array([1.0, -1, 2])))
for n in (1, 2, 3, 8, 21):
    case("chebpts1", [n], chebyshev.chebpts1(n))
for n in (2, 3, 8, 21):
    case("chebpts2", [n], chebyshev.chebpts2(n))
for n in (1, 2, 3, 12, 40):
    x, w = hermite_e.hermegauss(n)
    case("hermegauss", [n], {"nodes": x, "weights": w})
for old, new in (([0, 4], [-1, 1]), ([1, -1], [-1, 1]), ([-2.5, 1], [3, 8])):
    case("mapparms", [old, new], polyutils.mapparms(old, new))
    case("mapdomain", [[-1, 0, 0.5, 3], old, new], polyutils.mapdomain([-1, 0, 0.5, 3], old, new))
case("getdomain", [[3, -5, 4]], polyutils.getdomain([3, -5, 4]))

INTERPOLATE = {
    "exp6": chebyshev.chebinterpolate(np.exp, 6),
    "exp0": chebyshev.chebinterpolate(np.exp, 0),
    "args": chebyshev.chebinterpolate(lambda x, a, b: np.sin(a * x) + b, 9, (3.0, 0.5)),
    "domain": Chebyshev.interpolate(np.exp, 8, domain=[0, 2]).coef,
}

# --- series classes (#1617) -------------------------------------------------------------------
CLASSES = {c.__name__: c for c in (Polynomial, Chebyshev, Legendre, Laguerre, Hermite, HermiteE)}


def state(s):
    return {"coef": s.coef, "domain": s.domain, "window": s.window}


def class_cases(cls):
    c, d = coefs(5), coefs(3)
    dom, win = [-2.0, 3.0], [-1.0, 2.0]
    p, q = cls(c, dom, win), cls(d, dom, win)
    xs = np.array([-2, -0.5, 0, 1.25, 3])
    quo, rem = divmod(p, q)
    fx = np.linspace(2, 7, 12).round(6)
    fy = np.round(np.log(fx) * np.cos(fx), 6)
    w = np.round(1 + 0.3 * np.sin(np.arange(12)), 6)
    weighted, (res, rank, sv, rcond) = cls.fit(fx, fy, 3, w=w, full=True, window=[-1, 0.5])
    rts = [-1.5, 0.5, 2.5]
    lx, ly = p.linspace(6)
    lx2, ly2 = p.linspace(5, [0, 1])
    order = lambda r: np.array(sorted((complex(v) for v in r), key=lambda v: (round(v.real, 9), v.imag)))
    return {
        "c": c, "d": d, "domain": dom, "window": win, "x": xs,
        "defaults": state(cls([1, 2])),
        "eval": p(xs), "add": state(p + q), "sub": state(p - q), "mul": state(p * q),
        "scalar": state(2 * p + 1), "quotient": state(quo), "remainder": state(rem),
        "pow": state(q**3), "neg": state(-p),
        "basis": state(cls.basis(3, dom)), "identity": state(cls.identity(dom, win)),
        "identityEval": cls.identity(dom, win)(xs),
        "convert": {name: state(p.convert(kind=k)) for name, k in CLASSES.items()},
        "convertMapped": {name: state(p.convert(kind=k, domain=[0, 2], window=[-1, 0.5]))
                          for name, k in CLASSES.items()},
        "degree": cls([1, 2, 0]).degree(), "cutdeg": state(p.cutdeg(2)),
        "truncate": state(p.truncate(3)), "truncateLong": state(p.truncate(9)),
        "trim": state(cls([1, 2, 1e-4, 0]).trim(1e-3)), "trimZero": state(cls([1, 2, 0]).trim()),
        "deriv": state(p.deriv()), "deriv2": state(p.deriv(2)),
        "integ": state(p.integ()), "integ2": state(p.integ(2, [1, -2], 0.5)),
        "mapparms": p.mapparms(), "roots": order(p.roots()),
        "linspace": {"x": lx, "y": ly}, "linspaceDomain": {"x": lx2, "y": ly2},
        "fromroots": state(cls.fromroots(rts)), "fromrootsDomain": state(cls.fromroots(rts, dom, win)),
        "fromrootsData": state(cls.fromroots(rts, None)),
        "fitX": fx, "fitY": fy, "fitW": w,
        "fit": state(cls.fit(fx, fy, 4)), "fitDefault": state(cls.fit(fx, fy, 2, domain=[])),
        "fitDegrees": state(cls.fit(fx, fy, [0, 2], domain=[1, 8])),
        "fitFull": {"series": state(weighted), "residuals": res, "rank": int(rank),
                    "singularValues": sv, "rcond": rcond},
        "fitPoint": state(cls.fit([2.0], [5.0], 0)),
    }


OUT = {
    "versions": {"numpy": np.__version__, "python": platform.python_version()},
    "cases": CASES,
    "interpolate": enc(INTERPOLATE),
    "classes": {name: enc(class_cases(k)) for name, k in CLASSES.items()},
}

path = Path(__file__).with_name("orthogonal-series-ref.json")
path.write_text(json.dumps(OUT, allow_nan=False, separators=(",", ":")) + "\n")
print(f"{path.name}: numpy {np.__version__}, {len(CASES)} function cases")
