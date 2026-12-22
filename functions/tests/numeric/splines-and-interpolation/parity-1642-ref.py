#!/usr/bin/env python3
"""
Generate pinned reference oracle fixtures for issue #1642 (FN-NUM-6-p2:
Interpolation and splines, part 2/2).

Usage:
    python3 functions/tests/numeric/splines-and-interpolation/parity-1642-ref.py

Writes parity-1642-ref.json next to this script (checked into git; no live
Python runs during vitest). Verified with NumPy 2.5.5, SciPy 1.18.1, SymPy 1.14.0.
"""

from __future__ import annotations

import json
import pathlib
import numpy as np
import scipy
import scipy.interpolate as si
import sympy as sp


def c_list(arr: np.ndarray) -> list[dict[str, float]]:
    return [{"re": float(z.real), "im": float(z.imag)} for z in arr]


def main() -> None:
    out: dict[str, object] = {
        "meta": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
        }
    }

    # ------------------------------------------------------------------
    # 1. FloaterHormannInterpolator (SciPy 1.18.1 + SymPy derivative check)
    # ------------------------------------------------------------------
    fh_pts = np.array([0.0, 0.3, 0.7, 1.2, 2.0])
    fh_vals = np.array([1.0, 0.9, 0.5, 0.2, 0.05])
    fh_q = np.array([0.0, 0.15, 0.5, 0.95, 1.6, 2.0])
    fh_data: dict[str, object] = {
        "points": fh_pts.tolist(),
        "values": fh_vals.tolist(),
        "queries": fh_q.tolist(),
        "by_d": {},
    }
    sym_x = sp.Symbol("x")
    fh_pts_rat = [sp.Rational(0), sp.Rational(3, 10), sp.Rational(7, 10), sp.Rational(12, 10), sp.Rational(2)]
    fh_vals_rat = [sp.Rational(1), sp.Rational(9, 10), sp.Rational(1, 2), sp.Rational(1, 5), sp.Rational(1, 20)]
    n_fh = len(fh_pts_rat)
    for d in [0, 1, 2, 3]:
        fh = si.FloaterHormannInterpolator(fh_pts, fh_vals, d=d)
        w = fh.weights
        # Exact rational Floater-Hormann weights so (x - x_k) cancels cleanly at nodes
        w_rat = []
        for k_idx in range(n_fh):
            wk = sp.Integer(0)
            for i_idx in range(max(0, k_idx - d), min(n_fh - 1 - d, k_idx) + 1):
                prod = sp.Integer(1)
                for j_idx in range(i_idx, i_idx + d + 1):
                    if j_idx != k_idx:
                        prod *= fh_pts_rat[k_idx] - fh_pts_rat[j_idx]
                wk += ((-1) ** i_idx) / prod
            w_rat.append(wk)
        num_expr = sum(w_rat[j] * fh_vals_rat[j] / (sym_x - fh_pts_rat[j]) for j in range(n_fh))
        den_expr = sum(w_rat[j] / (sym_x - fh_pts_rat[j]) for j in range(n_fh))
        rat_expr = sp.cancel(num_expr / den_expr)
        d1_expr = sp.diff(rat_expr, sym_x)
        d2_expr = sp.diff(d1_expr, sym_x)
        # Filter SciPy's true finite poles (exclude ~1e7 Jordan-block-at-inf artifacts)
        raw_poles = fh.poles()
        raw_res = fh.residues()
        fin_mask = np.abs(raw_poles) < 1e4
        fh_data["by_d"][str(d)] = {
            "weights": w.tolist(),
            "eval": fh(fh_q).tolist(),
            "der_at_0_5": [
                float(rat_expr.subs(sym_x, sp.Rational(1, 2))),
                float(d1_expr.subs(sym_x, sp.Rational(1, 2))),
                float(d2_expr.subs(sym_x, sp.Rational(1, 2))),
            ],
            "der_at_node_0_3": [
                float(rat_expr.subs(sym_x, sp.Rational(3, 10))),
                float(d1_expr.subs(sym_x, sp.Rational(3, 10))),
                float(d2_expr.subs(sym_x, sp.Rational(3, 10))),
            ],
            "finite_poles": c_list(raw_poles[fin_mask]),
            "finite_residues": c_list(raw_res[fin_mask]),
            "roots": c_list(fh.roots()),
        }
    out["floater_hormann"] = fh_data

    # ------------------------------------------------------------------
    # 2. KroghInterpolator & krogh_interpolate
    # ------------------------------------------------------------------
    k_xi = np.array([0.0, 0.5, 1.2, 2.0, 2.8])
    k_yi = np.sin(k_xi) + 0.25 * k_xi**2
    k_q = np.array([0.0, 0.25, 0.85, 1.6, 2.5])
    kr = si.KroghInterpolator(k_xi, k_yi)

    # Hermite / confluent repeated nodes: f(0)=1, f'(0)=0, f(1)=2, f'(1)=-1, f''(1)=4
    h_xi = np.array([0.0, 0.0, 1.0, 1.0, 1.0])
    h_yi = np.array([1.0, 0.0, 2.0, -1.0, 4.0])
    h_q = np.array([0.0, 0.25, 0.5, 0.75, 1.0])
    kh = si.KroghInterpolator(h_xi, h_yi)

    out["krogh"] = {
        "distinct": {
            "xi": k_xi.tolist(),
            "yi": k_yi.tolist(),
            "queries": k_q.tolist(),
            "eval": kr(k_q).tolist(),
            "der1": kr.derivative(k_q, 1).tolist(),
            "der2": kr.derivative(k_q, 2).tolist(),
            "derivatives_at_0_85": kr.derivatives(0.85, 4).tolist(),
            "krogh_interp_list": si.krogh_interpolate(k_xi, k_yi, k_q, der=[0, 1, 2]).tolist(),
        },
        "hermite": {
            "xi": h_xi.tolist(),
            "yi": h_yi.tolist(),
            "queries": h_q.tolist(),
            "eval": kh(h_q).tolist(),
            "der1": kh.derivative(h_q, 1).tolist(),
            "der2": kh.derivative(h_q, 2).tolist(),
            "derivatives_at_0_5": kh.derivatives(0.5, 5).tolist(),
        },
    }

    # ------------------------------------------------------------------
    # 3. rationalint, Thielecoeff, Thiele (SymPy 1.14.0 exact rational)
    # ------------------------------------------------------------------
    # Runge function f(x) = 1 / (1 + 25*x^2) on 5 asymmetric nodes (exact recovery!)
    r_x = [-1.0, -0.4, 0.0, 0.5, 1.0]
    r_y = [1.0 / (1.0 + 25.0 * xv * xv) for xv in r_x]
    r_q = [-0.8, -0.2, 0.15, 0.75]
    r_exact = [1.0 / (1.0 + 25.0 * xv * xv) for xv in r_q]

    # Exact SymPy Thiele reciprocal differences for (1 + 2x) / (1 + x + x^2)
    tx_sym = [sp.Rational(0), sp.Rational(2, 5), sp.Rational(1), sp.Rational(2), sp.Rational(3)]
    ty_sym = [(1 + 2 * xv) / (1 + xv + xv**2) for xv in tx_sym]
    n_th = len(tx_sym)
    rho = [[sp.Integer(0)] * n_th for _ in range(n_th)]
    for i in range(n_th):
        rho[0][i] = ty_sym[i]
    for i in range(n_th - 1):
        rho[1][i] = (tx_sym[i] - tx_sym[i + 1]) / (rho[0][i] - rho[0][i + 1])
    for k in range(2, n_th):
        for i in range(n_th - k):
            rho[k][i] = (tx_sym[i] - tx_sym[i + k]) / (rho[k - 1][i] - rho[k - 1][i + 1]) + rho[k - 2][i + 1]
    th_coeffs_sym = [rho[0][0], rho[1][0]] + [rho[k][0] - rho[k - 2][0] for k in range(2, n_th)]
    th_q = [0.25, 0.75, 1.5, 2.5]
    th_exact = [(1 + 2 * xv) / (1 + xv + xv**2) for xv in th_q]

    out["rational_thiele"] = {
        "runge": {"vx": r_x, "vy": r_y, "queries": r_q, "exact": r_exact},
        "thiele_rat": {
            "vx": [float(v) for v in tx_sym],
            "vy": [float(v) for v in ty_sym],
            "coeffs": [float(c) if c.is_finite else None for c in th_coeffs_sym],
            "queries": th_q,
            "exact": th_exact,
        },
    }

    # ------------------------------------------------------------------
    # 4. FITPACK operations: splinsert, spalde, splder, splantider, splint, sproot
    # ------------------------------------------------------------------
    fx = np.linspace(0.0, 2.0, 11)
    fy = np.sin(np.pi * fx) + 0.1 * fx**2
    tck3 = si.splrep(fx, fy, k=3, s=0)
    t3, c3, k3 = tck3
    n3 = len(t3) - k3 - 1
    c3_trim = c3[:n3]

    ins1 = si.insert(0.73, tck3, m=1)
    ins2 = si.insert(0.73, tck3, m=2)
    der1 = si.splder(tck3, 1)
    der2 = si.splder(tck3, 2)
    anti1 = si.splantider(tck3, 1)
    anti2 = si.splantider(tck3, 2)
    fq = np.array([0.0, 0.37, 1.0, 1.45, 2.0])

    # Pure cubic sin(pi*x) - 0.25 for crisp interior roots
    fy_roots = np.sin(np.pi * fx) - 0.25
    tck_roots = si.splrep(fx, fy_roots, k=3, s=0)

    out["fitpack_ops"] = {
        "tck": {"t": t3.tolist(), "c": c3_trim.tolist(), "k": int(k3)},
        "queries": fq.tolist(),
        "splev": si.splev(fq, tck3).tolist(),
        "spalde_scalar_0_37": [float(v) for v in si.spalde(0.37, tck3)],
        "spalde_vec": [[float(v) for v in row] for row in si.spalde(fq, tck3)],
        "insert_m1": {
            "x": 0.73,
            "t": ins1[0].tolist(),
            "c": ins1[1][: len(ins1[0]) - k3 - 1].tolist(),
            "eval": si.splev(fq, ins1).tolist(),
        },
        "insert_m2": {
            "x": 0.73,
            "t": ins2[0].tolist(),
            "c": ins2[1][: len(ins2[0]) - k3 - 1].tolist(),
            "eval": si.splev(fq, ins2).tolist(),
        },
        "splder_1": {
            "t": der1[0].tolist(),
            "c": der1[1][: len(der1[0]) - der1[2] - 1].tolist(),
            "k": int(der1[2]),
            "eval": si.splev(fq, der1).tolist(),
        },
        "splder_2": {
            "t": der2[0].tolist(),
            "c": der2[1][: len(der2[0]) - der2[2] - 1].tolist(),
            "k": int(der2[2]),
            "eval": si.splev(fq, der2).tolist(),
        },
        "splantider_1": {
            "t": anti1[0].tolist(),
            "c": anti1[1][: len(anti1[0]) - anti1[2] - 1].tolist(),
            "k": int(anti1[2]),
            "eval": si.splev(fq, anti1).tolist(),
        },
        "splantider_2": {
            "t": anti2[0].tolist(),
            "c": anti2[1][: len(anti2[0]) - anti2[2] - 1].tolist(),
            "k": int(anti2[2]),
            "eval": si.splev(fq, anti2).tolist(),
        },
        "splint_0_2": float(si.splint(0.0, 2.0, tck3)),
        "splint_0_3_1_7": float(si.splint(0.3, 1.7, tck3)),
        "splint_clamped": float(si.splint(-1.0, 3.0, tck3)),
        "splint_reversed": float(si.splint(1.7, 0.3, tck3)),
        "sproot": {
            "t": tck_roots[0].tolist(),
            "c": tck_roots[1][: len(tck_roots[0]) - 4].tolist(),
            "roots": si.sproot(tck_roots).tolist(),
        },
    }

    # ------------------------------------------------------------------
    # 5. InterpolatedUnivariateSpline, LSQUnivariateSpline, make_lsq_spline
    # ------------------------------------------------------------------
    ux = np.linspace(0.0, 1.0, 12)
    uy = np.sin(2.0 * np.pi * ux) + 0.15 * np.cos(7.0 * ux)
    uw = np.linspace(1.0, 2.5, 12)
    uq = np.array([0.0, 0.12, 0.35, 0.62, 0.88, 1.0])

    ius3 = si.InterpolatedUnivariateSpline(ux, uy, k=3)
    ius5 = si.InterpolatedUnivariateSpline(ux, uy, k=5)

    t_int = np.array([0.28, 0.65])
    t_full = np.r_[np.zeros(4), t_int, np.ones(4)]
    lsq_u = si.LSQUnivariateSpline(ux, uy, t_int, w=uw, k=3)
    lsq_m = si.make_lsq_spline(ux, uy, t_full, k=3, w=uw)

    out["univariate_splines"] = {
        "x": ux.tolist(),
        "y": uy.tolist(),
        "w": uw.tolist(),
        "queries": uq.tolist(),
        "ius3": {
            "eval": ius3(uq).tolist(),
            "der1": ius3(uq, nu=1).tolist(),
            "integral": float(ius3.integral(0.1, 0.9)),
            "roots": ius3.roots().tolist(),
            "knots": ius3.get_knots().tolist(),
            "coeffs": ius3.get_coeffs().tolist(),
        },
        "ius5": {
            "eval": ius5(uq).tolist(),
            "integral": float(ius5.integral(0.1, 0.9)),
        },
        "lsq": {
            "t_int": t_int.tolist(),
            "t_full": t_full.tolist(),
            "coeffs": lsq_u.get_coeffs().tolist(),
            "eval": lsq_u(uq).tolist(),
            "der1": lsq_u(uq, nu=1).tolist(),
            "integral": float(lsq_u.integral(0.1, 0.9)),
            "residual": float(lsq_u.get_residual()),
            "make_lsq_eval": lsq_m(uq).tolist(),
        },
    }

    # ------------------------------------------------------------------
    # 6. make_smoothing_spline (explicit lam + GCV lam=None)
    # ------------------------------------------------------------------
    sm_x = np.linspace(0.0, 1.0, 15)
    sm_y = np.sin(2.0 * np.pi * sm_x) + 0.1 * np.cos(12.0 * sm_x)
    sm_w = np.linspace(0.8, 2.2, 15)
    sm_q = np.array([0.0, 0.15, 0.42, 0.73, 1.0])
    sm_lam0 = si.make_smoothing_spline(sm_x, sm_y, lam=0.0)
    sm_lam01 = si.make_smoothing_spline(sm_x, sm_y, w=sm_w, lam=0.01)
    sm_lam1 = si.make_smoothing_spline(sm_x, sm_y, w=sm_w, lam=1.0)
    sm_gcv = si.make_smoothing_spline(sm_x, sm_y)
    sm_gcv_w = si.make_smoothing_spline(sm_x, sm_y, w=sm_w)

    out["smoothing_spline"] = {
        "x": sm_x.tolist(),
        "y": sm_y.tolist(),
        "w": sm_w.tolist(),
        "queries": sm_q.tolist(),
        "lam0": {"t": sm_lam0.t.tolist(), "c": sm_lam0.c.tolist(), "eval": sm_lam0(sm_q).tolist()},
        "lam01": {"t": sm_lam01.t.tolist(), "c": sm_lam01.c.tolist(), "eval": sm_lam01(sm_q).tolist()},
        "lam1": {"t": sm_lam1.t.tolist(), "c": sm_lam1.c.tolist(), "eval": sm_lam1(sm_q).tolist()},
        "gcv": {"c": sm_gcv.c.tolist(), "eval": sm_gcv(sm_q).tolist()},
        "gcv_w": {"c": sm_gcv_w.c.tolist(), "eval": sm_gcv_w(sm_q).tolist()},
    }

    # ------------------------------------------------------------------
    # 7. generate_knots, make_splrep, make_splprep, splprep
    # ------------------------------------------------------------------
    gx = np.linspace(0.0, 2.0 * np.pi, 20)
    gy = np.sin(gx) + 0.25 * np.cos(3.0 * gx)
    gk_steps = [kt.tolist() for kt in si.generate_knots(gx, gy, s=0.02, k=3)]
    rep_s0 = si.make_splrep(gx, gy, s=0.0, k=3)
    rep_s = si.make_splrep(gx, gy, s=0.05, k=3)

    # Parametric 3-D helix
    th_p = np.linspace(0.0, 2.0 * np.pi, 16)
    hx = np.cos(th_p)
    hy = np.sin(th_p)
    hz = 0.5 * th_p
    prep_spl, prep_u = si.make_splprep([hx, hy, hz], s=0.0, k=3)
    splp_tck, splp_u = si.splprep([hx, hy, hz], s=0.0, k=3)
    uq_p = np.array([0.0, 0.25, 0.5, 0.75, 1.0])

    out["splrep_splprep"] = {
        "x": gx.tolist(),
        "y": gy.tolist(),
        "generate_knots_count": len(gk_steps),
        "make_splrep_s0_eval": rep_s0(np.array([0.5, 1.5, 3.0, 5.0])).tolist(),
        "make_splrep_s005_eval": rep_s(np.array([0.5, 1.5, 3.0, 5.0])).tolist(),
        "helix": {
            "coords": [hx.tolist(), hy.tolist(), hz.tolist()],
            "u": prep_u.tolist(),
            "queries": uq_p.tolist(),
            "make_splprep_eval": prep_spl(uq_p).tolist(),
            "splprep_u": splp_u.tolist(),
            "splprep_eval": [arr.tolist() for arr in si.splev(uq_p, splp_tck)],
        },
    }

    # ------------------------------------------------------------------
    # 8. NdBSpline & NdPPoly & NearestNDInterpolator
    # ------------------------------------------------------------------
    tx2 = np.array([0.0, 0.0, 0.0, 1.0, 2.0, 2.0, 2.0])
    ty2 = np.array([0.0, 0.0, 1.0, 2.0, 2.0])
    c2 = np.arange(1.0, 13.0).reshape(4, 3)
    ndb2 = si.NdBSpline((tx2, ty2), c2, k=(2, 1))
    ndb_pts = np.array([[0.3, 0.4], [0.7, 1.3], [1.6, 1.8]])
    dm2 = si.NdBSpline.design_matrix(ndb_pts, (tx2, ty2), (2, 1)).toarray()

    # 3-D NdBSpline
    tz3 = np.array([0.0, 0.0, 1.0, 1.0])
    c3d = np.arange(1.0, 25.0).reshape(4, 3, 2)
    ndb3 = si.NdBSpline((tx2, ty2, tz3), c3d, k=(2, 1, 1))
    ndb3_pts = np.array([[0.5, 0.8, 0.3], [1.4, 1.6, 0.9]])

    # 2-D NdPPoly
    cp2 = np.arange(1.0, 17.0).reshape(2, 2, 2, 2)
    ndp2 = si.NdPPoly(cp2, [[0.0, 1.0, 2.0], [0.0, 1.5, 3.0]])
    ndp_pts = np.array([[0.4, 0.7], [1.3, 2.1], [1.9, 2.8]])
    ndp_der10 = ndp2.derivative((1, 0))
    ndp_anti11 = ndp2.antiderivative((1, 1))
    ndp_int1d_x = ndp2.integrate_1d(0.2, 1.8, 0)

    # NearestNDInterpolator
    nn_pts = np.array([[0.0, 0.0], [10.0, 0.0], [0.0, 1.0], [10.0, 1.0], [5.0, 0.5]])
    nn_vals = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    nn_vec_vals = np.array([[1.0, 10.0], [2.0, 20.0], [3.0, 30.0], [4.0, 40.0], [5.0, 50.0]])
    nn_q = np.array([[0.5, 0.8], [4.0, 0.4], [9.0, 0.9], [2.0, 0.1]])
    nn_raw = si.NearestNDInterpolator(nn_pts, nn_vals, rescale=False)
    nn_scaled = si.NearestNDInterpolator(nn_pts, nn_vals, rescale=True)
    nn_vec = si.NearestNDInterpolator(nn_pts, nn_vec_vals, rescale=False)

    out["nd_splines"] = {
        "ndbspline_2d": {
            "tx": tx2.tolist(),
            "ty": ty2.tolist(),
            "c": c2.tolist(),
            "k": [2, 1],
            "pts": ndb_pts.tolist(),
            "eval": ndb2(ndb_pts).tolist(),
            "der10": ndb2.derivative((1, 0))(ndb_pts).tolist(),
            "der11": ndb2.derivative((1, 1))(ndb_pts).tolist(),
            "design_matrix": dm2.tolist(),
        },
        "ndbspline_3d": {
            "t": [tx2.tolist(), ty2.tolist(), tz3.tolist()],
            "c": c3d.tolist(),
            "k": [2, 1, 1],
            "pts": ndb3_pts.tolist(),
            "eval": ndb3(ndb3_pts).tolist(),
            "der101": ndb3.derivative((1, 0, 1))(ndb3_pts).tolist(),
        },
        "ndppoly_2d": {
            "c": cp2.tolist(),
            "x": [[0.0, 1.0, 2.0], [0.0, 1.5, 3.0]],
            "pts": ndp_pts.tolist(),
            "eval": ndp2(ndp_pts).tolist(),
            "der10": ndp_der10(ndp_pts).tolist(),
            "anti11": ndp_anti11(ndp_pts).tolist(),
            "int1d_x_at_y": [float(ndp_int1d_x([[yv]]).item()) for yv in [0.5, 2.0]],
            "integrate_full": float(ndp2.integrate([(0.2, 1.8), (0.5, 2.5)])),
        },
        "nearest_nd": {
            "pts": nn_pts.tolist(),
            "vals": nn_vals.tolist(),
            "vec_vals": nn_vec_vals.tolist(),
            "queries": nn_q.tolist(),
            "eval_raw": nn_raw(nn_q).tolist(),
            "eval_rescaled": nn_scaled(nn_q).tolist(),
            "eval_vec": nn_vec(nn_q).tolist(),
        },
    }

    # ------------------------------------------------------------------
    # 9. Bivariate & Spherical Splines
    # ------------------------------------------------------------------
    rng = np.random.default_rng(1642)
    bx = rng.uniform(0.0, 2.0, 80)
    by = rng.uniform(0.0, 2.0, 80)
    bz = np.sin(bx) * np.cos(by) + 0.25 * bx * by
    bw = rng.uniform(0.5, 2.0, 80)
    btx = np.array([1.0])
    bty = np.array([1.0])
    lsq_biv = si.LSQBivariateSpline(bx, by, bz, btx, bty, w=bw, bbox=[0.0, 2.0, 0.0, 2.0], kx=3, ky=3)
    bq_x = np.array([0.4, 1.1, 1.7])
    bq_y = np.array([0.3, 1.2, 1.8])
    sm_biv = si.SmoothBivariateSpline(bx, by, bz, w=bw, bbox=[0.0, 2.0, 0.0, 2.0], kx=3, ky=3, s=0.05)

    # RectSphereBivariateSpline
    su = np.linspace(0.25, np.pi - 0.25, 9)
    sv = np.linspace(0.0, 2.0 * np.pi, 12, endpoint=False)
    suu, svv = np.meshgrid(su, sv, indexing="ij")
    sr = np.sin(suu) * np.cos(svv) + 0.4 * np.cos(suu) - 0.2 * np.sin(2.0 * suu) * np.sin(svv)
    rsph = si.RectSphereBivariateSpline(su, sv, sr)

    # Scattered spherical data
    sth = rng.uniform(0.2, np.pi - 0.2, 90)
    sph = rng.uniform(0.0, 2.0 * np.pi, 90)
    sval = np.sin(sth) * np.cos(sph) + 0.5 * np.cos(sth)
    sw = rng.uniform(0.8, 1.5, 90)
    stt = np.array([1.1, 2.1])
    stp = np.array([1.5, 3.0, 4.5])
    lsq_sph = si.LSQSphereBivariateSpline(sth, sph, sval, stt, stp, w=sw)

    out["bivariate_sphere"] = {
        "biv": {
            "x": bx.tolist(),
            "y": by.tolist(),
            "z": bz.tolist(),
            "w": bw.tolist(),
            "tx": btx.tolist(),
            "ty": bty.tolist(),
            "qx": bq_x.tolist(),
            "qy": bq_y.tolist(),
            "lsq_coeffs": lsq_biv.get_coeffs().tolist(),
            "lsq_ev": lsq_biv.ev(bq_x, bq_y).tolist(),
            "lsq_ev_dx1": lsq_biv.ev(bq_x, bq_y, dx=1, dy=0).tolist(),
            "lsq_ev_dy1": lsq_biv.ev(bq_x, bq_y, dx=0, dy=1).tolist(),
            "lsq_grid": lsq_biv(bq_x, bq_y).tolist(),
            "lsq_integral": float(lsq_biv.integral(0.2, 1.8, 0.3, 1.7)),
            "lsq_residual": float(lsq_biv.get_residual()),
            "smooth_ev": sm_biv.ev(bq_x, bq_y).tolist(),
            "smooth_residual": float(sm_biv.get_residual()),
        },
        "rect_sphere": {
            "u": su.tolist(),
            "v": sv.tolist(),
            "r": sr.tolist(),
            "q_u": [0.5, 1.2, 2.3],
            "q_v": [0.4, 2.1, 5.0],
            "ev": rsph.ev([0.5, 1.2, 2.3], [0.4, 2.1, 5.0]).tolist(),
            "exact": [
                float(np.sin(u0) * np.cos(v0) + 0.4 * np.cos(u0) - 0.2 * np.sin(2.0 * u0) * np.sin(v0))
                for u0, v0 in zip([0.5, 1.2, 2.3], [0.4, 2.1, 5.0])
            ],
        },
        "scattered_sphere": {
            "theta": sth.tolist(),
            "phi": sph.tolist(),
            "r": sval.tolist(),
            "w": sw.tolist(),
            "tt": stt.tolist(),
            "tp": stp.tolist(),
            "q_theta": [0.8, 1.5, 2.4],
            "q_phi": [0.7, 2.5, 4.9],
            "lsq_knots": [lsq_sph.get_knots()[0].tolist(), lsq_sph.get_knots()[1].tolist()],
            "lsq_ev": lsq_sph.ev([0.8, 1.5, 2.4], [0.7, 2.5, 4.9]).tolist(),
            "exact": [
                float(np.sin(t0) * np.cos(p0) + 0.5 * np.cos(t0))
                for t0, p0 in zip([0.8, 1.5, 2.4], [0.7, 2.5, 4.9])
            ],
        },
    }

    out_path = pathlib.Path(__file__).with_name("parity-1642-ref.json")
    out_path.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
