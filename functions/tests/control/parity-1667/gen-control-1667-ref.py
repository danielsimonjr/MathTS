#!/usr/bin/env python3
"""
Reference values for issue #1667 (system-model functions with Mathematica names).

There is no Mathematica kernel here, so the values come from SciPy, SymPy, python-control
(with slycot) and direct NumPy formulas for the documented definitions.

Run from the repository root:
  python functions/tests/control/parity-1667/gen-control-1667-ref.py
"""

import json
import math
from pathlib import Path

import control
import numpy as np
import scipy
import slycot
import sympy as sp
from scipy import integrate, linalg

HERE = Path(__file__).parent
PTS = np.array([0.1j, 1j, 3j, 0.5 + 2j])


def resp(a, b, c, d, pts=PTS):
    a, b, c, d = (np.atleast_2d(np.asarray(v, float)) for v in (a, b, c, d))
    return pack([d + c @ np.linalg.solve(s * np.eye(len(a)) - a, b) for s in pts])


def pack(Hs):
    return {"re": [np.atleast_2d(h).real.flatten("F").tolist() for h in Hs],
            "im": [np.atleast_2d(h).imag.flatten("F").tolist() for h in Hs]}


def cz(z):
    z = np.asarray(z, complex)
    return {"re": z.real.tolist(), "im": z.imag.tolist()}


def g(num, den):
    return lambda s: np.polyval(num, s) / np.polyval(den, s)


def carleman(order):
    """Carleman matrices by polynomial expansion with SymPy."""
    x1, x2, u = sp.symbols("x1 x2 u")
    f = [-x1 + x1 * x2 + (1 + x2) * u, sp.sin(x1) - 2 * x2 + x1 ** 2 * u]
    y = sp.exp(x1) + x2 ** 2 - 1
    x = (x1, x2)

    def series(e):
        t = sp.symbols("t")
        e = sp.series(e.subs({v: t * v for v in x}, simultaneous=True), t, 0, order + 1).removeO()
        return sp.expand(e.subs(t, 1))

    exps = [(d - k, k) for d in range(1, order + 1) for k in range(d + 1)]

    def coef(e, p):
        return float(sp.Poly(sp.expand(e), x1, x2).coeff_monomial(x1 ** p[0] * x2 ** p[1]))

    A, N, B = [], [], []
    for p in exps:
        mono = x1 ** p[0] * x2 ** p[1]
        dz = sum(sp.diff(mono, v) * fi for v, fi in zip(x, f))
        drift, gain = series(dz.subs(u, 0)), series(sp.diff(dz, u))
        A.append([coef(drift, q) for q in exps])
        N.append([coef(gain, q) for q in exps])
        B.append([coef(gain, (0, 0))])
    ys = series(y)
    return {"exponents": exps, "A": A, "N": N, "B": B, "C": [coef(ys, q) for q in exps]}


def ekf_reference(f, h, F, H, x, P, Q, R, ys, u):
    out = []
    for y in ys:
        Fk = F(x, u)
        x, P = f(x, u), Fk @ P @ Fk.T + Q
        pred = x.copy(), P.copy()
        Hk = H(x)
        S = Hk @ P @ Hk.T + R
        K = P @ Hk.T @ np.linalg.inv(S)
        x = x + K @ (y - h(x))
        P = P - K @ S @ K.T
        out.append({"xp": pred[0].tolist(), "Pp": pred[1].tolist(), "x": x.tolist(), "P": P.tolist()})
    return out


def ukf_reference(f, h, x, P, Q, R, ys, u, alpha, beta, kappa):
    n = len(x)
    lam = alpha ** 2 * (n + kappa) - n
    wm = np.full(2 * n + 1, 1 / (2 * (n + lam)))
    wc = wm.copy()
    wm[0] = lam / (n + lam)
    wc[0] = wm[0] + 1 - alpha ** 2 + beta

    def sigma(x, P):
        c = np.linalg.cholesky((n + lam) * P)
        return np.array([x] + [x + c[:, i] for i in range(n)] + [x - c[:, i] for i in range(n)])

    out = []
    for y in ys:
        X = np.array([f(s, u) for s in sigma(x, P)])
        x = wm @ X
        P = (X - x).T @ np.diag(wc) @ (X - x) + Q
        pred = x.copy(), P.copy()
        X = sigma(x, P)
        Y = np.array([h(s) for s in X])
        yh = wm @ Y
        S = (Y - yh).T @ np.diag(wc) @ (Y - yh) + R
        K = (X - x).T @ np.diag(wc) @ (Y - yh) @ np.linalg.inv(S)
        x = x + K @ (y - yh)
        P = P - K @ S @ K.T
        out.append({"xp": pred[0].tolist(), "Pp": pred[1].tolist(), "x": x.tolist(), "P": P.tolist()})
    return out


