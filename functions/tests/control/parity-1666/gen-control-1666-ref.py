#!/usr/bin/env python3
"""
Reference values for issue #1666 that Octave cannot give: SciPy, python-control (with
slycot) and independent NumPy formulas. The plants come from control-1666-octave.json,
so run gen-control-1666-ref.m first.

Run from the repository root:
  python functions/tests/control/parity-1666/gen-control-1666-ref.py
"""

import json
from pathlib import Path

import control
import numpy as np
import scipy
import slycot
from scipy import integrate, linalg, optimize, signal

HERE = Path(__file__).parent
OCT = json.loads((HERE / "control-1666-octave.json").read_text())
PTS = np.array(OCT["s"]["re"]) + 1j * np.array(OCT["s"]["im"])
ZPTS = np.array(OCT["z"]["re"]) + 1j * np.array(OCT["z"]["im"])


def plant(name):
    p = OCT["plants"][name]
    n = len(p["a"])
    d = np.atleast_2d(np.array(p["d"], float))
    return (np.array(p["a"], float), np.array(p["b"], float).reshape(n, -1),
            np.array(p["c"], float).reshape(-1, n), d)


def resp(a, b, c, d, pts, e=None):
    a, b, c, d = (np.atleast_2d(np.asarray(v, float)) for v in (a, b, c, d))
    n = a.shape[0]
    e = np.eye(n) if e is None else e
    H = [d + c @ np.linalg.solve(s * e - a, b) for s in pts]
    return pack(H)


def pack(Hs):
    # Column-major channels, one row per point (the layout of the Octave file).
    return {"re": [h.real.flatten("F").tolist() for h in Hs],
            "im": [h.imag.flatten("F").tolist() for h in Hs]}


def cz(z):
    z = np.asarray(z, complex)
    z = z[np.lexsort((np.round(z.imag, 8), np.round(z.real, 8)))]
    return {"re": z.real.tolist(), "im": z.imag.tolist()}


def modal_part(a, b, c, keep, pts):
    """Sum of the residue terms of the eigenvalues that satisfy keep()."""
    lam, V = np.linalg.eig(a)
    Vi = np.linalg.inv(V)
    out = []
    for s in pts:
        H = np.zeros((c.shape[0], b.shape[1]), complex)
        for i, l in enumerate(lam):
            if keep(l):
                H += np.outer(c @ V[:, i], Vi[i] @ b) / (s - l)
        out.append(H)
    return pack(out)


def hamiltonian_care(a, b, q, r, s=None, g=None, e=None):
    """Stabilizing Riccati solution from the eigenvectors of the Hamiltonian matrix."""
    n = a.shape[0]
    s = np.zeros_like(b) if s is None else s
    g = np.zeros((n, n)) if g is None else g
    e = np.eye(n) if e is None else e
    ei = np.linalg.inv(e)
    a, b, g = ei @ a, ei @ b, ei @ g @ ei.T
    # With Y = E' X E the equation has E = I; Q and S do not change.
    ri = np.linalg.inv(r)
    ah = a - b @ ri @ s.T
    H = np.block([[ah, g - b @ ri @ b.T], [-(q - s @ ri @ s.T), -ah.T]])
    lam, V = np.linalg.eig(H)
    U = V[:, lam.real < 0]
    Y = np.real(U[n:] @ np.linalg.inv(U[:n]))
    X = ei.T @ Y @ ei
    K = ri @ (b.T @ Y + s.T)
    return X, K, lam[lam.real < 0]


def equivalent_cost(a, b, q, r, n, ts):
    """Weights of the sampled cost by adaptive quadrature."""
    nx, nu = b.shape
    aug = np.block([[a, b], [np.zeros((nu, nx + nu))]])
    w = np.block([[q, n], [n.T, r]])

    def f(t):
        e = linalg.expm(aug * t)
        return e.T @ w @ e

    v, _ = integrate.quad_vec(f, 0, ts, epsabs=1e-15, epsrel=1e-14)
    return v[:nx, :nx], v[nx:, nx:], v[:nx, nx:]


