#!/usr/bin/env python3
"""
Generate pinned reference fixtures for MathTS parity issue #1641
(FN-NUM-6-p1: Interpolation and splines, part 1/2).

Uses NumPy 2.5.5, SciPy 1.18.1, and SymPy 1.14.0.
Run from repo root:
  python3 functions/tests/numeric/splines-and-interpolation/interpolation-1641-ref.py
"""

import json
import math
from pathlib import Path

import numpy as np
import scipy
import scipy.interpolate as si
import scipy.signal as ssig
import scipy.stats as sstats
import sympy


def enc(v):
    """Encode float/array safely for JSON (NaN -> None)."""
    if isinstance(v, (list, tuple)):
        return [enc(x) for x in v]
    if isinstance(v, np.ndarray):
        return enc(v.tolist())
    if isinstance(v, (np.floating, float)):
        f = float(v)
        if math.isnan(f):
            return None
        if math.isinf(f):
            return "inf" if f > 0 else "-inf"
        return f
    if isinstance(v, (np.integer, int)):
        return int(v)
    return v


def main():
    out = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
        }
    }

    # 1. CubicSpline all bc_types + derivative + antiderivative + integrate + roots
    xs = np.array([0.0, 1.0, 2.5, 4.0, 6.0])
    ys = np.array([0.0, 1.8, -0.4, 2.2, 0.5])
    xq = np.array([-0.5, 0.0, 0.5, 1.75, 3.25, 5.1, 6.0, 6.5])
    cs_cases = {}
    for name, bc in [
        ("not-a-knot", "not-a-knot"),
        ("natural", "natural"),
        ("clamped", "clamped"),
        ("mixed", ((1, 0.5), (2, -1.2))),
    ]:
        cs = si.CubicSpline(xs, ys, bc_type=bc)
        cs_cases[name] = {
            "vals": enc(cs(xq)),
            "d1": enc(cs(xq, 1)),
            "d2": enc(cs(xq, 2)),
            "anti": enc(cs.antiderivative(1)(xq)),
            "int_0_6": enc(cs.integrate(0.0, 6.0)),
            "int_1_45": enc(cs.integrate(1.0, 4.5)),
            "roots": enc(cs.roots(extrapolate=False)),
        }
    # Periodic CubicSpline
    xp = np.array([0.0, 1.0, 2.5, 4.0, 2.0 * math.pi])
    yp = np.sin(xp)
    yp[-1] = yp[0]
    csp = si.CubicSpline(xp, yp, bc_type="periodic")
    xqp = np.array([-1.0, 0.5, 3.0, 7.5])
    cs_cases["periodic"] = {
        "x": enc(xp),
        "y": enc(yp),
        "xq": enc(xqp),
        "vals": enc(csp(xqp)),
        "d1": enc(csp(xqp, 1)),
        "int_0_2pi": enc(csp.integrate(0.0, 2.0 * math.pi)),
        "int_neg1_7": enc(csp.integrate(-1.0, 7.0)),
    }
    out["cubicSpline"] = {"x": enc(xs), "y": enc(ys), "xq": enc(xq), "cases": cs_cases}

    # 2. PPoly direct ops
    pp_c = np.array([[1.0, -0.5, 0.25], [-2.0, 1.5, -1.0], [0.5, -1.0, 2.0], [0.2, -0.3, 0.1]])
    pp_x = np.array([0.0, 1.0, 2.5, 4.0])
    pp = si.PPoly(pp_c, pp_x)
    pp_q = np.array([-0.2, 0.0, 0.7, 1.8, 3.3, 4.2])
    out["ppoly"] = {
        "c": enc(pp_c),
        "x": enc(pp_x),
        "xq": enc(pp_q),
        "vals": enc(pp(pp_q)),
        "d1": enc(pp.derivative(1)(pp_q)),
        "d2": enc(pp.derivative(2)(pp_q)),
        "anti": enc(pp.antiderivative(1)(pp_q)),
        "int_02_37": enc(pp.integrate(0.2, 3.7)),
        "roots": enc(pp.roots(discontinuity=True, extrapolate=False)),
    }

    # 3. BPoly & BernsteinBasis
    bp_x = np.array([0.0, 1.0, 3.0])
    bp_y = [[0.0, 1.0], [1.0, 0.0, -2.0], [0.5, -0.5]]
    bp = si.BPoly.from_derivatives(bp_x, bp_y)
    bp_q = np.array([0.0, 0.25, 0.75, 1.0, 1.8, 2.6, 3.0])
    out["bpoly"] = {
        "x": enc(bp_x),
        "y": bp_y,
        "xq": enc(bp_q),
        "vals": enc(bp(bp_q)),
        "d1": enc(bp.derivative(1)(bp_q)),
        "anti": enc(bp.antiderivative(1)(bp_q)),
        "int_0_3": enc(bp.integrate(0.0, 3.0)),
        "bernstein_3_1_025": enc(math.comb(3, 1) * (0.25**1) * (0.75**2)),
        "bernstein_5_2_04": enc(math.comb(5, 2) * (0.4**2) * (0.6**3)),
    }

    # 4. PCHIP, Akima, Makima (including exact #1641 pchip repro)
    px = np.array([0.0, 1.0, 2.0, 4.0, 7.0])
    py = np.array([0.0, 2.0, 3.0, 3.5, 9.0])
    pq = np.array([-0.5, 0.0, 0.5, 1.5, 3.0, 5.5, 7.0, 7.5])
    pchip_obj = si.PchipInterpolator(px, py)
    akima_obj = si.Akima1DInterpolator(px, py, method="akima")
    makima_obj = si.Akima1DInterpolator(px, py, method="makima")
    out["shapePreserving"] = {
        "x": enc(px),
        "y": enc(py),
        "xq": enc(pq),
        "pchip": enc(pchip_obj(pq)),
        "pchip_d1": enc(pchip_obj.derivative(1)(pq)),
        "pchip_int": enc(pchip_obj.integrate(0.0, 7.0)),
        "akima": enc(akima_obj(pq)),
        "makima": enc(makima_obj(pq)),
    }

    # 5. numpy.interp & scipy.interpolate.interp1d
    nx = np.array([0.0, 1.0, 2.0, 4.0, 7.0])
    ny = np.array([0.0, 2.0, 3.0, 3.5, 9.0])
    nq = np.array([-2.0, 0.0, 0.5, 2.5, 7.0, 9.0])
    out["numpyInterp"] = {
        "x": enc(nx),
        "y": enc(ny),
        "xq": enc(nq),
        "default": enc(np.interp(nq, nx, ny)),
        "leftRight": enc(np.interp(nq, nx, ny, left=-99.0, right=99.0)),
        "periodic": enc(
            np.interp(
                np.array([-1.0, 0.0, 1.5, 4.5, 7.5]),
                np.array([0.5, 1.5, 3.0]),
                np.array([1.0, 4.0, 2.0]),
                period=4.0,
            )
        ),
    }

    i1d_q = np.array([0.0, 0.4, 1.0, 1.5, 2.5, 3.5, 4.0, 6.0, 7.0])
    out["interp1d"] = {
        "x": enc(nx),
        "y": enc(ny),
        "xq": enc(i1d_q),
        "linear": enc(si.interp1d(nx, ny, kind="linear")(i1d_q)),
        "nearest": enc(si.interp1d(nx, ny, kind="nearest")(i1d_q)),
        "previous": enc(si.interp1d(nx, ny, kind="previous")(i1d_q)),
        "next": enc(si.interp1d(nx, ny, kind="next")(i1d_q)),
        "quadratic": enc(si.interp1d(nx, ny, kind="quadratic")(i1d_q)),
        "cubic": enc(si.interp1d(nx, ny, kind="cubic")(i1d_q)),
    }

    # 6. BSpline, make_interp_spline, splrep/splev, UnivariateSpline
    bx = np.array([0.0, 0.5, 1.2, 2.0, 3.1, 4.0, 5.0])
    by = np.sin(bx) + 0.1 * bx * bx
    bq = np.array([0.0, 0.3, 1.0, 2.5, 3.7, 5.0])
    bspl3 = si.make_interp_spline(bx, by, k=3)
    bspl3_nat = si.make_interp_spline(bx, by, k=3, bc_type="natural")
    bspl5 = si.make_interp_spline(bx, by, k=5)
    tck = si.splrep(bx, by, k=3, s=0)
    uspl = si.UnivariateSpline(bx, by, k=3, s=0)
    basis_t = np.array([0.0, 1.0, 2.0, 3.0, 4.0])
    basis_el = si.BSpline.basis_element(basis_t)
    basis_q = np.array([0.0, 0.5, 1.5, 2.0, 2.5, 3.5, 4.0])
    # Smoothing: FITPACK stops when the residual equals s within the relative tolerance 0.001.
    noisy = by + 0.05 * np.where(np.arange(len(by)) % 2 == 0, 1, -1)
    (smooth_t, smooth_c, _), smooth_fp, _, _ = si.splrep(bx, noisy, k=3, s=0.05, full_output=1)
    out["bspline"] = {
        "smooth_t": enc(smooth_t),
        "smooth_c": enc(smooth_c[: len(smooth_t) - 4]),
        "smooth_fp": enc(smooth_fp),
        "x": enc(bx),
        "y": enc(by),
        "xq": enc(bq),
        "makeInterpK3": enc(bspl3(bq)),
        "makeInterpK3_d1": enc(bspl3.derivative(1)(bq)),
        "makeInterpK3_anti": enc(bspl3.antiderivative(1)(bq)),
        "makeInterpK3_int": enc(bspl3.integrate(0.5, 4.5)),
        "makeInterpK3_nat": enc(bspl3_nat(bq)),
        "makeInterpK5": enc(bspl5(bq)),
        "splev_d0": enc(si.splev(bq, tck, der=0)),
        "splev_d1": enc(si.splev(bq, tck, der=1)),
        "splev_d2": enc(si.splev(bq, tck, der=2)),
        "uspl": enc(uspl(bq)),
        "uspl_int": enc(uspl.integral(0.5, 4.5)),
        "basis_t": enc(basis_t),
        "basis_q": enc(basis_q),
        "basis_vals": enc(basis_el(basis_q)),
        "designMatrix": enc(si.BSpline.design_matrix(bq, bspl3.t, 3).toarray()),
        "bspl3_t": enc(bspl3.t),
    }

    # 7. csaps (Reinsch cubic smoothing spline vs exact SciPy make_smoothing_spline)
    # Note: SciPy make_smoothing_spline(x, y, lam=L) minimizes sum (y_i - f(x_i))^2 + L * int (f'')^2 dx
    # MATLAB csaps(x, y, p) minimizes p * sum (y_i - f(x_i))^2 + (1 - p) * int (f'')^2 dx
    # Therefore L = (1 - p) / p gives IDENTICAL splines!
    sx = np.array([0.0, 0.5, 1.2, 2.0, 2.8, 3.5, 4.5, 5.0])
    sy = np.array([0.1, 0.8, 0.6, 1.5, 1.2, 2.1, 1.9, 2.8])
    sq = np.array([0.0, 0.75, 1.6, 2.4, 3.9, 5.0])
    csaps_cases = {}
    for p_val in [0.9, 0.5, 0.1]:
        lam = (1.0 - p_val) / p_val
        sm = si.make_smoothing_spline(sx, sy, lam=lam)
        csaps_cases[str(p_val)] = enc(sm(sq))
    # Natural interpolating spline of (t - 1)^2: the limit of MATLAB spaps for tol -> 0
    out["naturalSquare"] = enc(si.CubicSpline(np.arange(6.0), (np.arange(6.0) - 1) ** 2, bc_type="natural")(2.5))
    out["csaps"] = {"x": enc(sx), "y": enc(sy), "xq": enc(sq), "cases": csaps_cases}

    # 8. RegularGridInterpolator (2-D and 3-D) & RectBivariateSpline & bisplrep/bisplev
    gx = np.array([0.0, 1.0, 2.0, 3.0, 4.0])
    gy = np.array([0.0, 0.5, 1.5, 2.5, 3.5])
    XX, YY = np.meshgrid(gx, gy, indexing="ij")
    ZZ = np.sin(0.6 * XX) * np.cos(0.5 * YY) + 0.2 * XX * YY
    rgi_pts = np.array([[0.5, 0.25], [1.7, 1.1], [2.8, 2.2], [3.5, 3.0]])
    rgi_res = {}
    for m in ["linear", "nearest", "slinear", "cubic", "pchip"]:
        extra = {"solver_args": {"rtol": 1e-13, "atol": 1e-13}} if m == "cubic" else {}
        rgi_res[m] = enc(si.RegularGridInterpolator((gx, gy), ZZ, method=m, **extra)(rgi_pts))

    rbs = si.RectBivariateSpline(gx, gy, ZZ, kx=3, ky=3, s=0)
    rbs_qx = np.array([0.5, 1.7, 2.8])
    rbs_qy = np.array([0.25, 1.1, 2.2])
    # surfit chooses other knots than the grid interpolant, so the values between the grid
    # points differ from RectBivariateSpline (by up to 8.6e-4 here).
    bis = si.bisplrep(XX, YY, ZZ, kx=3, ky=3, s=0)
    out["bivariate"] = {
        "bisplrep_tx": enc(bis[0]),
        "bisplrep_ty": enc(bis[1]),
        "bisplrep_grid": enc(si.bisplev(rbs_qx, rbs_qy, bis)),
        "gx": enc(gx),
        "gy": enc(gy),
        "Z": enc(ZZ),
        "rgiPts": enc(rgi_pts),
        "rgi": rgi_res,
        "rbs_qx": enc(rbs_qx),
        "rbs_qy": enc(rbs_qy),
        "rbs_ev": enc(rbs.ev(rbs_qx, rbs_qy)),
        "rbs_ev_dx1": enc(rbs.ev(rbs_qx, rbs_qy, dx=1, dy=0)),
        "rbs_ev_dy1": enc(rbs.ev(rbs_qx, rbs_qy, dx=0, dy=1)),
        "rbs_ev_dx1_dy1": enc(rbs.ev(rbs_qx, rbs_qy, dx=1, dy=1)),
        "rbs_grid": enc(rbs(rbs_qx, rbs_qy)),
        "rbs_integral": enc(rbs.integral(0.5, 3.5, 0.25, 2.75)),
    }

    # 3-D RegularGridInterpolator
    g3x = np.array([0.0, 1.0, 2.0])
    g3y = np.array([0.0, 1.0, 2.0])
    g3z = np.array([0.0, 1.0, 2.0])
    X3, Y3, Z3 = np.meshgrid(g3x, g3y, g3z, indexing="ij")
    V3 = X3 + 2.0 * Y3 + 3.0 * Z3 + 0.5 * X3 * Y3 * Z3
    q3 = np.array([[0.5, 0.5, 0.5], [1.2, 0.8, 1.6]])
    out["rgi3d"] = {
        "g": [enc(g3x), enc(g3y), enc(g3z)],
        "V": enc(V3),
        "q": enc(q3),
        "linear": enc(si.RegularGridInterpolator((g3x, g3y, g3z), V3, method="linear")(q3)),
        "nearest": enc(si.RegularGridInterpolator((g3x, g3y, g3z), V3, method="nearest")(q3)),
    }

    # 9. Scattered: LinearNDInterpolator (2D & 3D), RBFInterpolator thin_plate_spline (tpaps affine)
    pts2 = np.array([
        [0.0, 0.0], [1.0, 0.0], [0.0, 1.0], [1.0, 1.0],
        [0.5, 0.5], [0.25, 0.75], [0.75, 0.25],
    ])
    vals2 = 1.5 + 2.0 * pts2[:, 0] - 0.5 * pts2[:, 1]
    q2 = np.array([[0.3, 0.4], [0.6, 0.7], [1.5, 0.5]])
    lnd2 = si.LinearNDInterpolator(pts2, vals2)
    pts3 = np.array([
        [0.0, 0.0, 0.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0],
        [0.0, 0.0, 1.0], [1.0, 1.0, 1.0],
    ])
    vals3 = 3.0 * pts3[:, 0] - 2.0 * pts3[:, 1] + 4.0 * pts3[:, 2] + 1.0
    q3s = np.array([[0.25, 0.25, 0.25], [0.5, 0.2, 0.2], [2.0, 0.0, 0.0]])
    lnd3 = si.LinearNDInterpolator(pts3, vals3)
    rbf_tps = si.RBFInterpolator(
        np.array([[0.0, 0.0], [1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.3, 0.7]]),
        np.array([0.0, 1.0, 1.0, 2.0, 1.0]),
        kernel="thin_plate_spline",
        degree=1,
    )
    out["scattered"] = {
        "pts2": enc(pts2),
        "vals2": enc(vals2),
        "q2": enc(q2),
        "lnd2": enc(lnd2(q2)),
        "pts3": enc(pts3),
        "vals3": enc(vals3),
        "q3": enc(q3s),
        "lnd3": enc(lnd3(q3s)),
        "tps_affine_05_05": enc(rbf_tps(np.array([[0.5, 0.5]]))[0]),
    }

    # 10. BarycentricInterpolator & AAA
    bary_x = np.array([0.0, 0.5, 1.2, 2.0, 3.0])
    bary_y = np.array([1.0, 0.75, 1.64, 5.0, 13.0])
    bary_q = np.array([0.25, 1.0, 1.75, 2.5])
    bi = si.BarycentricInterpolator(bary_x, bary_y)
    z_aaa = np.linspace(-1.0, 1.0, 80)
    aaa_exp = si.AAA(z_aaa, np.exp(z_aaa))
    aaa_runge = si.AAA(z_aaa, 1.0 / (1.0 + 25.0 * z_aaa**2))
    aaa_q = np.array([-0.85, -0.33, 0.17, 0.72])
    out["baryAndAAA"] = {
        "bary_x": enc(bary_x),
        "bary_y": enc(bary_y),
        "bary_q": enc(bary_q),
        "bary_vals": enc(bi(bary_q)),
        "bary_d1": enc(bi.derivative(bary_q, der=1)),
        "bary_d2": enc(bi.derivative(bary_q, der=2)),
        "aaa_q": enc(aaa_q),
        "aaa_exp": enc(aaa_exp(aaa_q)),
        "aaa_runge": enc(aaa_runge(aaa_q)),
    }

    # 11. padecoef exact via SymPy (verify closed form against exp(-T*s) Taylor match)
    s_sym = sympy.Symbol("s")
    pade_cases = {}
    for T, N in [(0.1, 1), (0.1, 2), (0.5, 3), (2.0, 4)]:
        asc = [
            sympy.factorial(2 * N - k)
            * sympy.factorial(N)
            / (sympy.factorial(2 * N) * sympy.factorial(k) * sympy.factorial(N - k))
            * sympy.Rational(str(T)) ** k
            for k in range(N + 1)
        ]
        lead = asc[N]
        den = [float(asc[N - j] / lead) for j in range(N + 1)]
        num = [float(((-1) ** (N - j)) * asc[N - j] / lead) for j in range(N + 1)]
        # Verify series agreement up to order 2N
        P = sum(sympy.Rational(str(num[j])) * s_sym ** (N - j) for j in range(N + 1))
        Q = sum(sympy.Rational(str(den[j])) * s_sym ** (N - j) for j in range(N + 1))
        diff_series = sympy.series(P / Q - sympy.exp(-sympy.Rational(str(T)) * s_sym), s_sym, 0, 2 * N + 1).removeO()
        assert diff_series == 0, f"Pade mismatch for T={T}, N={N}: {diff_series}"
        pade_cases[f"T={T},N={N}"] = {"T": T, "N": N, "num": num, "den": den}
    out["padecoef"] = pade_cases

    # 12. Franke test function
    fx = [0.0, 0.25, 0.5, 0.75, 1.0]
    fy = [0.0, 0.4, 0.5, 0.8, 1.0]
    franke_vals = []
    for x, y in zip(fx, fy):
        v = (
            0.75 * math.exp(-((9 * x - 2) ** 2) / 4 - ((9 * y - 2) ** 2) / 4)
            + 0.75 * math.exp(-((9 * x + 1) ** 2) / 49 - (9 * y + 1) / 10)
            + 0.5 * math.exp(-((9 * x - 7) ** 2) / 4 - ((9 * y - 3) ** 2) / 4)
            - 0.2 * math.exp(-((9 * x - 4) ** 2) - (9 * y - 7) ** 2)
        )
        franke_vals.append(v)
    out["franke"] = {"x": fx, "y": fy, "vals": franke_vals}

    # 13. interpft (bandlimited Fourier upsampling via scipy.signal.resample)
    t_ft = np.linspace(0, 2 * math.pi, 8, endpoint=False)
    y_ft = np.cos(t_ft) + 0.5 * np.sin(2 * t_ft)
    out["interpft"] = {
        "y": enc(y_ft),
        "n16": enc(ssig.resample(y_ft, 16)),
        "n24": enc(ssig.resample(y_ft, 24)),
    }

    # 14. datastats & sgolay smooth
    ds_x = np.array([1.0, 2.0, 2.0, 4.0, 5.0, 10.0])
    out["datastats"] = {
        "x": enc(ds_x),
        "num": int(len(ds_x)),
        "min": float(np.min(ds_x)),
        "max": float(np.max(ds_x)),
        "mean": float(np.mean(ds_x)),
        "median": float(np.median(ds_x)),
        "mode": float(sstats.mode(ds_x, keepdims=False).mode),
        "range": float(np.max(ds_x) - np.min(ds_x)),
        "std": float(np.std(ds_x, ddof=1)),
    }

    sg_y = np.array([0.0, 1.2, 3.8, 9.1, 15.9, 25.2, 35.8, 49.1, 64.0])
    out["sgolay"] = {
        "y": enc(sg_y),
        "span5_deg2": enc(ssig.savgol_filter(sg_y, 5, 2)),
    }

    dest = Path(__file__).with_name("interpolation-1641-ref.json")
    dest.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {dest} ({dest.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
