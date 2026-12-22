#!/usr/bin/env python3
"""
Generate pinned differential reference oracle fixtures for Issue #1633 (FN-NUM-1:
Quadrature and numeric differentiation) against NumPy, SciPy, SymPy, and mpmath.

Run from repo root:
    python3 functions/tests/numeric/quadrature-1633/generate-ref-fixtures.py
"""
import json
import math
from pathlib import Path

import mpmath
import numpy as np
import scipy
import scipy.differentiate as sd
import scipy.integrate as si
import sympy


def del2_matlab_ref(arr, *spacings):
    """Exact MATLAB del2 reference formula (interior 2nd diff + linear boundary extrapolation)."""
    u = np.asarray(arr, dtype=float)
    ndim = u.ndim
    if len(spacings) == 0:
        axis_spacings = [1.0] * ndim
    elif len(spacings) == 1:
        axis_spacings = [spacings[0]] * ndim if np.ndim(spacings[0]) == 0 else [spacings[0]]
    else:
        axis_spacings = list(spacings)
        if ndim >= 2:
            axis_spacings[0], axis_spacings[1] = axis_spacings[1], axis_spacings[0]

    acc = np.zeros_like(u, dtype=float)
    for axis in range(ndim):
        n = u.shape[axis]
        if n <= 2:
            continue
        sp = axis_spacings[axis]
        coords = np.arange(n, dtype=float) * float(sp) if np.ndim(sp) == 0 else np.asarray(sp, dtype=float)
        u_sw = np.moveaxis(u, axis, -1)
        d2 = np.zeros_like(u_sw)
        for i in range(1, n - 1):
            hd = coords[i] - coords[i - 1]
            hs = coords[i + 1] - coords[i]
            d2[..., i] = (2.0 / (hd + hs)) * (
                (u_sw[..., i + 1] - u_sw[..., i]) / hs - (u_sw[..., i] - u_sw[..., i - 1]) / hd
            )
        if n == 3:
            d2[..., 0] = d2[..., 1]
            d2[..., 2] = d2[..., 1]
        else:
            d2[..., 0] = d2[..., 1] - ((coords[1] - coords[0]) / (coords[2] - coords[1])) * (
                d2[..., 2] - d2[..., 1]
            )
            d2[..., n - 1] = d2[..., n - 2] + (
                (coords[n - 1] - coords[n - 2]) / (coords[n - 2] - coords[n - 3])
            ) * (d2[..., n - 2] - d2[..., n - 3])
        acc += np.moveaxis(d2, -1, axis)
    return (acc / (2.0 * max(2, ndim))).tolist()


