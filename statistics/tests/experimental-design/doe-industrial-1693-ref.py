#!/usr/bin/env python3
"""Generate pinned NumPy 2.5.5 / SciPy 1.18.1 reference fixtures for MathTS issue #1693 (STAT-11).

Covers all four groups:
  - Group M: fitlm / LinearModel (Wilkinson formulas, OLS, WLS, ANOVA, diagnostics, CI, predictions)
             and linhyptest (exact F and Wald chi-squared)
  - Group D: fullfact, ff2n, fracfact/fractalias, bbdesign, ccdesign, plackettburman, mixtureDOE,
             effects/effectsgraph (Box-Hunter-Hunter + Lenth PSE/ME/SME), optimal design bounds,
             Normal/LogNormal/Uniform/Weibull specifiers, Residual
  - Group Q: capability (1-D, one-sided, 2-D subgroups, Cpm), controlrules (WE1-4 & Nelson 1-8),
             gagerr (ANOVA interaction, ANOVA linear, Xbar-R), Taguchi S/N ratios
  - Group S: survival (Kaplan-Meier via scipy.stats.ecdf + CensoredData, Greenwood SE & CIs),
             coxphfit / fitcox / hazardratio (Breslow & Efron partial MLE),
             fitacclife / accelfactor / meanfailtime / distfcn (Weibull/Lognormal/Exponential/
             LogLogistic x Arrhenius/InversePower/Exponential/Eyring/Linear censored MLE)

Run from repository root:
    python3 statistics/tests/doe-industrial-1693-ref.py

Writes statistics/tests/doe-industrial-1693-ref.json (checked into git; no live Python at test time).
"""

import json
import math
import pathlib
import numpy as np
import scipy
from scipy import optimize, special, stats


def to_list(x):
    return np.asarray(x, dtype=np.float64).tolist()


def fit_ols_ref(X, y, w=None, has_intercept=True):
    X = np.asarray(X, dtype=np.float64)
    y = np.asarray(y, dtype=np.float64)
    n, p = X.shape
    if w is None:
        w = np.ones(n, dtype=np.float64)
    else:
        w = np.asarray(w, dtype=np.float64)
    sw = np.sqrt(w)
    Xw = X * sw[:, None]
    yw = y * sw

    Q, R = np.linalg.qr(Xw, mode="reduced")
    beta = np.linalg.solve(R, Q.T @ yw)
    Rinv = np.linalg.inv(R)
    XtXinv = Rinv @ Rinv.T
    fitted = X @ beta
    raw_res = y - fitted
    sse = float(np.sum(w * raw_res**2))
    df_err = n - p
    mse = sse / df_err
    rmse = math.sqrt(mse)

    ybar = float(np.sum(w * y) / np.sum(w))
    sst = float(np.sum(w * (y - ybar) ** 2)) if has_intercept else float(np.sum(w * y**2))
    ssr = max(0.0, sst - sse)
    df_tot = n - 1 if has_intercept else n
    df_mod = p - 1 if has_intercept else p
    r2 = 1.0 - sse / sst
    adj_r2 = 1.0 - (1.0 - r2) * df_tot / df_err
    f_stat = (ssr / df_mod) / mse if df_mod > 0 else float("nan")
    f_pval = float(stats.f.sf(f_stat, df_mod, df_err)) if df_mod > 0 else float("nan")

    covb = mse * XtXinv
    se = np.sqrt(np.diag(covb))
    t_stat = beta / se
    p_vals = 2.0 * stats.t.sf(np.abs(t_stat), df_err)

    h = np.sum(Q**2, axis=1)
    ew = sw * raw_res
    pearson = ew / rmse
    std_res = ew / (rmse * np.sqrt(1.0 - h))
    cooks = (std_res**2 / p) * (h / (1.0 - h))
    sse_i = np.maximum(0.0, sse - ew**2 / (1.0 - h))
    s_i = np.sqrt(sse_i / (df_err - 1))
    stud_res = ew / (s_i * np.sqrt(1.0 - h))
    dffits = stud_res * np.sqrt(h / (1.0 - h))

    t95 = float(stats.t.ppf(0.975, df_err))
    t99 = float(stats.t.ppf(0.995, df_err))
    ci95 = [[float(b - t95 * s), float(b + t95 * s)] for b, s in zip(beta, se)]
    ci99 = [[float(b - t99 * s), float(b + t99 * s)] for b, s in zip(beta, se)]

    sigma2_mle = sse / n
    logL = float(-0.5 * n * (math.log(2.0 * math.pi * sigma2_mle) + 1.0) + 0.5 * np.sum(np.log(w)))
    aic = float(-2.0 * logL + 2.0 * (p + 1))
    bic = float(-2.0 * logL + math.log(n) * (p + 1))

    # Type III SS for each non-intercept term
    start_j = 1 if has_intercept else 0
    anova_terms = []
    for j in range(start_j, p):
        ss_j = float(beta[j] ** 2 / XtXinv[j, j])
        f_j = ss_j / mse
        p_j = float(stats.f.sf(f_j, 1, df_err))
        anova_terms.append({"ss": ss_j, "fStat": float(f_j), "pValue": p_j})

    return {
        "estimates": to_list(beta),
        "se": to_list(se),
        "tStat": to_list(t_stat),
        "pValues": to_list(p_vals),
        "covb": to_list(covb),
        "r2": float(r2),
        "adjR2": float(adj_r2),
        "rmse": float(rmse),
        "mse": float(mse),
        "sse": sse,
        "ssr": ssr,
        "sst": sst,
        "fStat": float(f_stat),
        "fPValue": f_pval,
        "logLikelihood": logL,
        "aic": aic,
        "bic": bic,
        "fitted": to_list(fitted),
        "rawResiduals": to_list(raw_res),
        "pearson": to_list(pearson),
        "standardized": to_list(std_res),
        "studentized": to_list(stud_res),
        "leverage": to_list(h),
        "cooksDistance": to_list(cooks),
        "dffits": to_list(dffits),
        "ci95": ci95,
        "ci99": ci99,
        "anovaTerms": anova_terms,
        "dfError": int(df_err),
    }


