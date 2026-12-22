#!/usr/bin/env python3
"""Generate pinned differential-test reference fixtures for GitHub issue #1683 (STAT-4-p1).

Uses installed NumPy, SciPy, SymPy, and mpmath to generate deterministic ground-truth
values saved to `statistics/tests/descriptive-1683-ref.json`. No live Python runs
during `vitest` / `bun test`.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import scipy.cluster.hierarchy as sch
import scipy.interpolate as si
import scipy.optimize as so
import scipy.stats as st
import sympy as sp


def clean(obj):
    if isinstance(obj, (np.floating, float)):
        v = float(obj)
        if math.isnan(v):
            return "NaN"
        if math.isinf(v):
            return "Infinity" if v > 0 else "-Infinity"
        return v
    if isinstance(obj, (np.integer, int)):
        return int(obj)
    if isinstance(obj, np.ndarray):
        return clean(obj.tolist())
    if isinstance(obj, (list, tuple)):
        return [clean(x) for x in obj]
    if isinstance(obj, dict):
        return {k: clean(v) for k, v in obj.items()}
    return obj


def main() -> None:
    out: dict = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mp.__version__,
        }
    }

    # 1. Row 3: PCHIP interpolation
    pchip_xs = [0.0, 1.0, 2.0, 3.0]
    pchip_ys = [0.0, 1.0, 0.0, 1.0]
    pchip_eval = [0.0, 0.25, 0.5, 0.75, 1.0, 1.5, 2.5, 3.0]
    interp1 = si.PchipInterpolator(pchip_xs, pchip_ys)
    pchip_xs2 = [0.0, 0.5, 2.0, 2.5, 5.0]
    pchip_ys2 = [1.0, 3.0, 2.0, 5.0, 4.0]
    pchip_eval2 = [0.1, 0.25, 1.0, 1.75, 2.25, 3.5, 4.75]
    interp2 = si.PchipInterpolator(pchip_xs2, pchip_ys2)
    out["pchip"] = {
        "repro_xs": pchip_xs,
        "repro_ys": pchip_ys,
        "repro_eval": pchip_eval,
        "repro_vals": interp1(pchip_eval),
        "repro_derivs": interp1.derivative()(pchip_eval),
        "nonuniform_xs": pchip_xs2,
        "nonuniform_ys": pchip_ys2,
        "nonuniform_eval": pchip_eval2,
        "nonuniform_vals": interp2(pchip_eval2),
    }

    # 2. Rows 2 & 30: cov & corrcoef (NumPy)
    X_cov = np.array([[1.0, 2.0, 5.0], [2.0, 4.0, 3.0], [3.0, 7.0, 8.0], [4.0, 9.0, 2.0]])
    fw = np.array([1, 2, 1, 3])
    aw = np.array([0.5, 1.5, 2.0, 1.0])
    out["cov"] = {
        "X": X_cov,
        "fweights": fw,
        "aweights": aw,
        "rowvar_false": np.cov(X_cov, rowvar=False),
        "rowvar_true": np.cov(X_cov, rowvar=True),
        "bias_true": np.cov(X_cov, rowvar=False, bias=True),
        "ddof_2": np.cov(X_cov, rowvar=False, ddof=2),
        "with_fweights": np.cov(X_cov, rowvar=False, fweights=fw),
        "with_aweights": np.cov(X_cov, rowvar=False, aweights=aw),
        "with_both": np.cov(X_cov, rowvar=False, fweights=fw, aweights=aw),
        "two_vec_matrix": np.cov([1.0, 2.0, 3.0, 5.0], [2.0, 4.0, 7.0, 6.0]),
        "corrcoef_two_vec": np.corrcoef([1.0, 2.0, 3.0, 5.0], [2.0, 4.0, 7.0, 6.0]),
        "corrcoef_rowvar_true": np.corrcoef(X_cov, rowvar=True),
        "corrcoef_rowvar_false": np.corrcoef(X_cov, rowvar=False),
    }

    # 3. Rows 5, 14, 15, 16, 4: iqr, quantile, prctile, Quartiles, InterquartileRange
    q_data = np.array([1.0, 2.0, 3.0, 4.0, 10.0, 11.0, 15.0, 22.0, 30.0])
    q_probs = [0.0, 0.1, 0.25, 0.3, 0.5, 0.75, 0.9, 1.0]
    q_methods = [
        "linear",
        "lower",
        "higher",
        "nearest",
        "midpoint",
        "inverted_cdf",
        "averaged_inverted_cdf",
        "closest_observation",
        "interpolated_inverted_cdf",
        "hazen",
        "weibull",
        "median_unbiased",
        "normal_unbiased",
        "harrell-davis",
        "round_outward",
        "round_inward",
        "round_nearest",
    ]
    np_only = {"lower", "higher", "nearest", "midpoint"}
    out["quantile"] = {
        "data": q_data,
        "probs": q_probs,
        "methods": {
            m: (np.quantile(q_data, q_probs, method=m) if m in np_only else st.quantile(q_data, q_probs, method=m))
            for m in q_methods
        },
    }
    out["iqr"] = {
        "data": q_data,
        "default": st.iqr(q_data),
        "rng_10_90": st.iqr(q_data, rng=(10, 90)),
        "scale_normal": st.iqr(q_data, scale="normal"),
        "scale_2_5": st.iqr(q_data, scale=2.5),
        "lower": st.iqr(q_data, interpolation="lower"),
        "hazen": st.iqr(q_data, interpolation="hazen"),
        "omit_nan": st.iqr([1.0, np.nan, 3.0, 4.0, 10.0, 11.0], nan_policy="omit"),
    }

    # 4. Rows 6, 17, 19, 23: kurtosis, rankdata, skewness, zscore
    skew_data = np.array([1.0, 2.0, 3.0, 4.0, 10.0, 15.0])
    rank_data = np.array([10.0, 20.0, 20.0, 30.0, 10.0, 40.0])
    rank_nan = np.array([10.0, np.nan, 20.0, 20.0, 5.0])
    out["moments"] = {
        "data": skew_data,
        "skew_biased": st.skew(skew_data, bias=True),
        "skew_unbiased": st.skew(skew_data, bias=False),
        "kurt_fisher_biased": st.kurtosis(skew_data, fisher=True, bias=True),
        "kurt_pearson_biased": st.kurtosis(skew_data, fisher=False, bias=True),
        "kurt_fisher_unbiased": st.kurtosis(skew_data, fisher=True, bias=False),
        "kurt_pearson_unbiased": st.kurtosis(skew_data, fisher=False, bias=False),
        "zscore_ddof0": st.zscore(skew_data, ddof=0),
        "zscore_ddof1": st.zscore(skew_data, ddof=1),
        "rank_data": rank_data,
        "rankdata": {
            m: st.rankdata(rank_data, method=m)
            for m in ["average", "min", "max", "dense", "ordinal"]
        },
        "rank_nan": rank_nan,
        "rankdata_omit": st.rankdata(rank_nan, method="average", nan_policy="omit"),
    }

    # 5. Row 39: entropy
    pk = np.array([0.2, 0.3, 0.5])
    qk = np.array([0.1, 0.4, 0.5])
    pk_unnorm = np.array([2.0, 3.0, 5.0])
    out["entropy"] = {
        "pk": pk,
        "qk": qk,
        "pk_unnorm": pk_unnorm,
        "nats": st.entropy(pk),
        "base2": st.entropy(pk, base=2),
        "base10": st.entropy(pk, base=10),
        "unnorm_nats": st.entropy(pk_unnorm),
        "kl_nats": st.entropy(pk, qk),
        "kl_base2": st.entropy(pk, qk, base=2),
    }

    # 6. Row 36: ecdf + confidence_interval
    ecdf_data = np.array([3.0, 1.0, 2.0, 2.0, 5.0, 4.0, 7.0, 2.0])
    res_ecdf = st.ecdf(ecdf_data)
    ci_lin = res_ecdf.cdf.confidence_interval(confidence_level=0.95, method="linear")
    ci_ll = res_ecdf.cdf.confidence_interval(confidence_level=0.95, method="log-log")
    out["ecdf"] = {
        "data": ecdf_data,
        "quantiles": res_ecdf.cdf.quantiles,
        "probabilities": res_ecdf.cdf.probabilities,
        "sf_probabilities": res_ecdf.sf.probabilities,
        "ci_linear_low": ci_lin.low.probabilities,
        "ci_linear_high": ci_lin.high.probabilities,
        "ci_loglog_low": ci_ll.low.probabilities,
        "ci_loglog_high": ci_ll.high.probabilities,
    }

    # 7. Rows 24, 76, 77: binned_statistic, 2d, dd
    bx = np.array([0.1, 0.2, 0.5, 0.8, 1.1, 1.5, 2.0, 2.4, 2.9])
    by = np.array([1.0, 2.5, 1.2, 3.0, 0.5, 2.2, 1.8, 2.9, 0.2])
    bv = np.array([10.0, 20.0, 30.0, 40.0, 50.0, 60.0, 70.0, 80.0, 90.0])
    bs_stats = {}
    for s in ["mean", "std", "median", "count", "sum", "min", "max"]:
        r = st.binned_statistic(bx, bv, statistic=s, bins=4, range=(0.0, 3.0))
        bs_stats[s] = {"statistic": r.statistic, "edges": r.bin_edges, "binnumber": r.binnumber}
    r2d = st.binned_statistic_2d(bx, by, bv, statistic="mean", bins=[3, 2], range=[[0.0, 3.0], [0.0, 3.0]])
    r2d_exp = st.binned_statistic_2d(
        bx, by, bv, statistic="sum", bins=[3, 2], range=[[0.0, 3.0], [0.0, 3.0]], expand_binnumbers=True
    )
    sample_dd = np.column_stack([bx, by, bx + by])
    rdd = st.binned_statistic_dd(sample_dd, bv, statistic="mean", bins=[2, 2, 2])
    out["binned"] = {
        "x": bx,
        "y": by,
        "v": bv,
        "d1": bs_stats,
        "d2": {
            "statistic": r2d.statistic,
            "x_edge": r2d.x_edge,
            "y_edge": r2d.y_edge,
            "binnumber": r2d.binnumber,
            "sum_statistic": r2d_exp.statistic,
            "expanded_binnumber": r2d_exp.binnumber,
        },
        "dd": {
            "sample": sample_dd,
            "statistic": rdd.statistic.ravel(),
            "shape": list(rdd.statistic.shape),
            "edges": [e.tolist() for e in rdd.bin_edges],
            "binnumber": rdd.binnumber,
        },
    }

    # 8. Rows 26, 82, 83, 84: boxcox family
    bc_data = np.array([1.2, 2.5, 3.1, 5.4, 7.8, 12.3, 18.5, 29.0, 45.2, 80.1])
    bc_trans, bc_lam, bc_ci = st.boxcox(bc_data, alpha=0.05)
    bc_lmbdas, bc_ppcc = st.boxcox_normplot(bc_data, -2.0, 2.0, N=15)
    out["boxcox"] = {
        "data": bc_data,
        "llf_0": st.boxcox_llf(0.0, bc_data),
        "llf_0_5": st.boxcox_llf(0.5, bc_data),
        "llf_neg0_5": st.boxcox_llf(-0.5, bc_data),
        "normmax_pearsonr": st.boxcox_normmax(bc_data, method="pearsonr"),
        "normmax_mle": st.boxcox_normmax(bc_data, method="mle"),
        "transformed_0_5": st.boxcox(bc_data, lmbda=0.5),
        "transformed_0": st.boxcox(bc_data, lmbda=0.0),
        "mle_lambda": bc_lam,
        "mle_transformed": bc_trans,
        "mle_ci": list(bc_ci),
        "normplot_lmbdas": bc_lmbdas,
        "normplot_ppcc": bc_ppcc,
    }

    # 9. Row 56: percentileofscore
    pos_data = np.array([1.0, 2.0, 3.0, 3.0, 4.0, 5.0])
    out["percentileofscore"] = {
        "data": pos_data,
        "score_3": {k: st.percentileofscore(pos_data, 3.0, kind=k) for k in ["rank", "weak", "strict", "mean"]},
        "score_2_5": {k: st.percentileofscore(pos_data, 2.5, kind=k) for k in ["rank", "weak", "strict", "mean"]},
        "score_0": {k: st.percentileofscore(pos_data, 0.0, kind=k) for k in ["rank", "weak", "strict", "mean"]},
        "score_6": {k: st.percentileofscore(pos_data, 6.0, kind=k) for k in ["rank", "weak", "strict", "mean"]},
    }

    # 10. Row 50: median_abs_deviation
    mad_data = np.array([1.0, 0.0, 7.0, 9.0, 3.0, 12.0, 5.0])
    out["mad"] = {
        "data": mad_data,
        "raw": st.median_abs_deviation(mad_data),
        "normal": st.median_abs_deviation(mad_data, scale="normal"),
        "scale_2": st.median_abs_deviation(mad_data, scale=2.0),
        "center_mean": st.median_abs_deviation(mad_data, center=np.mean),
        "omit_nan": st.median_abs_deviation([1.0, np.nan, 7.0, 9.0, 3.0], nan_policy="omit"),
    }

    # 11. Row 74: bayes_mvs
    bm_data = np.array([6.0, 9.0, 12.0, 7.0, 8.0, 8.0, 13.0])
    m90, v90, s90 = st.bayes_mvs(bm_data, alpha=0.90)
    m95, v95, s95 = st.bayes_mvs(bm_data, alpha=0.95)
    out["bayes_mvs"] = {
        "data": bm_data,
        "alpha90": {
            "mean": {"statistic": m90.statistic, "minmax": list(m90.minmax)},
            "var": {"statistic": v90.statistic, "minmax": list(v90.minmax)},
            "std": {"statistic": s90.statistic, "minmax": list(s90.minmax)},
        },
        "alpha95": {
            "mean": {"statistic": m95.statistic, "minmax": list(m95.minmax)},
            "var": {"statistic": v95.statistic, "minmax": list(v95.minmax)},
            "std": {"statistic": s95.statistic, "minmax": list(s95.minmax)},
        },
    }

    # 12. Row 67: statsAbs (folded normal = |Normal(mu, sigma)|)
    fn_mu, fn_sigma = 1.5, 2.0
    fn = st.foldnorm(c=abs(fn_mu) / fn_sigma, scale=fn_sigma)
    out["statsAbs"] = {
        "mu": fn_mu,
        "sigma": fn_sigma,
        "pdf_1": fn.pdf(1.0),
        "pdf_3": fn.pdf(3.0),
        "cdf_1": fn.cdf(1.0),
        "cdf_3": fn.cdf(3.0),
        "quantile_0_5": fn.ppf(0.5),
        "quantile_0_9": fn.ppf(0.9),
        "mean": fn.mean(),
        "variance": fn.var(),
    }

    # 13. Row 35: Dendrogram linkage
    pts_d = np.array([[0.0, 0.0], [0.5, 0.2], [5.0, 5.0], [5.4, 5.1], [2.5, 2.0]])
    out["dendrogram"] = {
        "points": pts_d,
        "methods": {
            m: sch.linkage(pts_d, method=m)
            for m in ["single", "complete", "average", "ward", "weighted", "centroid", "median"]
        },
    }

    # 14. Rows 11 & 13: mldivide & mrdivide
    A_sq = np.array([[3.0, 1.0], [1.0, 2.0]])
    b_sq = np.array([9.0, 8.0])
    A_over = np.array([[1.0, 1.0], [1.0, 2.0], [1.0, 3.0], [1.0, 4.0]])
    b_over = np.array([6.0, 5.0, 7.0, 10.0])
    A_mr = np.array([[2.0, 4.0, 6.0], [1.0, 3.0, 5.0]])
    B_mr = np.array([[1.0, 2.0, 1.0], [0.0, 1.0, 2.0]])
    out["div"] = {
        "A_sq": A_sq,
        "b_sq": b_sq,
        "mldivide_sq": np.linalg.solve(A_sq, b_sq),
        "A_over": A_over,
        "b_over": b_over,
        "mldivide_over": np.linalg.lstsq(A_over, b_over, rcond=None)[0],
        "A_mr": A_mr,
        "B_mr": B_mr,
        "mrdivide": np.linalg.lstsq(B_mr.T, A_mr.T, rcond=None)[0].T,
    }

    # 15. Rows 22 & 66: xcorr & xcov (MATLAB definition)
    xc_x = np.array([1.0, 2.0, 3.0, 4.0])
    xc_y = np.array([2.0, -1.0, 0.5, 3.0])
    raw_xc = np.correlate(xc_x, xc_y, mode="full")
    # Note: numpy.correlate(x, y, 'full')[k] = sum_n x[n + lag] * y[n] where lag = k - (N - 1)
    N_xc = len(xc_x)
    lags_xc = list(range(-(N_xc - 1), N_xc))
    raw_xcov = np.correlate(xc_x - xc_x.mean(), xc_y - xc_y.mean(), mode="full")
    out["xcorr"] = {
        "x": xc_x,
        "y": xc_y,
        "lags": lags_xc,
        "none": raw_xc,
        "biased": raw_xc / N_xc,
        "unbiased": [raw_xc[i] / (N_xc - abs(lags_xc[i])) for i in range(len(lags_xc))],
        "coeff": raw_xc / math.sqrt(float(np.sum(xc_x**2) * np.sum(xc_y**2))),
        "xcov_none": raw_xcov,
    }

    # 16. Row 34 & Row 72: Cumulant & AugmentedSymmetricPolynomial (exact SymPy)
    sym_x = [1, 2, 4, 7, 10]
    n_s = len(sym_x)
    mu1 = sp.Rational(sum(sym_x), n_s)
    mus = [sp.Rational(1)] + [
        sp.Rational(sum((sp.Integer(v) - mu1) ** k for v in sym_x), n_s) for k in range(1, 6)
    ]
    kappas = [sp.Integer(0), mu1]
    c_kappas = [sp.Integer(0), sp.Integer(0)]
    for r in range(2, 6):
        val = mus[r] - sum(sp.binomial(r - 1, m - 1) * c_kappas[m] * mus[r - m] for m in range(2, r))
        c_kappas.append(val)
        kappas.append(val)

    def exact_aug(part, arr):
        k = len(part)
        total = 0
        from itertools import permutations
        for idxs in permutations(range(len(arr)), k):
            prod = 1
            for p, idx in zip(part, idxs):
                prod *= arr[idx] ** p
            total += prod
        return total

    out["symbolic"] = {
        "data": sym_x,
        "cumulants_1_to_5": [float(kappas[r]) for r in range(1, 6)],
        "aug_2": exact_aug([2], sym_x),
        "aug_1_1": exact_aug([1, 1], sym_x),
        "aug_2_1": exact_aug([2, 1], sym_x),
        "aug_1_1_1": exact_aug([1, 1, 1], sym_x),
        "aug_3_1_1": exact_aug([3, 1, 1], sym_x),
    }

    # 17. Row 73: BarlowProschanImportance (exact SymPy integration)
    t_sym = sp.Symbol("t", positive=True)
    rates = [sp.Rational(1, 2), sp.Rational(1), sp.Rational(3, 2)]
    R = [sp.exp(-lam * t_sym) for lam in rates]
    F = [1 - r for r in R]
    f = [lam * sp.exp(-lam * t_sym) for lam in rates]
    bp_series = [float(r / sum(rates)) for r in rates]
    bp_parallel = [
        float(sp.integrate(sp.prod(F[j] for j in range(3) if j != i) * f[i], (t_sym, 0, sp.oo)))
        for i in range(3)
    ]
    # 2-out-of-3: component i critical iff exactly 1 of the other 2 is working
    bp_2of3 = []
    for i in range(3):
        others = [j for j in range(3) if j != i]
        a, b = others[0], others[1]
        crit = R[a] * F[b] + F[a] * R[b]
        bp_2of3.append(float(sp.integrate(crit * f[i], (t_sym, 0, sp.oo))))
    out["barlow_proschan"] = {
        "rates": [float(r) for r in rates],
        "series": bp_series,
        "parallel": bp_parallel,
        "two_of_three": bp_2of3,
    }

    # 18. Row 54: partialcorr (exact residual + Student-t p-value)
    P_mat = np.array(
        [
            [1.0, 2.1, 0.5, 3.0],
            [2.0, 3.9, 1.2, 2.8],
            [3.0, 6.2, 2.1, 4.1],
            [4.0, 7.8, 2.8, 3.9],
            [5.0, 10.3, 4.0, 5.2],
            [6.0, 11.7, 4.9, 4.8],
            [7.0, 14.2, 5.5, 6.1],
            [8.0, 15.9, 6.8, 5.7],
        ]
    )
    Z_pc = np.column_stack([np.ones(len(P_mat)), P_mat[:, 2], P_mat[:, 3]])
    ex = P_mat[:, 0] - Z_pc @ np.linalg.lstsq(Z_pc, P_mat[:, 0], rcond=None)[0]
    ey = P_mat[:, 1] - Z_pc @ np.linalg.lstsq(Z_pc, P_mat[:, 1], rcond=None)[0]
    r_pc = float(np.corrcoef(ex, ey)[0, 1])
    df_pc = len(P_mat) - 2 - 2
    t_pc = r_pc * math.sqrt(df_pc / (1 - r_pc * r_pc))
    p_pc = float(2 * st.t.sf(abs(t_pc), df_pc))
    out["partialcorr"] = {
        "matrix": P_mat,
        "rho_01_given_23": r_pc,
        "pval_01_given_23": p_pc,
    }

    # 19. Row 33: crosstab (uncorrected Pearson chi2)
    ct_x = ["A", "A", "A", "B", "B", "B", "B", "A", "B", "A", "B", "B"]
    ct_y = [1, 1, 2, 1, 2, 2, 2, 1, 2, 2, 1, 2]
    ct_tbl = np.array([[3, 2], [2, 5]])
    chi2_res = st.chi2_contingency(ct_tbl, correction=False)
    out["crosstab"] = {
        "x": ct_x,
        "y": ct_y,
        "table": ct_tbl,
        "chi2": float(chi2_res.statistic),
        "pValue": float(chi2_res.pvalue),
    }

    # 20. Row 79 & 80 & 68 & 81: BiweightLocation, BiweightMidvariance, AbsoluteCorrelation, BlomqvistBeta
    bw_x = np.array([-100.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 200.0])
    # Exact iterative BiweightLocation (c=6)
    loc = float(np.median(bw_x))
    for _ in range(100):
        mad_v = float(np.median(np.abs(bw_x - loc)))
        u = (bw_x - loc) / (6.0 * mad_v)
        mask = np.abs(u) < 1.0
        w = np.where(mask, (1.0 - u * u) ** 2, 0.0)
        nxt = float(np.sum(w * bw_x) / np.sum(w))
        if abs(nxt - loc) < 1e-14:
            loc = nxt
            break
        loc = nxt
    med_bw = float(np.median(bw_x))
    mad_bw = float(np.median(np.abs(bw_x - med_bw)))
    u9 = (bw_x - med_bw) / (9.0 * mad_bw)
    m9 = np.abs(u9) < 1.0
    bmv = float(
        len(bw_x)
        * np.sum(np.where(m9, (bw_x - med_bw) ** 2 * (1.0 - u9**2) ** 4, 0.0))
        / (np.sum(np.where(m9, (1.0 - u9**2) * (1.0 - 5.0 * u9**2), 0.0)) ** 2)
    )
    ac_u = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    ac_v = np.array([2.0, 1.0, 4.0, 3.0, 6.0])
    beta_v = float(
        np.corrcoef(np.sign(ac_u - np.median(ac_u)), np.sign(ac_v - np.median(ac_v)))[0, 1]
    )
    out["wolfram_robust"] = {
        "bw_x": bw_x,
        "biweight_location_c6": loc,
        "biweight_midvariance_c9": bmv,
        "ac_u": ac_u,
        "ac_v": ac_v,
        "absolute_correlation": float(np.mean(ac_u * ac_v)),
        "blomqvist_beta": beta_v,
    }

    # 21. Row 61: SpatialMedian via scipy.optimize.minimize
    sm_pts = np.array([[0.0, 0.0], [1.0, 0.0], [0.0, 1.0], [2.0, 3.0], [1.5, 0.5]])
    sm_res = so.minimize(
        lambda p: float(np.sum(np.linalg.norm(sm_pts - p, axis=1))),
        sm_pts.mean(axis=0),
        method="BFGS",
        tol=1e-13,
    )
    out["spatial_median"] = {"points": sm_pts, "median": sm_res.x}

    # 22. Row 45: KDE normal kernel reference via scipy.stats.gaussian_kde (bandwidth = scott)
    kde_data = np.array([1.0, 1.5, 2.0, 2.2, 3.5, 4.0, 4.1, 5.0])
    kde_grid = np.array([0.0, 1.5, 2.5, 3.5, 5.0])
    gk = st.gaussian_kde(kde_data, bw_method="scott")
    h_scott = float(gk.factor * np.std(kde_data, ddof=1))
    out["kde"] = {
        "data": kde_data,
        "grid": kde_grid,
        "scott_bandwidth": h_scott,
        "scott_density": gk(kde_grid),
    }

    dest = Path(__file__).with_name("descriptive-1683-ref.json")
    dest.write_text(json.dumps(clean(out), indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {dest} ({dest.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