def main():
    fixture = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
            "mpmath": mpmath.__version__,
        },
        "differences": {
            "d1_prepend_append": np.diff([1, 2, 4, 7], n=1, prepend=0, append=10).tolist(),
            "d2_prepend_append": np.diff([1, 4, 9, 16], n=2, prepend=0, append=25).tolist(),
            "d0_with_prepend": list(np.diff([1, 2, 3], n=0, prepend=0)),
            "d2_2d_axis0": np.diff([[1, 2, 3], [4, 6, 9], [9, 13, 18]], n=2, axis=0).tolist(),
            "d1_2d_axis1_prepend": np.diff(
                [[1, 3, 6], [2, 5, 9]], n=1, axis=1, prepend=0
            ).tolist(),
            "d1_3d_axis1": np.diff(
                [[[1, 2], [4, 6], [9, 12]], [[2, 3], [5, 7], [10, 13]]], n=1, axis=1
            ).tolist(),
        },
        "ediff1d": {
            "basic_1d": np.ediff1d([1, 2, 4, 7, 0]).tolist(),
            "nd_begin_end": np.ediff1d([[1, 2], [4, 7]], to_end=[99, 100], to_begin=-9).tolist(),
            "empty_with_pads": np.ediff1d([], to_end=2, to_begin=1).tolist(),
            "single_with_pads": np.ediff1d([5], to_end=[8], to_begin=[1, 2]).tolist(),
        },
        "gradient": {
            "g1d_uneven_eo1": np.gradient([0, 1, 9, 25], [0, 1, 3, 5], edge_order=1).tolist(),
            "g1d_uneven_eo2": np.gradient([0, 1, 9, 25], [0, 1, 3, 5], edge_order=2).tolist(),
            "g1d_cubic_eo2": np.gradient(
                [x**3 for x in [0, 0.5, 1.5, 3.0, 5.0]], [0, 0.5, 1.5, 3.0, 5.0], edge_order=2
            ).tolist(),
            "g2d_uniform_eo1": [
                g.tolist() for g in np.gradient([[1, 2, 6], [3, 4, 5], [7, 8, 12]], edge_order=1)
            ],
            "g2d_mixed_spacing_eo2": [
                g.tolist()
                for g in np.gradient(
                    [[1, 2, 6], [3, 4, 5], [7, 8, 12]], 2.0, [0.0, 1.0, 4.0], edge_order=2
                )
            ],
            "g2d_axis0_only": np.gradient([[1, 2, 6], [3, 4, 5], [7, 8, 12]], 0.5, axis=0).tolist(),
            "g3d_default": [
                g.tolist()
                for g in np.gradient(np.arange(24, dtype=float).reshape(2, 3, 4) ** 2)
            ],
        },
        "del2": {
            "matlab_doc_1d": del2_matlab_ref([1, 3, 6, 10, 16, 18, 29]),
            "uneven_1d_cubic": del2_matlab_ref(
                [x**3 - 2 * x**2 + 1 for x in [0, 0.5, 1.5, 2.0, 3.5]],
                [0, 0.5, 1.5, 2.0, 3.5],
            ),
            "quadratic_2d": del2_matlab_ref(
                [[x * x + y * y for x in [0, 1, 2, 3]] for y in [0, 1, 2, 3]]
            ),
            "nonuniform_2d": del2_matlab_ref(
                [[x * x + 2 * y * y for x in [0, 0.5, 1.5, 3.0]] for y in [0, 1.0, 2.5, 4.0]],
                [0, 0.5, 1.5, 3.0],
                [0, 1.0, 2.5, 4.0],
            ),
            "quadratic_3d": del2_matlab_ref(
                [
                    [[x * x + y * y + z * z for z in range(4)] for y in range(4)]
                    for x in range(4)
                ]
            ),
        },
        "quad": {
            "gauss_inf": float(si.quad(lambda x: math.exp(-x * x), -np.inf, np.inf)[0]),
            "exp_pos_inf": float(si.quad(lambda x: math.exp(-x), 0, np.inf)[0]),
            "lorentz_inf": float(si.quad(lambda x: 1.0 / (1.0 + x * x), -np.inf, np.inf)[0]),
            "exp_neg_inf": float(si.quad(math.exp, -np.inf, 0)[0]),
            "points_abs": float(si.quad(lambda x: abs(x - 0.3), 0, 1, points=[0.3])[0]),
            "points_interior_sing": float(
                si.quad(lambda x: 1.0 / math.sqrt(abs(x - 0.5)), 0, 1, points=[0.5])[0]
            ),
            "weight_cos_1": float(si.quad(lambda x: 1.0, 0, 1, weight="cos", wvar=1.0)[0]),
            "weight_cos_10": float(si.quad(math.exp, 0, 2, weight="cos", wvar=10.0)[0]),
            "weight_cos_100": float(
                si.quad(lambda x: 1.0 / (1.0 + x * x), 0, 1, weight="cos", wvar=100.0)[0]
            ),
            "weight_sin_50": float(
                si.quad(lambda x: x * math.exp(-x), 0, 2, weight="sin", wvar=50.0)[0]
            ),
            "weight_cos_semi_inf": float(
                si.quad(lambda x: math.exp(-x), 0, np.inf, weight="cos", wvar=5.0)[0]
            ),
            "weight_sin_semi_inf": float(
                si.quad(lambda x: math.exp(-x), 0, np.inf, weight="sin", wvar=5.0)[0]
            ),
            "weight_alg": float(
                si.quad(math.exp, 0, 1, weight="alg", wvar=(-0.5, -0.5))[0]
            ),
            "weight_alg_asym": float(
                si.quad(lambda x: math.cos(x), 1, 3, weight="alg", wvar=(-0.3, 0.5))[0]
            ),
            "weight_alg_loga": float(
                si.quad(lambda x: math.exp(-x), 0, 1, weight="alg-loga", wvar=(-0.25, 0.5))[0]
            ),
            "weight_alg_logb": float(
                si.quad(lambda x: 1.0 + x, 0, 2, weight="alg-logb", wvar=(0.0, -0.5))[0]
            ),
            "weight_alg_log": float(
                si.quad(lambda x: 1.0, 0, 1, weight="alg-log", wvar=(0.0, 0.0))[0]
            ),
            "weight_cauchy_interior": float(
                si.quad(math.exp, 0, 1, weight="cauchy", wvar=0.3)[0]
            ),
            "weight_cauchy_asym": float(
                si.quad(math.cos, -1, 2, weight="cauchy", wvar=0.0)[0]
            ),
            "weight_cauchy_outside": float(
                si.quad(lambda x: x * x, 0, 1, weight="cauchy", wvar=2.0)[0]
            ),
        },
        "quad_vec": {
            "vec_finite": si.quad_vec(lambda x: np.array([x, x * x, math.sin(math.pi * x)]), 0, 1)[
                0
            ].tolist(),
            "mat_finite": si.quad_vec(
                lambda x: np.array([[1.0, x], [x * x, math.exp(-x)]]), 0, 1
            )[0].tolist(),
            "vec_inf": si.quad_vec(
                lambda x: np.array([math.exp(-x), math.exp(-2 * x), 1.0 / (1.0 + x * x)]),
                0,
                np.inf,
            )[0].tolist(),
        },
        "trapezoid": {
            "t1d_dx": float(np.trapezoid([1, 2, 3], dx=0.5)),
            "t1d_uneven": float(np.trapezoid([0, 1, 4, 9], x=[0, 0.5, 2.0, 3.0])),
            "t2d_axis0": np.trapezoid([[1, 2, 3], [4, 5, 6]], axis=0).tolist(),
            "t2d_axis1": np.trapezoid([[1, 2, 3], [4, 5, 6]], dx=0.5, axis=1).tolist(),
            "t2d_x": np.trapezoid([[1, 2, 3], [4, 5, 6]], x=[0, 1, 4], axis=1).tolist(),
        },
        "simpson": {
            "odd_uniform": float(si.simpson([0, 1, 4, 9, 16], dx=0.5)),
            "even_uniform_4": float(si.simpson([0, 1, 4, 9], dx=1.0)),
            "even_uniform_10_cube": float(si.simpson(np.arange(10) ** 3, x=np.arange(10))),
            "odd_uneven": float(si.simpson([0, 0.25, 2.25, 9.0, 25.0], x=[0, 0.5, 1.5, 3.0, 5.0])),
            "even_uneven": float(
                si.simpson([1.0, 2.5, 4.0, 9.5, 12.0, 20.0], x=[0.0, 0.4, 1.1, 2.3, 3.0, 4.5])
            ),
            "two_points": float(si.simpson([1.0, 5.0], x=[0.0, 2.0])),
            "s2d_axis0": si.simpson([[0, 1], [1, 2], [4, 5], [9, 10]], dx=0.5, axis=0).tolist(),
        },
        "cumulative_simpson": {
            "uniform_no_init": si.cumulative_simpson([0, 1, 4, 9, 16], dx=1.0).tolist(),
            "uniform_init0": si.cumulative_simpson([0, 1, 4, 9, 16], dx=0.5, initial=0.0).tolist(),
            "uniform_init5": si.cumulative_simpson([0, 1, 4, 9], dx=1.0, initial=5.5).tolist(),
            "uneven_even_n": si.cumulative_simpson(
                [1.0, 2.5, 4.0, 9.5, 12.0, 20.0],
                x=[0.0, 0.4, 1.1, 2.3, 3.0, 4.5],
                initial=0.0,
            ).tolist(),
            "uneven_odd_n": si.cumulative_simpson(
                [0.0, 0.5, 2.0, 6.0, 12.5], x=[0.0, 0.5, 1.5, 2.5, 4.0]
            ).tolist(),
            "len2": si.cumulative_simpson([2.0, 6.0], dx=0.5, initial=1.0).tolist(),
            "c2d_axis1": si.cumulative_simpson(
                [[0, 1, 4, 9], [1, 2, 3, 4]], dx=0.5, axis=1, initial=0.0
            ).tolist(),
        },
        "romb": {
            "r5_quad": float(si.romb([0, 1, 4, 9, 16], dx=1.0)),
            "r9_sin": float(si.romb(np.sin(np.linspace(0, np.pi, 9)), dx=np.pi / 8)),
            "r17_exp": float(si.romb(np.exp(np.linspace(0, 2, 17)), dx=2.0 / 16)),
            "r2d_axis1": si.romb([[0, 1, 4, 9, 16], [1, 1, 1, 1, 1]], dx=0.5, axis=1).tolist(),
        },
        "fixed_quad": {
            "n1": float(si.fixed_quad(lambda x: 2 * x + 1, 0, 2, n=1)[0]),
            "n4_deg7": float(si.fixed_quad(lambda x: x**7 - 3 * x**4 + 2, 0, 1, n=4)[0]),
            "n10_sin": float(si.fixed_quad(np.sin, 0, np.pi, n=10)[0]),
            "n20_exp_cos": float(si.fixed_quad(lambda x: np.exp(-x) * np.cos(5 * x), 0, 3, n=20)[0]),
        },
        "newton_cotes": {
            "equal_1": [si.newton_cotes(1, 1)[0].tolist(), float(si.newton_cotes(1, 1)[1])],
            "equal_2": [si.newton_cotes(2, 1)[0].tolist(), float(si.newton_cotes(2, 1)[1])],
            "equal_4": [si.newton_cotes(4, 1)[0].tolist(), float(si.newton_cotes(4, 1)[1])],
            "equal_8": [si.newton_cotes(8, 1)[0].tolist(), float(si.newton_cotes(8, 1)[1])],
            "equal_14": [si.newton_cotes(14, 1)[0].tolist(), float(si.newton_cotes(14, 1)[1])],
            "equal_15": [si.newton_cotes(15, 1)[0].tolist(), float(si.newton_cotes(15, 1)[1])],
            "unequal_2": [
                si.newton_cotes(np.array([0, 0.5, 2]))[0].tolist(),
                float(si.newton_cotes(np.array([0, 0.5, 2]))[1]),
            ],
            "unequal_3": [
                si.newton_cotes(np.array([0, 0.25, 1.5, 3]))[0].tolist(),
                float(si.newton_cotes(np.array([0, 0.25, 1.5, 3]))[1]),
            ],
        },
        "lebedev_rule": {},
        "cubature": {
            "c2d_cos": float(
                si.cubature(lambda x: np.cos(x[:, 0]) + np.cos(x[:, 1]), [0, 0], [1, 1]).estimate
            ),
            "c3d_gm": float(
                si.cubature(
                    lambda x: np.exp(-(x[:, 0] ** 2 + x[:, 1] ** 2 + x[:, 2] ** 2)),
                    [0, 0, 0],
                    [1, 1, 1],
                    rule="genz-malik",
                ).estimate
            ),
            "c2d_inf": float(
                si.cubature(lambda x: np.exp(-x[:, 0] - x[:, 1]), [0, 0], [np.inf, np.inf]).estimate
            ),
            "c2d_vec": si.cubature(
                lambda x: np.stack([x[:, 0] * x[:, 1], x[:, 0] ** 2 + x[:, 1] ** 2], axis=-1),
                [0, 0],
                [1, 2],
            ).estimate.tolist(),
        },
        "nquad": {
            "triangle": float(si.nquad(lambda y, x: x * y, [lambda x: [0, x], [0, 1]])[0]),
            "box3d": float(
                si.nquad(lambda z, y, x: x * y * z, [[0, 1], [0, 2], [0, 3]])[0]
            ),
            "semi_inf_2d": float(
                si.nquad(lambda y, x: math.exp(-x - 2 * y), [[0, np.inf], [0, np.inf]])[0]
            ),
        },
        "nsum": {
            "zeta2": float(si.nsum(lambda k: 1.0 / (k * k), 1, np.inf).sum),
            "zeta3": float(si.nsum(lambda k: 1.0 / (k**3), 1, np.inf).sum),
            "lorentz_series": float(si.nsum(lambda k: 1.0 / (k * k + 1.0), 1, np.inf).sum),
            "exp_step_half": float(si.nsum(lambda k: np.exp(-k), 0, np.inf, step=0.5).sum),
            "finite_large": float(si.nsum(lambda k: 1.0 / (k * k), 1, 100000).sum),
            "log_zeta2": float(si.nsum(lambda k: -2.0 * np.log(k), 1, np.inf, log=True).sum),
        },
        "differentiate": {
            "sin_0p5": float(sd.derivative(np.sin, 0.5).df),
            "exp_arr": sd.derivative(np.exp, np.array([0.0, 0.5, 1.0, 2.0])).df.tolist(),
            "log_fwd": float(sd.derivative(np.log, 1.0, step_direction=1).df),
            "log_bwd": float(sd.derivative(np.log, 1.0, step_direction=-1).df),
            "jacobian": sd.jacobian(
                lambda x: np.array([x[0] * x[1] + np.sin(x[0]), np.exp(x[1]) * x[0] ** 2]),
                np.array([1.2, 0.7]),
            ).df.tolist(),
            "hessian": sd.hessian(
                lambda x: np.sin(x[0]) * np.cos(x[1]) + x[0] ** 2 * x[1],
                np.array([0.6, 0.8]),
            ).ddf.tolist(),
        },
    }

    for order in [3, 5, 7, 11, 17, 23, 35, 59, 89, 131]:
        pts, w = si.lebedev_rule(order)
        entry = {
            "degree": int(len(w)),
            "weight_sum": float(np.sum(w)),
            "int_exp_x": float(np.dot(w, np.exp(pts[0]))),
            "int_poly": float(np.dot(w, pts[0] ** 4 * pts[1] ** 2 * pts[2] ** 2)),
            "int_cos": float(np.dot(w, np.cos(pts[0] + 2 * pts[1] - 3 * pts[2]))),
        }
        if order in (3, 7, 11):
            entry["points"] = pts.tolist()
            entry["weights"] = w.tolist()
        fixture["lebedev_rule"][str(order)] = entry

    out_path = Path(__file__).parent / "parity-1633-ref.json"
    out_path.write_text(json.dumps(fixture, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