def fit_cox_ref(X, times, censoring, ties="breslow"):
    X = np.asarray(X, dtype=np.float64)
    times = np.asarray(times, dtype=np.float64)
    cens = np.asarray(censoring, dtype=int)
    events = 1 - cens
    n, p = X.shape
    Xc = X - X.mean(axis=0)
    uniq_t = np.sort(np.unique(times))[::-1]

    def neg_ll_grad_hess(beta):
        eta = Xc @ beta
        shift = np.max(eta)
        w = np.exp(eta - shift)
        ll = 0.0
        grad = np.zeros(p)
        info = np.zeros((p, p))
        S0 = 0.0
        S1 = np.zeros(p)
        S2 = np.zeros((p, p))
        for t in uniq_t:
            at_t = np.where(times == t)[0]
            ev_t = at_t[events[at_t] == 1]
            for i in at_t:
                S0 += w[i]
                S1 += w[i] * Xc[i]
                S2 += w[i] * np.outer(Xc[i], Xc[i])
            d = len(ev_t)
            if d == 0:
                continue
            ll += np.sum(eta[ev_t])
            grad += np.sum(Xc[ev_t], axis=0)
            if ties == "breslow" or d == 1:
                ll -= d * (shift + math.log(S0))
                m1 = S1 / S0
                grad -= d * m1
                info += d * (S2 / S0 - np.outer(m1, m1))
            else:
                D0 = np.sum(w[ev_t])
                D1 = np.sum(w[ev_t, None] * Xc[ev_t], axis=0)
                D2 = sum(w[i] * np.outer(Xc[i], Xc[i]) for i in ev_t)
                for l in range(d):
                    frac = l / d
                    A0 = S0 - frac * D0
                    A1 = S1 - frac * D1
                    A2 = S2 - frac * D2
                    ll -= shift + math.log(A0)
                    m1 = A1 / A0
                    grad -= m1
                    info += A2 / A0 - np.outer(m1, m1)
        return -ll, -grad, info

    null_nll, _, _ = neg_ll_grad_hess(np.zeros(p))
    res = optimize.minimize(
        lambda b: neg_ll_grad_hess(b)[:2],
        np.zeros(p),
        jac=True,
        hess=lambda b: neg_ll_grad_hess(b)[2],
        method="Newton-CG",
        options={"xtol": 1e-13, "maxiter": 200},
    )
    beta = res.x
    nll, _, info = neg_ll_grad_hess(beta)
    logL = float(-nll)
    covb = np.linalg.inv(info)
    se = np.sqrt(np.diag(covb))
    z = beta / se
    pvals = 2.0 * stats.norm.sf(np.abs(z))
    lr = float(2.0 * (logL - (-null_nll)))
    wald = float(beta @ info @ beta)

    # Breslow baseline cumulative hazard at uncentered x = 0
    ew = np.exp(X @ beta)
    uniq_asc = np.sort(np.unique(times))
    base_t, base_H, base_S = [], [], []
    cumH = 0.0
    for t in uniq_asc:
        d = int(np.sum((times == t) & (events == 1)))
        if d > 0:
            risk = float(np.sum(ew[times >= t]))
            cumH += d / risk
            base_t.append(float(t))
            base_H.append(float(cumH))
            base_S.append(float(math.exp(-cumH)))

    # Concordance
    lp = X @ beta
    comp = conc = tied_c = 0
    for i in range(n):
        if events[i] == 0:
            continue
        for j in range(n):
            if times[j] <= times[i]:
                continue
            comp += 1
            if lp[i] > lp[j] + 1e-12:
                conc += 1
            elif abs(lp[i] - lp[j]) <= 1e-12:
                tied_c += 1
    c_index = (conc + 0.5 * tied_c) / comp

    return {
        "beta": to_list(beta),
        "se": to_list(se),
        "z": to_list(z),
        "p": to_list(pvals),
        "covb": to_list(covb),
        "hazardRatios": to_list(np.exp(beta)),
        "logL": logL,
        "nullLogL": float(-null_nll),
        "lrStat": lr,
        "lrPValue": float(stats.chi2.sf(lr, p)),
        "waldStat": wald,
        "waldPValue": float(stats.chi2.sf(wald, p)),
        "concordance": float(c_index),
        "baselineTime": base_t,
        "baselineH": base_H,
        "baselineS": base_S,
    }


