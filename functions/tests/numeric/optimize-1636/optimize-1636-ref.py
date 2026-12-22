#!/usr/bin/env python3
"""Generate pinned SciPy 1.18.1 / NumPy 2.5.5 oracle fixtures for issue #1636 (FN-NUM-3)."""

import json
import math
from pathlib import Path

import numpy as np
import scipy
import scipy.optimize as opt


def generate() -> dict:
    data: dict = {
        "scipy": scipy.__version__,
        "numpy": np.__version__,
    }

    # 1. Rosenbrock family
    rosen_pts = [
        [],
        [3.5],
        [1.0, 1.0],
        [-1.2, 1.0],
        [0.5, 1.2, -0.3],
        [0.0, 0.0, 0.0, 0.0],
        [1.1, -0.4, 0.8, 1.5, -0.2],
    ]
    data["rosen"] = []
    for pt in rosen_pts:
        x = np.array(pt, dtype=float)
        p = np.array([(-1.0) ** i * (i + 1) * 0.5 for i in range(len(pt))], dtype=float)
        data["rosen"].append({
            "x": pt,
            "p": p.tolist(),
            "val": float(opt.rosen(x)),
            "der": opt.rosen_der(x).tolist() if len(pt) >= 2 else [0.0] * len(pt),
            "hess": opt.rosen_hess(x).tolist() if len(pt) >= 2 else ([[0.0]] if len(pt) == 1 else []),
            "hessProd": opt.rosen_hess_prod(x, p).tolist() if len(pt) >= 2 else [0.0] * len(pt),
        })

    # 2. check_grad & bracket & line_search
    cg_pt = np.array([1.5, -0.5, 0.25])
    data["checkGrad"] = {
        "x0": cg_pt.tolist(),
        "rosenErr": float(opt.check_grad(opt.rosen, opt.rosen_der, cg_pt)),
    }

    br1 = opt.bracket(lambda x: (x - 3.5) ** 2 + 1.0, xa=0.0, xb=1.0)
    br2 = opt.bracket(lambda x: x ** 4 - 4.0 * x + 2.0, xa=-2.0, xb=-1.0)
    data["bracket"] = {
        "quad": [float(br1[0]), float(br1[1]), float(br1[2]), float(br1[3]), float(br1[4]), float(br1[5]), int(br1[6])],
        "quartic": [float(br2[0]), float(br2[1]), float(br2[2]), float(br2[3]), float(br2[4]), float(br2[5]), int(br2[6])],
    }

    ls_x = np.array([-1.2, 1.0])
    ls_p = -opt.rosen_der(ls_x)
    ls_p = ls_p / np.linalg.norm(ls_p)
    ls = opt.line_search(opt.rosen, opt.rosen_der, ls_x, ls_p)
    data["lineSearch"] = {
        "x": ls_x.tolist(),
        "p": ls_p.tolist(),
        "alpha": float(ls[0]),
        "fval": float(ls[3]),
        "oldFval": float(ls[4]),
    }

    # 3. HessianUpdateStrategy: BFGS, SR1, LbfgsInvHessProduct
    s_steps = [[1.0, 0.5], [0.2, -0.3]]
    y_steps = [[2.0, 1.5], [0.4, -0.5]]

    b_hess = opt.BFGS()
    b_hess.initialize(2, "hess")
    for s, y in zip(s_steps, y_steps):
        b_hess.update(np.array(s), np.array(y))

    b_inv = opt.BFGS()
    b_inv.initialize(2, "inv_hess")
    for s, y in zip(s_steps, y_steps):
        b_inv.update(np.array(s), np.array(y))

    b_damp = opt.BFGS(exception_strategy="damp_update")
    b_damp.initialize(2, "hess")
    b_damp.update(np.array([1.0, 0.0]), np.array([-0.5, 0.2]))

    sr1_h = opt.SR1()
    sr1_h.initialize(2, "hess")
    for s, y in zip(s_steps, y_steps):
        sr1_h.update(np.array(s), np.array(y))

    sr1_inv = opt.SR1()
    sr1_inv.initialize(2, "inv_hess")
    for s, y in zip(s_steps, y_steps):
        sr1_inv.update(np.array(s), np.array(y))

    lbfgs_op = opt.LbfgsInvHessProduct(np.array(s_steps), np.array(y_steps))
    probe = np.array([1.3, -0.7])
    data["hessianUpdates"] = {
        "sk": s_steps,
        "yk": y_steps,
        "probe": probe.tolist(),
        "bfgsHess": b_hess.get_matrix().tolist(),
        "bfgsInv": b_inv.get_matrix().tolist(),
        "bfgsDamp": b_damp.get_matrix().tolist(),
        "sr1Hess": sr1_h.get_matrix().tolist(),
        "sr1Inv": sr1_inv.get_matrix().tolist(),
        "lbfgsDense": lbfgs_op.todense().tolist(),
        "lbfgsMatvec": lbfgs_op.matvec(probe).tolist(),
    }

    # 4. Scalar root finding & 1-D minimization
    f_dottie = lambda x: math.cos(x) - x
    f_cubic = lambda x: x ** 3 - 2.0 * x - 5.0
    f_exp = lambda x: math.exp(-x) - x
    data["scalarRoots"] = {
        "dottie": {
            "bisect": float(opt.bisect(f_dottie, 0.0, 1.0)),
            "brenth": float(opt.brenth(f_dottie, 0.0, 1.0)),
            "toms748": float(opt.toms748(f_dottie, 0.0, 1.0)),
            "rootScalar": float(opt.root_scalar(f_dottie, bracket=[0.0, 1.0], method="brentq").root),
        },
        "cubic": {
            "bisect": float(opt.bisect(f_cubic, 2.0, 3.0)),
            "brenth": float(opt.brenth(f_cubic, 2.0, 3.0)),
            "toms748": float(opt.toms748(f_cubic, 2.0, 3.0)),
        },
        "exp": {
            "brenth": float(opt.brenth(f_exp, 0.0, 1.0)),
            "toms748": float(opt.toms748(f_exp, 0.0, 1.0)),
        },
        "golden": float(opt.golden(lambda x: (x - 2.25) ** 2 + 1.0, brack=(0.0, 5.0))),
    }

    # 5. Multivariate minimize methods
    res_lbfgsb = opt.minimize(opt.rosen, [-1.0, 1.0], method="L-BFGS-B", bounds=[(-2.0, 0.5), (-2.0, 2.0)])
    res_slsqp = opt.minimize(
        lambda v: (v[0] - 1.0) ** 2 + (v[1] - 2.5) ** 2,
        [2.0, 0.0],
        method="SLSQP",
        bounds=[(0.0, None), (0.0, None)],
        constraints=[
            {"type": "ineq", "fun": lambda v: v[0] - 2.0 * v[1] + 2.0},
            {"type": "ineq", "fun": lambda v: -v[0] - 2.0 * v[1] + 6.0},
            {"type": "ineq", "fun": lambda v: -v[0] + 2.0 * v[1] + 2.0},
        ],
    )
    res_eq = opt.minimize(
        lambda v: v[0] ** 2 + 2.0 * v[1] ** 2 + 3.0 * v[2] ** 2,
        [1.0, 1.0, 1.0],
        method="SLSQP",
        constraints=[{"type": "eq", "fun": lambda v: v[0] + v[1] + v[2] - 1.0}],
    )
    data["minimize"] = {
        "lbfgsbBoundedRosen": {"x": res_lbfgsb.x.tolist(), "fun": float(res_lbfgsb.fun)},
        "slsqpPoly": {"x": res_slsqp.x.tolist(), "fun": float(res_slsqp.fun)},
        "slsqpEq": {"x": res_eq.x.tolist(), "fun": float(res_eq.fun)},
    }

    # 6. curve_fit (unweighted, 1-D sigma abs/rel, 2-D covariance sigma, bounded)
    xs = np.array([0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0])
    ys = np.array([2.52, 1.93, 1.54, 1.15, 0.94, 0.69, 0.58, 0.42, 0.35])
    sigma_1d = np.array([0.1, 0.12, 0.08, 0.15, 0.1, 0.09, 0.11, 0.07, 0.08])
    cov_2d = np.diag(sigma_1d ** 2)
    for i in range(len(xs) - 1):
        cov_2d[i, i + 1] = cov_2d[i + 1, i] = 0.2 * sigma_1d[i] * sigma_1d[i + 1]

    model = lambda x, a, b: a * np.exp(-b * x)
    popt0, pcov0 = opt.curve_fit(model, xs, ys, p0=[1.0, 0.5])
    popt_rel, pcov_rel = opt.curve_fit(model, xs, ys, p0=[1.0, 0.5], sigma=sigma_1d, absolute_sigma=False)
    popt_abs, pcov_abs = opt.curve_fit(model, xs, ys, p0=[1.0, 0.5], sigma=sigma_1d, absolute_sigma=True)
    popt_2d, pcov_2d = opt.curve_fit(model, xs, ys, p0=[1.0, 0.5], sigma=cov_2d, absolute_sigma=True)
    popt_bnd, pcov_bnd = opt.curve_fit(model, xs, ys, p0=[1.5, 0.3], bounds=([0.0, 0.0], [2.2, 0.4]))

    data["curveFit"] = {
        "xs": xs.tolist(),
        "ys": ys.tolist(),
        "sigma1d": sigma_1d.tolist(),
        "cov2d": cov_2d.tolist(),
        "unweighted": {"popt": popt0.tolist(), "pcov": pcov0.tolist()},
        "sigmaRel": {"popt": popt_rel.tolist(), "pcov": pcov_rel.tolist()},
        "sigmaAbs": {"popt": popt_abs.tolist(), "pcov": pcov_abs.tolist()},
        "sigma2d": {"popt": popt_2d.tolist(), "pcov": pcov_2d.tolist()},
        "bounded": {"popt": popt_bnd.tolist(), "pcov": pcov_bnd.tolist()},
    }

    # 7. least_squares (robust losses on outlier-contaminated data + bounded TRF/dogbox)
    t_lsq = np.array([0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0])
    y_lsq = np.array([1.0, 3.0, 5.0, 7.0, 25.0, 11.0, 13.0, 15.0])  # outlier at t=4
    res_fn = lambda p: p[0] * t_lsq + p[1] - y_lsq
    robust = {}
    for loss_name in ["linear", "soft_l1", "huber", "cauchy", "arctan"]:
        r = opt.least_squares(res_fn, [1.0, 0.0], loss=loss_name, f_scale=1.0)
        robust[loss_name] = {"x": r.x.tolist(), "cost": float(r.cost)}
    r_trf_bnd = opt.least_squares(
        lambda p: np.array([1.0 - p[0], 10.0 * (p[1] - p[0] ** 2)]),
        [-1.0, 1.0],
        bounds=([-2.0, -2.0], [0.5, 2.0]),
        method="trf",
    )
    r_dogbox = opt.least_squares(
        lambda p: np.array([1.0 - p[0], 10.0 * (p[1] - p[0] ** 2)]),
        [-1.0, 1.0],
        bounds=([-2.0, -2.0], [0.5, 2.0]),
        method="dogbox",
    )
    data["leastSquares"] = {
        "t": t_lsq.tolist(),
        "y": y_lsq.tolist(),
        "robust": robust,
        "trfBounded": {"x": r_trf_bnd.x.tolist(), "cost": float(r_trf_bnd.cost)},
        "dogboxBounded": {"x": r_dogbox.x.tolist(), "cost": float(r_dogbox.cost)},
    }

    # 8. lsq_linear (trf & bvls) + lsqlin + mldivide
    A_lin = np.array([
        [1.0, 2.0, -1.0],
        [2.0, -1.0, 3.0],
        [-1.0, 3.0, 2.0],
        [3.0, 1.0, 1.0],
    ])
    b_lin = np.array([4.0, 1.0, 5.0, 2.0])
    lb_lin = np.array([0.0, -1.0, 0.0])
    ub_lin = np.array([1.0, 1.0, 0.8])
    ll_trf = opt.lsq_linear(A_lin, b_lin, bounds=(lb_lin, ub_lin), method="trf")
    ll_bvls = opt.lsq_linear(A_lin, b_lin, bounds=(lb_lin, ub_lin), method="bvls")
    data["lsqLinear"] = {
        "A": A_lin.tolist(),
        "b": b_lin.tolist(),
        "lb": lb_lin.tolist(),
        "ub": ub_lin.tolist(),
        "trf": {"x": ll_trf.x.tolist(), "cost": float(ll_trf.cost)},
        "bvls": {"x": ll_bvls.x.tolist(), "cost": float(ll_bvls.cost)},
    }

    # lsqlin reference via SciPy SLSQP
    C_ql = np.array([[2.0, 1.0], [1.0, 3.0], [1.0, -1.0]])
    d_ql = np.array([4.0, 5.0, 0.0])
    A_ineq = np.array([[1.0, 1.0]])
    b_ineq = np.array([1.8])
    res_lsqlin = opt.minimize(
        lambda x: 0.5 * float(np.sum((C_ql @ x - d_ql) ** 2)),
        [0.0, 0.0],
        method="SLSQP",
        bounds=[(0.0, None), (0.0, None)],
        constraints=[{"type": "ineq", "fun": lambda x: b_ineq[0] - float(A_ineq[0] @ x)}],
        tol=1e-12,
    )
    data["lsqlin"] = {
        "C": C_ql.tolist(),
        "d": d_ql.tolist(),
        "A": A_ineq.tolist(),
        "b": b_ineq.tolist(),
        "x": res_lsqlin.x.tolist(),
        "resnorm": float(np.sum((C_ql @ res_lsqlin.x - d_ql) ** 2)),
    }

    # mldivide references
    A_sq = np.array([[3.0, 1.0, -1.0], [2.0, 4.0, 1.0], [-1.0, 2.0, 5.0]])
    b_sq = np.array([4.0, 1.0, 1.0])
    B_multi = np.array([[4.0, 1.0], [1.0, 2.0], [1.0, 3.0]])
    A_under = np.array([[1.0, 2.0, 3.0], [4.0, 5.0, 6.0]])
    b_under = np.array([1.0, 2.0])
    data["mldivide"] = {
        "A_sq": A_sq.tolist(),
        "b_sq": b_sq.tolist(),
        "x_sq": np.linalg.solve(A_sq, b_sq).tolist(),
        "B_multi": B_multi.tolist(),
        "X_multi": np.linalg.solve(A_sq, B_multi).tolist(),
        "A_over": A_lin.tolist(),
        "b_over": b_lin.tolist(),
        "x_over": np.linalg.lstsq(A_lin, b_lin, rcond=None)[0].tolist(),
        "A_under": A_under.tolist(),
        "b_under": b_under.tolist(),
        "x_under": np.linalg.lstsq(A_under, b_under, rcond=None)[0].tolist(),
    }

    # 9. Nonlinear systems
    sys_fn = lambda v: np.array([v[0] + 0.5 * (v[0] - v[1]) ** 3 - 1.0, 0.5 * (v[1] - v[0]) ** 3 + v[1]])
    r_sys = opt.root(sys_fn, [0.0, 0.0], method="hybr")
    data["nonlinSystem"] = {"x": r_sys.x.tolist()}

    # 10. isotonic_regression
    y_iso1 = [5.0, 1.0, 2.0, 8.0, 4.0, 6.0]
    w_iso1 = [1.0, 2.0, 1.0, 3.0, 1.0, 1.0]
    iso1 = opt.isotonic_regression(y_iso1, weights=w_iso1, increasing=True)
    iso2 = opt.isotonic_regression([1.0, 5.0, 2.0, 8.0, 4.0], increasing=False)
    iso3 = opt.isotonic_regression([3.0, 1.0, 2.0, 7.0, 5.0, 4.0, 9.0], increasing=True)
    data["isotonic"] = {
        "weightedInc": {"y": y_iso1, "w": w_iso1, "x": iso1.x.tolist(), "weights": iso1.weights.tolist(), "blocks": iso1.blocks.tolist()},
        "dec": {"y": [1.0, 5.0, 2.0, 8.0, 4.0], "x": iso2.x.tolist(), "weights": iso2.weights.tolist(), "blocks": iso2.blocks.tolist()},
        "unweightedInc": {"y": [3.0, 1.0, 2.0, 7.0, 5.0, 4.0, 9.0], "x": iso3.x.tolist(), "weights": iso3.weights.tolist(), "blocks": iso3.blocks.tolist()},
    }

    # 11. Laguerre polynomial roots (ascending coefficients)
    p1_asc = [-6.0, 11.0, -6.0, 1.0]  # (x-1)(x-2)(x-3)
    p2_asc = [1.0, 0.0, 1.0]          # x^2 + 1 -> +/- i
    p3_asc = [5.0, -2.0, 1.0]         # x^2 - 2x + 5 -> 1 +/- 2i
    data["laguerre"] = {
        "realCubic": {"coeffsAsc": p1_asc, "roots": sorted([[float(r.real), float(r.imag)] for r in np.roots(p1_asc[::-1])])},
        "imagQuad": {"coeffsAsc": p2_asc, "roots": sorted([[float(r.real), float(r.imag)] for r in np.roots(p2_asc[::-1])])},
        "complexQuad": {"coeffsAsc": p3_asc, "roots": sorted([[float(r.real), float(r.imag)] for r in np.roots(p3_asc[::-1])])},
    }

    # 12. Guided filter exact NumPy reference
    def box1d(a: np.ndarray, r: int) -> np.ndarray:
        out = np.zeros_like(a)
        for i in range(len(a)):
            lo = max(0, i - r)
            hi = min(len(a) - 1, i + r)
            out[i] = np.mean(a[lo : hi + 1])
        return out

    def box2d(img: np.ndarray, r: int) -> np.ndarray:
        h, w = img.shape
        out = np.zeros_like(img)
        for i in range(h):
            r0, r1 = max(0, i - r), min(h - 1, i + r)
            for j in range(w):
                c0, c1 = max(0, j - r), min(w - 1, j + r)
                out[i, j] = np.mean(img[r0 : r1 + 1, c0 : c1 + 1])
        return out

    sig1d = np.array([0.0, 0.1, 0.05, 1.0, 1.1, 0.95, 1.05, 0.0, 0.05])
    mI = box1d(sig1d, 1)
    vI = box1d(sig1d * sig1d, 1) - mI * mI
    a1 = vI / (vI + 0.02)
    b1 = mI - a1 * mI
    gf1d = box1d(a1, 1) * sig1d + box1d(b1, 1)

    img2d = np.array([
        [0.0, 0.1, 1.0, 1.1],
        [0.05, 0.0, 0.95, 1.0],
        [0.0, 0.05, 1.05, 0.95],
        [0.1, 0.0, 1.0, 1.05],
    ])
    mI2 = box2d(img2d, 1)
    vI2 = box2d(img2d * img2d, 1) - mI2 * mI2
    a2 = vI2 / (vI2 + 0.01)
    b2 = mI2 - a2 * mI2
    gf2d = box2d(a2, 1) * img2d + box2d(b2, 1)
    data["guidedFilter"] = {
        "sig1d": sig1d.tolist(),
        "out1d": gf1d.tolist(),
        "img2d": img2d.tolist(),
        "out2d": gf2d.tolist(),
    }

    # 13. Exact discrete 2-D Poisson reference for multigrid & relax (9x9 grid, u=0 on boundary)
    N = 9
    h = 1.0 / (N - 1)
    rhs = np.zeros((N, N))
    for i in range(1, N - 1):
        for j in range(1, N - 1):
            x = i * h
            y = j * h
            rhs[i, j] = -2.0 * (math.pi ** 2) * math.sin(math.pi * x) * math.sin(math.pi * y)
    # Solve exact discrete 5-point linear system for interior (N-2)x(N-2)
    m_int = N - 2
    L = np.zeros((m_int * m_int, m_int * m_int))
    b_p = np.zeros(m_int * m_int)
    for i in range(m_int):
        for j in range(m_int):
            idx = i * m_int + j
            L[idx, idx] = -4.0 / (h * h)
            if i > 0:
                L[idx, (i - 1) * m_int + j] = 1.0 / (h * h)
            if i < m_int - 1:
                L[idx, (i + 1) * m_int + j] = 1.0 / (h * h)
            if j > 0:
                L[idx, i * m_int + (j - 1)] = 1.0 / (h * h)
            if j < m_int - 1:
                L[idx, i * m_int + (j + 1)] = 1.0 / (h * h)
            b_p[idx] = rhs[i + 1, j + 1]
    u_int = np.linalg.solve(L, b_p).reshape((m_int, m_int))
    u_exact = np.zeros((N, N))
    u_exact[1:-1, 1:-1] = u_int
    data["poisson"] = {
        "N": N,
        "rhs": rhs.tolist(),
        "uDiscrete": u_exact.tolist(),
    }

    return data


if __name__ == "__main__":
    out_path = Path(__file__).with_name("optimize-1636-ref.json")
    payload = generate()
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} (scipy={payload['scipy']}, numpy={payload['numpy']})")
