#!/usr/bin/env python3
"""Generate exact SciPy 1.18.1 / NumPy / SymPy / mpmath reference fixtures for MathTS issue #1686 (STAT-5).

Run from repository root:
    python3 statistics/tests/parity-1686-ref.py

Writes statistics/tests/parity-1686-ref.json (checked into git; no live Python at test time).
"""

import json
import math
import pathlib
import warnings

import mpmath
import numpy as np
import scipy
from scipy import linalg, stats
from scipy.stats import contingency
import sympy

warnings.filterwarnings("ignore")


def fval(x):
    v = float(x)
    if math.isnan(v):
        return None
    if math.isinf(v):
        return "inf" if v > 0 else "-inf"
    return v


def flist(arr):
    return [fval(x) for x in np.asarray(arr, dtype=np.float64).ravel()]


def fmat(arr):
    a = np.asarray(arr, dtype=np.float64)
    return [[fval(x) for x in row] for row in a]


def build_partial_and_contingency():
    out = {}

    # 1. mannwhitneyu (Row 1)
    a1 = [1.0, 2.0, 3.0, 4.0, 5.5]
    b1 = [2.5, 3.5, 6.0, 7.0, 8.0, 9.0]
    a_ties = [1.0, 2.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0]
    b_ties = [2.0, 3.0, 3.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0]
    mw = {"a1": a1, "b1": b1, "a_ties": a_ties, "b_ties": b_ties, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        for method in ["auto", "exact", "asymptotic"]:
            r = stats.mannwhitneyu(a1, b1, alternative=alt, method=method)
            mw["cases"][f"small_{alt}_{method}"] = {
                "statistic": fval(r.statistic),
                "pValue": fval(r.pvalue),
            }
        rt = stats.mannwhitneyu(a_ties, b_ties, alternative=alt, method="asymptotic")
        mw["cases"][f"ties_{alt}_asymptotic"] = {
            "statistic": fval(rt.statistic),
            "pValue": fval(rt.pvalue),
        }
    out["mannwhitneyu"] = mw

    # 2. ttest_ind & 77. ttest_ind_from_stats (Rows 2, 77)
    x_t = [12.1, 13.4, 11.8, 14.2, 12.9, 13.7, 15.1, 12.5, 14.8, 13.2]
    y_t = [10.4, 11.2, 9.8, 12.6, 10.9, 11.5, 10.1, 12.0, 11.8, 10.7]
    tt = {"x": x_t, "y": y_t, "cases": {}, "from_stats": {}}
    for eq in [False, True]:
        for alt in ["two-sided", "less", "greater"]:
            r = stats.ttest_ind(x_t, y_t, equal_var=eq, alternative=alt)
            tt["cases"][f"eq_{eq}_{alt}"] = {
                "tStatistic": fval(r.statistic),
                "pValue": fval(r.pvalue),
                "df": fval(r.df),
            }
    for alt in ["two-sided", "less", "greater"]:
        r = stats.ttest_ind(x_t, y_t, equal_var=True, trim=0.2, alternative=alt)
        tt["cases"][f"trim02_{alt}"] = {
            "tStatistic": fval(r.statistic),
            "pValue": fval(r.pvalue),
            "df": fval(r.df),
        }
    for eq in [True, False]:
        for alt in ["two-sided", "less", "greater"]:
            r = stats.ttest_ind_from_stats(
                mean1=15.0, std1=2.4, nobs1=20,
                mean2=13.5, std2=3.1, nobs2=25,
                equal_var=eq, alternative=alt,
            )
            tt["from_stats"][f"eq_{eq}_{alt}"] = {
                "tStatistic": fval(r.statistic),
                "pValue": fval(r.pvalue),
            }
    out["ttest_ind"] = tt

    # 3. wilcoxon & 72. SignedRankTest (Rows 3, 72)
    w_diff = [6.0, 8.0, 14.0, 16.0, 23.0, 24.0, 28.0, 29.0, 41.0, -48.0, 49.0, 56.0, 60.0, -67.0, 75.0]
    w_zeros = [1.0, 0.0, -2.0, 3.0, 0.0, 4.0, 5.0, -1.0, 6.0, 7.0, 8.0, 9.0, 10.0, 11.0, 12.0]
    wil = {"diff": w_diff, "zeros": w_zeros, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        for method in ["exact", "approx"]:
            r = stats.wilcoxon(w_diff, alternative=alt, method=method)
            wil["cases"][f"diff_{alt}_{method}"] = {
                "statistic": fval(r.statistic),
                "pValue": fval(r.pvalue),
            }
        rc = stats.wilcoxon(w_diff, alternative=alt, method="approx", correction=True)
        wil["cases"][f"diff_{alt}_approx_corr"] = {
            "statistic": fval(rc.statistic),
            "pValue": fval(rc.pvalue),
        }
        for zm in ["wilcox", "pratt", "zsplit"]:
            rz = stats.wilcoxon(w_zeros, zero_method=zm, alternative=alt, method="approx")
            wil["cases"][f"zeros_{zm}_{alt}_approx"] = {
                "statistic": fval(rz.statistic),
                "pValue": fval(rz.pvalue),
            }
    out["wilcoxon"] = wil

    # 4. anderson (Row 4)
    ad_x = [2.1, 2.5, 2.8, 3.0, 3.2, 3.4, 3.6, 3.9, 4.1, 4.4, 4.7, 5.1, 5.5, 6.0, 6.8]
    ad_out = {"x": ad_x, "dists": {}}
    for dist in ["norm", "expon", "logistic", "gumbel_l", "gumbel_r", "weibull_min"]:
        r = stats.anderson(ad_x, dist=dist)
        ad_out["dists"][dist] = {
            "statistic": fval(r.statistic),
            "criticalValues": flist(r.critical_values),
            "significanceLevel": flist(r.significance_level),
        }
    out["anderson"] = ad_out

    # 7. binomtest + proportionCI (Row 7)
    bt = {"cases": {}, "ci": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.binomtest(7, 10, 0.5, alternative=alt)
        bt["cases"][f"k7_n10_p05_{alt}"] = {
            "statistic": fval(r.statistic),
            "pValue": fval(r.pvalue),
        }
        r2 = stats.binomtest(3, 12, 0.4, alternative=alt)
        bt["cases"][f"k3_n12_p04_{alt}"] = {
            "statistic": fval(r2.statistic),
            "pValue": fval(r2.pvalue),
        }
    r_bt = stats.binomtest(7, 20, 0.5)
    for m in ["exact", "wilson"]:
        ci = r_bt.proportion_ci(confidence_level=0.95, method=m)
        bt["ci"][m] = {"lower": fval(ci.low), "upper": fval(ci.high)}
    out["binomtest"] = bt

    # 15. fisher_exact (Row 15)
    fe = {"cases": {}}
    t22 = [[8, 2], [1, 5]]
    for alt in ["two-sided", "less", "greater"]:
        r = stats.fisher_exact(t22, alternative=alt)
        fe["cases"][f"t22_{alt}"] = {
            "oddsRatio": fval(r.statistic),
            "pValue": fval(r.pvalue),
        }
    def fisher_rxc_exact(tbl):
        tbl = np.asarray(tbl, dtype=int)
        R, C = tbl.shape
        rsums = tbl.sum(axis=1).tolist()
        csums = tbl.sum(axis=0).tolist()
        N = int(tbl.sum())
        log_num = (
            sum(math.lgamma(r + 1) for r in rsums)
            + sum(math.lgamma(c + 1) for c in csums)
            - math.lgamma(N + 1)
        )
        log_p_obs = log_num - sum(math.lgamma(int(v) + 1) for v in tbl.ravel())
        p_obs = math.exp(log_p_obs)
        total_p = [0.0]

        def rec(row, col, rem_r, rem_c, cur_log_den):
            if row == R - 1:
                if rem_r < 0:
                    return
                den = cur_log_den
                for c_idx in range(C):
                    if rem_c[c_idx] < 0:
                        return
                    den += math.lgamma(rem_c[c_idx] + 1)
                p = math.exp(log_num - den)
                if p <= p_obs * (1.0 + 1e-12):
                    total_p[0] += p
                return
            if col == C - 1:
                v = rem_r
                if 0 <= v <= rem_c[col]:
                    rem_c[col] -= v
                    rec(row + 1, 0, rsums[row + 1], rem_c, cur_log_den + math.lgamma(v + 1))
                    rem_c[col] += v
                return
            rem_cols_after = sum(rem_c[col + 1:])
            lo = max(0, rem_r - rem_cols_after)
            hi = min(rem_r, rem_c[col])
            for v in range(lo, hi + 1):
                rem_c[col] -= v
                rec(row, col + 1, rem_r - v, rem_c, cur_log_den + math.lgamma(v + 1))
                rem_c[col] += v

        rec(0, 0, rsums[0], csums[:], 0.0)
        return min(1.0, total_p[0])

    t23 = [[3, 1, 2], [1, 4, 1]]
    fe["cases"]["t23"] = {"table": t23, "pValue": fval(fisher_rxc_exact(t23))}
    t33 = [[2, 0, 1], [1, 3, 0], [0, 1, 2]]
    fe["cases"]["t33"] = {"table": t33, "pValue": fval(fisher_rxc_exact(t33))}
    out["fisher_exact"] = fe

    # 29, 42, 45, 56, 60, 70: Contingency helpers
    t_cont = [[10, 20, 30], [6, 9, 17]]
    t_3d = [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]
    cont = {
        "table_2d": t_cont,
        "table_3d": t_3d,
        "margins_2d": [np.asarray(m, dtype=float).tolist() for m in contingency.margins(np.asarray(t_cont))],
        "margins_3d": [np.asarray(m, dtype=float).tolist() for m in contingency.margins(np.asarray(t_3d))],
        "expected_2d": fmat(contingency.expected_freq(t_cont)),
        "expected_3d": np.asarray(contingency.expected_freq(t_3d), dtype=float).tolist(),
        "association": {},
        "odds_ratio": {},
        "relative_risk": {},
    }
    for m in ["cramer", "tschuprow", "pearson"]:
        cont["association"][f"{m}_false"] = fval(
            contingency.association(t_cont, method=m, correction=False)
        )
        cont["association"][f"{m}_true"] = fval(
            contingency.association([[12, 5], [4, 15]], method=m, correction=True)
        )
    # crosstab
    ct_a = ["a", "b", "a", "a", "b", "c"]
    ct_b = [1, 2, 1, 2, 2, 1]
    ct_res = contingency.crosstab(ct_a, ct_b)
    cont["crosstab"] = {
        "a": ct_a,
        "b": ct_b,
        "elements": [list(el.tolist()) for el in ct_res.elements],
        "count": ct_res.count.tolist(),
    }
    # odds_ratio
    or_tbl = [[39, 114], [20, 134]]
    for kind in ["conditional", "sample"]:
        r = contingency.odds_ratio(or_tbl, kind=kind)
        ci_two = r.confidence_interval(0.95, alternative="two-sided")
        ci_less = r.confidence_interval(0.95, alternative="less")
        ci_greater = r.confidence_interval(0.95, alternative="greater")
        cont["odds_ratio"][kind] = {
            "table": or_tbl,
            "statistic": fval(r.statistic),
            "ci_two": [fval(ci_two.low), fval(ci_two.high)],
            "ci_less": [fval(ci_less.low), fval(ci_less.high)],
            "ci_greater": [fval(ci_greater.low), fval(ci_greater.high)],
        }
    # relative_risk
    rr = contingency.relative_risk(10, 75, 2, 75)
    rr_ci = rr.confidence_interval(0.95)
    cont["relative_risk"] = {
        "exposed_cases": 10,
        "exposed_total": 75,
        "control_cases": 2,
        "control_total": 75,
        "relativeRisk": fval(rr.relative_risk),
        "ci_95": [fval(rr_ci.low), fval(rr_ci.high)],
    }
    out["contingency"] = cont

    # 8 & 22: bootstrap & permutation_test deterministic checks
    # Check exact paired permutation test on small sample
    px = [1.2, 2.3, 3.1, 4.5, 5.2]
    py = [0.8, 1.9, 2.5, 3.8, 4.1]
    pr_ind = stats.permutation_test(
        (px, py), lambda a, b: np.mean(a) - np.mean(b),
        permutation_type="independent", vectorized=False, alternative="two-sided",
    )
    pr_samp = stats.permutation_test(
        (px, py), lambda a, b: np.mean(a - b),
        permutation_type="samples", vectorized=False, alternative="two-sided",
    )
    pr_pair = stats.permutation_test(
        (px, py), lambda a, b: np.corrcoef(a, b)[0, 1],
        permutation_type="pairings", vectorized=False, alternative="greater",
    )
    out["permutation_exact"] = {
        "x": px,
        "y": py,
        "independent": {"statistic": fval(pr_ind.statistic), "pValue": fval(pr_ind.pvalue)},
        "samples": {"statistic": fval(pr_samp.statistic), "pValue": fval(pr_samp.pvalue)},
        "pairings": {"statistic": fval(pr_pair.statistic), "pValue": fval(pr_pair.pvalue)},
    }

    return out


def build_scipy_tests():
    out = {}

    # 26. alexandergovern
    g1 = [1.0, 2.0, 3.0, 4.0, 5.0]
    g2 = [2.5, 3.5, 4.5, 5.5, 6.5, 8.0]
    g3 = [10.0, 11.0, 12.0, 15.0, 18.0]
    r_ag = stats.alexandergovern(g1, g2, g3)
    out["alexandergovern"] = {
        "groups": [g1, g2, g3],
        "statistic": fval(r_ag.statistic),
        "pValue": fval(r_ag.pvalue),
    }

    # 27. anderson_ksamp
    ak_g = [g1, g2, g3]
    r_ak_m = stats.anderson_ksamp(ak_g, midrank=True)
    r_ak_r = stats.anderson_ksamp(ak_g, midrank=False)
    out["anderson_ksamp"] = {
        "groups": ak_g,
        "midrank": {
            "statistic": fval(r_ak_m.statistic),
            "criticalValues": flist(r_ak_m.critical_values),
            "pValue": fval(r_ak_m.pvalue),
        },
        "right": {
            "statistic": fval(r_ak_r.statistic),
            "criticalValues": flist(r_ak_r.critical_values),
            "pValue": fval(r_ak_r.pvalue),
        },
    }

    # 28. ansari
    ax = [10.4, 10.9, 11.2, 11.8, 12.1, 12.5, 13.0]
    ay = [9.5, 10.1, 11.5, 12.9, 13.8, 14.4]
    ax_t = [1.0, 2.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0]
    ay_t = [1.0, 2.0, 3.0, 4.0, 4.0, 6.0, 8.0, 9.0]
    ans = {"x": ax, "y": ay, "x_ties": ax_t, "y_ties": ay_t, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.ansari(ax, ay, alternative=alt)
        ans["cases"][f"exact_{alt}"] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
        rt = stats.ansari(ax_t, ay_t, alternative=alt)
        ans["cases"][f"ties_{alt}"] = {"statistic": fval(rt.statistic), "pValue": fval(rt.pvalue)}
    out["ansari"] = ans

    # 31. barnard_exact
    t_b = [[3, 1], [1, 4]]
    be = {"table": t_b, "cases": {}}
    for pooled in [True, False]:
        for alt in ["two-sided", "less", "greater"]:
            r = stats.barnard_exact(t_b, alternative=alt, pooled=pooled, n=32)
            be["cases"][f"pooled_{pooled}_{alt}"] = {
                "statistic": fval(r.statistic),
                "pValue": fval(r.pvalue),
            }
    out["barnard_exact"] = be

    # 33. boschloo_exact
    bo = {"table": t_b, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.boschloo_exact(t_b, alternative=alt, n=32)
        bo["cases"][alt] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["boschloo_exact"] = bo

    # 35. brunnermunzel
    bm_x = [1.0, 2.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 2.0, 4.0, 1.0, 1.0]
    bm_y = [3.0, 3.0, 4.0, 3.0, 1.0, 2.0, 3.0, 1.0, 1.0, 5.0, 4.0]
    bm = {"x": bm_x, "y": bm_y, "cases": {}}
    for dist in ["t", "normal"]:
        for alt in ["two-sided", "less", "greater"]:
            r = stats.brunnermunzel(bm_x, bm_y, alternative=alt, distribution=dist)
            bm["cases"][f"{dist}_{alt}"] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["brunnermunzel"] = bm

    # 36. bws_test
    bws_x = [1.2, 2.4, 3.1, 4.5, 5.8, 6.2]
    bws_y = [2.0, 3.8, 4.9, 6.5, 7.1, 8.3]
    bws = {"x": bws_x, "y": bws_y, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.bws_test(bws_x, bws_y, alternative=alt, method=stats.PermutationMethod())
        bws["cases"][alt] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["bws_test"] = bws

    # 37. chatterjeexi
    cx = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0]
    cy_lin = [2.0, 4.0, 6.0, 8.0, 10.0, 12.0, 14.0, 16.0, 18.0, 20.0]
    cy_quad = [25.0, 16.0, 9.0, 4.0, 1.0, 0.0, 1.0, 4.0, 9.0, 16.0]
    r_c1 = stats.chatterjeexi(cx, cy_lin, y_continuous=True)
    r_c2 = stats.chatterjeexi(cx, cy_quad, y_continuous=False)
    out["chatterjeexi"] = {
        "x": cx,
        "y_lin": cy_lin,
        "y_quad": cy_quad,
        "continuous": {"statistic": fval(r_c1.statistic), "pValue": fval(r_c1.pvalue)},
        "ties": {"statistic": fval(r_c2.statistic), "pValue": fval(r_c2.pvalue)},
    }

    # 38. combine_pvalues
    pvals = [0.01, 0.05, 0.2, 0.4]
    w_st = [1.0, 2.0, 3.0, 1.5]
    cp = {"pvalues": pvals, "weights": w_st, "methods": {}}
    for m in ["fisher", "pearson", "tippett", "stouffer", "mudholkar_george"]:
        r = stats.combine_pvalues(pvals, method=m)
        cp["methods"][m] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    r_sw = stats.combine_pvalues(pvals, method="stouffer", weights=w_st)
    cp["methods"]["stouffer_weighted"] = {"statistic": fval(r_sw.statistic), "pValue": fval(r_sw.pvalue)}
    out["combine_pvalues"] = cp

    # 40. cramervonmises
    cvm_x = [-1.2, -0.5, 0.1, 0.4, 0.9, 1.3, 1.8, -0.1, 0.2, 0.7]
    r_cvm_n = stats.cramervonmises(cvm_x, "norm")
    cvm_u = [0.08, 0.15, 0.27, 0.34, 0.51, 0.62, 0.79, 0.88, 0.93]
    r_cvm_u = stats.cramervonmises(cvm_u, "uniform")
    out["cramervonmises"] = {
        "x_norm": cvm_x,
        "norm": {"statistic": fval(r_cvm_n.statistic), "pValue": fval(r_cvm_n.pvalue)},
        "x_unif": cvm_u,
        "uniform": {"statistic": fval(r_cvm_u.statistic), "pValue": fval(r_cvm_u.pvalue)},
    }

    # 41. cramervonmises_2samp
    c2_x = [1.2, 2.3, 3.1, 4.4, 5.2, 6.1]
    c2_y = [2.0, 3.5, 4.1, 5.8, 6.7, 7.9]
    r_c2_ex = stats.cramervonmises_2samp(c2_x, c2_y, method="exact")
    r_c2_as = stats.cramervonmises_2samp(c2_x, c2_y, method="asymptotic")
    out["cramervonmises_2samp"] = {
        "x": c2_x,
        "y": c2_y,
        "exact": {"statistic": fval(r_c2_ex.statistic), "pValue": fval(r_c2_ex.pvalue)},
        "asymptotic": {"statistic": fval(r_c2_as.statistic), "pValue": fval(r_c2_as.pvalue)},
    }

    # 43. dunnett (exact 200x200 Gauss-Legendre multivariate-t p-values + SciPy statistics & CIs)
    d_ctrl = [7.40, 8.50, 7.20, 8.24, 9.84, 8.32]
    d_s1 = [9.76, 8.80, 7.68, 9.36]
    d_s2 = [12.80, 9.68, 12.16, 9.20, 10.55]
    d_s3 = [6.10, 7.20, 6.80, 7.50, 6.90]
    n0_d = len(d_ctrl)
    ns_d = [len(d_s1), len(d_s2), len(d_s3)]
    df_d = n0_d + sum(ns_d) - (len(ns_d) + 1)
    rhos_d = np.array([math.sqrt(ni / (ni + n0_d)) for ni in ns_d])
    zg, zw = np.polynomial.legendre.leggauss(200)
    z_d = 10.0 * zg
    wz_d = 10.0 * zw * stats.norm.pdf(z_d)
    sg, sw = np.polynomial.legendre.leggauss(200)
    s_d = 2.0 * (sg + 1.0)
    ws_d = 2.0 * sw * stats.chi2.pdf(df_d * s_d * s_d, df_d) * 2.0 * df_d * s_d

    def dunnett_exact_p(tval, alt):
        prod = np.ones((len(s_d), len(z_d)))
        for rho in rhos_d:
            denom = math.sqrt(1.0 - rho * rho)
            if alt == "two-sided":
                c = abs(tval)
                hi = (c * s_d[:, None] - rho * z_d[None, :]) / denom
                lo = (-c * s_d[:, None] - rho * z_d[None, :]) / denom
                prod *= stats.norm.cdf(hi) - stats.norm.cdf(lo)
            elif alt == "greater":
                hi = (tval * s_d[:, None] - rho * z_d[None, :]) / denom
                prod *= stats.norm.cdf(hi)
            else:
                lo = (-tval * s_d[:, None] - rho * z_d[None, :]) / denom
                prod *= stats.norm.cdf(lo)
        return float(max(0.0, min(1.0, 1.0 - np.sum(ws_d[:, None] * prod * wz_d[None, :]))))

    dun = {"control": d_ctrl, "samples": [d_s1, d_s2, d_s3], "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.dunnett(d_s1, d_s2, d_s3, control=d_ctrl, alternative=alt, random_state=0)
        ci = r.confidence_interval(0.95)
        dun["cases"][alt] = {
            "statistic": flist(r.statistic),
            "pValue": [dunnett_exact_p(float(tv), alt) for tv in r.statistic],
            "ci_low": flist(ci.low),
            "ci_high": flist(ci.high),
        }
    out["dunnett"] = dun

    # 44. epps_singleton_2samp
    es_x = [1.2, 2.4, 3.1, 4.5, 5.2, 6.0, 7.3, 8.1, 9.4, 10.2]
    es_y = [1.8, 2.9, 4.2, 5.1, 6.6, 7.2, 8.5, 9.9, 10.7, 11.4]
    r_es = stats.epps_singleton_2samp(es_x, es_y)
    out["epps_singleton_2samp"] = {
        "x": es_x,
        "y": es_y,
        "statistic": fval(r_es.statistic),
        "pValue": fval(r_es.pvalue),
    }

    # 46. fligner
    fl = {"groups": [g1, g2, g3], "centers": {}}
    for c in ["median", "mean", "trimmed"]:
        r = stats.fligner(g1, g2, g3, center=c)
        fl["centers"][c] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["fligner"] = fl

    # 51 & 73. skewtest & kurtosistest (n >= 20 for kurtosistest)
    sk_x = [
        1.1, 1.4, 1.8, 2.0, 2.3, 2.5, 2.7, 3.1, 3.4, 3.8,
        4.0, 4.5, 5.1, 5.8, 6.9, 8.2, 9.5, 11.2, 14.0, 18.5,
        2.2, 2.9, 3.3, 3.6, 4.2,
    ]
    shape = {"x": sk_x, "skew": {}, "kurtosis": {}}
    for alt in ["two-sided", "less", "greater"]:
        rs = stats.skewtest(sk_x, alternative=alt)
        rk = stats.kurtosistest(sk_x, alternative=alt)
        shape["skew"][alt] = {"statistic": fval(rs.statistic), "pValue": fval(rs.pvalue)}
        shape["kurtosis"][alt] = {"statistic": fval(rk.statistic), "pValue": fval(rk.pvalue)}
    out["shape_tests"] = shape

    # 58. mood
    m_x = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0]
    m_y = [-5.0, -2.0, 1.5, 4.5, 8.0, 12.0, 15.0]
    md = {"x": m_x, "y": m_y, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.mood(m_x, m_y, alternative=alt)
        md["cases"][alt] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["mood"] = md

    # 59. multiscale_graphcorr
    mgc_x = np.linspace(-1.0, 1.0, 20).tolist()
    mgc_y = [2.0 * v + 0.1 * ((i % 3) - 1) for i, v in enumerate(mgc_x)]
    r_mgc = stats.multiscale_graphcorr(np.asarray(mgc_x), np.asarray(mgc_y), reps=0)
    out["multiscale_graphcorr"] = {
        "x": mgc_x,
        "y": mgc_y,
        "statistic": fval(r_mgc.statistic),
        "optimalScale": [int(r_mgc.mgc_dict["opt_scale"][0]), int(r_mgc.mgc_dict["opt_scale"][1])],
    }

    # 61. page_trend_test
    pt_small = [
        [0.83, 0.88, 0.89, 0.91],
        [0.75, 0.80, 0.85, 0.90],
        [0.65, 0.72, 0.79, 0.86],
        [0.70, 0.74, 0.81, 0.88],
    ]
    r_pt_ex = stats.page_trend_test(pt_small, method="exact")
    r_pt_as = stats.page_trend_test(pt_small, method="asymptotic")
    out["page_trend_test"] = {
        "data": pt_small,
        "exact": {"statistic": fval(r_pt_ex.statistic), "pValue": fval(r_pt_ex.pvalue)},
        "asymptotic": {"statistic": fval(r_pt_as.statistic), "pValue": fval(r_pt_as.pvalue)},
    }

    # 65. pointbiserialr
    pb_x = [0, 0, 0, 1, 1, 1, 1, 0, 1, 0]
    pb_y = [1.2, 2.3, 1.9, 5.4, 6.1, 4.9, 5.8, 2.1, 6.3, 1.5]
    r_pb = stats.pointbiserialr(pb_x, pb_y)
    out["pointbiserialr"] = {
        "x": pb_x,
        "y": pb_y,
        "statistic": fval(r_pb.statistic),
        "pValue": fval(r_pb.pvalue),
    }

    # 66. poisson_means_test
    pm = {"cases": {}}
    for diff in [0.0, 0.5]:
        for alt in ["two-sided", "less", "greater"]:
            r = stats.poisson_means_test(12, 10.0, 5, 8.0, diff=diff, alternative=alt)
            pm["cases"][f"d{diff}_{alt}"] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["poisson_means_test"] = pm

    # 68. quantile_test
    qx = [1.1, 2.3, 3.0, 3.5, 4.2, 5.0, 5.8, 6.4, 7.1, 8.9, 9.2, 10.5]
    qt = {"x": qx, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.quantile_test(qx, q=4.0, p=0.5, alternative=alt)
        ci = r.confidence_interval(0.95)
        qt["cases"][f"p05_{alt}"] = {
            "statistic": fval(r.statistic),
            "pValue": fval(r.pvalue),
            "ci": [fval(ci.low), fval(ci.high)],
        }
    out["quantile_test"] = qt

    # 69. ranksums
    rs_x = [1.0, 2.5, 3.0, 4.2, 5.1]
    rs_y = [3.5, 4.8, 5.9, 7.0, 8.2, 9.1]
    rs_out = {"x": rs_x, "y": rs_y, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.ranksums(rs_x, rs_y, alternative=alt)
        rs_out["cases"][alt] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["ranksums"] = rs_out

    # 74. somersd
    sd_x = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2]
    sd_y = [0, 1, 0, 1, 1, 2, 1, 2, 2, 2]
    sd_tbl = [[27, 25, 14, 7, 0], [7, 14, 18, 35, 12], [1, 3, 2, 7, 17]]
    sd_out = {"x": sd_x, "y": sd_y, "table": sd_tbl, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r1 = stats.somersd(sd_x, sd_y, alternative=alt)
        sd_out["cases"][f"vec_{alt}"] = {"statistic": fval(r1.statistic), "pValue": fval(r1.pvalue)}
        r2 = stats.somersd(sd_tbl, alternative=alt)
        sd_out["cases"][f"tbl_{alt}"] = {"statistic": fval(r2.statistic), "pValue": fval(r2.pvalue)}
    out["somersd"] = sd_out

    # 76. spearmanrho (spearmanr asymptotic)
    sr_x = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
    sr_y = [2.0, 1.0, 4.0, 3.0, 6.0, 5.0, 8.0, 7.0]
    sr_out = {"x": sr_x, "y": sr_y, "cases": {}}
    for alt in ["two-sided", "less", "greater"]:
        r = stats.spearmanr(sr_x, sr_y, alternative=alt)
        sr_out["cases"][alt] = {"statistic": fval(r.statistic), "pValue": fval(r.pvalue)}
    out["spearmanrho"] = sr_out

    # 81. weightedtau
    wt_x = [12, 2, 1, 12, 2]
    wt_y = [1, 4, 7, 1, 0]
    wt_out = {"x": wt_x, "y": wt_y, "cases": {}}
    for additive in [True, False]:
        for rank in [True, False]:
            r = stats.weightedtau(wt_x, wt_y, rank=rank, additive=additive)
            wt_out["cases"][f"add_{additive}_rank_{rank}"] = {
                "statistic": fval(r.statistic),
                "pValue": fval(r.pvalue),
            }
    out["weightedtau"] = wt_out

    return out


def build_matlab_models():
    out = {}

    # 6. anovan (balanced and unbalanced 2-way with Type I, II, III SS via exact OLS projections)
    y_unbal = np.array([10.0, 12.0, 11.0, 15.0, 17.0, 20.0, 22.0, 21.0, 25.0, 30.0, 32.0])
    fa = ["A1", "A1", "A1", "A1", "A1", "A2", "A2", "A2", "A2", "A2", "A2"]
    fb = ["B1", "B1", "B1", "B2", "B2", "B1", "B1", "B2", "B2", "B2", "B2"]
    n = len(y_unbal)
    # Effects coding: A2=+1, A1=-1; B2=+1, B1=-1
    xa = np.array([-1.0 if v == "A1" else 1.0 for v in fa])
    xb = np.array([-1.0 if v == "B1" else 1.0 for v in fb])
    xab = xa * xb
    ones = np.ones(n)

    def ss_reg(cols):
        X = np.column_stack(cols)
        beta, *_ = np.linalg.lstsq(X, y_unbal, rcond=None)
        yhat = X @ beta
        return float(np.sum((yhat - np.mean(y_unbal)) ** 2))

    sst = float(np.sum((y_unbal - np.mean(y_unbal)) ** 2))
    # Full interaction model: 1, A, B, A*B
    ssr_full = ss_reg([ones, xa, xb, xab])
    sse_full = sst - ssr_full
    df_err_full = n - 4
    mse_full = sse_full / df_err_full

    # Type I (sequential): A | 1, B | 1,A, A*B | 1,A,B
    ss_a_1 = ss_reg([ones, xa])
    ss_b_1 = ss_reg([ones, xa, xb]) - ss_a_1
    ss_ab_1 = ssr_full - ss_reg([ones, xa, xb])

    # Type II (hierarchical): A | 1,B, B | 1,A, A*B | 1,A,B
    ss_a_2 = ss_reg([ones, xa, xb]) - ss_reg([ones, xb])
    ss_b_2 = ss_reg([ones, xa, xb]) - ss_reg([ones, xa])
    ss_ab_2 = ss_ab_1

    # Type III (marginal with effects coding): drop each term from full
    ss_a_3 = ssr_full - ss_reg([ones, xb, xab])
    ss_b_3 = ssr_full - ss_reg([ones, xa, xab])
    ss_ab_3 = ss_ab_1

    def f_and_p(ss, df1):
        f = (ss / df1) / mse_full
        p = float(stats.f.sf(f, df1, df_err_full))
        return {"sumSq": ss, "df": df1, "f": f, "pValue": p}

    out["anovan"] = {
        "y": y_unbal.tolist(),
        "fa": fa,
        "fb": fb,
        "sst": sst,
        "sse": sse_full,
        "dfError": df_err_full,
        "type1": [f_and_p(ss_a_1, 1), f_and_p(ss_b_1, 1), f_and_p(ss_ab_1, 1)],
        "type2": [f_and_p(ss_a_2, 1), f_and_p(ss_b_2, 1), f_and_p(ss_ab_2, 1)],
        "type3": [f_and_p(ss_a_3, 1), f_and_p(ss_b_3, 1), f_and_p(ss_ab_3, 1)],
    }

    # 9. canoncorr (exact SVD canonical correlation)
    X_cc = np.array([
        [1.0, 2.1], [2.0, 3.8], [3.1, 6.2], [4.0, 7.9], [5.2, 10.1],
        [6.1, 11.8], [7.0, 14.3], [8.2, 16.0], [9.1, 18.4], [10.0, 19.7],
        [3.5, 7.4], [6.8, 13.1],
    ])
    Y_cc = np.array([
        [2.2, 0.5], [3.9, 1.2], [6.5, 1.8], [7.7, 2.5], [10.4, 3.1],
        [12.0, 3.6], [13.9, 4.4], [16.5, 4.9], [18.1, 5.7], [20.2, 6.2],
        [7.1, 2.1], [13.6, 4.0],
    ])
    Xc = X_cc - X_cc.mean(axis=0)
    Yc = Y_cc - Y_cc.mean(axis=0)
    Qx, Rx = np.linalg.qr(Xc, mode="reduced")
    Qy, Ry = np.linalg.qr(Yc, mode="reduced")
    U_s, r_cc, Vt_s = np.linalg.svd(Qx.T @ Qy, full_matrices=False)
    r_cc = np.clip(r_cc, 0.0, 1.0)
    wilks_cc = [float(np.prod(1.0 - r_cc[k:] ** 2)) for k in range(len(r_cc))]
    out["canoncorr"] = {
        "X": fmat(X_cc),
        "Y": fmat(Y_cc),
        "r": flist(r_cc),
        "wilks": wilks_cc,
    }

    # 19 & 18. manova1 / manova (1-way MANOVA exact eigenvalues of E^{-1} H)
    Y_m = np.array([
        [2.0, 3.0], [2.5, 3.4], [1.8, 2.9], [2.2, 3.1], [2.4, 3.3],
        [5.0, 6.1], [5.4, 5.8], [4.9, 6.3], [5.2, 6.0], [5.5, 6.4],
        [8.1, 2.2], [7.9, 2.5], [8.4, 2.0], [8.0, 2.4], [8.3, 2.1],
    ])
    grp_m = ["g1"] * 5 + ["g2"] * 5 + ["g3"] * 5
    grand = Y_m.mean(axis=0)
    H = np.zeros((2, 2))
    E = np.zeros((2, 2))
    for g in ["g1", "g2", "g3"]:
        idx = [i for i, v in enumerate(grp_m) if v == g]
        Yg = Y_m[idx]
        mg = Yg.mean(axis=0)
        d = (mg - grand).reshape(-1, 1)
        H += len(idx) * (d @ d.T)
        D = Yg - mg
        E += D.T @ D
    eigs = np.sort(np.real(linalg.eigvals(np.linalg.solve(E, H))))[::-1]
    eigs = np.maximum(eigs, 0.0)
    pillai = float(np.sum(eigs / (1.0 + eigs)))
    wilks = float(np.prod(1.0 / (1.0 + eigs)))
    hl = float(np.sum(eigs))
    roy = float(eigs[0])
    out["manova1"] = {
        "Y": fmat(Y_m),
        "group": grp_m,
        "eigenvalues": flist(eigs),
        "pillai": pillai,
        "wilks": wilks,
        "hotellingLawley": hl,
        "roy": roy,
    }

    # 14, 16, 21, 23, 24: Repeated measures (Mauchly, GG/HF epsilon, ranova)
    # 8 subjects x 4 timepoints
    Y_rm = np.array([
        [10.0, 12.0, 15.0, 18.0],
        [11.0, 13.5, 16.0, 20.0],
        [9.5, 11.0, 14.5, 17.0],
        [12.0, 14.0, 18.0, 21.5],
        [10.5, 12.5, 15.5, 19.0],
        [8.5, 10.5, 13.0, 16.0],
        [13.0, 15.0, 19.0, 23.0],
        [11.5, 13.0, 17.0, 20.5],
    ])
    n_rm, k_rm = Y_rm.shape
    df_e = n_rm - 1
    # Orthonormal contrast matrix C (k x (k-1)) orthogonal to 1
    C_full = np.eye(k_rm) - np.ones((k_rm, k_rm)) / k_rm
    # Gram-Schmidt on first k-1 columns of Helmholtz/difference contrasts
    raw_c = np.zeros((k_rm, k_rm - 1))
    for j in range(k_rm - 1):
        raw_c[j, j] = 1.0
        raw_c[j + 1, j] = -1.0
    C, _ = np.linalg.qr(raw_c)
    # Residual covariance matrix S = (Y - mean)^T (Y - mean) / df_e
    Yc_rm = Y_rm - Y_rm.mean(axis=0)
    S_rm = (Yc_rm.T @ Yc_rm) / df_e
    A_rm = C.T @ S_rm @ C
    p_c = k_rm - 1
    tr_A = float(np.trace(A_rm))
    det_A = float(np.linalg.det(A_rm))
    W_mauchly = det_A / ((tr_A / p_c) ** p_c)
    # Box/Mauchly chi2 correction
    f_corr = 1.0 - (2.0 * p_c * p_c + p_c + 2.0) / (6.0 * p_c * df_e)
    chi2_m = -df_e * f_corr * math.log(W_mauchly)
    df_m = p_c * (p_c + 1) // 2 - 1
    p_m = float(stats.chi2.sf(chi2_m, df_m))
    # GG and HF epsilon
    tr_A2 = float(np.trace(A_rm @ A_rm))
    eps_gg = (tr_A ** 2) / (p_c * tr_A2)
    eps_hf = min(1.0, (n_rm * p_c * eps_gg - 2.0) / (p_c * (df_e - p_c * eps_gg)))
    eps_lb = 1.0 / p_c
    # Within-subjects ANOVA F
    grand_rm = Y_rm.mean()
    col_means = Y_rm.mean(axis=0)
    row_means = Y_rm.mean(axis=1)
    ss_within = float(n_rm * np.sum((col_means - grand_rm) ** 2))
    ss_err_w = float(np.sum((Y_rm - row_means[:, None] - col_means[None, :] + grand_rm) ** 2))
    df_w = k_rm - 1
    df_ew = (n_rm - 1) * (k_rm - 1)
    f_rm = (ss_within / df_w) / (ss_err_w / df_ew)
    p_rm = float(stats.f.sf(f_rm, df_w, df_ew))
    p_rm_gg = float(stats.f.sf(f_rm, df_w * eps_gg, df_ew * eps_gg))
    p_rm_hf = float(stats.f.sf(f_rm, df_w * eps_hf, df_ew * eps_hf))
    p_rm_lb = float(stats.f.sf(f_rm, df_w * eps_lb, df_ew * eps_lb))
    out["repeated_measures"] = {
        "Y": fmat(Y_rm),
        "mauchly": {"W": W_mauchly, "chiSquare": chi2_m, "df": df_m, "pValue": p_m},
        "epsilon": {"greenhouseGeisser": eps_gg, "huynhFeldt": eps_hf, "lowerBound": eps_lb},
        "ranova": {
            "ssWithin": ss_within,
            "dfWithin": df_w,
            "ssError": ss_err_w,
            "dfError": df_ew,
            "f": f_rm,
            "pValue": p_rm,
            "pValueGG": p_rm_gg,
            "pValueHF": p_rm_hf,
            "pValueLB": p_rm_lb,
        },
    }

    # 25. varianceComponent (balanced 1-way random effects)
    vc_y = [10.0, 11.0, 12.0, 15.0, 16.0, 17.0, 20.0, 21.0, 22.0]
    vc_g = ["A", "A", "A", "B", "B", "B", "C", "C", "C"]
    # group means = 11, 16, 21; grand = 16; SSB = 3*(25+0+25)=150, dfB=2, MSB=75
    # SSW = 3*(1+0+1) = 6, dfW = 6, MSW = 1 => sigma_e^2 = 1, sigma_b^2 = (75-1)/3 = 74/3
    out["varianceComponent"] = {
        "y": vc_y,
        "group": vc_g,
        "betweenVariance": 74.0 / 3.0,
        "residualVariance": 1.0,
        "icc": (74.0 / 3.0) / (74.0 / 3.0 + 1.0),
    }

    # 11. coeftest (OLS linear hypothesis H beta = c)
    X_ct = np.array([
        [1.0, 1.0, 0.5],
        [1.0, 2.0, 1.0],
        [1.0, 3.0, 2.5],
        [1.0, 4.0, 2.0],
        [1.0, 5.0, 3.5],
        [1.0, 6.0, 4.0],
        [1.0, 7.0, 3.0],
        [1.0, 8.0, 5.5],
    ])
    y_ct = np.array([2.5, 4.1, 6.8, 7.9, 10.2, 12.1, 13.0, 16.4])
    beta_ct = np.linalg.lstsq(X_ct, y_ct, rcond=None)[0]
    resid_ct = y_ct - X_ct @ beta_ct
    df2_ct = len(y_ct) - X_ct.shape[1]
    s2_ct = float((resid_ct @ resid_ct) / df2_ct)
    cov_ct = s2_ct * np.linalg.inv(X_ct.T @ X_ct)
    H_ct = np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0]])
    c_ct = np.array([0.0, 0.0])
    diff_ct = H_ct @ beta_ct - c_ct
    q_ct = H_ct.shape[0]
    f_ct = float((diff_ct @ np.linalg.inv(H_ct @ cov_ct @ H_ct.T) @ diff_ct) / q_ct)
    p_ct = float(stats.f.sf(f_ct, q_ct, df2_ct))
    out["coeftest"] = {
        "X": fmat(X_ct),
        "y": flist(y_ct),
        "H": fmat(H_ct),
        "c": flist(c_ct),
        "fStatistic": f_ct,
        "pValue": p_ct,
        "df1": q_ct,
        "df2": df2_ct,
    }

    return out


def build_mathematica_tests():
    out = {}

    # 34. BrownForsytheTest = levene(center='median')
    g1 = [1.0, 2.0, 3.0, 4.0]
    g2 = [2.0, 4.0, 6.0, 9.0]
    g3 = [1.0, 1.0, 2.0, 8.0]
    r_bf = stats.levene(g1, g2, g3, center="median")
    r_lm = stats.levene(g1, g2, g3, center="mean")
    r_lt = stats.levene(g1, g2, g3, center="trimmed", proportiontocut=0.1)
    out["brown_forsythe"] = {
        "groups": [g1, g2, g3],
        "median": {"statistic": fval(r_bf.statistic), "pValue": fval(r_bf.pvalue)},
        "mean": {"statistic": fval(r_lm.statistic), "pValue": fval(r_lm.pvalue)},
        "trimmed": {"statistic": fval(r_lt.statistic), "pValue": fval(r_lt.pvalue)},
    }

    # 62. PairedZTest
    pz_x = [10.2, 11.5, 9.8, 12.1, 10.9, 11.3, 10.6, 12.4]
    pz_y = [9.5, 10.8, 9.2, 11.0, 10.1, 10.4, 9.9, 11.2]
    d = np.array(pz_x) - np.array(pz_y)
    sigma = 0.5
    z_stat = float((np.mean(d) - 0.0) / (sigma / math.sqrt(len(d))))
    out["paired_z"] = {
        "x": pz_x,
        "y": pz_y,
        "sigma": sigma,
        "statistic": z_stat,
        "pTwo": float(2.0 * stats.norm.sf(abs(z_stat))),
        "pGreater": float(stats.norm.sf(z_stat)),
        "pLess": float(stats.norm.cdf(z_stat)),
    }

    # 50. KuiperTest (uniform / norm)
    kp_x = [-1.4, -0.8, -0.3, 0.0, 0.2, 0.6, 1.1, 1.5, 2.0, -0.5]
    u = np.sort(stats.norm.cdf(kp_x))
    n_kp = len(u)
    i_idx = np.arange(1, n_kp + 1)
    dp = float(np.max(i_idx / n_kp - u))
    dm = float(np.max(u - (i_idx - 1) / n_kp))
    v_kp = dp + dm
    # Stephens asymptotic Kuiper p-value
    lam = v_kp * (math.sqrt(n_kp) + 0.155 + 0.24 / math.sqrt(n_kp))
    p_kp = 0.0
    for j in range(1, 100):
        term = 2.0 * (4.0 * (j * lam) ** 2 - 1.0) * math.exp(-2.0 * (j * lam) ** 2)
        p_kp += term
        if abs(term) < 1e-15:
            break
    out["kuiper"] = {"x": kp_x, "statistic": v_kp, "pValue": min(1.0, max(0.0, p_kp))}

    # 80. WatsonUSquareTest
    u_w = np.sort(stats.norm.cdf(kp_x))
    n_w = len(u_w)
    cvm_t = float(1.0 / (12.0 * n_w) + np.sum((u_w - (2.0 * np.arange(1, n_w + 1) - 1.0) / (2.0 * n_w)) ** 2))
    u2 = cvm_t - n_w * (float(np.mean(u_w)) - 0.5) ** 2
    p_u2 = 0.0
    for m in range(1, 100):
        sign = 1.0 if (m % 2 == 1) else -1.0
        term = 2.0 * sign * math.exp(-2.0 * (m * math.pi) ** 2 * u2)
        p_u2 += term
        if abs(term) < 1e-15:
            break
    out["watson_u2"] = {"x": kp_x, "statistic": u2, "pValue": min(1.0, max(0.0, p_u2))}

    # 52. LogRankTest (exact Mantel-Haenszel log-rank chi-square on 2 censored groups)
    t1 = [6.0, 6.0, 6.0, 7.0, 10.0, 13.0, 16.0, 22.0, 23.0]
    e1 = [1, 1, 1, 1, 1, 1, 1, 1, 1]
    t2 = [1.0, 1.0, 2.0, 2.0, 3.0, 4.0, 4.0, 5.0, 5.0, 8.0]
    e2 = [1, 1, 1, 1, 1, 0, 1, 1, 0, 1]
    ev_times = sorted(set([t for t, e in zip(t1, e1) if e] + [t for t, e in zip(t2, e2) if e]))
    o1 = e1_exp = v_lr = 0.0
    for tau in ev_times:
        n1 = sum(1 for t in t1 if t >= tau)
        n2 = sum(1 for t in t2 if t >= tau)
        d1 = sum(1 for t, e in zip(t1, e1) if t == tau and e)
        d2 = sum(1 for t, e in zip(t2, e2) if t == tau and e)
        nt = n1 + n2
        dt = d1 + d2
        o1 += d1
        e1_exp += n1 * dt / nt
        if nt > 1:
            v_lr += (n1 * n2 * dt * (nt - dt)) / (nt * nt * (nt - 1))
    chi2_lr = (o1 - e1_exp) ** 2 / v_lr
    p_lr = float(stats.chi2.sf(chi2_lr, 1))
    out["log_rank"] = {
        "t1": t1, "e1": e1, "t2": t2, "e2": e2,
        "statistic": chi2_lr, "pValue": p_lr,
        "observed": [o1, sum(e2)], "expected": [e1_exp, sum(e1) + sum(e2) - e1_exp],
    }

    # 53, 54, 55. Mardia multivariate skewness, kurtosis, combined
    X_mv = np.array([
        [1.2, 0.5], [-0.4, 1.1], [0.8, -0.7], [1.9, 1.4], [-1.1, -0.9],
        [0.2, 0.3], [-0.6, 0.4], [0.9, 1.2], [1.5, 0.1], [-0.2, -1.3],
        [0.4, 0.8], [-1.3, 0.2], [0.7, -0.2], [1.1, 0.9], [-0.8, -0.5],
        [0.0, 0.6], [0.5, -0.4], [-0.3, 0.7], [1.3, -0.1], [-0.9, 1.0],
    ])
    n_mv, p_mv = X_mv.shape
    mu_mv = X_mv.mean(axis=0)
    Xc_mv = X_mv - mu_mv
    S_mv = (Xc_mv.T @ Xc_mv) / n_mv
    S_inv = np.linalg.inv(S_mv)
    D_mat = Xc_mv @ S_inv @ Xc_mv.T
    b1p = float(np.sum(D_mat ** 3) / (n_mv * n_mv))
    b2p = float(np.mean(np.diag(D_mat) ** 2))
    df_skew = p_mv * (p_mv + 1) * (p_mv + 2) // 6
    skew_chi2 = n_mv * b1p / 6.0
    p_skew = float(stats.chi2.sf(skew_chi2, df_skew))
    mean_b2 = p_mv * (p_mv + 2)
    var_b2 = 8.0 * p_mv * (p_mv + 2) / n_mv
    z_kurt = (b2p - mean_b2) / math.sqrt(var_b2)
    p_kurt = float(2.0 * stats.norm.sf(abs(z_kurt)))
    out["mardia"] = {
        "X": fmat(X_mv),
        "b1p": b1p,
        "skewChi2": skew_chi2,
        "skewDf": df_skew,
        "skewP": p_skew,
        "b2p": b2p,
        "kurtZ": z_kurt,
        "kurtP": p_kurt,
    }

    # 30. BaringhausHenzeTest (BHEP statistic at beta = 1 / sqrt(2))
    beta_bh = 1.0 / math.sqrt(2.0)
    # Use sample covariance S_n = Xc^T Xc / n (MLE) -> standardized Z = Xc S_n^{-1/2}
    eigvals_s, eigvecs_s = np.linalg.eigh(S_mv)
    S_inv_half = eigvecs_s @ np.diag(1.0 / np.sqrt(eigvals_s)) @ eigvecs_s.T
    Z_bh = Xc_mv @ S_inv_half
    sq_norms = np.sum(Z_bh ** 2, axis=1)
    diff_sq = sq_norms[:, None] + sq_norms[None, :] - 2.0 * (Z_bh @ Z_bh.T)
    term1 = float(np.sum(np.exp(-0.5 * beta_bh * beta_bh * np.maximum(diff_sq, 0.0))) / n_mv)
    term2 = float(
        2.0 * ((1.0 + beta_bh ** 2) ** (-p_mv / 2.0))
        * np.sum(np.exp(-0.5 * (beta_bh ** 2 / (1.0 + beta_bh ** 2)) * sq_norms))
    )
    term3 = float(n_mv * ((1.0 + 2.0 * beta_bh ** 2) ** (-p_mv / 2.0)))
    t_bhep = term1 - term2 + term3
    out["baringhaus_henze"] = {
        "X": fmat(X_mv),
        "beta": beta_bh,
        "statistic": t_bhep,
    }

    # 32. BlomqvistBetaTest
    bl_x = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0]
    bl_y = [1.5, 2.2, 3.8, 2.9, 5.1, 6.4, 5.9, 8.2, 9.5, 10.1]
    mx = float(np.median(bl_x))
    my = float(np.median(bl_y))
    n1 = sum(1 for a, b in zip(bl_x, bl_y) if (a - mx) * (b - my) > 0)
    n2 = sum(1 for a, b in zip(bl_x, bl_y) if (a - mx) * (b - my) < 0)
    beta_val = (n1 - n2) / (n1 + n2)
    out["blomqvist_beta"] = {"x": bl_x, "y": bl_y, "statistic": beta_val}

    # 47. GoodmanKruskalGammaTest
    gk_x = [1, 1, 2, 2, 2, 3, 3, 4, 4, 5]
    gk_y = [1, 2, 1, 2, 3, 2, 3, 3, 4, 4]
    c_cnt = d_cnt = 0
    for i in range(len(gk_x)):
        for j in range(i + 1, len(gk_x)):
            dx = gk_x[i] - gk_x[j]
            dy = gk_y[i] - gk_y[j]
            if dx * dy > 0:
                c_cnt += 1
            elif dx * dy < 0:
                d_cnt += 1
    gamma_val = (c_cnt - d_cnt) / (c_cnt + d_cnt)
    out["goodman_kruskal_gamma"] = {
        "x": gk_x, "y": gk_y, "gamma": gamma_val, "concordant": c_cnt, "discordant": d_cnt,
    }

    # 49. HoeffdingDTest (exact Hoeffding D formula)
    hf_x = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0]
    hf_y = [2.1, 3.9, 6.2, 7.8, 10.1, 11.9, 14.3, 15.8, 18.2, 19.9]
    n_h = len(hf_x)
    rx = stats.rankdata(hf_x)
    ry = stats.rankdata(hf_y)
    Q = np.zeros(n_h)
    for i in range(n_h):
        lt = sum(1 for j in range(n_h) if j != i and hf_x[j] < hf_x[i] and hf_y[j] < hf_y[i])
        eq = sum(1 for j in range(n_h) if j != i and hf_x[j] == hf_x[i] and hf_y[j] == hf_y[i])
        ex = sum(1 for j in range(n_h) if j != i and hf_x[j] == hf_x[i] and hf_y[j] < hf_y[i])
        ey = sum(1 for j in range(n_h) if j != i and hf_x[j] < hf_x[i] and hf_y[j] == hf_y[i])
        Q[i] = 1.0 + lt + 0.25 * eq + 0.5 * ex + 0.5 * ey
    D1 = float(np.sum((Q - 1.0) * (Q - 2.0)))
    D2 = float(np.sum((rx - 1.0) * (rx - 2.0) * (ry - 1.0) * (ry - 2.0)))
    D3 = float(np.sum((rx - 2.0) * (ry - 2.0) * (Q - 1.0)))
    D_hoeff = 30.0 * ((n_h - 2.0) * (n_h - 3.0) * D1 + D2 - 2.0 * (n_h - 2.0) * D3) / (
        n_h * (n_h - 1.0) * (n_h - 2.0) * (n_h - 3.0) * (n_h - 4.0)
    )
    out["hoeffding_d"] = {"x": hf_x, "y": hf_y, "statistic": D_hoeff}

    # 39. ConoverTest (squared ranks test for equal variance)
    cg = [[1.0, 2.0, 3.0, 4.0, 5.0], [10.0, 14.0, 18.0, 22.0, 26.0], [5.0, 6.0, 7.0, 8.0, 9.0]]
    devs = [np.abs(np.asarray(g) - np.mean(g)) for g in cg]
    all_d = np.concatenate(devs)
    N_c = len(all_d)
    r_all = stats.rankdata(all_d)
    r2 = r_all ** 2
    idx = 0
    S_i = []
    n_i = []
    for g in cg:
        m = len(g)
        S_i.append(float(np.sum(r2[idx:idx + m])))
        n_i.append(m)
        idx += m
    R_bar = float(np.mean(r2))
    D2_c = float((np.sum(r2 ** 2) - N_c * R_bar ** 2) / (N_c - 1.0))
    T_con = float((sum(s * s / m for s, m in zip(S_i, n_i)) - N_c * R_bar ** 2) / D2_c)
    p_con = float(stats.chi2.sf(T_con, len(cg) - 1))
    out["conover"] = {"groups": cg, "statistic": T_con, "pValue": p_con}

    return out


def main() -> None:
    fixtures = {
        "meta": {
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "sympy": sympy.__version__,
            "mpmath": mpmath.__version__,
            "issue": 1686,
            "batch": "STAT-5",
        },
        "partial_and_contingency": build_partial_and_contingency(),
        "scipy_tests": build_scipy_tests(),
        "matlab_models": build_matlab_models(),
        "mathematica_tests": build_mathematica_tests(),
    }

    out_path = pathlib.Path(__file__).with_name("parity-1686-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
