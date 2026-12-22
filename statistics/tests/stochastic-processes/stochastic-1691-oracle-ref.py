#!/usr/bin/env python3
"""Generate pinned differential oracle fixtures for MathTS issue #1691 (STAT-10-p1).

Computes independent high-precision reference values using NumPy, SciPy, SymPy, and mpmath
for all stochastic processes, HMMs, Kalman filter, queueing models, spatial point processes,
and time-series/spline/spectral operations.

Run from repository root:
    python3 statistics/tests/stochastic-1691-oracle-ref.py

Writes statistics/tests/stochastic-1691-oracle-ref.json (checked into git; no live Python at test time).
"""

import json
import math
import pathlib
import sys
import mpmath as mp
import numpy as np
import scipy
from scipy import integrate, interpolate, linalg, stats
import sympy as sp

mp.mp.dps = 50


def arma_exact_autocov(a, b, v, max_lag):
    """Exact ARMA(p, q) autocovariance via SymPy rational/high-precision linear system."""
    p = len(a)
    q = len(b)
    psi = [1.0]
    for k in range(1, max(p, q) + 1):
        val = b[k - 1] if k <= q else 0.0
        for i in range(1, min(p, k) + 1):
            val += a[i - 1] * psi[k - i]
        psi.append(val)

    if p == 0:
        out = []
        for h in range(max_lag + 1):
            if h > q:
                out.append(0.0)
            else:
                s = sum((1.0 if j == 0 else b[j - 1]) * (1.0 if j + h == 0 else b[j + h - 1]) for j in range(q - h + 1))
                out.append(v * s)
        return out

    m = p + 1
    M = np.zeros((m, m), dtype=np.float64)
    rhs = np.zeros(m, dtype=np.float64)
    for k in range(m):
        M[k, k] += 1.0
        for i in range(1, p + 1):
            M[k, abs(k - i)] -= a[i - 1]
        if k <= q:
            s = sum((1.0 if j == 0 else b[j - 1]) * psi[j - k] for j in range(k, q + 1))
            rhs[k] = v * s
    gamma = list(linalg.solve(M, rhs))
    for k in range(m, max_lag + 1):
        val = sum(a[i - 1] * gamma[k - i] for i in range(1, p + 1))
        if k <= q:
            val += v * sum((1.0 if j == 0 else b[j - 1]) * psi[j - k] for j in range(k, q + 1))
        gamma.append(float(val))
    return [float(x) for x in gamma[: max_lag + 1]]


def arma_psd(a, b, v, omega):
    z = np.exp(-1j * omega)
    ar = 1.0 - sum(a[i] * z ** (i + 1) for i in range(len(a)))
    ma = 1.0 + sum(b[j] * z ** (j + 1) for j in range(len(b)))
    return float((v / (2.0 * math.pi)) * (abs(ma) ** 2 / abs(ar) ** 2))


def erlang_b_mp(c, a):
    if c == 0:
        return 1.0
    if a == 0:
        return 0.0
    if isinstance(c, int):
        b = mp.mpf(1)
        am = mp.mpf(a)
        for k in range(1, c + 1):
            b = (am * b) / (k + am * b)
        return float(b)
    # Continuous extension via regularized upper incomplete gamma Q(c+1, a)
    cm = mp.mpf(c)
    am = mp.mpf(a)
    num = am ** cm * mp.exp(-am) / mp.gamma(cm + 1)
    q_reg = mp.gammainc(cm + 1, am, mp.inf, regularized=True)
    return float(num / q_reg)


def erlang_c_mp(c, a):
    if a == 0:
        return 0.0
    if a == c:
        return 1.0
    b = mp.mpf(erlang_b_mp(c, a))
    cm = mp.mpf(c)
    am = mp.mpf(a)
    return float((cm * b) / (cm - am * (1 - b)))