def main():
    M, MD, W = plant("M"), plant("MD"), plant("W")
    A, B, C, D = M
    ts = 0.2
    G = control.tf([2, 5], [1, 4, 6, 4])
    R = {"versions": {"numpy": np.__version__, "scipy": scipy.__version__,
                      "control": control.__version__, "slycot": slycot.__version__}}

    # Discretization: SciPy
    R["c2d"] = {}
    for m in ("foh", "impulse"):
        ad, bd, cd, dd, _ = signal.cont2discrete((A, B, C, np.zeros((2, 2)) if m == "impulse" else D), ts, m)
        R["c2d"][m] = resp(ad, bd, cd, dd, ZPTS)

    # Separation: residue sums over the eigenvalues
    R["stabsep"] = {"stable": modal_part(*W[:3], lambda l: l.real < 0, PTS),
                    "unstable": modal_part(*W[:3], lambda l: l.real >= 0, PTS)}
    lam = np.linalg.eigvals(A)
    cut = 1.2  # between the real mode 0.93 and the pair of modulus 1.57
    R["freqsep"] = {"poles": cz(lam), "cut": cut,
                    "fast": modal_part(A, B, C, lambda l: abs(l) >= cut, PTS)}
    lamd = np.linalg.eigvals(MD[0])
    R["stabsepD"] = {"poles": cz(lamd)}

    # Companion forms
    a, b = W[0], W[1]
    char = np.poly(a)
    K = np.column_stack([np.linalg.matrix_power(a, k) @ b for k in range(3)])
    R["companion"] = {"A": (np.linalg.inv(K) @ a @ K).tolist(), "char": char.tolist(),
                      "T": np.linalg.inv(K).tolist()}

    # Riccati equations: Hamiltonian eigenvectors, with a quadratic term G
    ra, rb = np.array(OCT["ric"]["A"], float), np.array(OCT["ric"]["B"], float).reshape(2, 1)
    rq, rs = np.array(OCT["ric"]["Q"], float), np.array(OCT["ric"]["S"], float).reshape(2, 1)
    rr, re_ = np.array([[OCT["ric"]["R"]]], float), np.array(OCT["ric"]["E"], float)
    g = np.array([[0.02, 0.01], [0.01, 0.03]])
    X, Kg, L = hamiltonian_care(ra, rb, rq, rr, rs, g, re_)
    res = (ra.T @ X @ re_ + re_.T @ X @ ra + re_.T @ X @ g @ X @ re_
           - (re_.T @ X @ rb + rs) @ np.linalg.inv(rr) @ (rb.T @ X @ re_ + rs.T) + rq)
    assert np.abs(res).max() < 1e-12
    R["icareG"] = {"G": g.tolist(), "X": X.tolist(), "K": Kg.tolist(), "L": cz(L)}

    # Regulators
    qy, ru, ny = np.array([[2, 0.3], [0.3, 1]]), np.array([[1, 0.2], [0.2, 0.5]]), np.array([[0.1, 0], [0, 0.05]])
    q = C.T @ qy @ C
    r = ru + D.T @ qy @ D + D.T @ ny + ny.T @ D
    n = C.T @ (qy @ D + ny)
    S = linalg.solve_continuous_are(A, B, q, r, s=n)
    R["lqry"] = {"Q": qy.tolist(), "R": ru.tolist(), "N": ny.tolist(), "S": S.tolist(),
                 "K": np.linalg.solve(r, B.T @ S + n.T).tolist()}
    ad, bd, cd, dd = MD
    qd = cd.T @ qy @ cd
    rd = ru + dd.T @ qy @ dd + dd.T @ ny + ny.T @ dd
    nd = cd.T @ (qy @ dd + ny)
    S = linalg.solve_discrete_are(ad, bd, qd, rd, s=nd)
    R["lqry"]["dK"] = np.linalg.solve(rd + bd.T @ S @ bd, bd.T @ S @ ad + nd.T).tolist()
    aa = np.block([[A, np.zeros((4, 2))], [-C, np.zeros((2, 2))]])
    ba = np.vstack([B, -D])
    S = linalg.solve_continuous_are(aa, ba, np.eye(6), ru)
    R["lqi"] = {"K": np.linalg.solve(ru, ba.T @ S).tolist()}
    aa = np.block([[ad, np.zeros((4, 2))], [-0.1 * cd, np.eye(2)]])
    ba = np.vstack([bd, -0.1 * dd])
    S = linalg.solve_discrete_are(aa, ba, np.eye(6), ru)
    R["lqi"]["dK"] = np.linalg.solve(ru + ba.T @ S @ ba, ba.T @ S @ aa).tolist()
    n0 = np.array([[0.1, 0], [0, 0.05], [0, 0], [0.02, 0]])
    qs, rs_, ns = equivalent_cost(A, B, np.eye(4), ru, n0, ts)
    e = linalg.expm(np.block([[A, B], [np.zeros((2, 6))]]) * ts)
    ads, bds = e[:4, :4], e[:4, 4:]
    S = linalg.solve_discrete_are(ads, bds, qs, rs_, s=ns)
    R["lqrd"] = {"N": n0.tolist(), "S": S.tolist(),
                 "K": np.linalg.solve(rs_ + bds.T @ S @ bds, bds.T @ S @ ads + ns.T).tolist()}

    # Estimators: filter Riccati equation, discrete case
    gw = np.array([[1], [0], [1], [0]], float)
    qn, rn, nn = np.array([[2.0]]), np.array([[1, 0.1], [0.1, 0.5]]), np.array([[0.1, 0.2]])
    P = linalg.solve_discrete_are(ad.T, cd.T, gw @ qn @ gw.T, rn, s=gw @ nn)
    inn = cd @ P @ cd.T + rn
    Mx = P @ cd.T @ np.linalg.inv(inn)
    R["kalmanD"] = {"N": nn.tolist(), "P": P.tolist(), "Mx": Mx.tolist(),
                    "L": ((ad @ P @ cd.T + gw @ nn) @ np.linalg.inv(inn)).tolist(),
                    "Z": (P - Mx @ cd @ P).tolist(), "My": (cd @ Mx).tolist()}
    qd_, _ = integrate.quad_vec(lambda t: linalg.expm(A * t) @ gw @ qn @ gw.T @ linalg.expm(A.T * t), 0, ts,
                                epsabs=1e-15, epsrel=1e-14)
    P = linalg.solve_discrete_are(ads.T, C.T, qd_, rn / ts)
    R["kalmd"] = {"P": P.tolist(), "L": (ads @ P @ C.T @ np.linalg.inv(C @ P @ C.T + rn / ts)).tolist()}

    # LQG: separation principle written out (D of the plant is not zero)
    qxu, qwv = np.diag([1.0, 2, 1, 1, 1, 0.5]), np.diag([1.0, 1, 0.5, 1, 0.2, 0.4])
    S = linalg.solve_continuous_are(A, B, qxu[:4, :4], qxu[4:, 4:])
    k = np.linalg.solve(qxu[4:, 4:], B.T @ S)
    P = linalg.solve_continuous_are(A.T, C.T, qwv[:4, :4], qwv[4:, 4:])
    ell = P @ C.T @ np.linalg.inv(qwv[4:, 4:])
    R["lqg"] = {"QXU": qxu.tolist(), "QWV": qwv.tolist(), "K": k.tolist(), "L": ell.tolist(),
                "resp": resp(A - B @ k - ell @ C + ell @ D @ k, ell, -k, np.zeros((2, 2)), PTS)}
    # Servo: u = -Kx xhat - Ki xi, xi' = r - y
    qi = np.eye(2)
    aa = np.block([[A, np.zeros((4, 2))], [-C, np.zeros((2, 2))]])
    ba = np.vstack([B, -D])
    S = linalg.solve_continuous_are(aa, ba, linalg.block_diag(qxu[:4, :4], qi), qxu[4:, 4:])
    ka = np.linalg.solve(qxu[4:, 4:], ba.T @ S)
    kx, ki = ka[:, :4], ka[:, 4:]
    ac = np.block([[A - ell @ C - (B - ell @ D) @ kx, -(B - ell @ D) @ ki], [np.zeros((2, 6))]])
    bc = np.block([[np.zeros((4, 2)), ell], [np.eye(2), -np.eye(2)]])
    R["servo"] = {"K": ka.tolist(), "resp2": resp(ac, bc, -ka, np.zeros((2, 4)), PTS)}
    b1 = np.vstack([-ell, np.eye(2)])
    R["servo"]["resp1"] = resp(ac, b1, -ka, np.zeros((2, 2)), PTS)

    # Delays
    R["pade"] = []
    for T, N in ((0.3, 1), (0.3, 3), (2.0, 5)):
        num, den = control.pade(T, N)
        R["pade"].append({"T": T, "N": N, "num": list(map(float, num)), "den": list(map(float, den))})
    a1, b1_ = np.array([[0.2, 0.1], [0, -0.4]]), np.array([[0.5], [0.3]])
    a0, b0, c0 = np.array([[-1, 0.5], [0, -2]]), np.array([[1.0], [0]]), np.array([[1.0, 2]])
    R["delayss"] = pack([c0 @ np.linalg.solve(s * np.eye(2) - a0 - a1 * np.exp(-0.7 * s),
                                              b0 + b1_ * np.exp(-1.2 * s)) for s in PTS])
    dt = control.tf([1, 0.5], [1, -0.9, 0.2], 0.1)
    R["absorbDelay"] = pack([np.atleast_2d(dt(z) * z ** -3) for z in ZPTS])

    # Descriptor system with an index-2 algebraic part
    E3 = np.array([[1, 0, 0], [0, 0, 1], [0, 0, 0]], float)
    a3 = np.array([[-2, 0, 1], [0, 1, 0], [0, 0, 1]], float)
    b3, c3 = np.array([[1], [0.5], [2]], float), np.array([[1, 1, 0]], float)
    R["descriptor"] = {"A": a3.tolist(), "B": b3.tolist(), "C": c3.tolist(), "E": E3.tolist(),
                       "resp": resp(a3, b3, c3, [[0]], PTS, E3)}

    # Bandwidth and passivity: root finding and dense minimization
    R["bandwidth"] = []
    for num, den, drop in (([2, 5], [1, 4, 6, 4], -3), ([2, 5], [1, 4, 6, 4], -20), ([4], [1, 0.4, 4], -3)):
        dc = abs(np.polyval(num, 0) / np.polyval(den, 0)) * 10 ** (drop / 20)
        f = lambda w: abs(np.polyval(num, 1j * w) / np.polyval(den, 1j * w)) - dc
        grid = np.linspace(0, 50, 200001)
        i = int(np.argmax([f(w) < 0 for w in grid]))
        R["bandwidth"].append({"num": num, "den": den, "drop": drop,
                               "bw": float(optimize.brentq(f, grid[i - 1], grid[i], xtol=1e-14))})
    num, den = [1.0, 0.2, 1], [1.0, 2, 3]

    def pindex(fun, sign):
        w = np.concatenate([[0], np.logspace(-4, 4, 40001)])
        v = sign * np.array([fun(np.polyval(num, 1j * x) / np.polyval(den, 1j * x)) for x in w])
        i = int(np.argmin(v))
        lo, hi = w[max(i - 1, 0)], w[min(i + 1, len(w) - 1)]
        r = optimize.minimize_scalar(lambda x: sign * fun(np.polyval(num, 1j * x) / np.polyval(den, 1j * x)),
                                     bounds=(lo, hi), method="bounded", options={"xatol": 1e-13})
        return float(sign * min(v[i], r.fun))

    R["passive"] = {"num": num, "den": den,
                    "relative": pindex(lambda h: abs((1 - h) / (1 + h)), -1),
                    "input": pindex(lambda h: h.real, 1),
                    "output": pindex(lambda h: h.real / abs(h) ** 2, 1),
                    "io": pindex(lambda h: h.real / (1 + abs(h) ** 2), 1)}

    # Compact-form PID controllers with a filtered derivative and setpoint weights
    kp, ki_, kd, tf_, b_, c_ = 2, 3, 0.5, 0.1, 0.7, 0.2
    R["pid2"] = pack([np.array([[b_ * kp + ki_ / s + c_ * kd * s / (tf_ * s + 1),
                                 -(kp + ki_ / s + kd * s / (tf_ * s + 1))]]) for s in PTS])
    h = 0.1
    fe, tr = (lambda z: h / (z - 1)), (lambda z: h / 2 * (z + 1) / (z - 1))
    be = lambda z: h * z / (z - 1)
    R["pidD"] = pack([np.atleast_2d(kp + ki_ * tr(z) + kd / (tf_ + be(z))) for z in ZPTS])
    R["pidDefault"] = pack([np.atleast_2d(kp + ki_ * fe(z) + kd / (tf_ + fe(z))) for z in ZPTS])
    R["pidstd2"] = pack([np.array([[2 * (b_ + 1 / (1.5 * s) + c_ * 0.4 * s / (0.4 / 8 * s + 1)),
                                    -2 * (1 + 1 / (1.5 * s) + 0.4 * s / (0.4 / 8 * s + 1))]]) for s in PTS])
    R["db"] = {"mag": control.db2mag(np.array([-20.0, 0, 6])).tolist()}

    (HERE / "control-1666-python.json").write_text(json.dumps(R, indent=1) + "\n")


if __name__ == "__main__":
    main()
