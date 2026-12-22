#!/usr/bin/env python3
"""
Differential reference oracle generator for #1684 (STAT-4-p2).

Generates `statistics/tests/descriptive-1684-ref.json` using installed
NumPy, SciPy, SymPy, and mpmath engines with recorded engine versions.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import mpmath
import numpy as np
import scipy
from scipy import stats
import sympy as sp


def _sym_exact(expr: sp.Expr) -> float | str:
    if expr is sp.zoo or expr is sp.oo:
        return "Infinity"
    val = float(sp.N(expr, 30))
    if math.isinf(val):
        return "Infinity" if val > 0 else "-Infinity"
    return val


def _json_float(v: float) -> float | None:
    f = float(v)
    return None if not math.isfinite(f) else f


def _hoeffding_d_exact(x: list[float], y: list[float]) -> float:
    """Exact Hoeffding's D via SymPy rationals matching Wolfram Language HoeffdingD."""
    n = len(x)
    rx = stats.rankdata(x, method="average")
    ry = stats.rankdata(y, method="average")
    R = [sp.Rational(int(round(2 * r)), 2) for r in rx]
    S = [sp.Rational(int(round(2 * r)), 2) for r in ry]
    Q = []
    for i in range(n):
        c_lt = sum(1 for j in range(n) if j != i and x[j] < x[i] and y[j] < y[i])
        c_eq_both = sum(1 for j in range(n) if j != i and x[j] == x[i] and y[j] == y[i])
        c_eq_x = sum(1 for j in range(n) if j != i and x[j] == x[i] and y[j] < y[i])
        c_eq_y = sum(1 for j in range(n) if j != i and x[j] < x[i] and y[j] == y[i])
        Q.append(1 + c_lt + sp.Rational(1, 4) * c_eq_both + sp.Rational(1, 2) * (c_eq_x + c_eq_y))
    D1 = sum((Q[i] - 1) * (Q[i] - 2) for i in range(n))
    D2 = sum((R[i] - 1) * (R[i] - 2) * (S[i] - 1) * (S[i] - 2) for i in range(n))
    D3 = sum((R[i] - 2) * (S[i] - 2) * (Q[i] - 1) for i in range(n))
    num = 30 * ((n - 2) * (n - 3) * D1 + D2 - 2 * (n - 2) * D3)
    den = n * (n - 1) * (n - 2) * (n - 3) * (n - 4)
    return float(sp.N(sp.Rational(num, den), 30))