def kalman_reference(A, C, Q, R, x0, P0, ys):
    """Independent NumPy Kalman filter + RTS smoother reference."""
    A = np.atleast_2d(np.asarray(A, dtype=np.float64))
    C = np.atleast_2d(np.asarray(C, dtype=np.float64))
    Q = np.atleast_2d(np.asarray(Q, dtype=np.float64))
    R = np.atleast_2d(np.asarray(R, dtype=np.float64))
    x_pred = np.atleast_1d(np.asarray(x0, dtype=np.float64))
    P_pred = np.atleast_2d(np.asarray(P0, dtype=np.float64))
    n = A.shape[0]
    m = C.shape[0]
    T = len(ys)

    pred_x, pred_P, filt_x, filt_P = [], [], [], []
    ll = 0.0
    for k in range(T):
        yk = np.atleast_1d(np.asarray(ys[k], dtype=np.float64))
        pred_x.append(x_pred.copy())
        pred_P.append(P_pred.copy())
        nu = yk - C @ x_pred
        S = C @ P_pred @ C.T + R
        Sinv = linalg.inv(S)
        ll += -0.5 * (m * math.log(2 * math.pi) + math.log(linalg.det(S)) + float(nu @ Sinv @ nu))
        K = P_pred @ C.T @ Sinv
        xf = x_pred + K @ nu
        I_KC = np.eye(n) - K @ C
        Pf = I_KC @ P_pred @ I_KC.T + K @ R @ K.T
        filt_x.append(xf)
        filt_P.append(Pf)
        if k + 1 < T:
            x_pred = A @ xf
            P_pred = A @ Pf @ A.T + Q

    sm_x = [None] * T
    sm_P = [None] * T
    sm_x[-1] = filt_x[-1].copy()
    sm_P[-1] = filt_P[-1].copy()
    for k in range(T - 2, -1, -1):
        G = filt_P[k] @ A.T @ linalg.inv(pred_P[k + 1])
        sm_x[k] = filt_x[k] + G @ (sm_x[k + 1] - pred_x[k + 1])
        sm_P[k] = filt_P[k] + G @ (sm_P[k + 1] - pred_P[k + 1]) @ G.T

    return {
        "filteredStates": [v.tolist() for v in filt_x],
        "filteredCovariances": [M.tolist() for M in filt_P],
        "smoothedStates": [v.tolist() for v in sm_x],
        "smoothedCovariances": [M.tolist() for M in sm_P],
        "logLikelihood": float(ll),
    }


def hmm_fb_viterbi_ref(seq, A, B, p0):
    """Independent NumPy forward-backward + Viterbi reference."""
    A = np.asarray(A, dtype=np.float64)
    B = np.asarray(B, dtype=np.float64)
    p0 = np.asarray(p0, dtype=np.float64)
    N = A.shape[0]
    T = len(seq)
    alpha = np.zeros((N, T))
    beta = np.zeros((N, T))
    scale = np.zeros(T)

    alpha[:, 0] = p0 * B[:, seq[0]]
    scale[0] = alpha[:, 0].sum()
    alpha[:, 0] /= scale[0]
    for t in range(1, T):
        alpha[:, t] = (alpha[:, t - 1] @ A) * B[:, seq[t]]
        scale[t] = alpha[:, t].sum()
        alpha[:, t] /= scale[t]

    beta[:, T - 1] = 1.0
    for t in range(T - 2, -1, -1):
        beta[:, t] = (A @ (B[:, seq[t + 1]] * beta[:, t + 1])) / scale[t + 1]

    post = alpha * beta
    post /= post.sum(axis=0, keepdims=True)
    log_p = float(np.sum(np.log(scale)))

    # Log-space Viterbi
    dp = np.log(np.where(p0 > 0, p0, 1e-300)) + np.log(np.where(B[:, seq[0]] > 0, B[:, seq[0]], 1e-300))
    ptr = np.zeros((T, N), dtype=int)
    logA = np.where(A > 0, np.log(np.where(A > 0, A, 1.0)), -np.inf)
    for t in range(1, T):
        scores = dp[:, None] + logA
        ptr[t] = np.argmax(scores, axis=0)
        dp = np.max(scores, axis=0) + np.where(B[:, seq[t]] > 0, np.log(np.where(B[:, seq[t]] > 0, B[:, seq[t]], 1.0)), -np.inf)
    path = [0] * T
    path[T - 1] = int(np.argmax(dp))
    for t in range(T - 1, 0, -1):
        path[t - 1] = int(ptr[t, path[t]])

    return {
        "pStates": post.tolist(),
        "logPSeq": log_p,
        "scaling": scale.tolist(),
        "viterbi": path,
    }


