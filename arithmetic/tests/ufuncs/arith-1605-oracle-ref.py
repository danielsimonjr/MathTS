#!/usr/bin/env python3
"""
Generate pinned differential oracle fixtures for issue #1605 (ARITH-1).

Engines used:
  - NumPy (ufuncs, rounding, float bits, bitwise/packbits, angle, sinc, real_if_close)
  - SciPy (special.i0, signal/math cross-checks)
  - SymPy (exact geometry, Euler/RPY matrices, triangle centers, rational/integer divisions)
  - mpmath (high-precision constants: Euler-Mascheroni, Glaisher, Khinchin, GoldenAngle, Degree, Champernowne, Cantor)

Run from repo root:
  python3 arithmetic/tests/ufuncs/arith-1605-oracle-ref.py
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import mpmath as mp
import numpy as np
import scipy
import scipy.special as scsp
import sympy as sp

mp.mp.dps = 50


def encode_float(v: float) -> Any:
    """JSON-safe IEEE-754 float encoding that preserves NaN, ±Inf, and -0.0."""
    f = float(v)
    if math.isnan(f):
        return {"special": "NaN", "neg": bool(np.signbit(f))}
    if math.isinf(f):
        return {"special": "-Inf" if f < 0 else "Inf"}
    if f == 0.0 and bool(np.signbit(f)):
        return {"special": "-0"}
    return f


def rot_axis(axis: int, theta: float) -> sp.Matrix:
    c = sp.cos(theta)
    s = sp.sin(theta)
    if axis == 1:
        return sp.Matrix([[1, 0, 0], [0, c, -s], [0, s, c]])
    if axis == 2:
        return sp.Matrix([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    if axis == 3:
        return sp.Matrix([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    raise ValueError(axis)


def champernowne_mp(base: int) -> float:
    total = mp.mpf(0)
    weight = mp.mpf(1)
    inv_b = mp.mpf(1) / base
    n = 1
    while weight > mp.mpf("1e-35"):
        digits = []
        tmp = n
        while tmp > 0:
            digits.append(tmp % base)
            tmp //= base
        for d in reversed(digits):
            weight *= inv_b
            total += d * weight
        n += 1
    return float(total)


def cantor_mp(x: float) -> float:
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    v = mp.mpf(x)
    res = mp.mpf(0)
    bit = mp.mpf("0.5")
    for _ in range(80):
        t = v * 3
        if t < 1:
            v = t
        elif t < 2:
            res += bit
            break
        else:
            res += bit
            v = t - 2
        bit *= mp.mpf("0.5")
    return float(res)


def main() -> None:
    fixture: dict[str, Any] = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mp.__version__,
        },
        "constants": {
            "eulerGamma": float(np.euler_gamma),
            "eulerGammaMp": float(mp.euler),
            "glaisher": float(mp.glaisher),
            "khinchin": float(mp.khinchin),
            "goldenAngle": float((3 - mp.sqrt(5)) * mp.pi),
            "degreeRad": float(mp.pi / 180),
            "champernowne": {str(b): champernowne_mp(b) for b in [2, 3, 8, 10, 16]},
        },
    }

    # --- float-bits ---
    copysign_cases = [
        (1.0, -1.0),
        (-3.5, 2.0),
        (1.0, -0.0),
        (1.0, 0.0),
        (0.0, -1.0),
        (-0.0, 1.0),
        (math.inf, -2.0),
        (-math.inf, 2.0),
        (1.0, math.nan),
        (math.nan, -1.0),
    ]
    fixture["copysign"] = [
        {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.copysign(a, b))}
        for a, b in copysign_cases
    ]

    signbit_cases = [0.0, -0.0, 1.0, -1.0, 5e-324, -5e-324, math.inf, -math.inf, math.nan]
    fixture["signbit"] = [
        {"x": encode_float(x), "out": bool(np.signbit(x))} for x in signbit_cases
    ]

    ldexp_cases = [
        (0.5, 4),
        (-0.75, 10),
        (1.0, -1074),
        (5e-324, 2097),
        (1.7976931348623157e308, -2097),
        (0.0, 5000),
        (-0.0, 5000),
        (math.inf, -5000),
        (-math.inf, 5000),
        (1.0, 2000),
        (1.0, -2000),
        (math.nan, 3),
    ]
    fixture["ldexp"] = [
        {"x": encode_float(x), "e": e, "out": encode_float(np.ldexp(x, e))}
        for x, e in ldexp_cases
    ]

    frexp_cases = [
        0.0,
        -0.0,
        1.0,
        -1.0,
        0.5,
        8.0,
        -12.5,
        5e-324,
        2.2250738585072014e-308,
        1.7976931348623157e308,
        math.inf,
        -math.inf,
        math.nan,
    ]
    fixture["frexp"] = [
        {
            "x": encode_float(x),
            "m": encode_float(np.frexp(x)[0]),
            "e": int(np.frexp(x)[1]),
        }
        for x in frexp_cases
    ]

    modf_cases = [0.0, -0.0, 2.5, -2.5, 3.0, -3.0, 0.125, -0.125, math.inf, -math.inf, math.nan]
    fixture["modf"] = [
        {
            "x": encode_float(x),
            "frac": encode_float(np.modf(x)[0]),
            "int": encode_float(np.modf(x)[1]),
        }
        for x in modf_cases
    ]

    nextafter_cases = [
        (1.0, 2.0),
        (1.0, 0.0),
        (0.0, 1.0),
        (0.0, -1.0),
        (-0.0, 0.0),
        (0.0, -0.0),
        (5e-324, 0.0),
        (-5e-324, 0.0),
        (1.7976931348623157e308, math.inf),
        (math.inf, 0.0),
        (-math.inf, 0.0),
        (1.0, 1.0),
        (math.nan, 1.0),
        (1.0, math.nan),
    ]
    fixture["nextafter"] = [
        {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.nextafter(a, b))}
        for a, b in nextafter_cases
    ]

    spacing_cases = [
        0.0,
        -0.0,
        1.0,
        -1.0,
        2.0,
        -2.0,
        1024.0,
        5e-324,
        -5e-324,
        1.7976931348623157e308,
        -1.7976931348623157e308,
        math.inf,
        -math.inf,
        math.nan,
    ]
    fixture["spacing"] = [
        {"x": encode_float(x), "out": encode_float(np.spacing(x))} for x in spacing_cases
    ]

    # --- division & rounding ---
    with np.errstate(divide="ignore", invalid="ignore"):
        div_pairs = [
            (7.0, 2.0),
            (-7.0, 2.0),
            (7.0, -2.0),
            (-7.0, -2.0),
            (5.5, 2.0),
            (-5.5, 2.0),
            (7.0, 0.0),
            (-7.0, 0.0),
            (0.0, 0.0),
            (7.0, math.inf),
            (-7.0, math.inf),
            (7.0, -math.inf),
            (-7.0, -math.inf),
            (math.inf, 2.0),
            (math.nan, 2.0),
        ]
        fixture["floorDivide"] = [
            {
                "a": encode_float(a),
                "b": encode_float(b),
                "out": encode_float(np.floor_divide(a, b)),
            }
            for a, b in div_pairs
        ]
        fixture["divmod"] = [
            {
                "a": encode_float(a),
                "b": encode_float(b),
                "q": encode_float(np.divmod(a, b)[0]),
                "r": encode_float(np.divmod(a, b)[1]),
            }
            for a, b in div_pairs
        ]
        fixture["fmod"] = [
            {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.fmod(a, b))}
            for a, b in div_pairs
        ]

    rint_cases = [
        -3.5,
        -2.5,
        -1.5,
        -0.5,
        -0.4,
        -0.0,
        0.0,
        0.4,
        0.5,
        1.5,
        2.5,
        3.5,
        4.5,
        math.inf,
        -math.inf,
        math.nan,
    ]
    fixture["rint"] = [
        {"x": encode_float(x), "out": encode_float(np.rint(x))} for x in rint_cases
    ]

    around_cases = [
        (1.25, 1),
        (1.35, 1),
        (2.55, 1),
        (-1.25, 1),
        (-1.35, 1),
        (125.0, -1),
        (135.0, -1),
        (1250.0, -2),
        (1350.0, -2),
        (3.14159265, 4),
        (0.0, 2),
        (-0.0, 2),
        (math.inf, 2),
        (math.nan, 2),
    ]
    fixture["around"] = [
        {"x": encode_float(x), "d": d, "out": encode_float(np.around(x, d))}
        for x, d in around_cases
    ]

    # --- exp/log/power/bessel/sinc/angle ---
    exp2_cases = [-1074.0, -10.0, -1.0, 0.0, 0.5, 1.0, 3.5, 10.0, 1023.0, math.inf, -math.inf, math.nan]
    fixture["exp2"] = [
        {"x": encode_float(x), "out": encode_float(np.exp2(x))} for x in exp2_cases
    ]

    lae_pairs = [
        (0.0, 0.0),
        (1.0, 2.0),
        (-1000.0, -1000.0),
        (1000.0, 1000.0),
        (-1000.0, 5.0),
        (-math.inf, -math.inf),
        (math.inf, -math.inf),
        (math.inf, math.inf),
        (math.nan, 1.0),
    ]
    fixture["logaddexp"] = [
        {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.logaddexp(a, b))}
        for a, b in lae_pairs
    ]
    fixture["logaddexp2"] = [
        {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.logaddexp2(a, b))}
        for a, b in lae_pairs
    ]

    with np.errstate(divide="ignore", invalid="ignore"):
        recip_cases = [1.0, 2.0, -4.0, 0.25, 0.0, -0.0, math.inf, -math.inf, math.nan]
        fixture["reciprocal"] = [
            {"x": encode_float(x), "out": encode_float(np.reciprocal(x))} for x in recip_cases
        ]

    fp_pairs = [
        (2.0, 3.0),
        (-2.0, 3.0),
        (-2.0, 0.5),
        (4.0, -0.5),
        (0.0, 0.0),
        (2.0, math.nan),
        (math.nan, 2.0),
    ]
    with np.errstate(invalid="ignore"):
        fixture["floatPower"] = [
            {
                "a": encode_float(a),
                "b": encode_float(b),
                "out": encode_float(np.float_power(a, b)),
            }
            for a, b in fp_pairs
        ]

    hypot_pairs = [
        (3.0, 4.0),
        (5.0, -12.0),
        (1e200, 1e200),
        (1e-200, 1e-200),
        (0.0, 0.0),
        (math.inf, math.nan),
        (math.nan, 1.0),
    ]
    fixture["hypotElementwise"] = [
        {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.hypot(a, b))}
        for a, b in hypot_pairs
    ]

    i0_cases = [0.0, 0.5, 1.0, -2.5, 5.0, 10.0, 20.0, -15.0, math.nan]
    fixture["i0"] = [
        {
            "x": encode_float(x),
            "np": encode_float(np.i0(x)),
            "scipy": encode_float(scsp.i0(x)),
        }
        for x in i0_cases
    ]

    sinc_cases = [-2.5, -1.5, -1.0, -0.5, 0.0, 0.25, 0.5, 1.0, 2.5, math.nan]
    fixture["sinc"] = [
        {"x": encode_float(x), "out": encode_float(np.sinc(x))} for x in sinc_cases
    ]

    angle_complex = [
        (1.0, 0.0),
        (-1.0, 0.0),
        (0.0, 1.0),
        (0.0, -1.0),
        (1.0, 1.0),
        (-1.0, -1.0),
        (0.0, 0.0),
    ]
    fixture["angle"] = [
        {
            "re": re,
            "im": im,
            "rad": float(np.angle(complex(re, im), deg=False)),
            "deg": float(np.angle(complex(re, im), deg=True)),
        }
        for re, im in angle_complex
    ]

    # --- bitwise / packbits / heaviside / cantor ---
    bc_cases = [0, 1, 2, 7, 15, 255, 1023, -1, -7, -128, -255, 65535]
    fixture["bitwiseCount"] = [
        {"x": x, "out": int(np.bitwise_count(np.int64(x)))} for x in bc_cases
    ]

    bits_1d = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0]
    bits_2d = [[1, 0, 1], [0, 1, 0]]
    fixture["packbits"] = {
        "big1d": np.packbits(np.array(bits_1d, dtype=np.uint8), bitorder="big").tolist(),
        "little1d": np.packbits(np.array(bits_1d, dtype=np.uint8), bitorder="little").tolist(),
        "axis0": np.packbits(np.array(bits_2d, dtype=np.uint8), axis=0, bitorder="big").tolist(),
        "axis1": np.packbits(np.array(bits_2d, dtype=np.uint8), axis=1, bitorder="big").tolist(),
        "axis1Little": np.packbits(
            np.array(bits_2d, dtype=np.uint8), axis=1, bitorder="little"
        ).tolist(),
    }

    u_bytes = np.array([0b10110010, 0b01010101], dtype=np.uint8)
    u_2d = np.array([[2], [7], [23]], dtype=np.uint8)
    fixture["unpackbits"] = {
        "big": np.unpackbits(u_bytes, bitorder="big").tolist(),
        "little": np.unpackbits(u_bytes, bitorder="little").tolist(),
        "count5": np.unpackbits(u_bytes, count=5, bitorder="big").tolist(),
        "count20": np.unpackbits(u_bytes, count=20, bitorder="big").tolist(),
        "countNeg3": np.unpackbits(u_bytes, count=-3, bitorder="big").tolist(),
        "axis1": np.unpackbits(u_2d, axis=1, bitorder="big").tolist(),
        "axis0Count10": np.unpackbits(u_2d, axis=0, count=10, bitorder="little").tolist(),
    }

    heaviside_cases = [
        (-2.0, 0.5),
        (0.0, 0.5),
        (0.0, 1.0),
        (2.0, 0.5),
        (1.0, math.nan),
        (-1.0, math.nan),
        (0.0, math.nan),
        (math.nan, 0.5),
        (-math.inf, 0.5),
        (math.inf, 0.5),
    ]
    fixture["heaviside"] = [
        {"a": encode_float(a), "b": encode_float(b), "out": encode_float(np.heaviside(a, b))}
        for a, b in heaviside_cases
    ]

    cantor_cases = [
        (-0.5, mp.mpf("-0.5")),
        (0.0, mp.mpf(0)),
        (1 / 9, mp.mpf(1) / 9),
        (1 / 6, mp.mpf(1) / 6),
        (1 / 3, mp.mpf(1) / 3),
        (0.5, mp.mpf("0.5")),
        (2 / 3, mp.mpf(2) / 3),
        (5 / 6, mp.mpf(5) / 6),
        (8 / 9, mp.mpf(8) / 9),
        (1.0, mp.mpf(1)),
        (1.5, mp.mpf("1.5")),
    ]
    fixture["cantorStaircase"] = [
        {"x": x_f, "out": cantor_mp(x_mp)} for x_f, x_mp in cantor_cases
    ]

    # --- SymPy geometry / rotation / triangle oracles ---
    a_val, b_val, g_val = 0.3, 0.7, -1.1
    e_zyz = rot_axis(3, a_val) * rot_axis(2, b_val) * rot_axis(3, g_val)
    e_zyx = rot_axis(3, a_val) * rot_axis(2, b_val) * rot_axis(1, g_val)
    rpy_default = rot_axis(3, g_val) * rot_axis(2, b_val) * rot_axis(1, a_val)
    fixture["rotations"] = {
        "angles": [a_val, b_val, g_val],
        "eulerZYZ": [[float(e_zyz[i, j].evalf()) for j in range(3)] for i in range(3)],
        "eulerZYX": [[float(e_zyx[i, j].evalf()) for j in range(3)] for i in range(3)],
        "rpy123": [[float(rpy_default[i, j].evalf()) for j in range(3)] for i in range(3)],
    }

    # Scalene 2-D triangle A=(0,0), B=(4,0), C=(1,3)
    t = sp.Triangle(sp.Point(0, 0), sp.Point(4, 0), sp.Point(1, 3))
    fixture["triangle"] = {
        "vertices": [[0, 0], [4, 0], [1, 3]],
        "centroid": [float(c.evalf()) for c in t.centroid.coordinates],
        "circumcenter": [float(c.evalf()) for c in t.circumcenter.coordinates],
        "circumradius": float(t.circumradius.evalf()),
        "incenter": [float(c.evalf()) for c in t.incenter.coordinates],
        "inradius": float(t.inradius.evalf()),
        "orthocenter": [float(c.evalf()) for c in t.orthocenter.coordinates],
        "ninePointCenter": [
            float(((t.circumcenter.x + t.orthocenter.x) / 2).evalf()),
            float(((t.circumcenter.y + t.orthocenter.y) / 2).evalf()),
        ],
        "ninePointRadius": float((t.circumradius / 2).evalf()),
    }

    # Regular tetrahedron dihedral & vertex solid angle
    fixture["polyhedra"] = {
        "tetraDihedral": float(mp.acos(mp.mpf(1) / 3)),
        "tetraVertexSolid": float(3 * mp.acos(mp.mpf(1) / 3) - mp.pi),
        "cubeDihedral": float(mp.pi / 2),
        "cubeVertexSolid": float(mp.pi / 2),
    }

    out_path = Path(__file__).with_name("arith-1605-oracle-ref.json")
    out_path.write_text(json.dumps(fixture, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
