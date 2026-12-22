#!/usr/bin/env python3
"""
Generate pinned SciPy 1.18.1 / NumPy 2.5.5 / SymPy 1.14.0 reference fixtures
for MathTS issue #1665 (FN-CTRL-1: Control systems — LTI models & classical design).

Run from repo root:
  python3 functions/tests/control/parity-1665/gen-control-1665-ref.py
"""

import json
import math
from pathlib import Path
import numpy as np
import scipy
from scipy import linalg, signal
import sympy as sp


def c_list(arr):
    return [{"re": float(np.real(v)), "im": float(np.imag(v))} for v in arr]


def c_sorted(arr):
    pts = c_list(arr)
    pts.sort(key=lambda p: (round(p["re"], 10), p["im"]))
    return pts


def h2_continuous(A, B, C, D):
    P = linalg.solve_continuous_lyapunov(A, -(B @ B.T))
    return float(np.sqrt(np.trace(C @ P @ C.T)))


def h2_discrete(A, B, C, D):
    P = linalg.solve_discrete_lyapunov(A, B @ B.T)
    return float(np.sqrt(np.trace(C @ P @ C.T + D @ D.T)))


def main():
    ref = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
        }
    }

    # ------------------------------------------------------------------
    # 1. Conversions: abcd_normalize, ss2zpk, zpk2ss, cont2discrete
    # ------------------------------------------------------------------
    a1, b1, c1, d1 = signal.abcd_normalize([[-1.0, 0.5], [0.0, -2.0]], [[1.0], [0.0]], [[0.0, 1.0]], None)
    z_siso, p_siso, k_siso = signal.ss2zpk([[-3.0, -2.0], [1.0, 0.0]], [[1.0], [0.0]], [[0.0, 1.0]], [[0.0]])
    z_prop, p_prop, k_prop = signal.ss2zpk([[-1.0]], [[1.0]], [[1.0]], [[2.0]])
    z_mimo0, p_mimo0, k_mimo0 = signal.ss2zpk(
        [[-1.0, 0.0], [0.0, -3.0]],
        [[1.0, 0.0], [0.0, 2.0]],
        [[1.0, 1.0]],
        [[0.0, 0.5]],
        input=0,
    )
    z_mimo1, p_mimo1, k_mimo1 = signal.ss2zpk(
        [[-1.0, 0.0], [0.0, -3.0]],
        [[1.0, 0.0], [0.0, 2.0]],
        [[1.0, 1.0]],
        [[0.0, 0.5]],
        input=1,
    )
    za, zb, zc, zd = signal.zpk2ss([-1.0], [-2.0, -3.0], 4.0)
    za_c, zb_c, zc_c, zd_c = signal.zpk2ss([-0.5], [-1.0 + 2.0j, -1.0 - 2.0j], 3.0)
    c2d_sys = (
        np.array([[-1.0, 1.0], [0.0, -2.0]]),
        np.array([[0.0], [1.0]]),
        np.array([[1.0, 0.0]]),
        np.array([[0.0]]),
    )
    ad_zoh, bd_zoh, cd_zoh, dd_zoh, _ = signal.cont2discrete(c2d_sys, 0.1, method="zoh")
    ad_bil, bd_bil, cd_bil, dd_bil, _ = signal.cont2discrete(c2d_sys, 0.1, method="bilinear")

    ref["conversions"] = {
        "abcdNormalize": {
            "A": a1.tolist(),
            "B": b1.tolist(),
            "C": c1.tolist(),
            "D": d1.tolist(),
        },
        "ss2zpkSiso": {"z": c_sorted(z_siso), "p": c_sorted(p_siso), "k": float(k_siso)},
        "ss2zpkProper": {"z": c_sorted(z_prop), "p": c_sorted(p_prop), "k": float(k_prop)},
        "ss2zpkInput0": {"z": c_sorted(z_mimo0), "p": c_sorted(p_mimo0), "k": float(k_mimo0)},
        "ss2zpkInput1": {"z": c_sorted(z_mimo1), "p": c_sorted(p_mimo1), "k": float(k_mimo1)},
        "zpk2ssReal": {"A": za.tolist(), "B": zb.tolist(), "C": zc.tolist(), "D": zd.tolist()},
        "zpk2ssComplex": {
            "A": za_c.tolist(),
            "B": zb_c.tolist(),
            "C": zc_c.tolist(),
            "D": zd_c.tolist(),
        },
        "cont2discreteZoh": {
            "A": ad_zoh.tolist(),
            "B": bd_zoh.tolist(),
            "C": cd_zoh.tolist(),
            "D": dd_zoh.tolist(),
        },
        "cont2discreteBilinear": {
            "A": ad_bil.tolist(),
            "B": bd_bil.tolist(),
            "C": cd_bil.tolist(),
            "D": dd_bil.tolist(),
        },
    }

    # ------------------------------------------------------------------
    # 2. Frequency responses: freqs, freqresp, dfreqresp, bode, dbode
    # ------------------------------------------------------------------
    w_cont = [0.1, 0.5, 1.0, 2.0, 10.0]
    wf, hf = signal.freqs([2.0, 1.0], [1.0, 3.0, 2.0], worN=w_cont)
    w_fr, h_fr = signal.freqresp(([1.0], [1.0, 0.5, 4.0]), w=w_cont)
    w_b, mag_b, phase_b = signal.bode(([1.0], [1.0, 0.5, 4.0]), w=w_cont)
    w_bz, mag_bz, phase_bz = signal.bode(([-1.0], [-2.0, -5.0], 10.0), w=w_cont)

    w_disc = [0.0, 0.25, 0.5, 1.0, 2.0, 3.0]
    sys_d = signal.dlti([0.5, 0.1], [1.0, -0.8, 0.25], dt=0.1)
    w_dfr, h_dfr = signal.dfreqresp(sys_d, w=w_disc)
    w_db, mag_db, phase_db = signal.dbode(sys_d, w=w_disc)
    w_dfr_whole, h_dfr_whole = signal.dfreqresp(sys_d, n=8, whole=True)

    ref["frequency"] = {
        "wCont": w_cont,
        "freqs": {"w": wf.tolist(), "H": c_list(hf)},
        "freqresp": {"w": w_fr.tolist(), "H": c_list(h_fr)},
        "bodeTf": {"w": w_b.tolist(), "mag": mag_b.tolist(), "phase": phase_b.tolist()},
        "bodeZpk": {"w": w_bz.tolist(), "mag": mag_bz.tolist(), "phase": phase_bz.tolist()},
        "wDisc": w_disc,
        "dfreqresp": {"w": w_dfr.tolist(), "H": c_list(h_dfr)},
        "dfreqrespWhole8": {"w": w_dfr_whole.tolist(), "H": c_list(h_dfr_whole)},
        "dbode": {"w": w_db.tolist(), "mag": mag_db.tolist(), "phase": phase_db.tolist()},
    }

    # ------------------------------------------------------------------
    # 3. Exact stability margins (SymPy symbolic crossover verification)
    # ------------------------------------------------------------------
    w_sym = sp.Symbol("w", positive=True)
    # System A: L(s) = 1 / (s + 1)^3 -> phase crossover w = sqrt(3), GM = 8, no gain crossover (|L| <= 1)
    # System B: L(s) = 4 / (s + 1)^3 -> phase crossover w = sqrt(3), GM = 2, gain crossover |L|=1 => (1+w^2)^3 = 16 => w = sqrt(16^(1/3) - 1)
    wcp_b = float(sp.sqrt(sp.Integer(16) ** sp.Rational(1, 3) - 1))
    L_b = 4.0 / (1j * wcp_b + 1.0) ** 3
    pm_b = float(np.rad2deg(np.angle(L_b)) + 180.0)
    # System C: L(s) = 10 / (s + 1)^3 -> unstable! GM = 0.8 at w=sqrt(3), gain crossover w = sqrt(100^(1/3) - 1), negative PM
    wcp_c = float(sp.sqrt(sp.Integer(100) ** sp.Rational(1, 3) - 1))
    L_c = 10.0 / (1j * wcp_c + 1.0) ** 3
    arg_c = float(np.rad2deg(np.angle(L_c)))
    pm_c = arg_c + 180.0
    if pm_c > 180.0:
        pm_c -= 360.0
    # System D: Integrator L(s) = 1 / (s * (s + 1)^2) -> phase crossover w = 1, GM = 2; gain crossover w^2*(1+w^2)^2 = 1
    wcp_d = float(sp.nsolve(w_sym**2 * (1 + w_sym**2) ** 2 - 1, w_sym, 0.7))
    L_d = 1.0 / (1j * wcp_d * (1j * wcp_d + 1.0) ** 2)
    pm_d = float(np.rad2deg(np.angle(L_d)) + 180.0)

    ref["margins"] = {
        "thirdOrderUnit": {"gm": 8.0, "wcg": math.sqrt(3.0)},
        "thirdOrderGain4": {"gm": 2.0, "wcg": math.sqrt(3.0), "pm": pm_b, "wcp": wcp_b},
        "thirdOrderUnstable": {"gm": 0.8, "wcg": math.sqrt(3.0), "pm": pm_c, "wcp": wcp_c},
        "integratorPlant": {"gm": 2.0, "wcg": 1.0, "pm": pm_d, "wcp": wcp_d},
    }

    # ------------------------------------------------------------------
    # 4. Time-domain simulation: step, impulse, lsim, dstep, dimpulse, dlsim, initial
    # ------------------------------------------------------------------
    t_sim = np.linspace(0.0, 5.0, 21)
    sys_2nd = signal.lti([1.0], [1.0, 1.0, 1.0])
    ts, ys = signal.step(sys_2nd, T=t_sim)
    ti, yi = signal.impulse(sys_2nd, T=t_sim)
    u_ramp = np.sin(t_sim) + 0.5 * t_sim
    tl, yl, xl = signal.lsim(sys_2nd, u_ramp, t_sim, X0=[0.5, -0.25], interp=True)
    tl_zoh, yl_zoh, xl_zoh = signal.lsim(sys_2nd, u_ramp, t_sim, X0=[0.5, -0.25], interp=False)
    ts_def, ys_def = signal.step(sys_2nd, N=15)

    # Proper system with feedthrough D != 0: (2s + 1) / (s + 3)
    sys_prop = signal.lti([2.0, 1.0], [1.0, 3.0])
    ts_p, ys_p = signal.step(sys_prop, T=t_sim)

    # Discrete step, impulse, dlsim
    tds, yds = signal.dstep(sys_d, n=12)
    tdi, ydi = signal.dimpulse(sys_d, n=12)
    u_d = np.array([1.0, 0.5, -0.5, 0.25, 0.0, 1.0, -1.0, 0.5])
    tdl, ydl, xdl = signal.dlsim(sys_d.to_ss(), u_d, x0=[0.2, -0.1])

    # Initial response (continuous & discrete)
    A_init = np.array([[-1.0, 2.0], [0.0, -3.0]])
    C_init = np.array([[1.0, 0.5]])
    x0_init = np.array([1.0, -2.0])
    t_init = [0.0, 0.2, 0.5, 1.0, 2.0]
    y_init_cont = [float((C_init @ linalg.expm(A_init * tk) @ x0_init)[0]) for tk in t_init]
    x_init_cont = [(linalg.expm(A_init * tk) @ x0_init).tolist() for tk in t_init]

    Ad_init = np.array([[0.8, 0.1], [0.0, 0.5]])
    x_init_disc = []
    y_init_disc = []
    xk = x0_init.copy()
    for _ in range(6):
        x_init_disc.append(xk.tolist())
        y_init_disc.append(float((C_init @ xk)[0]))
        xk = Ad_init @ xk

    ref["simulation"] = {
        "tSim": t_sim.tolist(),
        "step2nd": {"t": ts.tolist(), "y": ys.tolist()},
        "impulse2nd": {"t": ti.tolist(), "y": yi.tolist()},
        "lsimFoh": {"t": tl.tolist(), "y": yl.tolist(), "x": xl.tolist(), "u": u_ramp.tolist()},
        "lsimZoh": {"t": tl_zoh.tolist(), "y": yl_zoh.tolist(), "x": xl_zoh.tolist()},
        "stepDefault15": {"t": ts_def.tolist(), "y": ys_def.tolist()},
        "stepProper": {"t": ts_p.tolist(), "y": ys_p.tolist()},
        "dstep": {"t": tds.tolist(), "y": yds[0].ravel().tolist()},
        "dimpulse": {"t": tdi.tolist(), "y": ydi[0].ravel().tolist()},
        "dlsim": {"t": tdl.tolist(), "y": ydl.ravel().tolist(), "x": xdl.tolist(), "u": u_d.tolist()},
        "initialCont": {"t": t_init, "y": y_init_cont, "x": x_init_cont},
        "initialDisc": {"y": y_init_disc, "x": x_init_disc},
    }

    # ------------------------------------------------------------------
    # 5. Norms: H2 and H-infinity (continuous & discrete, SISO & MIMO)
    # ------------------------------------------------------------------
    # Continuous SISO: G(s) = 1 / (s^2 + 0.4s + 1) -> wn=1, zeta=0.2
    # Exact H2 = sqrt(1 / (4 * zeta * wn^3)) = sqrt(1 / 0.8) = sqrt(1.25)
    # Exact Hinf = 1 / (2 * zeta * sqrt(1 - zeta^2)) at w = wn * sqrt(1 - 2*zeta^2)
    A_n, B_n, C_n, D_n = signal.tf2ss([1.0], [1.0, 0.4, 1.0])
    h2_c_siso = h2_continuous(A_n, B_n, C_n, D_n)
    zeta = 0.2
    hinf_c_siso = 1.0 / (2.0 * zeta * math.sqrt(1.0 - zeta * zeta))
    wpeak_c_siso = math.sqrt(1.0 - 2.0 * zeta * zeta)

    # Continuous MIMO 2x2
    A_m = np.array([[-1.0, 0.5], [-0.5, -2.0]])
    B_m = np.array([[1.0, 0.0], [0.0, 1.0]])
    C_m = np.array([[1.0, 0.5], [0.0, 1.0]])
    D_m = np.array([[0.0, 0.0], [0.0, 0.0]])
    h2_c_mimo = h2_continuous(A_m, B_m, C_m, D_m)

    # Discrete SISO: 0.5 / (z - 0.5), dt = 0.1
    Ad_n, Bd_n, Cd_n, Dd_n = signal.tf2ss([0.5], [1.0, -0.5])
    h2_d_siso = h2_discrete(Ad_n, Bd_n, Cd_n, Dd_n)
    # Exact discrete H2 for 0.5/(z-0.5): sum_{k=1}^inf (0.5^k)^2 = (1/4)/(1 - 1/4) = 1/3 -> sqrt(1/3)
    # Exact discrete Hinf for 0.5/(z-0.5): peak at z = 1 (w = 0), |H(1)| = 1.0

    # Discrete with feedthrough D = 0.25
    Dd_n2 = np.array([[0.25]])
    h2_d_feed = h2_discrete(Ad_n, Bd_n, Cd_n, Dd_n2)

    ref["norms"] = {
        "h2ContSiso": h2_c_siso,
        "hinfContSiso": hinf_c_siso,
        "wpeakContSiso": wpeak_c_siso,
        "h2ContMimo": h2_c_mimo,
        "h2DiscSiso": h2_d_siso,
        "h2DiscWithD": h2_d_feed,
    }

    # ------------------------------------------------------------------
    # 6. Controller & estimator design: LQR, DLQR, place_poles, Kalman
    # ------------------------------------------------------------------
    # LQR continuous double integrator
    A_lqr = np.array([[0.0, 1.0], [0.0, 0.0]])
    B_lqr = np.array([[0.0], [1.0]])
    Q_lqr = np.array([[1.0, 0.0], [0.0, 1.0]])
    R_lqr = np.array([[1.0]])
    S_lqr = linalg.solve_continuous_are(A_lqr, B_lqr, Q_lqr, R_lqr)
    K_lqr = linalg.solve(R_lqr, B_lqr.T @ S_lqr)
    E_lqr = linalg.eigvals(A_lqr - B_lqr @ K_lqr)

    # LQR continuous with cross-term N
    N_lqr = np.array([[0.2], [0.1]])
    S_lqr_n = linalg.solve_continuous_are(A_lqr, B_lqr, Q_lqr, R_lqr, s=N_lqr)
    K_lqr_n = linalg.solve(R_lqr, B_lqr.T @ S_lqr_n + N_lqr.T)
    E_lqr_n = linalg.eigvals(A_lqr - B_lqr @ K_lqr_n)

    # DLQR discrete double integrator
    A_dlqr = np.array([[1.0, 1.0], [0.0, 1.0]])
    B_dlqr = np.array([[0.0], [1.0]])
    Q_dlqr = np.array([[1.0, 0.0], [0.0, 1.0]])
    R_dlqr = np.array([[1.0]])
    S_dlqr = linalg.solve_discrete_are(A_dlqr, B_dlqr, Q_dlqr, R_dlqr)
    K_dlqr = linalg.solve(R_dlqr + B_dlqr.T @ S_dlqr @ B_dlqr, B_dlqr.T @ S_dlqr @ A_dlqr)
    E_dlqr = linalg.eigvals(A_dlqr - B_dlqr @ K_dlqr)

    # DLQR MIMO 2x2 with cross-term N
    A_dm = np.array([[0.9, 0.2], [0.0, 0.8]])
    B_dm = np.array([[1.0, 0.0], [0.5, 1.0]])
    Q_dm = np.array([[2.0, 0.0], [0.0, 1.0]])
    R_dm = np.array([[1.0, 0.1], [0.1, 2.0]])
    N_dm = np.array([[0.1, 0.0], [0.0, 0.2]])
    S_dm = linalg.solve_discrete_are(A_dm, B_dm, Q_dm, R_dm, s=N_dm)
    K_dm = linalg.solve(R_dm + B_dm.T @ S_dm @ B_dm, B_dm.T @ S_dm @ A_dm + N_dm.T)
    E_dm = linalg.eigvals(A_dm - B_dm @ K_dm)

    # Kalman estimator (continuous & discrete)
    A_k = np.array([[0.0, 1.0], [-2.0, -3.0]])
    C_k = np.array([[1.0, 0.0]])
    Q_k = np.array([[1.0, 0.0], [0.0, 1.0]])
    R_k = np.array([[0.5]])
    P_kc = linalg.solve_continuous_are(A_k.T, C_k.T, Q_k, R_k)
    L_kc = P_kc @ C_k.T @ linalg.inv(R_k)
    E_kc = linalg.eigvals(A_k - L_kc @ C_k)

    Ad_k = np.array([[0.9, 0.1], [-0.2, 0.7]])
    P_kd = linalg.solve_discrete_are(Ad_k.T, C_k.T, Q_k, R_k)
    S_innov = C_k @ P_kd @ C_k.T + R_k
    M_kd = P_kd @ C_k.T @ linalg.inv(S_innov)
    L_kd = Ad_k @ P_kd @ C_k.T @ linalg.inv(S_innov)
    E_kd = linalg.eigvals(Ad_k - L_kd @ C_k)

    # place_poles SciPy benchmark
    A_pp = np.array(
        [
            [1.380, -0.2077, 6.715, -5.676],
            [-0.5814, -4.290, 0.0, 0.6750],
            [1.067, 4.273, -6.654, 5.893],
            [0.0480, 4.273, 1.343, -2.104],
        ]
    )
    B_pp = np.array([[0.0, 5.679], [1.136, 1.136], [0.0, 0.0], [-3.146, 0.0]])
    P_pp = np.array([-0.2, -0.5, -5.0566, -8.6659])
    fsf_yt = signal.place_poles(A_pp, B_pp, P_pp, method="YT")
    fsf_knv = signal.place_poles(A_pp, B_pp, P_pp, method="KNV0")

    ref["design"] = {
        "lqrDoubleInt": {"K": K_lqr.tolist(), "S": S_lqr.tolist(), "E": c_sorted(E_lqr)},
        "lqrWithN": {"K": K_lqr_n.tolist(), "S": S_lqr_n.tolist(), "E": c_sorted(E_lqr_n)},
        "dlqrDoubleInt": {"K": K_dlqr.tolist(), "S": S_dlqr.tolist(), "E": c_sorted(E_dlqr)},
        "dlqrMimoN": {"K": K_dm.tolist(), "S": S_dm.tolist(), "E": c_sorted(E_dm)},
        "kalmanCont": {"L": L_kc.tolist(), "P": P_kc.tolist(), "poles": c_sorted(E_kc)},
        "kalmanDisc": {
            "L": L_kd.tolist(),
            "P": P_kd.tolist(),
            "M": M_kd.tolist(),
            "poles": c_sorted(E_kd),
        },
        "placePolesMimo": {
            "A": A_pp.tolist(),
            "B": B_pp.tolist(),
            "poles": P_pp.tolist(),
            "ytComputedPoles": c_sorted(fsf_yt.computed_poles),
            "knvComputedPoles": c_sorted(fsf_knv.computed_poles),
        },
    }

    out_path = Path(__file__).with_name("control-1665-ref.json")
    out_path.write_text(json.dumps(ref, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
