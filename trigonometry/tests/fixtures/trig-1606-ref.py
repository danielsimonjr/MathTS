#!/usr/bin/env python3
"""
Generate pinned reference oracle fixtures for MathTS issue #1606 (TRIG-1).

Run: python3 trigonometry/tests/fixtures/trig-1606-ref.py

Records exact library versions (numpy, scipy, sympy, mpmath) and writes
trigonometry/tests/fixtures/trig-1606-ref.json for deterministic tests
without invoking Python at test time.
"""

import json
import math
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import sympy

mp.mp.dps = 50


def f64(val) -> float:
    return float(val)


def c64(val) -> dict:
    return {"re": float(mp.re(val)), "im": float(mp.im(val))}


def main() -> None:
    deg_angles = [
        -725.5,
        -359.9999,
        -225.0,
        -150.0,
        -135.0,
        -120.0,
        -60.0,
        -45.0,
        -30.0,
        -17.25,
        -0.0001,
        0.0001,
        12.345,
        23.5,
        30.0,
        45.0,
        60.0,
        72.8,
        89.9999,
        90.0001,
        120.0,
        135.0,
        150.0,
        179.9999,
        210.0,
        225.0,
        240.0,
        300.0,
        315.0,
        330.0,
        359.9999,
        750.0,
        1000000.25,
    ]

    forward_deg = []
    for x in deg_angles:
        rad = mp.mpf(x) * mp.pi / 180
        s = mp.sin(rad)
        c = mp.cos(rad)
        t = mp.tan(rad)
        forward_deg.append(
            {
                "x": x,
                "sind": f64(s),
                "cosd": f64(c),
                "tand": f64(t),
                "cotd": f64(1 / t),
                "secd": f64(1 / c),
                "cscd": f64(1 / s),
            }
        )

    unit_vals = [-1.0, -0.95, -0.5, -0.25, 0.0, 0.25, 0.5, 0.7071067811865476, 0.8660254037844386, 0.99, 1.0]
    inv_unit_deg = [
        {
            "x": x,
            "asind": f64(mp.asin(mp.mpf(x)) * 180 / mp.pi),
            "acosd": f64(mp.acos(mp.mpf(x)) * 180 / mp.pi),
        }
        for x in unit_vals
    ]

    tan_vals = [-100.0, -2.5, -1.0, -0.5, -0.001, 0.0, 0.001, 0.5, 1.0, 1.7320508075688772, 2.5, 100.0]
    inv_tan_deg = [
        {
            "x": x,
            "atand": f64(mp.atan(mp.mpf(x)) * 180 / mp.pi),
            "acotd": 90.0 if x == 0.0 else f64(mp.atan(1 / mp.mpf(x)) * 180 / mp.pi),
        }
        for x in tan_vals
    ]

    ge1_vals = [-100.0, -2.5, -2.0, -1.25, -1.0, 1.0, 1.25, 2.0, 2.5, 100.0]
    inv_ge1_deg = [
        {
            "x": x,
            "asecd": f64(mp.acos(1 / mp.mpf(x)) * 180 / mp.pi),
            "acscd": f64(mp.asin(1 / mp.mpf(x)) * 180 / mp.pi),
        }
        for x in ge1_vals
    ]

    # Complex promotion cases for asind / acosd (|x| > 1) and asecd / acscd (|x| < 1)
    # Match C99 / mathjs branch-cut sign (-0j for x > 1 on asin/acos).
    inv_deg_complex = {
        "asind_2": c64(mp.asin(mp.mpc(2, "-0.0")) * 180 / mp.pi),
        "asind_neg2": c64(mp.asin(mp.mpc(-2, 0)) * 180 / mp.pi),
        "acosd_2": c64(mp.acos(mp.mpc(2, "-0.0")) * 180 / mp.pi),
        "acosd_neg2": c64(mp.acos(mp.mpc(-2, 0)) * 180 / mp.pi),
        "asecd_half": c64(mp.acos(mp.mpc(2, "-0.0")) * 180 / mp.pi),
        "acscd_half": c64(mp.asin(mp.mpc(2, "-0.0")) * 180 / mp.pi),
        "asind_complex": c64(mp.asin(mp.mpc("0.5", "1.2")) * 180 / mp.pi),
        "atand_complex": c64(mp.atan(mp.mpc("1.5", "-0.5")) * 180 / mp.pi),
    }

    atan2d_pairs = [
        (0.0, 1.0),
        (1.0, 1.0),
        (1.0, 0.0),
        (1.0, -1.0),
        (0.0, -1.0),
        (-1.0, -1.0),
        (-1.0, 0.0),
        (-1.0, 1.0),
        (3.0, 4.0),
        (-3.0, 4.0),
        (3.0, -4.0),
        (-3.0, -4.0),
        (1.0, math.sqrt(3.0)),
        (math.sqrt(3.0), 1.0),
    ]
    atan2d_cases = [
        {"y": y, "x": x, "val": f64(mp.atan2(mp.mpf(y), mp.mpf(x)) * 180 / mp.pi)}
        for y, x in atan2d_pairs
    ]

    pi_inputs = [
        -1000.25,
        -2.5,
        -2.0,
        -1.5,
        -1.0,
        -0.75,
        -0.5,
        -0.25,
        -0.1,
        0.0,
        0.1,
        0.25,
        0.5,
        0.75,
        1.0,
        1.25,
        1.5,
        2.0,
        2.5,
        10.125,
        100000.75,
    ]
    sinpi_cospi = [
        {
            "x": x,
            "sinpi": f64(mp.sinpi(mp.mpf(x))),
            "cospi": f64(mp.cospi(mp.mpf(x))),
        }
        for x in pi_inputs
    ]

    sinpi_cospi_complex = [
        {
            "re": re,
            "im": im,
            "sinpi": c64(mp.sin(mp.pi * mp.mpc(re, im))),
            "cospi": c64(mp.cos(mp.pi * mp.mpc(re, im))),
        }
        for re, im in [(0.5, 1.0), (1.0, 0.0), (1.25, -0.5), (-0.5, 2.0)]
    ]

    # Coordinate conversions (MATLAB conventions)
    c2p_inputs = [
        (0.0, 0.0),
        (1.0, 0.0),
        (0.0, 1.0),
        (-1.0, 0.0),
        (0.0, -1.0),
        (3.0, 4.0),
        (-3.0, 4.0),
        (-3.0, -4.0),
        (3.0, -4.0),
        (1.5, -2.5),
    ]
    cart2pol_cases = []
    for x, y in c2p_inputs:
        mx, my = mp.mpf(x), mp.mpf(y)
        theta = f64(mp.atan2(my, mx))
        rho = f64(mp.hypot(mx, my))
        cart2pol_cases.append({"x": x, "y": y, "theta": theta, "rho": rho})

    p2c_inputs = [
        (0.0, 0.0),
        (0.0, 5.0),
        (math.pi / 2, 2.0),
        (math.pi, 3.0),
        (-math.pi / 4, 4.0),
        (1.234, 5.678),
    ]
    pol2cart_cases = []
    for theta, rho in p2c_inputs:
        mt, mr = mp.mpf(theta), mp.mpf(rho)
        pol2cart_cases.append(
            {"theta": theta, "rho": rho, "x": f64(mr * mp.cos(mt)), "y": f64(mr * mp.sin(mt))}
        )

    c2s_inputs = [
        (0.0, 0.0, 0.0),
        (1.0, 0.0, 0.0),
        (0.0, 1.0, 0.0),
        (0.0, 0.0, 1.0),
        (0.0, 0.0, -2.0),
        (1.0, 1.0, 1.0),
        (3.0, 4.0, 12.0),
        (-2.0, 3.0, -6.0),
        (0.5, -1.25, 2.75),
    ]
    cart2sph_cases = []
    for x, y, z in c2s_inputs:
        mx, my, mz = mp.mpf(x), mp.mpf(y), mp.mpf(z)
        hxy = mp.hypot(mx, my)
        cart2sph_cases.append(
            {
                "x": x,
                "y": y,
                "z": z,
                "azimuth": f64(mp.atan2(my, mx)),
                "elevation": f64(mp.atan2(mz, hxy)),
                "r": f64(mp.hypot(hxy, mz)),
            }
        )

    s2c_inputs = [
        (0.0, 0.0, 0.0),
        (0.0, 0.0, 3.0),
        (math.pi / 2, 0.0, 2.0),
        (0.0, math.pi / 2, 5.0),
        (0.0, -math.pi / 2, 4.0),
        (0.7, 0.4, 2.5),
        (-2.1, -0.8, 10.0),
    ]
    sph2cart_cases = []
    for az, el, r in s2c_inputs:
        maz, mel, mr = mp.mpf(az), mp.mpf(el), mp.mpf(r)
        rcos = mr * mp.cos(mel)
        sph2cart_cases.append(
            {
                "azimuth": az,
                "elevation": el,
                "r": r,
                "x": f64(rcos * mp.cos(maz)),
                "y": f64(rcos * mp.sin(maz)),
                "z": f64(mr * mp.sin(mel)),
            }
        )

    # Special trig variants (Mathematica / Mathcad conventions)
    gd_inputs = [-100.0, -40.0, -20.0, -5.0, -1.0, -0.5, -1e-10, 0.0, 1e-10, 0.5, 1.0, 5.0, 20.0, 40.0, 100.0]
    gudermannian_cases = [
        {"x": x, "val": f64(2 * mp.atan(mp.tanh(mp.mpf(x) / 2)))}
        for x in gd_inputs
    ]

    igd_inputs = [-1.5707963267, -1.57, -1.5, -1.0, -0.5, -1e-10, 0.0, 1e-10, 0.5, 1.0, 1.5, 1.57, 1.5707963267]
    inv_gudermannian_cases = [
        {"x": x, "val": f64(mp.asinh(mp.tan(mp.mpf(x))))}
        for x in igd_inputs
    ]

    hav_inputs = [-math.pi, -2.0, -1.0, -1e-8, 0.0, 1e-8, 0.5, 1.0, math.pi / 2, 2.0, math.pi, 5.0]
    haversine_cases = [
        {"z": z, "val": f64(mp.sin(mp.mpf(z) / 2) ** 2)}
        for z in hav_inputs
    ]

    ihav_inputs = [0.0, 1e-12, 1e-6, 0.1, 0.25, 0.5, 0.75, 0.999999, 1.0 - 1e-12, 1.0]
    inv_haversine_cases = [
        {"y": y, "val": f64(2 * mp.asin(mp.sqrt(mp.mpf(y))))}
        for y in ihav_inputs
    ]

    sinc_inputs = [-10.0, -math.pi, -1.5, -1e-8, 0.0, 1e-8, 0.5, 1.0, math.pi / 2, math.pi, 10.0]
    sinc_unnorm_cases = [
        {"x": x, "val": 1.0 if x == 0.0 else f64(mp.sin(mp.mpf(x)) / mp.mpf(x))}
        for x in sinc_inputs
    ]

    # Row 4 regression pin: ArcCsch on Complex
    acsch_complex_cases = [
        {"re": re, "im": im, "val": c64(mp.asinh(1 / mp.mpc(re, im)))}
        for re, im in [(1.0, 1.0), (2.0, -1.5), (-3.0, 0.5), (0.0, 2.0), (0.5, 0.25)]
    ]

    # NumPy 2.5.5 unwrap with options (period, discont, axis)
    phase_deg = (np.mod(np.linspace(0, 720, 19), 360) - 180).tolist()
    mat_2d = [
        [0.0, 4.0, 8.0, 1.0],
        [1.0, 5.0, 9.0, 2.0],
        [5.0, 1.0, 5.0, 9.0],
    ]
    mat_2d_deg = [
        [10.0, 170.0, -170.0, -10.0],
        [170.0, -170.0, -10.0, 10.0],
    ]
    unwrap_cases = {
        "period_360": {
            "input": phase_deg,
            "options": {"period": 360.0},
            "expected": np.unwrap(phase_deg, period=360.0).tolist(),
        },
        "period_4": {
            "input": [0.0, 1.0, 2.0, -1.0, 0.0],
            "options": {"period": 4.0},
            "expected": np.unwrap([0.0, 1.0, 2.0, -1.0, 0.0], period=4.0).tolist(),
        },
        "discont_4": {
            "input": [0.0, 3.5, 8.0, 1.0],
            "options": {"discont": 4.0},
            "expected": np.unwrap([0.0, 3.5, 8.0, 1.0], discont=4.0).tolist(),
        },
        "discont_below_half": {
            "input": [0.0, 1.0, 2.0, 5.5],
            "options": {"discont": 0.5},
            "expected": np.unwrap([0.0, 1.0, 2.0, 5.5], discont=0.5).tolist(),
        },
        "2d_axis_1": {
            "input": mat_2d,
            "options": {"axis": 1},
            "expected": np.unwrap(mat_2d, axis=1).tolist(),
        },
        "2d_axis_neg1": {
            "input": mat_2d,
            "options": {"axis": -1},
            "expected": np.unwrap(mat_2d, axis=-1).tolist(),
        },
        "2d_axis_0": {
            "input": mat_2d,
            "options": {"axis": 0},
            "expected": np.unwrap(mat_2d, axis=0).tolist(),
        },
        "2d_axis_neg2": {
            "input": mat_2d,
            "options": {"axis": -2},
            "expected": np.unwrap(mat_2d, axis=-2).tolist(),
        },
        "2d_deg_axis_1_period_360": {
            "input": mat_2d_deg,
            "options": {"axis": 1, "period": 360.0},
            "expected": np.unwrap(mat_2d_deg, axis=1, period=360.0).tolist(),
        },
        "2d_deg_axis_0_period_360_discont_200": {
            "input": mat_2d_deg,
            "options": {"axis": 0, "period": 360.0, "discont": 200.0},
            "expected": np.unwrap(mat_2d_deg, axis=0, period=360.0, discont=200.0).tolist(),
        },
    }

    # toRadians / toDegrees arrays
    deg_vec = [-180.0, -90.0, 0.0, 30.0, 45.0, 90.0, 180.0, 360.0]
    rad_vec = [-math.pi, -math.pi / 2, 0.0, math.pi / 6, math.pi / 4, math.pi / 2, math.pi, 2 * math.pi]

    payload = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
            "mpmath": mp.__version__,
            "mpmath_dps": 50,
        },
        "forward_deg": forward_deg,
        "inv_unit_deg": inv_unit_deg,
        "inv_tan_deg": inv_tan_deg,
        "inv_ge1_deg": inv_ge1_deg,
        "inv_deg_complex": inv_deg_complex,
        "atan2d": atan2d_cases,
        "sinpi_cospi": sinpi_cospi,
        "sinpi_cospi_complex": sinpi_cospi_complex,
        "toRadians_vec": {"input": deg_vec, "expected": np.deg2rad(deg_vec).tolist()},
        "toDegrees_vec": {"input": rad_vec, "expected": np.rad2deg(rad_vec).tolist()},
        "cart2pol": cart2pol_cases,
        "pol2cart": pol2cart_cases,
        "cart2sph": cart2sph_cases,
        "sph2cart": sph2cart_cases,
        "gudermannian": gudermannian_cases,
        "inverseGudermannian": inv_gudermannian_cases,
        "haversineFn": haversine_cases,
        "inverseHaversine": inv_haversine_cases,
        "sincUnnormalized": sinc_unnorm_cases,
        "acsch_complex": acsch_complex_cases,
        "unwrap": unwrap_cases,
    }

    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({len(json.dumps(payload))} bytes)")


if __name__ == "__main__":
    main()