def _reliability_oracle() -> dict:
    """Exact symbolic reliability importance measures via SymPy multilinear polynomials."""
    p1, p2, p3 = sp.symbols("p1 p2 p3")
    probs = [sp.Rational(9, 10), sp.Rational(8, 10), sp.Rational(7, 10)]
    subs = {p1: probs[0], p2: probs[1], p3: probs[2]}

    # Series: p1*p2*p3
    h_series = p1 * p2 * p3
    # Parallel: 1 - (1-p1)(1-p2)(1-p3)
    h_parallel = 1 - (1 - p1) * (1 - p2) * (1 - p3)
    # 2-of-3: p1*p2 + p1*p3 + p2*p3 - 2*p1*p2*p3
    h_2of3 = p1 * p2 + p1 * p3 + p2 * p3 - 2 * p1 * p2 * p3

    def eval_measures(h: sp.Expr, syms: list[sp.Symbol], pvals: list[sp.Rational], min_cuts: list[list[int]]) -> dict:
        R = h.subs(subs)
        F = 1 - R
        birn = [sp.diff(h, s).subs(subs) for s in syms]
        crit_fail = [birn[i] * (1 - pvals[i]) / F for i in range(len(syms))]
        crit_succ = [birn[i] * pvals[i] / R for i in range(len(syms))]
        imp = [(h.subs(s, 1).subs(subs) - R) for s in syms]
        # RAW ratio: (1 - h(0_i, p)) / (1 - R)
        raw_ratio = [(1 - h.subs(s, 0).subs(subs)) / F for s in syms]
        # RRW ratio: (1 - R) / (1 - h(1_i, p))
        rrw_ratio = [F / (1 - h.subs(s, 1).subs(subs)) for s in syms]
        # Structural: Birnbaum evaluated at p_j = 1/2
        half_subs = {s: sp.Rational(1, 2) for s in syms}
        struct = [sp.diff(h, s).subs(half_subs) for s in syms]
        # Fussell-Vesely: P(union of min cut sets containing i) / F
        fv = []
        for i in range(len(syms)):
            cuts_i = [c for c in min_cuts if i in c]
            n = len(syms)
            prob_union = sp.Integer(0)
            for mask in range(1 << n):
                failed = {k for k in range(n) if ((mask >> k) & 1) == 0}
                if any(set(c).issubset(failed) for c in cuts_i):
                    term = sp.Integer(1)
                    for k in range(n):
                        term *= pvals[k] if ((mask >> k) & 1) else (1 - pvals[k])
                    prob_union += term
            fv.append(prob_union / F)

        return {
            "R": _sym_exact(R),
            "criticality_failure": [_sym_exact(v) for v in crit_fail],
            "criticality_success": [_sym_exact(v) for v in crit_succ],
            "fussell_vesely": [_sym_exact(v) for v in fv],
            "improvement": [_sym_exact(v) for v in imp],
            "risk_achievement": [_sym_exact(v) for v in raw_ratio],
            "risk_reduction": [_sym_exact(v) for v in rrw_ratio],
            "structural": [_sym_exact(v) for v in struct],
        }

    return {
        "reliabilities": [0.9, 0.8, 0.7],
        "series": eval_measures(h_series, [p1, p2, p3], probs, [[0], [1], [2]]),
        "parallel": eval_measures(h_parallel, [p1, p2, p3], probs, [[0, 1, 2]]),
        "two_of_three": eval_measures(h_2of3, [p1, p2, p3], probs, [[0, 1], [0, 2], [1, 2]]),
    }