def fit_aft_ref(times, stress, censoring, dist="weibull", stress_model="arrhenius"):
    times = np.asarray(times, dtype=np.float64)
    cens = np.asarray(censoring, dtype=int)
    events = 1 - cens
    logT = np.log(times)
    n = len(times)

    if stress_model == "arrhenius":
        s = np.asarray(stress, dtype=np.float64)
        X = np.column_stack([np.ones(n), 1.0 / s])
        offsets = np.zeros(n)
    elif stress_model == "inverse-power":
        s = np.asarray(stress, dtype=np.float64)
        X = np.column_stack([np.ones(n), -np.log(s)])
        offsets = np.zeros(n)
    elif stress_model == "exponential":
        s = np.asarray(stress, dtype=np.float64)
        X = np.column_stack([np.ones(n), s])
        offsets = np.zeros(n)
    elif stress_model == "eyring":
        s = np.asarray(stress, dtype=np.float64)
        X = np.column_stack([np.ones(n), 1.0 / s])
        offsets = -np.log(s)
    else:
        S = np.asarray(stress, dtype=np.float64)
        if S.ndim == 1:
            S = S[:, None]
        X = np.column_stack([np.ones(n), S])
        offsets = np.zeros(n)

    p = X.shape[1]
    has_scale = dist != "exponential"
    y_adj = logT - offsets

    # Standardize for scipy optimizer stability
    xm = np.zeros(p)
    xs = np.ones(p)
    for j in range(1, p):
        xm[j] = X[:, j].mean()
        xs[j] = X[:, j].std()
    Xs = X.copy()
    for j in range(1, p):
        Xs[:, j] = (X[:, j] - xm[j]) / xs[j]

    def nll(th):
        b = th[:p]
        log_sig = th[p] if has_scale else 0.0
        sig = math.exp(log_sig)
        z = (y_adj - Xs @ b) / sig
        if dist in ("weibull", "exponential"):
            ez = np.exp(np.clip(z, -500, 500))
            ll = np.sum(events * (z - ez - log_sig - logT) + (1 - events) * (-ez))
        elif dist == "lognormal":
            log_sf = stats.norm.logsf(z)
            ll = np.sum(
                events * (-0.5 * math.log(2 * math.pi) - 0.5 * z**2 - log_sig - logT)
                + (1 - events) * log_sf
            )
        else:
            log1p_ez = np.logaddexp(0.0, z)
            ll = np.sum(
                events * (z - 2.0 * log1p_ez - log_sig - logT) + (1 - events) * (-log1p_ez)
            )
        return float(-ll)

    b0, *_ = np.linalg.lstsq(Xs[events == 1], y_adj[events == 1], rcond=None)
    s0 = max(0.2, float(np.std(y_adj[events == 1] - Xs[events == 1] @ b0)))
    th0 = np.concatenate([b0, [math.log(s0)]]) if has_scale else b0
    res = optimize.minimize(nll, th0, method="BFGS", options={"gtol": 1e-12, "maxiter": 500})
    th = res.x

    beta = np.zeros(p)
    shift = 0.0
    for j in range(1, p):
        beta[j] = th[j] / xs[j]
        shift += beta[j] * xm[j]
    beta[0] = th[0] - shift
    scale = math.exp(th[p]) if has_scale else 1.0
    logL = float(-res.fun)
    dim = p + (1 if has_scale else 0)
    aic = float(-2.0 * logL + 2.0 * dim)
    bic = float(-2.0 * logL + math.log(n) * dim)

    def log_loc(sv):
        if stress_model == "arrhenius":
            return float(beta[0] + beta[1] / sv)
        if stress_model == "inverse-power":
            return float(beta[0] - beta[1] * math.log(sv))
        if stress_model == "exponential":
            return float(beta[0] + beta[1] * sv)
        if stress_model == "eyring":
            return float(beta[0] + beta[1] / sv - math.log(sv))
        sv_arr = np.atleast_1d(np.asarray(sv, dtype=np.float64))
        return float(beta[0] + np.dot(beta[1:], sv_arr))

    def mttf(sv):
        mu = log_loc(sv)
        if dist == "exponential":
            return math.exp(mu)
        if dist == "weibull":
            return math.exp(mu) * float(special.gamma(1.0 + scale))
        if dist == "lognormal":
            return math.exp(mu + 0.5 * scale * scale)
        return math.exp(mu) * (math.pi * scale) / math.sin(math.pi * scale) if scale < 1 else float("inf")

    return {
        "beta": to_list(beta),
        "scale": float(scale),
        "logLikelihood": logL,
        "aic": aic,
        "bic": bic,
        "log_loc": log_loc,
        "mttf": mttf,
    }


