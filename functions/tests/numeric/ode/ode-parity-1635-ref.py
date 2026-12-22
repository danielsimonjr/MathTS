#!/usr/bin/env python3
"""Generate pinned external differential oracle fixtures for #1635 (FN-NUM-2-p2).

Engine versions recorded in the output JSON:
  - NumPy 2.5.5
  - SciPy 1.18.1 (integrate, linalg, signal)
  - SymPy 1.14.0 (wronskian, solid-mechanics symbolic Jacobians)
  - mpmath 1.3.0 (40-digit WorkingPrecision oracles)

Run from repo root:
  python3 functions/tests/numeric/ode/ode-parity-1635-ref.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import mpmath
import numpy as np
import scipy
import scipy.integrate
import scipy.linalg
import scipy.signal
import sympy


def gen_sbval() -> dict:
    # 1. Linear BVP: y'' + y = 0, y(0) = 0, y(1) = 1 -> y'(0) = 1 / sin(1)
    v_linear = float(1.0 / math.sin(1.0))

    # 2. Nonlinear Bratu BVP: y'' + exp(y) = 0, y(0) = 0, y(1) = 0 (lower branch)
    # Exact analytical solution: y(x) = -2 ln(cosh((x - 1/2)*theta/2) / cosh(theta/4))
    # where theta = sqrt(2) * cosh(theta / 4); y'(0) = theta * tanh(theta / 4)
    mpmath.mp.dps = 50
    theta = mpmath.findroot(lambda th: th - mpmath.sqrt(2) * mpmath.cosh(th / 4), mpmath.mpf("1.5"))
    bratu_slope = float(theta * mpmath.tanh(theta / 4))
    bratu_mid = float(2 * mpmath.log(mpmath.cosh(theta / 4)))

    # 3. 4-state coupled BVP: u'' = -v, v'' = u + 1, u(0)=0, v(0)=0, u(1)=1, v(1)=0
    def beam_ode(x: np.ndarray, y: np.ndarray) -> np.ndarray:
        return np.vstack([y[1], -y[2], y[3], y[0] + 1.0])

    def beam_bc(ya: np.ndarray, yb: np.ndarray) -> np.ndarray:
        return np.array([ya[0], ya[2], yb[0] - 1.0, yb[2]])

    x_mesh = np.linspace(0.0, 1.0, 41)
    sol_beam = scipy.integrate.solve_bvp(
        beam_ode, beam_bc, x_mesh, np.zeros((4, len(x_mesh))), tol=1e-9, max_nodes=2000
    )
    assert sol_beam.success, sol_beam.message

    return {
        "linearSlope": v_linear,
        "bratuSlope": bratu_slope,
        "bratuMid": bratu_mid,
        "beamInitialSlopes": [float(sol_beam.y[1, 0]), float(sol_beam.y[3, 0])],
    }


def gen_statespace() -> dict:
    # 1. Underdamped 2nd-order SISO system
    A = np.array([[0.0, 1.0], [-4.0, -0.8]])
    B = np.array([[0.0], [1.0]])
    C = np.array([[1.0, 0.0]])
    D = np.array([[0.0]])
    t = np.linspace(0.0, 5.0, 51)
    x0 = np.array([0.5, -0.2])

    # Unit step via scipy.signal.lsim
    u_step = np.ones_like(t)
    _, y_step, x_step = scipy.signal.lsim((A, B, C, D), U=u_step, T=t, X0=x0)

    # Sampled FOH sinusoidal input via scipy.signal.lsim
    u_foh = np.sin(2.0 * t)
    _, y_foh, x_foh = scipy.signal.lsim((A, B, C, D), U=u_foh, T=t, X0=x0)

    # Exact continuous sinusoidal input u(t) = sin(3*t) via augmented linear system
    # [x', s', c'] = [[A, B, 0], [0, 0, 3], [0, -3, 0]] [x, s, c], [s(0), c(0)] = [0, 1]
    A_aug = np.zeros((4, 4))
    A_aug[:2, :2] = A
    A_aug[:2, 2:3] = B
    A_aug[2, 3] = 3.0
    A_aug[3, 2] = -3.0
    z0 = np.array([x0[0], x0[1], 0.0, 1.0])
    cont_times = [0.0, 1.0, 2.5, 5.0]
    cont_x = [(scipy.linalg.expm(A_aug * tv) @ z0)[:2].tolist() for tv in cont_times]

    # 2. MIMO 2-input 2-output with nonzero D
    A_m = np.array([[-1.0, 0.5], [-0.5, -2.0]])
    B_m = np.array([[1.0, 0.0], [0.0, 2.0]])
    C_m = np.array([[1.0, 1.0], [0.0, 1.0]])
    D_m = np.array([[0.1, 0.0], [0.0, 0.2]])
    t_m = np.linspace(0.0, 2.0, 21)
    U_m = np.column_stack([np.cos(t_m), np.exp(-0.5 * t_m)])
    x0_m = np.array([1.0, -1.0])
    _, y_m, x_m = scipy.signal.lsim((A_m, B_m, C_m, D_m), U=U_m, T=t_m, X0=x0_m)

    # 3. Stiff state-space system diag(-1, -1000)
    A_stiff = np.array([[-1.0, 0.0], [0.0, -1000.0]])
    x_stiff_end = (scipy.linalg.expm(A_stiff * 1.0) @ np.array([1.0, 1.0])).tolist()

    return {
        "siso": {
            "A": A.tolist(),
            "B": B.tolist(),
            "C": C.tolist(),
            "D": D.tolist(),
            "t": t.tolist(),
            "x0": x0.tolist(),
            "stepYEnd": float(y_step[-1]),
            "stepXEnd": x_step[-1].tolist(),
            "stepYMid": float(y_step[25]),
            "fohYEnd": float(y_foh[-1]),
            "fohXEnd": x_foh[-1].tolist(),
            "contSin3Times": cont_times,
            "contSin3X": cont_x,
        },
        "mimo": {
            "A": A_m.tolist(),
            "B": B_m.tolist(),
            "C": C_m.tolist(),
            "D": D_m.tolist(),
            "t": t_m.tolist(),
            "U": U_m.tolist(),
            "x0": x0_m.tolist(),
            "yEnd": y_m[-1].tolist(),
            "xEnd": x_m[-1].tolist(),
        },
        "stiffEnd": x_stiff_end,
    }


def gen_stiff_odes() -> dict:
    # 1. Robertson chemical kinetics on [0, 40]
    def robertson(_t: float, y: np.ndarray) -> np.ndarray:
        return np.array(
            [
                -0.04 * y[0] + 1e4 * y[1] * y[2],
                0.04 * y[0] - 1e4 * y[1] * y[2] - 3e7 * y[1] ** 2,
                3e7 * y[1] ** 2,
            ]
        )

    def robertson_jac(_t: float, y: np.ndarray) -> np.ndarray:
        return np.array(
            [
                [-0.04, 1e4 * y[2], 1e4 * y[1]],
                [0.04, -1e4 * y[2] - 6e7 * y[1], -1e4 * y[1]],
                [0.0, 6e7 * y[1], 0.0],
            ]
        )

    sol_rob = scipy.integrate.solve_ivp(
        robertson,
        (0.0, 40.0),
        [1.0, 0.0, 0.0],
        method="Radau",
        jac=robertson_jac,
        t_eval=[0.0, 0.4, 4.0, 40.0],
        rtol=1e-12,
        atol=1e-14,
    )

    # 2. Stiff Van der Pol (mu = 50) on [0, 10]
    mu = 50.0

    def vdp(_t: float, y: np.ndarray) -> np.ndarray:
        return np.array([y[1], mu * (1.0 - y[0] ** 2) * y[1] - y[0]])

    def vdp_jac(_t: float, y: np.ndarray) -> np.ndarray:
        return np.array([[0.0, 1.0], [-2.0 * mu * y[0] * y[1] - 1.0, mu * (1.0 - y[0] ** 2)]])

    sol_vdp = scipy.integrate.solve_ivp(
        vdp,
        (0.0, 10.0),
        [2.0, 0.0],
        method="Radau",
        jac=vdp_jac,
        t_eval=[0.0, 2.5, 5.0, 10.0],
        rtol=1e-12,
        atol=1e-14,
    )

    # 3. Non-autonomous Prothero-Robinson: y' = -100*(y - cos(t)) - sin(t), y(0)=2 -> cos(t) + exp(-100 t)
    pr_times = [0.0, 0.05, 0.5, 2.0]
    pr_exact = [float(math.cos(tv) + math.exp(-100.0 * tv)) for tv in pr_times]

    return {
        "robertson": {
            "times": [0.0, 0.4, 4.0, 40.0],
            "y": sol_rob.y.T.tolist(),
        },
        "vanDerPolMu50": {
            "times": [0.0, 2.5, 5.0, 10.0],
            "y": sol_vdp.y.T.tolist(),
        },
        "protheroRobinson": {
            "times": pr_times,
            "y": pr_exact,
        },
    }


def gen_working_precision() -> dict:
    mpmath.mp.dps = 50
    e_str = mpmath.nstr(mpmath.e, 45)
    cos1_str = mpmath.nstr(mpmath.cos(1), 45)
    neg_sin1_str = mpmath.nstr(-mpmath.sin(1), 45)
    return {
        "exp1": e_str,
        "cos1": cos1_str,
        "negSin1": neg_sin1_str,
    }


def gen_system_model_simulate() -> dict:
    # 1. Discrete state-space via scipy.signal.dlsim
    Ad = np.array([[0.8, 0.2], [-0.1, 0.9]])
    Bd = np.array([[0.1], [0.2]])
    Cd = np.array([[1.0, 0.5]])
    Dd = np.array([[0.0]])
    Ts = 0.5
    u_d = np.ones((11, 1))
    _, y_d, x_d = scipy.signal.dlsim((Ad, Bd, Cd, Dd, Ts), u=u_d, x0=np.array([1.0, 0.0]))

    # 2. Transfer function G(s) = (2s + 1) / (s^2 + 0.6s + 4), step response on [0, 4]
    num = [2.0, 1.0]
    den = [1.0, 0.6, 4.0]
    t_tf = np.linspace(0.0, 4.0, 41)
    _, y_tf, _ = scipy.signal.lsim((num, den), U=np.ones_like(t_tf), T=t_tf)

    # 3. Nonlinear Lotka-Volterra: dx/dt = a x - b x y, dy/dt = d x y - g y
    a_p, b_p, d_p, g_p = 1.1, 0.4, 0.1, 0.4

    def lv(_t: float, s: np.ndarray) -> np.ndarray:
        return np.array([a_p * s[0] - b_p * s[0] * s[1], d_p * s[0] * s[1] - g_p * s[1]])

    sol_lv = scipy.integrate.solve_ivp(
        lv, (0.0, 5.0), [10.0, 5.0], method="Radau", t_eval=[0.0, 2.5, 5.0], rtol=1e-13, atol=1e-15
    )

    return {
        "discrete": {
            "A": Ad.tolist(),
            "B": Bd.tolist(),
            "C": Cd.tolist(),
            "D": Dd.tolist(),
            "Ts": Ts,
            "xEnd": x_d[-1].tolist(),
            "yEnd": y_d[-1].tolist(),
        },
        "transferFunction": {
            "num": num,
            "den": den,
            "t": t_tf.tolist(),
            "yMid": float(y_tf[20]),
            "yEnd": float(y_tf[-1]),
        },
        "lotkaVolterra": {
            "params": {"alpha": a_p, "beta": b_p, "delta": d_p, "gamma": g_p},
            "times": [0.0, 2.5, 5.0],
            "x": sol_lv.y.T.tolist(),
        },
    }


def gen_solid_mechanics() -> dict:
    # Exact 3D displacement field via SymPy
    x, y, z = sympy.symbols("x y z")
    u = sympy.Matrix(
        [
            0.01 * x**2 + 0.005 * y * z,
            -0.003 * x * y + 0.02 * y**2,
            0.004 * z**2 - 0.002 * x * z,
        ]
    )
    pt = {x: 1.5, y: -0.8, z: 2.2}
    H_sym = u.jacobian([x, y, z]).subs(pt)
    H = np.array(H_sym.tolist(), dtype=float)
    eps_lin = 0.5 * (H + H.T)
    eps_gl = 0.5 * (H + H.T + H.T @ H)
    eig_lin = np.sort(np.linalg.eigvalsh(eps_lin))[::-1]
    vol_lin = float(np.trace(eps_lin))
    dev_lin = eps_lin - (vol_lin / 3.0) * np.eye(3)
    eff_lin = float(math.sqrt((2.0 / 3.0) * float(np.sum(dev_lin**2))))

    # Steel 3D isotropic Hooke's law: E = 210e9, nu = 0.3
    E_mod, nu = 210e9, 0.3
    mu = E_mod / (2.0 * (1.0 + nu))
    lam = E_mod * nu / ((1.0 + nu) * (1.0 - 2.0 * nu))
    sig_3d = lam * vol_lin * np.eye(3) + 2.0 * mu * eps_lin
    vm_3d = float(
        math.sqrt(
            0.5
            * (
                (sig_3d[0, 0] - sig_3d[1, 1]) ** 2
                + (sig_3d[1, 1] - sig_3d[2, 2]) ** 2
                + (sig_3d[2, 2] - sig_3d[0, 0]) ** 2
            )
            + 3.0 * (sig_3d[0, 1] ** 2 + sig_3d[1, 2] ** 2 + sig_3d[0, 2] ** 2)
        )
    )
    eig_sig = np.sort(np.linalg.eigvalsh(sig_3d))[::-1]
    hydro = float(np.trace(sig_3d) / 3.0)

    # 2D plane stress and plane strain on eps2
    eps2 = np.array([[0.002, 0.0005], [0.0005, -0.001]])
    c_ps = E_mod / (1.0 - nu**2)
    sig_ps = np.array(
        [
            [c_ps * (eps2[0, 0] + nu * eps2[1, 1]), 2.0 * mu * eps2[0, 1]],
            [2.0 * mu * eps2[0, 1], c_ps * (nu * eps2[0, 0] + eps2[1, 1])],
        ]
    )
    vm_ps = float(
        math.sqrt(
            sig_ps[0, 0] ** 2 - sig_ps[0, 0] * sig_ps[1, 1] + sig_ps[1, 1] ** 2 + 3.0 * sig_ps[0, 1] ** 2
        )
    )

    tr2 = float(eps2[0, 0] + eps2[1, 1])
    sig_pe = np.array(
        [
            [lam * tr2 + 2.0 * mu * eps2[0, 0], 2.0 * mu * eps2[0, 1]],
            [2.0 * mu * eps2[0, 1], lam * tr2 + 2.0 * mu * eps2[1, 1]],
        ]
    )
    szz_pe = float(lam * tr2)
    sig_pe3 = np.array(
        [[sig_pe[0, 0], sig_pe[0, 1], 0.0], [sig_pe[1, 0], sig_pe[1, 1], 0.0], [0.0, 0.0, szz_pe]]
    )
    vm_pe = float(
        math.sqrt(
            0.5
            * (
                (sig_pe3[0, 0] - sig_pe3[1, 1]) ** 2
                + (sig_pe3[1, 1] - sig_pe3[2, 2]) ** 2
                + (sig_pe3[2, 2] - sig_pe3[0, 0]) ** 2
            )
            + 3.0 * sig_pe3[0, 1] ** 2
        )
    )

    return {
        "point": [1.5, -0.8, 2.2],
        "H": H.tolist(),
        "epsLinear": eps_lin.tolist(),
        "epsGreenLagrange": eps_gl.tolist(),
        "principalLinear": eig_lin.tolist(),
        "volumetricLinear": vol_lin,
        "effectiveLinear": eff_lin,
        "steel3D": {
            "E": E_mod,
            "nu": nu,
            "tensor": sig_3d.tolist(),
            "principal": eig_sig.tolist(),
            "hydrostatic": hydro,
            "vonMises": vm_3d,
            "tresca": float(eig_sig[0] - eig_sig[2]),
        },
        "plane2D": {
            "eps2": eps2.tolist(),
            "planeStressTensor": sig_ps.tolist(),
            "planeStressVonMises": vm_ps,
            "planeStrainTensor": sig_pe.tolist(),
            "planeStrainSigmaZZ": szz_pe,
            "planeStrainVonMises": vm_pe,
        },
    }


def gen_wronskian() -> dict:
    x = sympy.Symbol("x")
    cases = [
        ("trig_sin_cos", ["sin(x)", "cos(x)"], [sympy.sin(x), sympy.cos(x)], [0.0, 0.7, 1.9]),
        ("trig_cos_sin", ["cos(x)", "sin(x)"], [sympy.cos(x), sympy.sin(x)], [0.3, 1.1]),
        ("poly_deg2", ["1", "x", "x^2"], [sympy.Integer(1), x, x**2], [0.0, 2.5]),
        ("poly_deg3", ["1", "x", "x^2", "x^3"], [sympy.Integer(1), x, x**2, x**3], [0.5, -1.3]),
        ("exp_pair", ["exp(x)", "exp(2*x)"], [sympy.exp(x), sympy.exp(2 * x)], [0.0, 0.5, 1.2]),
        (
            "exp_repeated",
            ["exp(x)", "x*exp(x)", "x^2*exp(x)"],
            [sympy.exp(x), x * sympy.exp(x), x**2 * sympy.exp(x)],
            [0.3, 1.0],
        ),
        ("hyp_pair", ["sinh(x)", "cosh(x)"], [sympy.sinh(x), sympy.cosh(x)], [0.0, 0.8]),
        ("dependent", ["x^2", "3*x^2"], [x**2, 3 * x**2], [0.5, 2.0]),
        ("scaled_trig", ["sin(2*x)", "cos(2*x)"], [sympy.sin(2 * x), sympy.cos(2 * x)], [0.4, 1.3]),
    ]
    out = {}
    for name, expr_strs, sym_funcs, pts in cases:
        w = sympy.simplify(sympy.wronskian(sym_funcs, x))
        out[name] = {
            "exprs": expr_strs,
            "sympyStr": str(w),
            "points": pts,
            "values": [float(w.subs(x, pt).evalf()) for pt in pts],
        }
    return out


def main() -> None:
    payload = {
        "meta": {
            "issue": 1635,
            "engines": {
                "numpy": np.__version__,
                "scipy": scipy.__version__,
                "sympy": sympy.__version__,
                "mpmath": mpmath.__version__,
            },
        },
        "sbval": gen_sbval(),
        "statespace": gen_statespace(),
        "stiffOdes": gen_stiff_odes(),
        "workingPrecision": gen_working_precision(),
        "systemModelSimulate": gen_system_model_simulate(),
        "solidMechanics": gen_solid_mechanics(),
        "wronskian": gen_wronskian(),
    }
    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