def main():
    R = {"versions": {"numpy": np.__version__, "scipy": scipy.__version__, "sympy": sp.__version__,
                      "control": control.__version__, "slycot": slycot.__version__},
         "s": cz(PTS)}
    A = np.array([[-1, 0.5, 0, 0.2], [-0.3, -2, 1, 0], [0, -1, -0.5, 0.4], [0.1, 0, -0.6, -3]])
    B = np.array([[1, 0], [0, 1], [0.5, -1], [0, 2]], float)
    C = np.array([[1, 0, 0, 1], [0, 1, -1, 0]], float)
    D = np.array([[0, 0], [0.1, 0]])
    R["M"] = {"a": A.tolist(), "b": B.tolist(), "c": C.tolist(), "d": D.tolist()}

    R["carleman"] = carleman(3)
    wc = linalg.solve_continuous_lyapunov(A, -B @ B.T)
    wo = linalg.solve_continuous_lyapunov(A.T, -C.T @ C)
    R["gramian"] = {"c": wc.tolist(), "o": wo.tolist(),
                    "hsv": np.sort(np.sqrt(np.linalg.eigvals(wc @ wo).real))[::-1].tolist()}

    # Sampled estimator and regulator designs, W and V as intensities
    ts = 0.2
    W, V = np.diag([2.0, 1.0]), np.array([[1, 0.1], [0.1, 0.5]])
    ad = linalg.expm(A * ts)
    qd, _ = integrate.quad_vec(lambda t: linalg.expm(A * t) @ B @ W @ B.T @ linalg.expm(A.T * t), 0, ts,
                               epsabs=1e-15, epsrel=1e-14)
    P = linalg.solve_discrete_are(ad.T, C.T, qd, V / ts)
    K = P @ C.T @ np.linalg.inv(C @ P @ C.T + V / ts)
    R["discreteEstimator"] = {"W": W.tolist(), "V": V.tolist(), "prediction": (ad @ K).tolist(),
                              "current": K.tolist()}
    aug = np.block([[A, B], [np.zeros((2, 6))]])
    w = linalg.block_diag(np.eye(4), np.diag([1.0, 2]))
    qs, _ = integrate.quad_vec(lambda t: linalg.expm(aug * t).T @ w @ linalg.expm(aug * t), 0, ts,
                               epsabs=1e-15, epsrel=1e-14)
    bd = linalg.expm(aug * ts)[:4, 4:]
    X = linalg.solve_discrete_are(ad, bd, qs[:4, :4], qs[4:, 4:], s=qs[:4, 4:])
    R["discreteRegulator"] = np.linalg.solve(qs[4:, 4:] + bd.T @ X @ bd, bd.T @ X @ ad + qs[4:, :4]).tolist()
    P = linalg.solve_continuous_are(A.T, C.T, B @ W @ B.T, V)
    H = np.array([[0.1, 0], [0, 0.2]])
    P2 = linalg.solve_continuous_are(A.T, C.T, B @ W @ B.T, V, s=B @ H)
    # y = C x + D w + v with D = 0 here
    R["estimatorGains"] = {"L": (P @ C.T @ np.linalg.inv(V)).tolist(), "H": H.tolist(),
                           "LH": ((P2 @ C.T + B @ H) @ np.linalg.inv(V)).tolist()}
    q = np.diag([3.0, 1.0])
    X = linalg.solve_continuous_are(A, B, C.T @ q @ C, np.eye(2) + D.T @ q @ D, s=C.T @ q @ D)
    R["outputRegulator"] = np.linalg.solve(np.eye(2) + D.T @ q @ D, B.T @ X + D.T @ q @ C).tolist()
    Ld, Lk = np.array([[1, 0], [0, 1], [0.5, 0.5], [0.2, 0]]), np.array([[1, 0, 0.5, 0], [0, 0.4, 0, 1.0]])
    R["regulator"] = {"L": Ld.tolist(), "K": Lk.tolist(),
                      "resp": resp(A - B @ Lk - Ld @ C + Ld @ D @ Lk, Ld, -Lk, np.zeros((2, 2))),
                      "poles": cz(np.r_[np.linalg.eigvals(A - B @ Lk), np.linalg.eigvals(A - Ld @ C)])}

    # LQG regulator on a plant with two controls and one noise input
    Bw = np.array([[1], [0], [1], [0]], float)
    X = linalg.solve_continuous_are(A, B, np.eye(4), np.diag([1.0, 2]))
    k = np.linalg.solve(np.diag([1.0, 2]), B.T @ X)
    P = linalg.solve_continuous_are(A.T, C.T, 2 * Bw @ Bw.T, V)
    ell = P @ C.T @ np.linalg.inv(V)
    R["lqg"] = {"Bw": Bw.tolist(), "K": k.tolist(), "L": ell.tolist(),
                "resp": resp(A - B @ k - ell @ C + ell @ D @ k, ell, -k, np.zeros((2, 2)))}

    # Francis equations of the output regulator by a Kronecker system
    a, b = np.array([[0, 1], [-2, -1.0]]), np.array([[0], [1.0]])
    p, s = np.array([[0, 0], [0.5, 0.2]]), np.array([[0, 2.0], [-2, 0]])
    c, qw = np.array([[1.0, 0]]), np.array([[-1.0, 0.3]])
    I2 = np.eye(2)
    top = np.hstack([np.kron(s.T, I2) - np.kron(I2, a), -np.kron(I2, b)])
    bot = np.hstack([np.kron(I2, c), np.zeros((2, 2))])
    sol = np.linalg.solve(np.vstack([top, bot]), np.r_[p.flatten("F"), -qw.flatten("F")])
    Pi, Ga = sol[:4].reshape(2, 2, order="F"), sol[4:].reshape(1, 2, order="F")
    kk = control.place(a, b, [-2, -3])
    R["francis"] = {"A": a.tolist(), "B": b.tolist(), "P": p.tolist(), "S": s.tolist(), "C": c.tolist(),
                    "Q": qw.tolist(), "Pi": Pi.tolist(), "Gamma": Ga.tolist(),
                    "K": np.asarray(kk).tolist(), "L": (Ga + kk @ Pi).tolist()}

    # Margins of a conditionally stable loop
    num, den = np.poly([-1, -1]) * 6, np.poly([0, 0, 0, -8, -9]) / 72
    gm, pm, _, wpc, wgc, _ = control.stability_margins(control.tf(num, den), returnall=True)
    R["margins"] = {"num": num.tolist(), "den": den.tolist(), "gm": np.array(gm).tolist(),
                    "wg": np.array(wpc).tolist(), "pm": np.radians(pm).tolist(), "wp": np.array(wgc).tolist()}

    # Nonlinear simulation: damped pendulum with torque
    def pend(t, x, u):
        return [x[1], -9.81 * math.sin(x[0]) - 0.5 * x[1] + u]

    t = np.linspace(0, 2, 9)
    r = integrate.solve_ivp(lambda t, x: pend(t, x, math.cos(3 * t)), (0, 2), [0.5, 0], method="DOP853",
                            t_eval=t, rtol=1e-13, atol=1e-14)
    R["pendulum"] = {"t": t.tolist(), "x": r.y.T.tolist()}

    # Discrete regulator for the Q-learning test
    a, b = np.array([[1.1, 0.2], [0, 0.9]]), np.array([[0], [1.0]])
    X = linalg.solve_discrete_are(a, b, np.eye(2), np.eye(1), s=np.array([[0.1], [0]]))
    R["training"] = {"A": a.tolist(), "B": b.tolist(),
                     "K": np.linalg.solve(np.eye(1) + b.T @ X @ b, b.T @ X @ a + np.array([[0.1, 0]])).tolist(),
                     "H": np.block([[np.eye(2) + a.T @ X @ a, a.T @ X @ b + np.array([[0.1], [0]])],
                                    [b.T @ X @ a + np.array([[0.1, 0]]), np.eye(1) + b.T @ X @ b]]).tolist()}

    # Recursive filters on a sampled Van der Pol oscillator with range-type measurements
    dt = 0.1
    f = lambda x, u: np.array([x[0] + dt * x[1], x[1] + dt * ((1 - x[0] ** 2) * x[1] - x[0] + u)])
    F = lambda x, u: np.array([[1, dt], [dt * (-2 * x[0] * x[1] - 1), 1 + dt * (1 - x[0] ** 2)]])
    h = lambda x: np.array([math.hypot(x[0], 1.0), x[1]])
    H = lambda x: np.array([[x[0] / math.hypot(x[0], 1.0), 0], [0, 1.0]])
    Q, V = np.array([[0.02, 0.005], [0.005, 0.03]]), np.diag([0.05, 0.1])
    rng = np.random.default_rng(3)
    x, ys = np.array([2.0, 0.0]), []
    for _ in range(12):
        x = f(x, 0.3) + np.linalg.cholesky(Q) @ rng.standard_normal(2)
        ys.append(h(x) + np.sqrt(np.diag(V)) * rng.standard_normal(2))
    x0, P0 = np.array([1.5, 0.5]), np.array([[0.4, 0.1], [0.1, 0.3]])
    R["filters"] = {"Q": Q.tolist(), "R": V.tolist(), "ys": np.array(ys).tolist(), "x0": x0.tolist(), "P0": P0.tolist(),
                    "ekf": ekf_reference(f, h, F, H, x0, P0, Q, V, ys, 0.3),
                    "ukf": ukf_reference(f, h, x0, P0, Q, V, ys, 0.3, 0.5, 2, 0)}

    # Kalman filter of a scalar linear model, the limit of the particle filter
    m, v, kf = 0.0, 1.0, []
    for y in (0.4, 0.9, 0.2, -0.3, 0.6):
        m, v = 0.9 * m, 0.81 * v + 0.09
        k = v / (v + 0.04)
        m, v = m + k * (y - m), (1 - k) * v
        kf.append([m, v])
    R["scalarKalman"] = kf

    # Delay models as exact frequency responses
    p0, ctl = g([2], [1, 1]), g([1.5, 1], [1, 0])
    R["smith"] = {
        "compensator": pack([np.array(ctl(s) / (1 + ctl(s) * p0(s) * (1 - np.exp(-0.7 * s)))) for s in PTS]),
        "closed": pack([np.array(np.exp(-0.7 * s) * ctl(s) * p0(s) / (1 + ctl(s) * p0(s))) for s in PTS])}
    n3, d3 = control.pade(0.7, 3)
    R["delay"] = {"pure": pack([np.array(np.exp(-0.7 * s)) for s in PTS]),
                  "pade": pack([np.array(g(n3, d3)(s) * p0(s)) for s in PTS])}

    # Interconnections of transfer functions
    G1, G2 = g([1, 2], [1, 3, 5]), g([3], [1, 0.5])
    R["network"] = {
        "loop": pack([np.array([[G1(s) * G2(s) / (1 + 0.5 * G1(s) * G2(s)), G2(s) / (1 + 0.5 * G1(s) * G2(s))]])
                      for s in PTS]),
        "parallel": pack([np.array(G1(s) + G2(s)) for s in PTS]),
        "merge": pack([np.diag([G1(s), G2(s)]) for s in PTS])}
    H = [D + C @ np.linalg.solve(s * np.eye(4) - A, B) for s in PTS]
    R["pairs"] = pack([np.array([[h[0, 0], h[0, 1], 0], [h[1, 0], h[1, 1] + G2(s), G2(s) * 0]])[:, :2]
                       for h, s in zip(H, PTS)])
    R["tustin"] = pack([np.atleast_2d(g([1, 1], [21, -19])((1 + s * 0.05) / (1 - s * 0.05))) for s in PTS])

    # Input-output linearization of a two-input robot arm by SymPy
    x = sp.symbols("x1:5")
    f = sp.Matrix([x[1], -sp.sin(x[0]) + x[2] * x[3], x[3], -x[0] * x[3] ** 2])
    gm_ = sp.Matrix([[0, 0], [1, x[0]], [0, 0], [sp.cos(x[0]), 2]])
    y = sp.Matrix([x[0], x[2]])
    lf = y.jacobian(x) * f
    dec = lf.jacobian(x) * gm_
    lf2 = lf.jacobian(x) * f
    beta = dec.inv()
    alpha = -beta * lf2
    pt = dict(zip(x, (0.3, -0.7, 1.1, 0.4)))
    R["arm"] = {"x": [0.3, -0.7, 1.1, 0.4], "alpha": [float(v) for v in alpha.subs(pt)],
                "beta": np.array(beta.subs(pt)).astype(float).tolist(),
                "decoupling": np.array(dec.subs(pt)).astype(float).tolist()}

    (HERE / "control-1667-ref.json").write_text(json.dumps(R, indent=1) + "\n")


if __name__ == "__main__":
    main()