def main():
    fixtures = {
        "meta": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "issue": 1693,
            "batch": "STAT-11",
        },
        "linearModel": {},
        "linhyptest": {},
        "doe": {},
        "qualityControl": {},
        "survival": {},
    }

    # =========================================================================
    # 1. Group M: fitlm / LinearModel & linhyptest
    # =========================================================================
    x1 = np.array([1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0, 12.0])
    x2 = np.array([2.0, 1.0, 4.0, 3.0, 6.0, 5.0, 8.0, 7.0, 10.0, 9.0, 12.0, 11.0])
    y = np.array([6.2, 8.1, 14.9, 17.5, 29.8, 34.4, 53.1, 60.2, 85.4, 96.1, 127.8, 140.5])

    # Model A: Wilkinson formula 'y ~ x1 + x2 + x1:x2 + x1^2' (with intercept)
    X_a = np.column_stack([np.ones_like(x1), x1, x2, x1 * x2, x1**2])
    ols_a = fit_ols_ref(X_a, y, has_intercept=True)
    # Predictions & intervals at new points
    x1_new = np.array([2.5, 6.5, 10.5])
    x2_new = np.array([3.0, 5.5, 9.5])
    X_new_a = np.column_stack([np.ones_like(x1_new), x1_new, x2_new, x1_new * x2_new, x1_new**2])
    pred_a = X_new_a @ np.array(ols_a["estimates"])
    covb_a = np.array(ols_a["covb"])
    t95_a = float(stats.t.ppf(0.975, ols_a["dfError"]))
    se_curve = np.sqrt(np.einsum("ij,jk,ik->i", X_new_a, covb_a, X_new_a))
    se_obs = np.sqrt(se_curve**2 + ols_a["mse"])
    ols_a["predictNew"] = {
        "x1": to_list(x1_new),
        "x2": to_list(x2_new),
        "fitted": to_list(pred_a),
        "seCurve": to_list(se_curve),
        "ciCurve": [[float(f - t95_a * s), float(f + t95_a * s)] for f, s in zip(pred_a, se_curve)],
        "seObs": to_list(se_obs),
        "ciObs": [[float(f - t95_a * s), float(f + t95_a * s)] for f, s in zip(pred_a, se_obs)],
    }
    fixtures["linearModel"]["formulaFull"] = {
        "x1": to_list(x1),
        "x2": to_list(x2),
        "y": to_list(y),
        **ols_a,
    }

    # Model B: No-intercept Wilkinson formula 'y ~ x1 + x2 + x1:x2 + x1*x2 + x1^2 - 1'
    X_b = np.column_stack([x1, x2, x1 * x2, x1**2])
    fixtures["linearModel"]["formulaNoIntercept"] = fit_ols_ref(X_b, y, has_intercept=False)

    # Model C: Weighted least squares (linear with intercept)
    w_c = np.array([1.0, 1.5, 2.0, 1.0, 0.5, 2.5, 1.2, 0.8, 1.8, 2.2, 1.1, 0.9])
    X_c = np.column_stack([np.ones_like(x1), x1, x2])
    fixtures["linearModel"]["weightedLinear"] = {
        "weights": to_list(w_c),
        **fit_ols_ref(X_c, y, w=w_c, has_intercept=True),
    }

    # linhyptest reference: test H * beta = c on Model A
    b_a = np.array(ols_a["estimates"])
    H1 = np.array([[0, 1, 0, 0, 0], [0, 0, 1, 0, 0]], dtype=np.float64)
    c1 = np.array([1.0, 0.5], dtype=np.float64)
    diff1 = H1 @ b_a - c1
    V1 = H1 @ covb_a @ H1.T
    Q1 = float(diff1 @ np.linalg.solve(V1, diff1))
    F1 = Q1 / 2.0
    fixtures["linhyptest"]["fTest"] = {
        "H": to_list(H1),
        "c": to_list(c1),
        "dfe": ols_a["dfError"],
        "chi2": Q1,
        "F": F1,
        "rank": 2,
        "pValue": float(stats.f.sf(F1, 2, ols_a["dfError"])),
    }
    fixtures["linhyptest"]["chi2Test"] = {
        "H": to_list(H1),
        "c": to_list(c1),
        "chi2": Q1,
        "F": F1,
        "rank": 2,
        "pValue": float(stats.chi2.sf(Q1, 2)),
    }

    # =========================================================================
    # 2. Group D: DOE effects, distributions, Box-Behnken / CCD / mixture
    # =========================================================================
    # Classic Box, Hunter & Hunter 2^3 factorial data (ff2n(3, coded=True) order)
    # Factors A, B, C in standard binary order (-1/+1):
    # (-,-,-), (-,-,+), (-,+,-), (-,+,+), (+,-,-), (+,-,+), (+,+,-), (+,+,+)
    X_bhh = np.array(
        [
            [-1, -1, -1],
            [-1, -1, 1],
            [-1, 1, -1],
            [-1, 1, 1],
            [1, -1, -1],
            [1, -1, 1],
            [1, 1, -1],
            [1, 1, 1],
        ],
        dtype=np.float64,
    )
    y_bhh = np.array([60.0, 52.0, 54.0, 45.0, 72.0, 83.0, 68.0, 80.0])
    subsets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]]
    effs = []
    ss_list = []
    for sub in subsets:
        col = np.prod(X_bhh[:, sub], axis=1)
        e = float(np.mean(y_bhh[col > 0]) - np.mean(y_bhh[col < 0]))
        effs.append(e)
        ss_list.append(float((len(y_bhh) / 4.0) * e * e))
    tot_ss = sum(ss_list)
    pct = [100.0 * s / tot_ss for s in ss_list]
    abs_e = np.abs(effs)
    s0 = 1.5 * float(np.median(abs_e))
    trimmed = abs_e[abs_e < 2.5 * s0]
    pse = 1.5 * float(np.median(trimmed)) if len(trimmed) > 0 else s0
    df_lenth = len(effs) / 3.0
    me = pse * float(stats.t.ppf(0.975, df_lenth))
    gamma_sme = 1.0 - (0.95 ** (1.0 / len(effs)))
    sme = pse * float(stats.t.ppf(1.0 - gamma_sme / 2.0, df_lenth))
    hn_q = [float(stats.norm.ppf(0.5 + 0.5 * (i + 0.5) / len(effs))) for i in range(len(effs))]

    fixtures["doe"]["effectsBHH"] = {
        "design": to_list(X_bhh),
        "response": to_list(y_bhh),
        "names": ["A", "B", "C", "A:B", "A:C", "B:C", "A:B:C"],
        "effects": effs,
        "halfEffects": [e / 2.0 for e in effs],
        "sumOfSquares": ss_list,
        "percentContribution": pct,
        "grandMean": float(np.mean(y_bhh)),
        "pse": pse,
        "me": me,
        "sme": sme,
        "halfNormalQuantiles": hn_q,
    }

    # Distribution specifiers (Normal, LogNormal, Uniform, Weibull) vs SciPy
    fixtures["doe"]["distSpecifiers"] = {
        "Normal": {
            "params": [10.0, 2.5],
            "pdfAt12": float(stats.norm.pdf(12.0, loc=10.0, scale=2.5)),
            "cdfAt12": float(stats.norm.cdf(12.0, loc=10.0, scale=2.5)),
            "quantileAt09": float(stats.norm.ppf(0.9, loc=10.0, scale=2.5)),
            "mean": 10.0,
            "variance": 6.25,
        },
        "LogNormal": {
            "params": [1.2, 0.4],
            "pdfAt4": float(stats.lognorm.pdf(4.0, s=0.4, scale=math.exp(1.2))),
            "cdfAt4": float(stats.lognorm.cdf(4.0, s=0.4, scale=math.exp(1.2))),
            "quantileAt075": float(stats.lognorm.ppf(0.75, s=0.4, scale=math.exp(1.2))),
            "mean": float(stats.lognorm.mean(s=0.4, scale=math.exp(1.2))),
            "variance": float(stats.lognorm.var(s=0.4, scale=math.exp(1.2))),
        },
        "Uniform": {
            "params": [-3.0, 7.0],
            "pdfAt2": float(stats.uniform.pdf(2.0, loc=-3.0, scale=10.0)),
            "cdfAt2": float(stats.uniform.cdf(2.0, loc=-3.0, scale=10.0)),
            "quantileAt03": float(stats.uniform.ppf(0.3, loc=-3.0, scale=10.0)),
            "mean": 2.0,
            "variance": 100.0 / 12.0,
        },
        "Weibull": {
            "params": [2.5, 100.0],
            "pdfAt80": float(stats.weibull_min.pdf(80.0, c=2.5, scale=100.0)),
            "cdfAt80": float(stats.weibull_min.cdf(80.0, c=2.5, scale=100.0)),
            "quantileAt05": float(stats.weibull_min.ppf(0.5, c=2.5, scale=100.0)),
            "mean": float(stats.weibull_min.mean(c=2.5, scale=100.0)),
            "variance": float(stats.weibull_min.var(c=2.5, scale=100.0)),
        },
    }

    # =========================================================================
    # 3. Group Q: capability, gagerr, Taguchi S/N
    # =========================================================================
    cap_data = np.array(
        [10.12, 9.95, 10.08, 10.22, 9.89, 10.04, 10.15, 9.98, 10.02, 10.11, 9.94, 10.06]
    )
    lsl, usl, target = 9.5, 10.5, 10.0
    mu_c = float(np.mean(cap_data))
    sig_c = float(np.std(cap_data, ddof=1))
    Pl = float(stats.norm.cdf((lsl - mu_c) / sig_c))
    Pu = float(stats.norm.sf((usl - mu_c) / sig_c))
    Cp = (usl - lsl) / (6.0 * sig_c)
    Cpl = (mu_c - lsl) / (3.0 * sig_c)
    Cpu = (usl - mu_c) / (3.0 * sig_c)
    Cpk = min(Cpl, Cpu)
    Cpm = (usl - lsl) / (6.0 * math.sqrt(sig_c**2 + (mu_c - target) ** 2))
    fixtures["qualityControl"]["capability1D"] = {
        "data": to_list(cap_data),
        "specs": [lsl, usl],
        "target": target,
        "mu": mu_c,
        "sigma": sig_c,
        "Pl": Pl,
        "Pu": Pu,
        "P": Pl + Pu,
        "Cp": Cp,
        "Cpl": Cpl,
        "Cpu": Cpu,
        "Cpk": Cpk,
        "Cpm": Cpm,
    }

    # 2-D subgroup capability
    subgroups = cap_data.reshape(4, 3)
    ss_w = float(np.sum((subgroups - subgroups.mean(axis=1, keepdims=True)) ** 2))
    df_w = 4 * (3 - 1)
    s_pool = math.sqrt(ss_w / df_w)
    c4_w = math.sqrt(2.0 / df_w) * math.exp(special.gammaln((df_w + 1) / 2.0) - special.gammaln(df_w / 2.0))
    sig_w = s_pool / c4_w
    fixtures["qualityControl"]["capabilitySubgroups"] = {
        "subgroups": to_list(subgroups),
        "specs": [lsl, usl],
        "sigmaWithin": sig_w,
        "Cp": (usl - lsl) / (6.0 * sig_w),
        "Cpk": min((mu_c - lsl) / (3.0 * sig_w), (usl - mu_c) / (3.0 * sig_w)),
        "Pp": Cp,
        "Ppk": Cpk,
    }

    # Balanced Gage R&R dataset (5 parts x 3 operators x 2 replicates)
    gage_cube = np.array(
        [
            [[2.1, 2.0], [2.2, 2.1], [2.0, 2.2]],
            [[3.5, 3.6], [3.7, 3.5], [3.4, 3.6]],
            [[1.2, 1.3], [1.4, 1.3], [1.1, 1.3]],
            [[4.8, 4.9], [5.0, 4.8], [4.7, 4.9]],
            [[2.9, 3.0], [3.1, 3.0], [2.8, 3.0]],
        ],
        dtype=np.float64,
    )
    a_g, b_g, n_g = gage_cube.shape
    gm = gage_cube.mean()
    pm = gage_cube.mean(axis=(1, 2))
    om = gage_cube.mean(axis=(0, 2))
    cm = gage_cube.mean(axis=2)
    ss_part = float(b_g * n_g * np.sum((pm - gm) ** 2))
    ss_op = float(a_g * n_g * np.sum((om - gm) ** 2))
    ss_int = float(n_g * np.sum((cm - pm[:, None] - om[None, :] + gm) ** 2))
    ss_rep = float(np.sum((gage_cube - cm[:, :, None]) ** 2))
    df_p, df_o, df_i, df_r = a_g - 1, b_g - 1, (a_g - 1) * (b_g - 1), a_g * b_g * (n_g - 1)
    ms_p, ms_o, ms_i, ms_r = ss_part / df_p, ss_op / df_o, ss_int / df_i, ss_rep / df_r
    var_rep = ms_r
    var_int = max(0.0, (ms_i - ms_r) / n_g)
    var_op = max(0.0, (ms_o - ms_i) / (a_g * n_g))
    var_repro = var_op + var_int
    var_grr = var_rep + var_repro
    var_part = max(0.0, (ms_p - ms_i) / (b_g * n_g))
    var_tot = var_grr + var_part
    ndc_int = max(1, int(math.floor(math.sqrt(2.0) * math.sqrt(var_part) / math.sqrt(var_grr))))

    # Linear model (pooled)
    ss_err_lin = ss_rep + ss_int
    df_err_lin = df_r + df_i
    ms_err_lin = ss_err_lin / df_err_lin
    var_op_lin = max(0.0, (ms_o - ms_err_lin) / (a_g * n_g))
    var_part_lin = max(0.0, (ms_p - ms_err_lin) / (b_g * n_g))
    var_grr_lin = ms_err_lin + var_op_lin
    var_tot_lin = var_grr_lin + var_part_lin

    fixtures["qualityControl"]["gagerr"] = {
        "cube": to_list(gage_cube),
        "tolerance": 6.0,
        "interaction": {
            "ssPart": ss_part,
            "ssOperator": ss_op,
            "ssInteraction": ss_int,
            "ssRepeatability": ss_rep,
            "fPart": ms_p / ms_i,
            "pPart": float(stats.f.sf(ms_p / ms_i, df_p, df_i)),
            "fOperator": ms_o / ms_i,
            "pOperator": float(stats.f.sf(ms_o / ms_i, df_o, df_i)),
            "fInteraction": ms_i / ms_r,
            "pInteraction": float(stats.f.sf(ms_i / ms_r, df_i, df_r)),
            "varRepeatability": var_rep,
            "varOperator": var_op,
            "varInteraction": var_int,
            "varReproducibility": var_repro,
            "varGageRR": var_grr,
            "varPartToPart": var_part,
            "varTotal": var_tot,
            "pctStudyVarGageRR": 100.0 * math.sqrt(var_grr / var_tot),
            "pctToleranceGageRR": 100.0 * 6.0 * math.sqrt(var_grr) / 6.0,
            "ndc": ndc_int,
        },
        "linear": {
            "varRepeatability": ms_err_lin,
            "varOperator": var_op_lin,
            "varGageRR": var_grr_lin,
            "varPartToPart": var_part_lin,
            "varTotal": var_tot_lin,
        },
    }

    # Taguchi S/N reference on L9 (9 runs x 3 replicates)
    tag_resp = np.array(
        [
            [10.2, 9.8, 10.1],
            [12.5, 12.1, 12.8],
            [15.0, 14.7, 15.2],
            [11.0, 11.4, 10.9],
            [14.2, 13.8, 14.5],
            [16.1, 15.9, 16.4],
            [13.1, 12.9, 13.3],
            [15.8, 15.5, 16.0],
            [18.2, 17.9, 18.5],
        ],
        dtype=np.float64,
    )
    sn_large = [-10.0 * math.log10(float(np.mean(1.0 / r**2))) for r in tag_resp]
    sn_small = [-10.0 * math.log10(float(np.mean(r**2))) for r in tag_resp]
    sn_nom = [10.0 * math.log10(float(np.mean(r) ** 2 / np.var(r, ddof=1))) for r in tag_resp]
    fixtures["qualityControl"]["taguchiSN"] = {
        "responses": to_list(tag_resp),
        "largerIsBetter": sn_large,
        "smallerIsBetter": sn_small,
        "nominalIsBest": sn_nom,
    }

    # =========================================================================
    # 4. Group S: Kaplan-Meier survival, Cox PH, and Accelerated Life Models
    # =========================================================================
    km_times = np.array([2.0, 3.0, 3.0, 5.0, 6.0, 7.0, 7.0, 9.0, 10.0, 12.0, 15.0, 18.0])
    km_cens = np.array([0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0], dtype=int)
    unc = km_times[km_cens == 0]
    rc = km_times[km_cens == 1]
    ecdf_res = stats.ecdf(stats.CensoredData(uncensored=unc, right=rc))
    sf_q = ecdf_res.sf.quantiles
    sf_p = ecdf_res.sf.probabilities

    # Independent Greenwood SE & log-log / plain / log 95% CIs at unique event times
    z95 = float(stats.norm.ppf(0.975))
    ev_times = np.sort(np.unique(unc))
    km_s, km_h, km_se, km_lo_ll, km_hi_ll, km_lo_pl, km_hi_pl = [], [], [], [], [], [], []
    s_cur, h_cur, g_sum = 1.0, 0.0, 0.0
    for t in ev_times:
        n_risk = float(np.sum(km_times >= t))
        d_ev = float(np.sum((km_times == t) & (km_cens == 0)))
        s_cur *= 1.0 - d_ev / n_risk
        h_cur += d_ev / n_risk
        if n_risk > d_ev:
            g_sum += d_ev / (n_risk * (n_risk - d_ev))
        se_v = s_cur * math.sqrt(g_sum) if s_cur > 0 else 0.0
        km_s.append(s_cur)
        km_h.append(h_cur)
        km_se.append(se_v)
        if 0.0 < s_cur < 1.0:
            s_ll = math.sqrt(g_sum) / abs(math.log(s_cur))
            km_lo_ll.append(s_cur ** math.exp(z95 * s_ll))
            km_hi_ll.append(s_cur ** math.exp(-z95 * s_ll))
            km_lo_pl.append(max(0.0, s_cur - z95 * se_v))
            km_hi_pl.append(min(1.0, s_cur + z95 * se_v))
        else:
            km_lo_ll.append(s_cur)
            km_hi_ll.append(s_cur)
            km_lo_pl.append(s_cur)
            km_hi_pl.append(s_cur)

    # Confirm SciPy ecdf.sf matches exact product-limit probabilities
    for t, sv in zip(ev_times, km_s):
        idx = np.searchsorted(sf_q, t, side="right") - 1
        assert abs(float(sf_p[idx]) - sv) < 1e-13

    fixtures["survival"]["kaplanMeier"] = {
        "times": to_list(km_times),
        "censoring": km_cens.tolist(),
        "eventTimes": to_list(ev_times),
        "survival": km_s,
        "cumHazard": km_h,
        "se": km_se,
        "lowerLogLog": km_lo_ll,
        "upperLogLog": km_hi_ll,
        "lowerPlain": km_lo_pl,
        "upperPlain": km_hi_pl,
        "scipyEvalAt": {
            "t4": float(ecdf_res.sf.evaluate(4.0)),
            "t7": float(ecdf_res.sf.evaluate(7.0)),
            "t11": float(ecdf_res.sf.evaluate(11.0)),
        },
    }

    # Cox PH reference (with ties & censoring, both Breslow and Efron)
    cox_X = np.array(
        [
            [1.0, 52.0],
            [1.0, 61.0],
            [0.0, 48.0],
            [1.0, 70.0],
            [0.0, 55.0],
            [0.0, 43.0],
            [1.0, 65.0],
            [0.0, 50.0],
            [1.0, 58.0],
            [0.0, 62.0],
            [1.0, 74.0],
            [0.0, 45.0],
            [1.0, 67.0],
            [0.0, 51.0],
            [1.0, 59.0],
            [0.0, 40.0],
        ],
        dtype=np.float64,
    )
    cox_t = np.array([4.0, 9.0, 6.0, 2.0, 12.0, 15.0, 4.0, 11.0, 13.0, 8.0, 2.0, 5.0, 7.0, 10.0, 11.0, 18.0])
    cox_c = np.array([0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1], dtype=int)
    cox_breslow = fit_cox_ref(cox_X, cox_t, cox_c, ties="breslow")
    cox_efron = fit_cox_ref(cox_X, cox_t, cox_c, ties="efron")
    # Contrast HR for x1=[1, 60] vs x2=[0, 50]
    delta = np.array([1.0, 10.0])
    b_br = np.array(cox_breslow["beta"])
    cov_br = np.array(cox_breslow["covb"])
    log_hr = float(delta @ b_br)
    se_hr = float(math.sqrt(delta @ cov_br @ delta))
    cox_breslow["contrastHR"] = {
        "x1": [1.0, 60.0],
        "x2": [0.0, 50.0],
        "ratio": math.exp(log_hr),
        "logRatio": log_hr,
        "seLogRatio": se_hr,
        "ci": [math.exp(log_hr - z95 * se_hr), math.exp(log_hr + z95 * se_hr)],
    }
    fixtures["survival"]["cox"] = {
        "X": to_list(cox_X),
        "times": to_list(cox_t),
        "censoring": cox_c.tolist(),
        "breslow": cox_breslow,
        "efron": cox_efron,
    }

    # Accelerated Life Testing (ALT) references
    # 1. Weibull + Arrhenius (temperature in Kelvin: 350K, 380K, 410K; use temp = 300K)
    alt_t = np.array([1420, 1850, 2100, 2400, 2400, 480, 620, 710, 850, 900, 150, 195, 230, 275, 310], dtype=float)
    alt_temp = np.array([350, 350, 350, 350, 350, 380, 380, 380, 380, 380, 410, 410, 410, 410, 410], dtype=float)
    alt_cens = np.array([0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], dtype=int)
    wb_arr = fit_aft_ref(alt_t, alt_temp, alt_cens, dist="weibull", stress_model="arrhenius")
    mu_300 = wb_arr["log_loc"](300.0)
    mu_410 = wb_arr["log_loc"](410.0)
    sig_wb = wb_arr["scale"]
    t_eval = 5000.0
    z_eval = (math.log(t_eval) - mu_300) / sig_wb
    sf_eval = math.exp(-math.exp(z_eval))
    pdf_eval = math.exp(z_eval) * sf_eval / (sig_wb * t_eval)
    fixtures["survival"]["altWeibullArrhenius"] = {
        "times": to_list(alt_t),
        "stress": to_list(alt_temp),
        "censoring": alt_cens.tolist(),
        "beta": wb_arr["beta"],
        "scale": wb_arr["scale"],
        "logLikelihood": wb_arr["logLikelihood"],
        "aic": wb_arr["aic"],
        "bic": wb_arr["bic"],
        "accelFactor300vs410": math.exp(mu_300 - mu_410),
        "mttfAt300": wb_arr["mttf"](300.0),
        "mttfAt410": wb_arr["mttf"](410.0),
        "distFcnAt300_t5000": {
            "sf": sf_eval,
            "cdf": 1.0 - sf_eval,
            "pdf": pdf_eval,
            "hazard": pdf_eval / sf_eval,
            "cumhazard": math.exp(z_eval),
            "icdf05": math.exp(mu_300 + sig_wb * math.log(-math.log(0.5))),
        },
    }

    # 2. Log-normal + Inverse-Power Law (voltage stress: 20V, 30V, 45V; use = 12V)
    ipl_t = np.array([5200, 6100, 7400, 8000, 8000, 1450, 1820, 2100, 2450, 2600, 380, 460, 540, 610, 700], dtype=float)
    ipl_v = np.array([20, 20, 20, 20, 20, 30, 30, 30, 30, 30, 45, 45, 45, 45, 45], dtype=float)
    ipl_c = np.array([0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], dtype=int)
    ln_ipl = fit_aft_ref(ipl_t, ipl_v, ipl_c, dist="lognormal", stress_model="inverse-power")
    fixtures["survival"]["altLogNormalIPL"] = {
        "times": to_list(ipl_t),
        "stress": to_list(ipl_v),
        "censoring": ipl_c.tolist(),
        "beta": ln_ipl["beta"],
        "scale": ln_ipl["scale"],
        "logLikelihood": ln_ipl["logLikelihood"],
        "accelFactor12vs45": math.exp(ln_ipl["log_loc"](12.0) - ln_ipl["log_loc"](45.0)),
        "mttfAt12": ln_ipl["mttf"](12.0),
        "cdfAt30_t2000": float(stats.norm.cdf((math.log(2000.0) - ln_ipl["log_loc"](30.0)) / ln_ipl["scale"])),
    }

    # 3. Log-logistic + Exponential stress
    ll_exp = fit_aft_ref(ipl_t, ipl_v, ipl_c, dist="loglogistic", stress_model="exponential")
    fixtures["survival"]["altLogLogisticExp"] = {
        "beta": ll_exp["beta"],
        "scale": ll_exp["scale"],
        "logLikelihood": ll_exp["logLikelihood"],
        "mttfAt20": ll_exp["mttf"](20.0),
    }

    # 4. Exponential life + Arrhenius
    exp_arr = fit_aft_ref(alt_t, alt_temp, alt_cens, dist="exponential", stress_model="arrhenius")
    fixtures["survival"]["altExponentialArrhenius"] = {
        "beta": exp_arr["beta"],
        "scale": exp_arr["scale"],
        "logLikelihood": exp_arr["logLikelihood"],
        "mttfAt350": exp_arr["mttf"](350.0),
    }

    out_path = pathlib.Path(__file__).with_name("doe-industrial-1693-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