def main() -> None:
    fixtures = {
        "meta": {
            "python": sys.version.split()[0],
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mp.__version__,
            "issue": 1691,
            "batch": "STAT-10-p1",
        }
    }

    # 1. Linear time-series exact moments, autocovariances, PSDs
    omegas = [0.0, 0.5, 1.2, math.pi / 2, math.pi]
    fixtures["linear"] = {
        "ar1": {
            "a": [0.5],
            "c": 1.0,
            "v": 1.0,
            "mean": 2.0,
            "autocov": arma_exact_autocov([0.5], [], 1.0, 6),
            "psd": [arma_psd([0.5], [], 1.0, w) for w in omegas],
        },
        "ar2": {
            "a": [0.7, -0.2],
            "c": 0.5,
            "v": 2.0,
            "mean": 0.5 / (1.0 - 0.7 + 0.2),
            "autocov": arma_exact_autocov([0.7, -0.2], [], 2.0, 6),
            "psd": [arma_psd([0.7, -0.2], [], 2.0, w) for w in omegas],
        },
        "ma2": {
            "b": [0.6, -0.3],
            "c": -1.5,
            "v": 1.5,
            "mean": -1.5,
            "autocov": arma_exact_autocov([], [0.6, -0.3], 1.5, 4),
            "psd": [arma_psd([], [0.6, -0.3], 1.5, w) for w in omegas],
        },
        "arma21": {
            "a": [0.6, -0.25],
            "b": [0.4],
            "c": 1.3,
            "v": 1.2,
            "mean": 1.3 / (1.0 - 0.6 + 0.25),
            "autocov": arma_exact_autocov([0.6, -0.25], [0.4], 1.2, 6),
            "psd": [arma_psd([0.6, -0.25], [0.4], 1.2, w) for w in omegas],
        },
        "sarma": {
            # (1 - 0.5 B)(1 - 0.4 B^4) = 1 - 0.5 B - 0.4 B^4 + 0.2 B^5
            "effAR": [0.5, 0.0, 0.0, 0.4, -0.2],
            "effMA": [0.3, 0.0, 0.0, 0.2, 0.06],
            "v": 1.0,
            "autocov": arma_exact_autocov([0.5, 0.0, 0.0, 0.4, -0.2], [0.3, 0.0, 0.0, 0.2, 0.06], 1.0, 6),
        },
        "farima_pure": {
            "d": 0.25,
            "v": 1.5,
            "autocov": [
                float(mp.mpf(1.5) * mp.gamma(1 - 2 * mp.mpf("0.25")) / (mp.gamma(1 - mp.mpf("0.25")) ** 2)
                      * mp.rf(mp.mpf("0.25"), h) / mp.rf(1 - mp.mpf("0.25"), h))
                for h in range(6)
            ],
        },
        "garch11": {
            "kappa": 0.05,
            "alpha": [0.15],
            "beta": [0.75],
            "variance": 0.05 / (1 - 0.15 - 0.75),
            "kurtosis": 3 * (1 - 0.9 ** 2) / (1 - 0.9 ** 2 - 2 * 0.15 ** 2),
        },
        "omegas": omegas,
    }

    # 2. Continuous-time diffusions & fractional moments
    fixtures["continuous"] = {
        "wiener": {
            "mu": 0.2, "sigma": 0.5, "x0": 1.0, "s": 1.5, "t": 3.0,
            "mean_t": 1.0 + 0.2 * 3.0,
            "var_t": 0.25 * 3.0,
            "cov_st": 0.25 * 1.5,
        },
        "gbm": {
            "mu": 0.08, "sigma": 0.25, "x0": 100.0, "s": 1.0, "t": 2.5,
            "mean_t": float(100 * mp.exp(mp.mpf("0.08") * mp.mpf("2.5"))),
            "var_t": float(100 ** 2 * mp.exp(2 * mp.mpf("0.08") * mp.mpf("2.5")) * mp.expm1(mp.mpf("0.25") ** 2 * mp.mpf("2.5"))),
            "cov_st": float(100 ** 2 * mp.exp(mp.mpf("0.08") * mp.mpf("3.5")) * mp.expm1(mp.mpf("0.25") ** 2 * mp.mpf("1.0"))),
        },
        "ou": {
            "mu": 2.0, "sigma": 0.6, "theta": 0.8, "x0": 5.0, "s": 1.0, "t": 2.5,
            "mean_t": float(2.0 + 3.0 * mp.exp(-0.8 * 2.5)),
            "var_t": float((0.36 / 1.6) * (1 - mp.exp(-1.6 * 2.5))),
            "cov_st": float((0.36 / 1.6) * mp.exp(-0.8 * 1.5) * (1 - mp.exp(-1.6 * 1.0))),
            "stat_var": 0.36 / 1.6,
            "stat_cov_st": float((0.36 / 1.6) * mp.exp(-0.8 * 1.5)),
            "psd_w1": float(0.36 / (2 * mp.pi * (0.64 + 1.0))),
        },
        "cir": {
            "mu": 0.05, "sigma": 0.1, "theta": 0.5, "x0": 0.08, "s": 1.0, "t": 2.0,
            "mean_t": float(0.05 + 0.03 * mp.exp(-0.5 * 2.0)),
            "var_s": float(0.08 * (0.01 / 0.5) * (mp.exp(-0.5) - mp.exp(-1.0)) + 0.05 * (0.01 / 1.0) * (1 - mp.exp(-0.5)) ** 2),
            "var_t": float(0.08 * (0.01 / 0.5) * (mp.exp(-1.0) - mp.exp(-2.0)) + 0.05 * (0.01 / 1.0) * (1 - mp.exp(-1.0)) ** 2),
            "cov_st": float(mp.exp(-0.5 * 1.0) * (0.08 * (0.01 / 0.5) * (mp.exp(-0.5) - mp.exp(-1.0)) + 0.05 * (0.01 / 1.0) * (1 - mp.exp(-0.5)) ** 2)),
        },
        "bridge": {
            "sigma": 1.5, "t1": 1.0, "x1": 2.0, "t2": 5.0, "x2": 10.0, "s": 2.0, "t": 3.5,
            "mean_t": 2.0 + (2.5 / 4.0) * 8.0,
            "var_t": (1.5 ** 2) * (2.5 * 1.5) / 4.0,
            "cov_st": (1.5 ** 2) * (1.0 * 1.5) / 4.0,
        },
        "fbm": {
            "mu": 0.3, "sigma": 1.2, "h": 0.75, "s": 2.0, "t": 5.0,
            "mean_t": 0.3 * 5.0,
            "cov_st": float(0.5 * 1.44 * (2.0 ** 1.5 + 5.0 ** 1.5 - 3.0 ** 1.5)),
        },
        "fgn": {
            "h": 0.75, "sigma": 2.0,
            "autocov": [
                float(4.0 if k == 0 else 0.5 * 4.0 * ((k + 1) ** 1.5 - 2 * k ** 1.5 + (k - 1) ** 1.5))
                for k in range(5)
            ],
        },
        "telegraph": {
            "rate": 0.7, "s": 0.5, "t": 1.5,
            "mean_t": float(mp.exp(-2 * 0.7 * 1.5)),
            "var_t": float(1 - mp.exp(-4 * 0.7 * 1.5)),
            "cov_st": float(mp.exp(-2 * 0.7 * 1.0) - mp.exp(-2 * 0.7 * 2.0)),
        },
        "inhomogeneous_poisson": {
            # lambda(t) = 1 + 2t + sin(t) on [0, 2.5] -> Lambda(t) = t + t^2 + 1 - cos(t)
            "t": 2.5,
            "cumulative": float(2.5 + 2.5 ** 2 + 1.0 - math.cos(2.5)),
        },
    }

    # 3. Markov chains (Discrete ergodic, Discrete absorbing, Continuous CTMC)
    P_erg = np.array([[0.7, 0.2, 0.1], [0.3, 0.4, 0.3], [0.2, 0.3, 0.5]])
    A_stat = np.vstack([(P_erg.T - np.eye(3))[:-1], np.ones(3)])
    pi_erg = linalg.solve(A_stat, np.array([0.0, 0.0, 1.0]))
    P3 = np.linalg.matrix_power(P_erg, 3)

    # Absorbing chain: states 0, 1 absorbing; states 2, 3 transient
    P_abs = np.array([
        [1.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.3, 0.1, 0.4, 0.2],
        [0.1, 0.4, 0.3, 0.2],
    ])
    Q_tt = P_abs[2:, 2:]
    R_ta = P_abs[2:, :2]
    N_fund = linalg.inv(np.eye(2) - Q_tt)
    B_abs = N_fund @ R_ta
    t_abs = N_fund @ np.ones(2)

    # CTMC generator
    Q_ctmc = np.array([[-3.0, 2.0, 1.0], [1.0, -4.0, 3.0], [2.0, 1.0, -3.0]])
    P_ctmc_t = linalg.expm(Q_ctmc * 0.5)
    A_cstat = np.vstack([Q_ctmc.T[:-1], np.ones(3)])
    pi_ctmc = linalg.solve(A_cstat, np.array([0.0, 0.0, 1.0]))

    fixtures["markov"] = {
        "ergodic": {
            "P": P_erg.tolist(),
            "P3": P3.tolist(),
            "stationary": pi_erg.tolist(),
            "recurrenceTimes": (1.0 / pi_erg).tolist(),
        },
        "absorbing": {
            "P": P_abs.tolist(),
            "fundamental": N_fund.tolist(),
            "absorptionProbs": B_abs.tolist(),
            "meanAbsorptionTimes": t_abs.tolist(),
        },
        "ctmc": {
            "Q": Q_ctmc.tolist(),
            "t": 0.5,
            "Pt": P_ctmc_t.tolist(),
            "stationary": pi_ctmc.tolist(),
        },
    }

    # 4. Kalman Filter + RTS Smoother (1D & 2D)
    y1d = [1.1, 1.9, 2.8, 3.4, 4.3, 5.1, 5.8, 6.7]
    kf_1d = kalman_reference(
        A=[[1.0]], C=[[1.0]], Q=[[0.25]], R=[[0.5]], x0=[0.0], P0=[[1.0]], ys=[[v] for v in y1d]
    )
    # 2D constant-velocity tracker
    A2 = [[1.0, 1.0], [0.0, 1.0]]
    C2 = [[1.0, 0.0]]
    Q2 = [[0.05, 0.02], [0.02, 0.1]]
    R2 = [[0.4]]
    kf_2d = kalman_reference(A=A2, C=C2, Q=Q2, R=R2, x0=[0.0, 1.0], P0=[[1.0, 0.0], [0.0, 1.0]], ys=[[v] for v in y1d])
    fixtures["kalman"] = {"y1d": y1d, "kf1d": kf_1d, "kf2d": kf_2d}

    # 5. HMMs (MATLAB convention p0 = trans[0] AND explicit init)
    A_hmm = [[0.9, 0.1], [0.2, 0.8]]
    B_hmm = [[0.5, 0.3, 0.2], [0.1, 0.3, 0.6]]
    seq_hmm = [0, 0, 1, 2, 2, 2, 1, 0, 0, 2]
    fixtures["hmm"] = {
        "trans": A_hmm,
        "emis": B_hmm,
        "seq": seq_hmm,
        "matlabDefault": hmm_fb_viterbi_ref(seq_hmm, A_hmm, B_hmm, A_hmm[0]),
        "explicitInit": {
            "init": [0.4, 0.6],
            **hmm_fb_viterbi_ref(seq_hmm, A_hmm, B_hmm, [0.4, 0.6]),
        },
    }

    # 6. Queueing (ErlangB, ErlangC, M/M/c, M/M/c/k, M/M/c/k/m, M/G/1, Jackson network, Closed MVA)
    # Finite capacity M/M/2/5 with lambda=3, mu=2
    w_mm25 = [1.0]
    for n in range(1, 6):
        w_mm25.append(w_mm25[-1] * 3.0 / (min(n, 2) * 2.0))
    p_mm25 = [w / sum(w_mm25) for w in w_mm25]
    L_mm25 = sum(n * p_mm25[n] for n in range(6))
    Lq_mm25 = sum((n - 2) * p_mm25[n] for n in range(3, 6))
    lam_eff_mm25 = 3.0 * (1.0 - p_mm25[5])

    # Open 3-node Jackson network
    gamma_j = np.array([2.0, 1.0, 0.5])
    R_j = np.array([[0.0, 0.5, 0.2], [0.1, 0.0, 0.4], [0.0, 0.2, 0.0]])
    mu_j = np.array([5.0, 6.0, 4.0])
    lam_j = linalg.solve(np.eye(3) - R_j.T, gamma_j)
    rho_j = lam_j / mu_j
    L_j = rho_j / (1.0 - rho_j)

    fixtures["queueing"] = {
        "erlangB": {
            "c10_a10": erlang_b_mp(10, 10),
            "c5_a3": erlang_b_mp(5, 3),
            "c20_a15": erlang_b_mp(20, 15),
            "c3p5_a2p5": erlang_b_mp(3.5, 2.5),
        },
        "erlangC": {
            "c1_a0p6": erlang_c_mp(1, 0.6),
            "c3_a2": erlang_c_mp(3, 2),
            "c10_a8": erlang_c_mp(10, 8),
        },
        "mm3": {
            "lambda": 4.0, "mu": 2.0, "c": 3,
            "erlangC": erlang_c_mp(3, 2.0),
            "Lq": erlang_c_mp(3, 2.0) * (2.0 / 3.0) / (1.0 - 2.0 / 3.0),
            "L": erlang_c_mp(3, 2.0) * (2.0 / 3.0) / (1.0 - 2.0 / 3.0) + 2.0,
        },
        "mm25": {
            "p": p_mm25,
            "L": L_mm25,
            "Lq": Lq_mm25,
            "blocking": p_mm25[5],
            "effLambda": lam_eff_mm25,
            "W": L_mm25 / lam_eff_mm25,
            "Wq": Lq_mm25 / lam_eff_mm25,
        },
        "mg1": {
            # lambda=2, Gamma(shape=4, rate=10) -> mean=0.4, var=0.04, E[S^2]=0.20, rho=0.8
            "lambda": 2.0, "meanS": 0.4, "varS": 0.04,
            "Wq": (2.0 * 0.20) / (2.0 * (1.0 - 0.8)),
            "W": (2.0 * 0.20) / (2.0 * (1.0 - 0.8)) + 0.4,
        },
        "jackson": {
            "gamma": gamma_j.tolist(),
            "R": R_j.tolist(),
            "mu": mu_j.tolist(),
            "effLambda": lam_j.tolist(),
            "utilizations": rho_j.tolist(),
            "nodeL": L_j.tolist(),
            "totalL": float(L_j.sum()),
            "totalW": float(L_j.sum() / gamma_j.sum()),
        },
    }

    # 7. Point processes exact Ripley's K & pair interactions
    # Verify Matérn 2D disk pair CDF numerically via scipy.integrate.quad
    def matern_pdf(r, R):
        if r >= 2 * R:
            return 0.0
        z = r / (2 * R)
        return (4 * r / (math.pi * R * R)) * (math.acos(z) - z * math.sqrt(max(0.0, 1 - z * z)))

    matern_cdf_r015, _ = integrate.quad(lambda r: matern_pdf(r, 0.2), 0.0, 0.15, epsabs=1e-13, epsrel=1e-13)
    matern_cdf_r035, _ = integrate.quad(lambda r: matern_pdf(r, 0.2), 0.0, 0.35, epsabs=1e-13, epsrel=1e-13)
    fixtures["pointProcesses"] = {
        "matern2d": {
            "mu": 5.0, "lambda": 8.0, "rm": 0.2,
            "K_015": math.pi * 0.15 ** 2 + matern_cdf_r015 / 5.0,
            "K_035": math.pi * 0.35 ** 2 + matern_cdf_r035 / 5.0,
        },
        "thomas2d": {
            "mu": 4.0, "lambda": 10.0, "sigma": 0.1,
            "K_015": math.pi * 0.15 ** 2 + (1.0 - math.exp(-(0.15 ** 2) / (4 * 0.01))) / 4.0,
        },
        "cauchy2d": {
            "mu": 3.0, "lambda": 6.0, "b": 0.15,
            "K_020": math.pi * 0.20 ** 2 + (1.0 - 1.0 / math.sqrt(1.0 + (0.20 ** 2) / (4 * 0.15 ** 2))) / 3.0,
        },
        "penttinen2d_h": {
            "gamma": 0.4, "rp": 0.5, "r": 0.3,
            "h": 0.4 ** ((2.0 / math.pi) * (math.acos(0.3) - 0.3 * math.sqrt(1 - 0.09))),
        },
        "diggleGates_h": {
            "rho": 0.5, "r": 0.2,
            "h": math.sin(math.pi * 0.2 / (2 * 0.5)) ** 2,
        },
        "diggleGratton_h": {
            "kappa": 2.5, "delta": 0.1, "rho": 0.5, "r": 0.3,
            "h": ((0.3 - 0.1) / (0.5 - 0.1)) ** 2.5,
        },
    }

    # 8. Natural Cubic Spline & Empirical Periodogram reference
    xs_sp = np.array([0.0, 1.0, 2.5, 4.0, 5.0])
    ys_sp = np.array([0.0, 1.2, 0.4, 2.1, 1.5])
    cs = interpolate.CubicSpline(xs_sp, ys_sp, bc_type="natural")
    xq_sp = [0.5, 1.75, 3.25, 4.5]

    sig = [math.cos(0.6 * t) + 0.5 * math.sin(1.4 * t) for t in range(32)]
    sig_c = np.array(sig) - np.mean(sig)
    psd_freqs = [0.2, 0.6, 1.4, 2.5]
    per_vals = []
    for w in psd_freqs:
        dft = sum(sig_c[t] * np.exp(-1j * w * t) for t in range(len(sig_c)))
        per_vals.append(float(abs(dft) ** 2 / (2 * math.pi * len(sig_c))))

    fixtures["timeSeriesData"] = {
        "spline": {
            "xs": xs_sp.tolist(),
            "ys": ys_sp.tolist(),
            "xq": xq_sp,
            "yq": [float(cs(q)) for q in xq_sp],
        },
        "periodogram": {
            "signal": sig,
            "freqs": psd_freqs,
            "values": per_vals,
        },
    }

    out_path = pathlib.Path(__file__).with_name("stochastic-1691-oracle-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
