#!/usr/bin/env python3
"""Generate pinned external differential oracle fixtures for #1688 (STAT-7).

Engine versions recorded in the output JSON:
  - NumPy 2.5.5
  - SciPy 1.18.1 (linalg, optimize, stats, spatial)
  - SymPy 1.14.0
  - mpmath 1.3.0

Run from repo root:
  python3 statistics/tests/regression-dimred-1688-ref.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import mpmath
import numpy as np
import scipy
import scipy.linalg
import scipy.optimize
import scipy.spatial.distance
import scipy.stats
import sympy


def enforce_col_sign(mat: np.ndarray) -> np.ndarray:
    out = mat.copy()
    for j in range(out.shape[1]):
        idx = int(np.argmax(np.abs(out[:, j])))
        if out[idx, j] < 0:
            out[:, j] = -out[:, j]
    return out


def gen_pca() -> dict:
    X = np.array(
        [
            [2.5, 2.4, 1.1],
            [0.5, 0.7, 0.3],
            [2.2, 2.9, 1.4],
            [1.9, 2.2, 0.9],
            [3.1, 3.0, 1.8],
            [2.3, 2.7, 1.2],
            [2.0, 1.6, 0.8],
            [1.0, 1.1, 0.4],
            [1.5, 1.6, 0.7],
            [1.1, 0.9, 0.5],
        ],
        dtype=float,
    )
    n, p = X.shape
    mu = X.mean(axis=0)
    Xc = X - mu
    U, S, Vt = np.linalg.svd(Xc / math.sqrt(n - 1), full_matrices=False)
    coeff = enforce_col_sign(Vt.T)
    score = Xc @ coeff
    latent = S**2
    explained = 100.0 * latent / np.sum(latent)
    tsquared = np.sum((score**2) / latent[None, :], axis=1)

    # Uncentered PCA
    Uu, Su, Vtu = np.linalg.svd(X / math.sqrt(n), full_matrices=False)
    coeff_u = enforce_col_sign(Vtu.T)
    latent_u = Su**2
    explained_u = 100.0 * latent_u / np.sum(latent_u)

    # VariableWeights = 'variance' (correlation PCA)
    var_col = np.var(X, axis=0, ddof=1)
    phi = 1.0 / var_col
    M = (Xc / math.sqrt(n - 1)) * np.sqrt(phi)[None, :]
    _, Sv, Vtv = np.linalg.svd(M, full_matrices=False)
    coeff_vw = enforce_col_sign(Vtv.T / np.sqrt(phi)[:, None])
    score_vw = (Xc * phi[None, :]) @ coeff_vw
    latent_vw = Sv**2
    explained_vw = 100.0 * latent_vw / np.sum(latent_vw)

    # Observation weights
    w = np.array([1.0, 2.0, 1.5, 1.0, 2.5, 1.0, 0.5, 1.5, 2.0, 1.0])
    wsum = np.sum(w)
    mu_w = np.sum(X * w[:, None], axis=0) / wsum
    Xcw = X - mu_w
    Mw = Xcw * np.sqrt(w / wsum)[:, None]
    _, Sw, Vtw = np.linalg.svd(Mw, full_matrices=False)
    coeff_w = enforce_col_sign(Vtw.T)
    latent_w = Sw**2

    return {
        "X": X.tolist(),
        "centered": {
            "coeff": coeff.tolist(),
            "score": score.tolist(),
            "latent": latent.tolist(),
            "tsquared": tsquared.tolist(),
            "explained": explained.tolist(),
            "mu": mu.tolist(),
        },
        "uncentered": {
            "coeff": coeff_u.tolist(),
            "latent": latent_u.tolist(),
            "explained": explained_u.tolist(),
        },
        "variableWeightsVariance": {
            "coeff": coeff_vw.tolist(),
            "score": score_vw.tolist(),
            "latent": latent_vw.tolist(),
            "explained": explained_vw.tolist(),
        },
        "weights": {
            "w": w.tolist(),
            "mu": mu_w.tolist(),
            "coeff": coeff_w.tolist(),
            "latent": latent_w.tolist(),
        },
    }


def gen_group_d() -> dict:
    # cmdscale
    pts = np.array([[0.0, 0.0], [3.0, 0.0], [3.0, 4.0], [0.0, 4.0], [1.5, 2.0]])
    D = scipy.spatial.distance.squareform(scipy.spatial.distance.pdist(pts))
    n = D.shape[0]
    H = np.eye(n) - np.ones((n, n)) / n
    B = -0.5 * H @ (D**2) @ H
    evals, evecs = np.linalg.eigh(B)
    order = np.argsort(evals)[::-1]
    evals = evals[order]
    evecs = evecs[:, order]
    Y_cmds = enforce_col_sign(evecs[:, :2] * np.sqrt(np.maximum(evals[:2], 0))[None, :])

    # pcacov
    V = np.array([[4.0, 2.0, 0.6], [2.0, 3.0, 1.0], [0.6, 1.0, 2.0]])
    ev_v, vec_v = np.linalg.eigh(V)
    ord_v = np.argsort(ev_v)[::-1]
    ev_v = ev_v[ord_v]
    vec_v = enforce_col_sign(vec_v[:, ord_v])
    exp_v = 100.0 * ev_v / np.sum(ev_v)

    # ppca (complete data closed-form Tipping & Bishop MLE)
    X_ppca = np.array(
        [
            [1.0, 2.1, 3.0, 0.5],
            [2.0, 3.9, 6.1, 1.1],
            [3.0, 6.2, 8.9, 1.4],
            [4.0, 7.8, 12.1, 2.2],
            [5.0, 10.1, 15.0, 2.4],
            [6.0, 11.9, 17.8, 3.1],
            [7.0, 14.2, 21.1, 3.5],
            [8.0, 16.0, 24.0, 3.9],
        ]
    )
    mu_p = X_ppca.mean(axis=0)
    Xc_p = X_ppca - mu_p
    S_p = (Xc_p.T @ Xc_p) / X_ppca.shape[0]
    ev_p, vec_p = np.linalg.eigh(S_p)
    ord_p = np.argsort(ev_p)[::-1]
    ev_p = ev_p[ord_p]
    vec_p = enforce_col_sign(vec_p[:, ord_p])
    k_p = 2
    v_noise = float(np.mean(ev_p[k_p:]))
    logdet = float(np.sum(np.log(ev_p[:k_p])) + (4 - k_p) * np.log(v_noise))
    ll_ppca = float(-0.5 * X_ppca.shape[0] * (4 * math.log(2 * math.pi) + logdet + 4))

    # rotatefactors (varimax on 4x2 loading matrix verified via scipy.optimize)
    A_rot = np.array(
        [
            [0.70, 0.65],
            [0.72, 0.60],
            [0.68, -0.62],
            [0.64, -0.68],
        ]
    )

    def neg_varimax_obj(angle: float) -> float:
        c, s = math.cos(angle), math.sin(angle)
        T = np.array([[c, s], [-s, c]])
        # Kaiser normalized
        h = np.linalg.norm(A_rot, axis=1, keepdims=True)
        An = A_rot / h
        B = An @ T
        p_r = B.shape[0]
        val = np.sum(np.sum(B**4, axis=0) - (np.sum(B**2, axis=0) ** 2) / p_r)
        return -float(val)

    res_rot = scipy.optimize.minimize_scalar(
        neg_varimax_obj, bounds=(-math.pi / 4, math.pi / 4), method="bounded", options={"xatol": 1e-13}
    )
    ang = float(res_rot.x)
    T_vm = np.array([[math.cos(ang), math.sin(ang)], [-math.sin(ang), math.cos(ang)]])
    B_vm = enforce_col_sign(A_rot @ T_vm)

    # Orthogonal Procrustes via scipy.linalg.orthogonal_procrustes
    target_proc = np.array([[0.9, 0.0], [0.9, 0.0], [0.0, 0.9], [0.0, 0.9]])
    T_proc, _ = scipy.linalg.orthogonal_procrustes(A_rot, target_proc)
    B_proc = A_rot @ T_proc

    # factoran (ML factor analysis on 6x6 correlation matrix with m=2)
    L_true = np.array(
        [
            [0.85, 0.05],
            [0.80, 0.10],
            [0.75, 0.00],
            [0.05, 0.85],
            [0.10, 0.80],
            [0.00, 0.78],
        ]
    )
    psi_true = 1.0 - np.sum(L_true**2, axis=1)
    R_fa = L_true @ L_true.T + np.diag(psi_true)

    def fa_discrepancy(u: np.ndarray) -> float:
        psi = np.exp(u)
        inv_s = 1.0 / np.sqrt(psi)
        Sstar = R_fa * np.outer(inv_s, inv_s)
        th = np.sort(np.linalg.eigvalsh(Sstar))[::-1]
        return float(np.sum(th[2:] - np.log(np.maximum(th[2:], 1e-15)) - 1.0))

    fa_opt = scipy.optimize.minimize(
        fa_discrepancy,
        np.log(np.full(6, 0.3)),
        method="L-BFGS-B",
        bounds=[(math.log(0.005), math.log(0.9999))] * 6,
    )
    psi_fa = np.exp(fa_opt.x)

    # plsregress (SIMPLS on 8x3 -> 8x2)
    X_pls = np.array(
        [
            [1.0, 2.0, 0.5],
            [2.0, 3.8, 1.2],
            [3.0, 6.1, 1.8],
            [4.0, 7.9, 2.5],
            [5.0, 10.2, 2.9],
            [6.0, 11.8, 3.7],
            [7.0, 14.1, 4.1],
            [8.0, 16.0, 4.9],
        ]
    )
    Y_pls = np.array(
        [
            [2.1, 1.0],
            [4.0, 2.2],
            [6.2, 2.9],
            [8.1, 4.1],
            [9.9, 5.2],
            [12.1, 6.0],
            [14.0, 7.1],
            [16.2, 8.0],
        ]
    )
    # Full-rank 3-component SIMPLS == OLS!
    X_aug = np.column_stack([np.ones(8), X_pls])
    beta_ols_pls, _, _, _ = np.linalg.lstsq(X_aug, Y_pls, rcond=None)

    return {
        "cmdscale": {
            "D": D.tolist(),
            "condensed": scipy.spatial.distance.pdist(pts).tolist(),
            "eigenvalues": evals.tolist(),
            "Y2": Y_cmds.tolist(),
        },
        "pcacov": {
            "V": V.tolist(),
            "coeff": vec_v.tolist(),
            "latent": ev_v.tolist(),
            "explained": exp_v.tolist(),
        },
        "ppca": {
            "X": X_ppca.tolist(),
            "k": k_p,
            "v": v_noise,
            "pcvar": ev_p[:k_p].tolist(),
            "logLikelihood": ll_ppca,
        },
        "rotatefactors": {
            "A": A_rot.tolist(),
            "varimaxB": B_vm.tolist(),
            "procrustesTarget": target_proc.tolist(),
            "procrustesB": B_proc.tolist(),
            "procrustesT": T_proc.tolist(),
        },
        "factoran": {
            "R": R_fa.tolist(),
            "m": 2,
            "psi": psi_fa.tolist(),
            "loglike": float(fa_opt.fun),
        },
        "plsregress": {
            "X": X_pls.tolist(),
            "Y": Y_pls.tolist(),
            "betaFull": beta_ols_pls.tolist(),
        },
    }


def gen_group_r() -> dict:
    # regress & regstats
    X_pred = np.array([[1.0, 2.0], [2.0, 1.0], [3.0, 3.0], [4.0, 2.0], [5.0, 5.0], [6.0, 4.0], [7.0, 6.0]])
    X_des = np.column_stack([np.ones(len(X_pred)), X_pred])
    y = np.array([5.2, 5.8, 10.1, 10.9, 17.2, 16.8, 22.1])
    n, p = X_des.shape
    alpha = 0.05
    b, _, _, _ = np.linalg.lstsq(X_des, y, rcond=None)
    yhat = X_des @ b
    r = y - yhat
    rss = float(r @ r)
    nu = n - p
    s2 = rss / nu
    XtXinv = np.linalg.inv(X_des.T @ X_des)
    se = np.sqrt(s2 * np.diag(XtXinv))
    t_crit = float(scipy.stats.t.ppf(1 - alpha / 2, nu))
    bint = np.column_stack([b - t_crit * se, b + t_crit * se])
    H = X_des @ XtXinv @ X_des.T
    h = np.diag(H)
    t_crit_out = float(scipy.stats.t.ppf(1 - alpha / 2, nu - 1))
    s2_i = (rss - (r**2) / (1.0 - h)) / (nu - 1)
    hw_r = t_crit_out * np.sqrt(s2_i * (1.0 - h))
    rint = np.column_stack([r - hw_r, r + hw_r])
    tss = float(np.sum((y - y.mean()) ** 2))
    r2 = 1.0 - rss / tss
    adj_r2 = 1.0 - (1.0 - r2) * (n - 1) / nu
    f_stat = ((tss - rss) / (p - 1)) / s2
    f_pval = float(scipy.stats.f.sf(f_stat, p - 1, nu))
    cookd = (r**2 / (p * s2)) * (h / ((1.0 - h) ** 2))
    studres = r / np.sqrt(s2_i * (1.0 - h))
    standres = r / np.sqrt(s2 * (1.0 - h))
    dw = float(np.sum(np.diff(r) ** 2) / rss)

    # coefTest: H = [[0, 1, -1]], c = [0]
    Hc = np.array([[0.0, 1.0, -1.0]])
    covb = s2 * XtXinv
    diff = Hc @ b
    f_contrast = float((diff.T @ np.linalg.inv(Hc @ covb @ Hc.T) @ diff).item())
    p_contrast = float(scipy.stats.f.sf(f_contrast, 1, nu))

    # invpred (exact Fieller calibration interval)
    x_cal = np.array([1.0, 2.0, 3.0, 4.0, 5.0, 6.0])
    y_cal = np.array([2.1, 4.05, 5.9, 8.15, 9.95, 12.1])
    y0 = 7.0
    slope, intercept = np.polyfit(x_cal, y_cal, 1)
    r_cal = y_cal - (intercept + slope * x_cal)
    df_cal = len(x_cal) - 2
    s2_cal = float(np.sum(r_cal**2) / df_cal)
    sxx_cal = float(np.sum((x_cal - x_cal.mean()) ** 2))
    t_cal = float(scipy.stats.t.ppf(0.975, df_cal))
    g_cal = (t_cal**2 * s2_cal) / (slope**2 * sxx_cal)
    xhat_cal = float((y0 - intercept) / slope)
    dx_cal = xhat_cal - float(x_cal.mean())
    center_cal = float(x_cal.mean()) + dx_cal / (1.0 - g_cal)
    rad_cal = (
        t_cal
        * math.sqrt(s2_cal)
        / (abs(slope) * (1.0 - g_cal))
        * math.sqrt((1.0 + 1.0 / len(x_cal)) * (1.0 - g_cal) + (dx_cal**2) / sxx_cal)
    )

    # polyconf (quadratic fit on x_cal -> y_q)
    y_q = np.array([1.1, 3.9, 9.2, 15.8, 25.3, 35.9])
    V_poly = np.vander(x_cal, 3)  # descending [x^2, x, 1]
    Q_p, R_p = np.linalg.qr(V_poly)
    p_coef = np.linalg.solve(R_p, Q_p.T @ y_q)
    res_p = y_q - V_poly @ p_coef
    normr = float(np.linalg.norm(res_p))
    df_p = len(x_cal) - 3
    s2_p = normr**2 / df_p
    Rinv = np.linalg.inv(R_p)
    cov_p = s2_p * (Rinv @ Rinv.T)
    x_eval = np.array([1.5, 3.5, 5.5])
    V_eval = np.vander(x_eval, 3)
    y_eval = V_eval @ p_coef
    t_p = float(scipy.stats.t.ppf(0.975, df_p))
    delta_obs = t_p * np.sqrt(np.diag(V_eval @ cov_p @ V_eval.T) + s2_p)
    delta_func = t_p * np.sqrt(np.diag(V_eval @ cov_p @ V_eval.T))

    return {
        "regress": {
            "Xpred": X_pred.tolist(),
            "Xdes": X_des.tolist(),
            "y": y.tolist(),
            "b": b.tolist(),
            "bint": bint.tolist(),
            "r": r.tolist(),
            "rint": rint.tolist(),
            "stats": [r2, f_stat, f_pval, s2],
            "adjR2": adj_r2,
            "leverage": h.tolist(),
            "cookd": cookd.tolist(),
            "studres": studres.tolist(),
            "standres": standres.tolist(),
            "dw": dw,
            "contrastF": f_contrast,
            "contrastP": p_contrast,
        },
        "invpred": {
            "x": x_cal.tolist(),
            "y": y_cal.tolist(),
            "y0": y0,
            "xhat": xhat_cal,
            "lower": center_cal - rad_cal,
            "upper": center_cal + rad_cal,
            "slope": float(slope),
            "intercept": float(intercept),
        },
        "polyconf": {
            "p": p_coef.tolist(),
            "R": R_p.tolist(),
            "df": df_p,
            "normr": normr,
            "xEval": x_eval.tolist(),
            "yEval": y_eval.tolist(),
            "deltaObs": delta_obs.tolist(),
            "deltaFunc": delta_func.tolist(),
        },
    }


def gen_group_f() -> dict:
    # 1. Binomial GLM (Row 10 repro + probit + cloglog) via exact scipy.optimize MLE
    X_bin = np.array([[1.0], [2.0], [3.0], [4.0], [5.0], [6.0]])
    y_bin = np.array([0.0, 0.0, 1.0, 0.0, 1.0, 1.0])
    D_bin = np.column_stack([np.ones(6), X_bin])

    def fit_bin_link(link: str) -> dict:
        def nll(b: np.ndarray) -> float:
            eta = D_bin @ b
            if link == "logit":
                mu = scipy.special.expit(eta)
            elif link == "probit":
                mu = scipy.stats.norm.cdf(eta)
            else:
                mu = -np.expm1(-np.exp(np.clip(eta, -40, 3.6)))
            mu = np.clip(mu, 1e-15, 1.0 - 1e-15)
            return -float(np.sum(y_bin * np.log(mu) + (1.0 - y_bin) * np.log(1.0 - mu)))

        res = scipy.optimize.minimize(nll, np.zeros(2), method="BFGS", options={"gtol": 1e-12})
        b = res.x
        eta = D_bin @ b
        if link == "logit":
            mu = scipy.special.expit(eta)
        elif link == "probit":
            mu = scipy.stats.norm.cdf(eta)
        else:
            mu = -np.expm1(-np.exp(eta))
        mu = np.clip(mu, 1e-15, 1.0 - 1e-15)
        dev = 2.0 * float(
            np.sum(
                np.where(y_bin > 0, y_bin * np.log(np.where(y_bin > 0, y_bin, 1.0) / mu), 0.0)
                + np.where(
                    y_bin < 1,
                    (1.0 - y_bin) * np.log(np.where(y_bin < 1, 1.0 - y_bin, 1.0) / (1.0 - mu)),
                    0.0,
                )
            )
        )
        return {"coefficients": b.tolist(), "deviance": dev, "fittedValues": mu.tolist()}

    # 2. Multinomial nominal logit (3 classes) via exact scipy.optimize MLE
    X_mnr = np.array(
        [
            [-2.5, 0.1],
            [-2.0, -0.3],
            [-1.5, 0.4],
            [-0.2, 1.5],
            [0.1, 1.8],
            [0.3, 1.2],
            [1.8, -0.5],
            [2.2, -0.2],
            [2.7, -0.8],
            [-0.5, 0.2],
            [0.5, 0.3],
            [1.2, 0.1],
        ]
    )
    y_mnr = np.array([0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 1, 2])
    D_mnr = np.column_stack([np.ones(len(X_mnr)), X_mnr])

    def mnr_nll(theta: np.ndarray) -> float:
        B = theta.reshape(3, 2)  # 3 params x 2 non-ref classes
        logits = np.column_stack([D_mnr @ B, np.zeros(len(X_mnr))])
        lse = scipy.special.logsumexp(logits, axis=1)
        return -float(np.sum(logits[np.arange(len(X_mnr)), y_mnr] - lse))

    res_mnr = scipy.optimize.minimize(mnr_nll, np.zeros(6), method="BFGS", options={"gtol": 1e-12})
    ll_mnr = -float(res_mnr.fun)

    # 3. Ridge standardized (MATLAB convention)
    X_reg = np.array([[1.0, 10.0], [2.0, 22.0], [3.0, 29.0], [4.0, 41.0], [5.0, 52.0]])
    y_reg = np.array([3.1, 6.2, 8.9, 12.1, 15.0])
    xm = X_reg.mean(axis=0)
    ym = y_reg.mean()
    Xc_r = X_reg - xm
    yc_r = y_reg - ym
    sd_r = np.std(X_reg, axis=0, ddof=1)
    Z_r = Xc_r / sd_r
    k_ridge = 1.5
    b_std = np.linalg.solve(Z_r.T @ Z_r + k_ridge * np.eye(2), Z_r.T @ yc_r)
    b_orig = b_std / sd_r
    b0_orig = float(ym - xm @ b_orig)

    # 4. Censored linear regression (Tobit right-censored MLE via scipy.optimize)
    X_cens = np.array([[1.0], [2.0], [3.0], [4.0], [5.0], [6.0], [7.0], [8.0]])
    y_cens = np.array([2.1, 3.8, 6.2, 7.9, 10.1, 11.0, 11.0, 11.0])
    c_flags = np.array([0, 0, 0, 0, 0, 1, 1, 1])
    D_cens = np.column_stack([np.ones(8), X_cens])

    def tobit_nll(th: np.ndarray) -> float:
        b = th[:2]
        sig = math.exp(th[2])
        z = (y_cens - D_cens @ b) / sig
        ll = 0.0
        for i in range(len(y_cens)):
            if c_flags[i] == 0:
                ll += float(scipy.stats.norm.logpdf(y_cens[i], loc=D_cens[i] @ b, scale=sig))
            else:
                ll += float(scipy.stats.norm.logsf(z[i]))
        return -ll

    res_cens = scipy.optimize.minimize(tobit_nll, np.array([0.0, 2.0, 0.0]), method="BFGS", options={"gtol": 1e-11})

    # 5. Exact Quantile Regression via scipy.optimize.linprog (HiGHS)
    # n=11 non-uniform x ensures unique optimal beta for tau in {0.25, 0.5, 0.75}
    X_rq = np.array(
        [[1.0], [1.7], [2.4], [3.1], [4.2], [5.0], [6.3], [7.1], [8.2], [9.4], [10.5]]
    )
    y_rq = np.array([1.5, 3.6, 4.9, 6.8, 8.1, 10.7, 12.1, 14.9, 16.0, 19.3, 28.0])  # outlier at x=10.5
    D_rq = np.column_stack([np.ones(len(X_rq)), X_rq])
    rq_oracles = {}
    for tau in [0.25, 0.5, 0.75]:
        n_q, p_q = D_rq.shape
        # Variables: [beta_pos (p), beta_neg (p), u (n), v (n)]
        c_lp = np.concatenate([np.zeros(2 * p_q), np.full(n_q, tau), np.full(n_q, 1.0 - tau)])
        A_eq = np.hstack([D_rq, -D_rq, np.eye(n_q), -np.eye(n_q)])
        lp_res = scipy.optimize.linprog(c_lp, A_eq=A_eq, b_eq=y_rq, bounds=(0, None), method="highs")
        beta_lp = lp_res.x[:p_q] - lp_res.x[p_q : 2 * p_q]
        rq_oracles[str(tau)] = {
            "beta": beta_lp.tolist(),
            "loss": float(lp_res.fun / n_q),
        }

    # 6. GP with universal Kriging (constant basis) exact posterior
    X_gp = np.array([[0.0], [1.0], [2.0], [3.0], [4.0]])
    y_gp = np.array([10.0, 10.84, 10.91, 10.14, 9.24])
    ell_gp, sf2_gp, noise_gp = 1.5, 1.0, 0.01
    K_gp = sf2_gp * np.exp(-0.5 * ((X_gp - X_gp.T) / ell_gp) ** 2) + noise_gp * np.eye(5)
    H_gp = np.ones((5, 1))
    Kinv = np.linalg.inv(K_gp)
    A_gp = H_gp.T @ Kinv @ H_gp
    beta_gp = np.linalg.solve(A_gp, H_gp.T @ Kinv @ y_gp)
    alpha_gp = Kinv @ (y_gp - (H_gp @ beta_gp).ravel())
    x_star = np.array([[1.5], [10.0]])
    ks_gp = sf2_gp * np.exp(-0.5 * ((X_gp - x_star.T) / ell_gp) ** 2)  # 5 x 2
    mean_gp = beta_gp[0] + ks_gp.T @ alpha_gp
    R_gp = np.ones((1, 2)) - H_gp.T @ Kinv @ ks_gp
    var_gp = np.array(
        [
            sf2_gp - float(ks_gp[:, t] @ Kinv @ ks_gp[:, t]) + float(R_gp[:, t].T @ np.linalg.inv(A_gp) @ R_gp[:, t])
            for t in range(2)
        ]
    )

    # 7. mvregress & mvregresslike
    X_mv = np.array([[1.0, 1.0], [1.0, 2.0], [1.0, 3.0], [1.0, 4.0], [1.0, 5.0]])
    Y_mv = np.array([[2.1, 4.9], [4.0, 7.1], [5.9, 9.0], [8.2, 10.8], [9.8, 13.2]])
    B_mv = np.linalg.inv(X_mv.T @ X_mv) @ (X_mv.T @ Y_mv)
    E_mv = Y_mv - X_mv @ B_mv
    Sig_mv = (E_mv.T @ E_mv) / len(X_mv)
    n_mv, d_mv = Y_mv.shape
    sign, logdet_mv = np.linalg.slogdet(Sig_mv)
    Sig_inv = np.linalg.inv(Sig_mv)
    quad_mv = float(np.sum([E_mv[i] @ Sig_inv @ E_mv[i] for i in range(n_mv)]))
    nlogl_mv = 0.5 * (n_mv * d_mv * math.log(2 * math.pi) + n_mv * logdet_mv + quad_mv)

    return {
        "glmBinomial": {
            "X": X_bin.tolist(),
            "y": y_bin.tolist(),
            "logit": fit_bin_link("logit"),
            "probit": fit_bin_link("probit"),
            "cloglog": fit_bin_link("cloglog"),
        },
        "fitmnr": {
            "X": X_mnr.tolist(),
            "y": y_mnr.tolist(),
            "nominalLogLik": ll_mnr,
            "nominalCoefficients": res_mnr.x.reshape(3, 2).tolist(),
        },
        "ridgeStd": {
            "X": X_reg.tolist(),
            "y": y_reg.tolist(),
            "alpha": k_ridge,
            "coefficientsOrig": b_orig.tolist(),
            "interceptOrig": b0_orig,
            "coefficientsScaled": b_std.tolist(),
        },
        "fitlmcens": {
            "X": X_cens.tolist(),
            "y": y_cens.tolist(),
            "censored": c_flags.tolist(),
            "coefficients": res_cens.x[:2].tolist(),
            "sigma": math.exp(float(res_cens.x[2])),
            "logLikelihood": -float(res_cens.fun),
        },
        "fitrqlinear": {
            "X": X_rq.tolist(),
            "y": y_rq.tolist(),
            "quantiles": rq_oracles,
        },
        "fitrgpUniversal": {
            "X": X_gp.tolist(),
            "y": y_gp.tolist(),
            "xStar": x_star.tolist(),
            "beta": beta_gp.tolist(),
            "mean": mean_gp.tolist(),
            "variance": var_gp.tolist(),
        },
        "mvregress": {
            "X": X_mv.tolist(),
            "Y": Y_mv.tolist(),
            "beta": B_mv.tolist(),
            "sigma": Sig_mv.tolist(),
            "nlogl": nlogl_mv,
        },
    }


def gen_group_x() -> dict:
    # Balanced random-intercept LME: 4 groups, 4 obs each (n=16)
    groups = ["G1"] * 4 + ["G2"] * 4 + ["G3"] * 4 + ["G4"] * 4
    x_vals = [0.0, 1.0, 2.0, 3.0] * 4
    group_effects = {"G1": -2.0, "G2": -0.5, "G3": 1.0, "G4": 2.5}
    noise = [0.1, -0.2, 0.15, -0.05, -0.1, 0.2, -0.15, 0.05, 0.12, -0.1, 0.08, -0.1, -0.08, 0.14, -0.12, 0.06]
    y = np.array([5.0 + 2.0 * x_vals[i] + group_effects[groups[i]] + noise[i] for i in range(16)])
    X = np.column_stack([np.ones(16), x_vals])
    Zfull = np.zeros((16, 4))
    for i, g in enumerate(groups):
        Zfull[i, ["G1", "G2", "G3", "G4"].index(g)] = 1.0

    def solve_lme(method: str) -> dict:
        n, p = X.shape

        def neg_ll(log_theta: float) -> float:
            th = math.exp(log_theta)
            V = np.eye(n) + th * (Zfull @ Zfull.T)
            L = np.linalg.cholesky(V)
            logdetV = 2.0 * np.sum(np.log(np.diag(L)))
            Vinv = np.linalg.inv(V)
            A = X.T @ Vinv @ X
            _, logdetA = np.linalg.slogdet(A)
            beta = np.linalg.solve(A, X.T @ Vinv @ y)
            r = y - X @ beta
            Q = float(r @ Vinv @ r)
            if method == "REML":
                s2 = Q / (n - p)
                ll = -0.5 * ((n - p) * math.log(2 * math.pi * s2) + logdetV + logdetA + (n - p))
            else:
                s2 = Q / n
                ll = -0.5 * (n * math.log(2 * math.pi * s2) + logdetV + n)
            return -ll

        res = scipy.optimize.minimize_scalar(neg_ll, bounds=(-12.0, 10.0), method="bounded")
        th = math.exp(float(res.x))
        V = np.eye(n) + th * (Zfull @ Zfull.T)
        Vinv = np.linalg.inv(V)
        A = X.T @ Vinv @ X
        beta = np.linalg.solve(A, X.T @ Vinv @ y)
        r = y - X @ beta
        Q = float(r @ Vinv @ r)
        s2 = Q / (n - p if method == "REML" else n)
        b_blup = th * (Zfull.T @ Vinv @ r)
        se_beta = np.sqrt(s2 * np.diag(np.linalg.inv(A)))
        return {
            "beta": beta.tolist(),
            "stderr": se_beta.tolist(),
            "theta": th,
            "residualVariance": s2,
            "randomInterceptVariance": th * s2,
            "logLikelihood": -float(res.fun),
            "blups": b_blup.tolist(),
        }

    return {
        "X": X.tolist(),
        "xVals": x_vals,
        "y": y.tolist(),
        "groups": groups,
        "reml": solve_lme("REML"),
        "ml": solve_lme("ML"),
    }


def gen_group_m() -> dict:
    # ExponentialModel nonlinear fit via scipy.optimize.curve_fit
    x_exp = np.array([0.0, 1.0, 2.0, 3.0, 4.0, 5.0])
    y_exp = np.array([2.5, 4.12, 6.80, 11.21, 18.48, 30.46])
    popt_exp, _ = scipy.optimize.curve_fit(lambda x, a, b: a * np.exp(b * x), x_exp, y_exp, p0=[2.0, 0.5])

    # PowerModel nonlinear fit via scipy.optimize.curve_fit
    x_pow = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    y_pow = np.array([3.0, 8.485, 15.588, 24.0, 33.541])
    popt_pow, _ = scipy.optimize.curve_fit(lambda x, a, b: a * np.power(x, b), x_pow, y_pow, p0=[3.0, 1.5])

    # VariogramModel exact formulas via mpmath
    h_vals = [0.0, 2.5, 5.0, 10.0, 15.0]
    nug, sil, rng = 0.2, 0.8, 10.0
    sph = [
        0.0 if h == 0 else (nug + sil if h >= rng else nug + sil * (1.5 * h / rng - 0.5 * (h / rng) ** 3))
        for h in h_vals
    ]
    exp_v = [0.0 if h == 0 else float(nug + sil * (1 - mpmath.exp(-h / rng))) for h in h_vals]
    gau_v = [0.0 if h == 0 else float(nug + sil * (1 - mpmath.exp(-((h / rng) ** 2)))) for h in h_vals]

    # SystemModel continuous & discrete exact poles and DC gain
    A_c = np.array([[0.0, 1.0], [-2.0, -3.0]])
    B_c = np.array([[0.0], [1.0]])
    C_c = np.array([[1.0, 0.0]])
    poles_c = sorted([float(np.real(v)) for v in np.linalg.eigvals(A_c)])
    dc_c = float((-C_c @ np.linalg.inv(A_c) @ B_c)[0, 0])

    A_d = np.array([[0.5, 0.2], [0.0, 0.4]])
    B_d = np.array([[1.0], [0.5]])
    C_d = np.array([[1.0, 1.0]])
    dc_d = float((C_d @ np.linalg.inv(np.eye(2) - A_d) @ B_d)[0, 0])

    # AR(1) time-series exact conditional OLS
    ts = np.array([1.0, 1.6, 2.1, 2.5, 2.75, 2.95, 3.1, 3.15, 3.22, 3.25, 3.28, 3.30])
    D_ar = np.column_stack([np.ones(len(ts) - 1), ts[:-1]])
    c_ar, phi_ar = np.linalg.lstsq(D_ar, ts[1:], rcond=None)[0]
    fc1 = float(c_ar + phi_ar * ts[-1])
    fc2 = float(c_ar + phi_ar * fc1)

    return {
        "exponential": {"x": x_exp.tolist(), "y": y_exp.tolist(), "params": popt_exp.tolist()},
        "power": {"x": x_pow.tolist(), "y": y_pow.tolist(), "params": popt_pow.tolist()},
        "variogram": {
            "h": h_vals,
            "nugget": nug,
            "sill": sil,
            "range": rng,
            "spherical": sph,
            "exponential": exp_v,
            "gaussian": gau_v,
        },
        "systemModel": {
            "Ac": A_c.tolist(),
            "Bc": B_c.tolist(),
            "Cc": C_c.tolist(),
            "polesC": poles_c,
            "dcGainC": dc_c,
            "Ad": A_d.tolist(),
            "Bd": B_d.tolist(),
            "Cd": C_d.tolist(),
            "dcGainD": dc_d,
        },
        "timeSeriesAr1": {
            "series": ts.tolist(),
            "intercept": float(c_ar),
            "ar1": float(phi_ar),
            "forecast2": [fc1, fc2],
        },
    }


def main() -> None:
    payload = {
        "meta": {
            "issue": "#1688 (STAT-7)",
            "engines": {
                "numpy": np.__version__,
                "scipy": scipy.__version__,
                "sympy": sympy.__version__,
                "mpmath": mpmath.__version__,
            },
        },
        "pca": gen_pca(),
        "groupD": gen_group_d(),
        "groupR": gen_group_r(),
        "groupF": gen_group_f(),
        "groupX": gen_group_x(),
        "groupM": gen_group_m(),
    }
    out_path = Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