def main() -> None:
    x = [1.5, 2.3, 4.1, 3.7, 5.2, 6.8, 2.9, 4.5, 7.1, 3.3]
    x_arr = np.array(x, dtype=float)
    w = [1.0, 2.0, 1.5, 1.0, 3.0, 2.5, 1.0, 1.5, 2.0, 1.0]
    x_out = [1.0, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 50.0, -40.0]

    # Moments & dispersion
    kstat_ref = {str(k): float(stats.kstat(x_arr, k)) for k in (1, 2, 3, 4)}
    kstatvar_ref = {str(k): float(stats.kstatvar(x_arr, k)) for k in (1, 2)}
    expectile_ref = {
        "alphas": {str(a): float(stats.expectile(x_arr, alpha=a)) for a in (0.1, 0.25, 0.5, 0.75, 0.9)},
        "weighted_03": float(stats.expectile(x_arr, alpha=0.3, weights=w)),
    }
    lmom_std = [float(v) for v in stats.lmoment(x_arr, order=[1, 2, 3, 4], standardize=True)]
    lmom_raw = [float(v) for v in stats.lmoment(x_arr, order=[1, 2, 3, 4], standardize=False)]

    cf_def = stats.cumfreq(x_arr, numbins=5)
    cf_lim = stats.cumfreq(x_arr, numbins=4, defaultreallimits=(1.0, 9.0))
    rf_def = stats.relfreq(x_arr, numbins=5)
    rf_lim = stats.relfreq(x_arr, numbins=4, defaultreallimits=(1.0, 9.0))

    sap_ref = {
        "fraction_25": float(stats.scoreatpercentile(x_arr, 25, interpolation_method="fraction")),
        "lower_25": float(stats.scoreatpercentile(x_arr, 25, interpolation_method="lower")),
        "higher_25": float(stats.scoreatpercentile(x_arr, 25, interpolation_method="higher")),
        "fraction_70": float(stats.scoreatpercentile(x_arr, 70, interpolation_method="fraction")),
        "limited_50": float(stats.scoreatpercentile(x_arr, 50, limit=(2.0, 6.0))),
    }

    sc = stats.sigmaclip(x_out, low=2.0, high=2.0)
    ob_g1 = [10.0, 12.0, 15.0, 11.0, 14.0]
    ob_g2 = [20.0, 25.0, 22.0, 28.0, 24.0, 21.0]
    ob_res = stats.obrientransform(ob_g1, ob_g2)

    # Exact SymPy Wolfram moments/dispersion
    x_rat = [sp.Rational(str(v)) for v in x]
    contraharmonic_p2 = _sym_exact(sum(v**2 for v in x_rat) / sum(x_rat))
    contraharmonic_p3 = _sym_exact(sum(v**3 for v in x_rat) / sum(v**2 for v in x_rat))
    fact_moments = {
        str(r): _sym_exact(sum(sp.ff(v, r) for v in x_rat) / len(x_rat)) for r in (0, 1, 2, 3)
    }
    pow_sym = {str(r): _sym_exact(sum(v**r for v in x_rat)) for r in (0, 1, 2, 3, 4)}

    # Exact Rousseeuw-Croux Qn and Sn
    xs = sorted(x)
    n = len(xs)
    diffs = sorted(abs(xs[i] - xs[j]) for i in range(n) for j in range(i + 1, n))
    h_rc = n // 2 + 1
    k_qn = h_rc * (h_rc - 1) // 2
    qn_const = float(1 / (mpmath.sqrt(2) * mpmath.sqrt(2) * mpmath.erfinv(2 * mpmath.mpf("0.625") - 1)))
    qn_c10 = 0.72014
    qn_val = qn_const * qn_c10 * diffs[k_qn - 1]
    medians_i = []
    for i in range(n):
        row_d = sorted(abs(xs[i] - xs[j]) for j in range(n) if j != i)
        # high median of n-1 values: index floor(n/2) - 1 (0-based) -> wait: R/Wolfram high median = order ceil((n-1)/2) or floor(n/2)
        medians_i.append(row_d[(n - 1) // 2])
    medians_i.sort()
    sn_low = medians_i[(n + 1) // 2 - 1]
    sn_c10 = 1.0  # Rousseeuw & Croux (1993) Table 2: c_n = 1 for even n >= 10
    sn_val = 1.1926 * sn_c10 * sn_low

    # Association & plots
    ax = [1.0, 2.0, 2.0, 4.0, 5.0, 6.0, 7.0, 8.0]
    ay = [1.0, 3.0, 2.0, 4.0, 4.0, 7.0, 6.0, 9.0]
    kt_b = stats.kendalltau(ax, ay, variant="b")
    kt_c = stats.kendalltau(ax, ay, variant="c")
    # Count concordant/discordant pairs directly
    C = D = 0
    for i in range(len(ax)):
        for j in range(i + 1, len(ax)):
            s = (ax[i] - ax[j]) * (ay[i] - ay[j])
            if s > 0:
                C += 1
            elif s < 0:
                D += 1
    gamma_gk = (C - D) / (C + D)
    tau_a = (C - D) / (len(ax) * (len(ax) - 1) / 2)

    hx = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
    hy_mon = [2.0, 4.0, 6.0, 8.0, 10.0, 12.0, 14.0, 16.0]
    hy_quad = [16.0, 9.0, 4.0, 1.0, 0.0, 1.0, 4.0, 9.0]
    hoeffding_ref = {
        "monotone": _hoeffding_d_exact(hx, hy_mon),
        "quadratic": _hoeffding_d_exact(hx, hy_quad),
        "tied": _hoeffding_d_exact(ax, ay),
    }

    # PillaiTrace via SymPy exact rational matrix arithmetic
    M1 = sp.Matrix([[1, 2], [2, 3], [3, 5], [4, 4], [5, 7], [6, 8]])
    M2 = sp.Matrix([[2, 1], [3, 4], [6, 5], [5, 6], [8, 7], [10, 11]])

    def sym_cov(A: sp.Matrix, B: sp.Matrix) -> sp.Matrix:
        nr = A.rows
        mA = sp.Matrix([[sum(A.col(j)) / nr for j in range(A.cols)]])
        mB = sp.Matrix([[sum(B.col(j)) / nr for j in range(B.cols)]])
        Ac = A - sp.ones(nr, 1) * mA
        Bc = B - sp.ones(nr, 1) * mB
        return (Ac.T * Bc) / (nr - 1)

    S11 = sym_cov(M1, M1)
    S12 = sym_cov(M1, M2)
    S22 = sym_cov(M2, M2)
    S21 = sym_cov(M2, M1)
    pillai_2mat = _sym_exact((S11.inv() * S12 * S22.inv() * S21).trace())
    H_mat = sp.Matrix([[4, 1], [1, 3]])
    E_mat = sp.Matrix([[6, 2], [2, 5]])
    pillai_manova = _sym_exact((H_mat * (H_mat + E_mat).inv()).trace())

    # Probplot, ppcc_plot, ppcc_max
    (osm_n, osr_n), (slope_n, intercept_n, r_n) = stats.probplot(x_arr, dist="norm")
    (osm_e, osr_e), (slope_e, intercept_e, r_e) = stats.probplot(x_arr, dist="expon")
    ppcc_shapes, ppcc_vals = stats.ppcc_plot(x_arr, -1.0, 2.0, N=15)
    ppcc_best = float(stats.ppcc_max(x_arr, brack=(-1.0, 2.0)))

    # Distributions, differential_entropy, directional_stats, estimated_cdf, exp/log, logrank, mvsdist, order_statistic, sobol
    de_ref = {
        m: float(stats.differential_entropy(x_arr, method=m))
        for m in ("auto", "vasicek", "van es", "ebrahimi", "correa")
    }
    de_ref["vasicek_base2"] = float(stats.differential_entropy(x_arr, method="vasicek", base=2.0))

    u2 = np.array([[1.0, 0.0], [0.0, 1.0], [math.sqrt(0.5), math.sqrt(0.5)], [0.8, 0.6]])
    ds2 = stats.directional_stats(u2)
    u3 = np.array([[1.0, 0.0, 0.0], [0.6, 0.8, 0.0], [0.6, 0.0, 0.8], [0.8, 0.6, 0.0]])
    ds3 = stats.directional_stats(u3)

    ecdf_u = stats.ecdf(x_arr)
    ecdf_u_ci = ecdf_u.cdf.confidence_interval(confidence_level=0.95)
    cens = stats.CensoredData(uncensored=[1.0, 2.0, 4.0, 5.0, 8.0], right=[3.0, 6.0, 9.0])
    ecdf_c = stats.ecdf(cens)
    ecdf_c_ci = ecdf_c.cdf.confidence_interval(confidence_level=0.95)

    # stats.exp / stats.log
    norm_rv = stats.Normal(mu=0.5, sigma=0.4)
    exp_rv = stats.exp(norm_rv)
    log_back = stats.log(exp_rv)
    exp_pts = [0.5, 1.0, 2.0, 3.5]
    exp_probs = [0.1, 0.5, 0.9]
    stats_exp_ref = {
        "mean": float(exp_rv.mean()),
        "variance": float(exp_rv.variance()),
        "pdf": [float(exp_rv.pdf(t)) for t in exp_pts],
        "cdf": [float(exp_rv.cdf(t)) for t in exp_pts],
        "icdf": [float(exp_rv.icdf(p)) for p in exp_probs],
        "log_back_pdf": [float(log_back.pdf(t)) for t in [-0.2, 0.5, 1.1]],
        "log_back_cdf": [float(log_back.cdf(t)) for t in [-0.2, 0.5, 1.1]],
    }

    # logrank
    lr_x = [6.0, 6.0, 6.0, 7.0, 10.0, 13.0, 16.0, 22.0, 23.0]
    lr_y = [1.0, 1.0, 2.0, 2.0, 3.0, 4.0, 4.0, 5.0, 5.0, 8.0, 8.0, 8.0, 8.0, 11.0, 11.0, 12.0, 12.0, 15.0, 17.0, 22.0, 23.0]
    lr_u = stats.logrank(lr_x, lr_y)
    lr_u_less = stats.logrank(lr_x, lr_y, alternative="less")
    lr_cx = stats.CensoredData(uncensored=lr_x, right=[6.0, 9.0, 10.0, 11.0, 17.0, 19.0, 20.0, 25.0, 32.0, 32.0, 34.0, 35.0])
    lr_c = stats.logrank(lr_cx, lr_y)

    # mvsdist
    m_d, v_d, s_d = stats.mvsdist(x_arr)
    mvs_ref = {
        "mean_dist": {
            "mean": float(m_d.mean()),
            "var": float(m_d.var()),
            "pdf": float(m_d.pdf(4.0)),
            "cdf": float(m_d.cdf(4.5)),
            "ppf": float(m_d.ppf(0.9)),
            "interval_90": [float(v) for v in m_d.interval(0.9)],
        },
        "var_dist": {
            "mean": float(v_d.mean()),
            "var": float(v_d.var()),
            "pdf": float(v_d.pdf(3.0)),
            "cdf": float(v_d.cdf(4.0)),
            "ppf": float(v_d.ppf(0.9)),
            "interval_90": [float(v) for v in v_d.interval(0.9)],
        },
        "std_dist": {
            "mean": float(s_d.mean()),
            "var": float(s_d.var()),
            "pdf": float(s_d.pdf(1.8)),
            "cdf": float(s_d.cdf(2.0)),
            "ppf": float(s_d.ppf(0.9)),
            "interval_90": [float(v) for v in s_d.interval(0.9)],
        },
    }

    # order_statistic
    os_rv = stats.order_statistic(stats.Normal(mu=0.0, sigma=1.0), r=2, n=5)
    order_stat_ref = {
        "pdf": [float(os_rv.pdf(t)) for t in [-1.5, -0.5, 0.0, 0.8]],
        "cdf": [float(os_rv.cdf(t)) for t in [-1.5, -0.5, 0.0, 0.8]],
        "icdf": [float(os_rv.icdf(p)) for p in [0.1, 0.5, 0.9]],
        "mean": float(os_rv.mean()),
        "variance": float(os_rv.variance()),
    }

    # Exact Ishigami Sobol indices (a=7, b=0.1) on [-pi, pi]^3
    a_ish, b_ish = 7.0, 0.1
    V1 = 0.5 * (1.0 + b_ish * (math.pi**4) / 5.0) ** 2
    V2 = (a_ish**2) / 8.0
    V13 = 0.5 * (b_ish**2) * (math.pi**8) * (1.0 / 9.0 - 1.0 / 25.0)
    V_tot = V1 + V2 + V13
    ishigami_ref = {
        "first_order": [V1 / V_tot, V2 / V_tot, 0.0],
        "total_order": [(V1 + V13) / V_tot, V2 / V_tot, V13 / V_tot],
    }

    payload = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mpmath.__version__,
        },
        "inputs": {
            "x": x,
            "w": w,
            "x_out": x_out,
            "ob_g1": ob_g1,
            "ob_g2": ob_g2,
            "ax": ax,
            "ay": ay,
            "hx": hx,
            "hy_mon": hy_mon,
            "hy_quad": hy_quad,
            "M1": [[int(M1[i, j]) for j in range(M1.cols)] for i in range(M1.rows)],
            "M2": [[int(M2[i, j]) for j in range(M2.cols)] for i in range(M2.rows)],
            "lr_x": lr_x,
            "lr_y": lr_y,
        },
        "kstat": kstat_ref,
        "kstatvar": kstatvar_ref,
        "expectile": expectile_ref,
        "lmoment": {"standardized": lmom_std, "raw": lmom_raw},
        "cumfreq": {
            "default": {
                "cumcount": [float(v) for v in cf_def.cumcount],
                "lowerlimit": float(cf_def.lowerlimit),
                "binsize": float(cf_def.binsize),
                "extrapoints": int(cf_def.extrapoints),
            },
            "limited": {
                "cumcount": [float(v) for v in cf_lim.cumcount],
                "lowerlimit": float(cf_lim.lowerlimit),
                "binsize": float(cf_lim.binsize),
                "extrapoints": int(cf_lim.extrapoints),
            },
        },
        "relfreq": {
            "default": {
                "frequency": [float(v) for v in rf_def.frequency],
                "lowerlimit": float(rf_def.lowerlimit),
                "binsize": float(rf_def.binsize),
                "extrapoints": int(rf_def.extrapoints),
            },
            "limited": {
                "frequency": [float(v) for v in rf_lim.frequency],
                "lowerlimit": float(rf_lim.lowerlimit),
                "binsize": float(rf_lim.binsize),
                "extrapoints": int(rf_lim.extrapoints),
            },
        },
        "scoreatpercentile": sap_ref,
        "sigmaclip": {
            "clipped": [float(v) for v in sc.clipped],
            "lower": float(sc.lower),
            "upper": float(sc.upper),
        },
        "obrientransform": [[float(v) for v in arr] for arr in ob_res],
        "contraharmonic": {"p2": contraharmonic_p2, "p3": contraharmonic_p3},
        "factorial_moment": fact_moments,
        "power_symmetric": pow_sym,
        "qn_dispersion": qn_val,
        "sn_dispersion": sn_val,
        "kendall": {
            "tau_b": float(kt_b.statistic),
            "p_b": float(kt_b.pvalue),
            "tau_c": float(kt_c.statistic),
            "p_c": float(kt_c.pvalue),
            "tau_a": tau_a,
            "gamma": gamma_gk,
        },
        "hoeffding_d": hoeffding_ref,
        "pillai_trace": {"two_matrix": pillai_2mat, "manova": pillai_manova},
        "probplot": {
            "norm": {
                "osm": [float(v) for v in osm_n],
                "osr": [float(v) for v in osr_n],
                "slope": float(slope_n),
                "intercept": float(intercept_n),
                "r": float(r_n),
            },
            "expon": {
                "osm": [float(v) for v in osm_e],
                "osr": [float(v) for v in osr_e],
                "slope": float(slope_e),
                "intercept": float(intercept_e),
                "r": float(r_e),
            },
        },
        "ppcc": {
            "shapes": [float(v) for v in ppcc_shapes],
            "values": [float(v) for v in ppcc_vals],
            "max": ppcc_best,
        },
        "differential_entropy": de_ref,
        "directional_stats": {
            "u2": u2.tolist(),
            "u2_mean_direction": [float(v) for v in ds2.mean_direction],
            "u2_mrl": float(ds2.mean_resultant_length),
            "u3": u3.tolist(),
            "u3_mean_direction": [float(v) for v in ds3.mean_direction],
            "u3_mrl": float(ds3.mean_resultant_length),
        },
        "estimated_cdf": {
            "uncensored": {
                "quantiles": [float(v) for v in ecdf_u.cdf.quantiles],
                "probabilities": [float(v) for v in ecdf_u.cdf.probabilities],
                "ci_low": [_json_float(v) for v in ecdf_u_ci.low.probabilities],
                "ci_high": [_json_float(v) for v in ecdf_u_ci.high.probabilities],
            },
            "censored": {
                "quantiles": [float(v) for v in ecdf_c.cdf.quantiles],
                "probabilities": [float(v) for v in ecdf_c.cdf.probabilities],
                "ci_low": [_json_float(v) for v in ecdf_c_ci.low.probabilities],
                "ci_high": [_json_float(v) for v in ecdf_c_ci.high.probabilities],
            },
        },
        "stats_exp_log": stats_exp_ref,
        "logrank": {
            "uncensored_two_sided": {"statistic": float(lr_u.statistic), "pvalue": float(lr_u.pvalue)},
            "uncensored_less": {"statistic": float(lr_u_less.statistic), "pvalue": float(lr_u_less.pvalue)},
            "censored_two_sided": {"statistic": float(lr_c.statistic), "pvalue": float(lr_c.pvalue)},
        },
        "mvsdist": mvs_ref,
        "order_statistic": order_stat_ref,
        "sobol_ishigami": ishigami_ref,
        "reliability": _reliability_oracle(),
    }

    out_path = Path(__file__).with_name("descriptive-1684-ref.json")
    out_path.write_text(json.dumps(payload, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
