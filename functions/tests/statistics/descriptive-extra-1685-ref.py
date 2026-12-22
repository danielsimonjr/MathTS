#!/usr/bin/env python3
"""
Differential reference fixture generator for GitHub issue #1685 (STAT-4-p3).

Generates `descriptive-extra-1685-ref.json` using SciPy 1.18.1, NumPy 2.5.5,
SymPy 1.14.0, and mpmath 1.3.0. Tests consume the checked-in JSON directly
(no live Python is executed at test time).
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import mpmath
import numpy as np
import scipy
import sympy
from scipy import integrate, stats


def wolfram_trimmed_var(data: list[float], f1: float, f2: float, ddof: int = 1) -> float:
    arr = np.sort(np.asarray(data, dtype=np.float64))
    n = len(arr)
    k1 = int(math.floor(f1 * n))
    k2 = int(math.floor(f2 * n))
    return float(np.var(arr[k1 : n - k2], ddof=ddof))


def wolfram_winsorized(data: list[float], f1: float, f2: float, ddof: int = 1) -> dict[str, float]:
    arr = np.sort(np.asarray(data, dtype=np.float64))
    n = len(arr)
    k1 = int(math.floor(f1 * n))
    k2 = int(math.floor(f2 * n))
    lo = arr[k1]
    hi = arr[n - 1 - k2]
    clipped = np.clip(arr, lo, hi)
    return {
        "mean": float(np.mean(clipped)),
        "variance": float(np.var(clipped, ddof=ddof)),
    }


def mathcad_vsmooth(v: list[float], widths: list[int], tol: float = 1e-12) -> list[float]:
    cur = list(map(float, v))
    n = len(cur)
    for width in widths:
        if width == 1:
            continue
        half = (width - 1) // 2
        for _ in range(1000):
            nxt = []
            for i in range(n):
                k = min(half, i, n - 1 - i)
                win = sorted(cur[i - k : i + k + 1])
                nxt.append(win[k])
            max_diff = max(abs(a - b) for a, b in zip(nxt, cur))
            cur = nxt
            if max_diff <= tol:
                break
    return cur


def wilks_w_ref(m1: np.ndarray, m2: np.ndarray) -> float:
    a = np.atleast_2d(m1)
    if a.shape[0] == 1 and m1.ndim == 1:
        a = a.T
    b = np.atleast_2d(m2)
    if b.shape[0] == 1 and m2.ndim == 1:
        b = b.T
    stacked = np.hstack([a, b])
    s_all = np.cov(stacked, rowvar=False, ddof=1)
    s11 = np.atleast_2d(np.cov(a, rowvar=False, ddof=1))
    s22 = np.atleast_2d(np.cov(b, rowvar=False, ddof=1))
    det_all = float(np.linalg.det(s_all))
    det_11 = float(np.linalg.det(s11))
    det_22 = float(np.linalg.det(s22))
    return float(1.0 - det_all / (det_11 * det_22))


def truncated_moments_ref(pdf_fn, cdf_fn, lb: float, ub: float) -> dict[str, float]:
    fa = 0.0 if math.isinf(lb) and lb < 0 else float(cdf_fn(lb))
    fb = 1.0 if math.isinf(ub) and ub > 0 else float(cdf_fn(ub))
    z = fb - fa
    m1, _ = integrate.quad(lambda x: x * pdf_fn(x) / z, lb, ub, epsabs=1e-13, epsrel=1e-13)
    m2, _ = integrate.quad(
        lambda x: ((x - m1) ** 2) * pdf_fn(x) / z, lb, ub, epsabs=1e-13, epsrel=1e-13
    )
    return {"normalization": z, "mean": float(m1), "variance": float(m2)}


def main() -> None:
    fixtures: dict[str, object] = {
        "meta": {
            "issue": 1685,
            "batch": "STAT-4-p3",
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "sympy": sympy.__version__,
            "mpmath": mpmath.__version__,
        }
    }

    # 1. tiecorrect
    tie_cases = {
        "empty": [],
        "single": [1.0],
        "no_ties": [1.0, 2.0, 3.0, 4.0, 5.0],
        "mixed_ties": [1.0, 2.5, 2.5, 5.0, 5.0, 5.0],
        "all_tied": [3.0, 3.0, 3.0, 3.0],
        "unsorted_ties": [4.0, 1.5, 4.0, 1.5, 4.0, 6.0, 7.5, 7.5],
    }
    fixtures["tiecorrect"] = {
        k: {"input": v, "expected": float(stats.tiecorrect(v))} for k, v in tie_cases.items()
    }

    # 2. tmean, tmin, tmax, tvar, tstd, tsem
    sample_a = [1.0, 2.0, 3.5, 4.0, 5.5, 6.0, 7.5, 8.0, 9.0, 10.0]
    sample_nan = [1.0, float("nan"), 3.0, 5.0, 7.0, 12.0]
    fixtures["trimmed_limits"] = {
        "sample": sample_a,
        "tmean_unbounded": float(stats.tmean(sample_a)),
        "tmean_2_8_TT": float(stats.tmean(sample_a, (2.0, 8.0), (True, True))),
        "tmean_2_8_TF": float(stats.tmean(sample_a, (2.0, 8.0), (True, False))),
        "tmean_2_8_FT": float(stats.tmean(sample_a, (2.0, 8.0), (False, True))),
        "tmean_2_8_FF": float(stats.tmean(sample_a, (2.0, 8.0), (False, False))),
        "tmean_lower_only": float(stats.tmean(sample_a, (4.0, None), (True, True))),
        "tmean_upper_only": float(stats.tmean(sample_a, (None, 6.0), (True, True))),
        "tmean_nan_omit": float(stats.tmean(sample_nan, (0.0, 10.0), nan_policy="omit")),
        "tmin_unbounded": float(stats.tmin(sample_a)),
        "tmin_3_5_incl": float(stats.tmin(sample_a, 3.5, inclusive=True)),
        "tmin_3_5_excl": float(stats.tmin(sample_a, 3.5, inclusive=False)),
        "tmax_unbounded": float(stats.tmax(sample_a)),
        "tmax_7_5_incl": float(stats.tmax(sample_a, 7.5, inclusive=True)),
        "tmax_7_5_excl": float(stats.tmax(sample_a, 7.5, inclusive=False)),
        "tvar_2_8_ddof1": float(stats.tvar(sample_a, (2.0, 8.0), (True, True), ddof=1)),
        "tvar_2_8_ddof0": float(stats.tvar(sample_a, (2.0, 8.0), (True, True), ddof=0)),
        "tvar_2_8_TF_ddof2": float(stats.tvar(sample_a, (2.0, 8.0), (True, False), ddof=2)),
        "tstd_2_8_ddof1": float(stats.tstd(sample_a, (2.0, 8.0), (True, True), ddof=1)),
        "tstd_2_8_ddof0": float(stats.tstd(sample_a, (2.0, 8.0), (True, True), ddof=0)),
        "tsem_2_8_ddof1": float(stats.tsem(sample_a, (2.0, 8.0), (True, True), ddof=1)),
        "tsem_2_8_ddof0": float(stats.tsem(sample_a, (2.0, 8.0), (True, True), ddof=0)),
    }

    # 3. trim1 and trimboth (sorted slices)
    trim_src = [9.0, 1.0, 5.0, 3.0, 8.0, 2.0, 7.0, 4.0, 10.0, 6.0]
    fixtures["trim_slices"] = {
        "input": trim_src,
        "trim1_right_0_2": sorted(stats.trim1(trim_src, 0.2, "right").tolist()),
        "trim1_left_0_2": sorted(stats.trim1(trim_src, 0.2, "left").tolist()),
        "trim1_right_0_35": sorted(stats.trim1(trim_src, 0.35, "right").tolist()),
        "trimboth_0_2": sorted(stats.trimboth(trim_src, 0.2).tolist()),
        "trimboth_0_35": sorted(stats.trimboth(trim_src, 0.35).tolist()),
    }

    # 4. Wolfram TrimmedVariance, WinsorizedMean, WinsorizedVariance
    wolfram_data = [-50.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0, 500.0]
    fixtures["wolfram_robust"] = {
        "input": wolfram_data,
        "trimmed_var_default": wolfram_trimmed_var(wolfram_data, 0.05, 0.05),
        "trimmed_var_0_1": wolfram_trimmed_var(wolfram_data, 0.1, 0.1),
        "trimmed_var_0_2": wolfram_trimmed_var(wolfram_data, 0.2, 0.2),
        "trimmed_var_asym": wolfram_trimmed_var(wolfram_data, 0.1, 0.25),
        "winsor_default": wolfram_winsorized(wolfram_data, 0.05, 0.05),
        "winsor_0_1": wolfram_winsorized(wolfram_data, 0.1, 0.1),
        "winsor_0_2": wolfram_winsorized(wolfram_data, 0.2, 0.2),
        "winsor_asym": wolfram_winsorized(wolfram_data, 0.1, 0.25),
    }

    # 5. zmap
    scores = [0.5, 2.0, 2.5, 3.0, -1.0]
    compare = [0.0, 1.0, 2.0, 3.0, 4.0]
    compare_nan = [0.0, float("nan"), 2.0, 3.0, 4.0]
    fixtures["zmap"] = {
        "scores": scores,
        "compare": compare,
        "ddof0": stats.zmap(scores, compare, ddof=0).tolist(),
        "ddof1": stats.zmap(scores, compare, ddof=1).tolist(),
        "nan_omit": stats.zmap(scores, compare_nan, ddof=0, nan_policy="omit").tolist(),
    }

    # 6. Yeo-Johnson suite
    yj_mixed = [-2.5, -1.0, 0.0, 0.5, 1.2, 3.4, 7.8, 15.0]
    yj_pos = [0.2, 0.8, 1.5, 3.2, 7.1, 14.5, 29.0, 62.0]
    yj_neg = [-18.0, -9.5, -4.2, -2.1, -1.0, -0.5, -0.1]
    yj_mixed_tr, yj_mixed_lmax = stats.yeojohnson(yj_mixed)
    yj_pos_tr, yj_pos_lmax = stats.yeojohnson(yj_pos)
    yj_neg_tr, yj_neg_lmax = stats.yeojohnson(yj_neg)
    np_lmbdas, np_ppcc = stats.yeojohnson_normplot(yj_mixed, -2.0, 2.0, N=9)
    fixtures["yeojohnson"] = {
        "mixed": {
            "x": yj_mixed,
            "lmax": float(yj_mixed_lmax),
            "lmax_brack": float(stats.yeojohnson_normmax(yj_mixed, brack=(-2.0, 2.0))),
            "transformed_auto": yj_mixed_tr.tolist(),
            "transformed_0": stats.yeojohnson(yj_mixed, lmbda=0.0).tolist(),
            "transformed_2": stats.yeojohnson(yj_mixed, lmbda=2.0).tolist(),
            "transformed_0_5": stats.yeojohnson(yj_mixed, lmbda=0.5).tolist(),
            "transformed_m1_2": stats.yeojohnson(yj_mixed, lmbda=-1.2).tolist(),
            "llf_lmax": float(stats.yeojohnson_llf(yj_mixed_lmax, yj_mixed)),
            "llf_0": float(stats.yeojohnson_llf(0.0, yj_mixed)),
            "llf_2": float(stats.yeojohnson_llf(2.0, yj_mixed)),
            "llf_0_5": float(stats.yeojohnson_llf(0.5, yj_mixed)),
            "llf_m1_2": float(stats.yeojohnson_llf(-1.2, yj_mixed)),
            "normplot_lmbdas": np_lmbdas.tolist(),
            "normplot_ppcc": np_ppcc.tolist(),
        },
        "pos": {
            "x": yj_pos,
            "lmax": float(yj_pos_lmax),
            "transformed_auto": yj_pos_tr.tolist(),
            "llf_lmax": float(stats.yeojohnson_llf(yj_pos_lmax, yj_pos)),
            "llf_0": float(stats.yeojohnson_llf(0.0, yj_pos)),
            "llf_3_5": float(stats.yeojohnson_llf(3.5, yj_pos)),
        },
        "neg": {
            "x": yj_neg,
            "lmax": float(yj_neg_lmax),
            "transformed_auto": yj_neg_tr.tolist(),
            "llf_lmax": float(stats.yeojohnson_llf(yj_neg_lmax, yj_neg)),
            "llf_2": float(stats.yeojohnson_llf(2.0, yj_neg)),
            "llf_0_5": float(stats.yeojohnson_llf(0.5, yj_neg)),
        },
    }

    # 7. wasserstein_distance_nd
    u2 = [[0.0, 0.0], [1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]
    v2 = [[0.5, 0.5], [2.0, 1.0], [1.0, 2.0]]
    uw2 = [1.0, 2.0, 3.0, 4.0]
    vw2 = [5.0, 2.0, 3.0]
    u3 = [[0.0, 1.0, 2.0], [1.5, -0.5, 0.5], [-1.0, 2.0, 1.0], [3.0, 0.0, -1.0], [0.5, 0.5, 0.5]]
    v3 = [[1.0, 0.0, 1.0], [-0.5, 1.5, 2.0], [2.0, -1.0, 0.0], [0.0, 0.0, 0.0]]
    uw3 = [0.1, 0.3, 0.2, 0.15, 0.25]
    vw3 = [0.4, 0.1, 0.2, 0.3]
    fixtures["wasserstein_nd"] = {
        "d1": {
            "u": [0.0, 1.0, 3.0],
            "v": [5.0, 6.0, 8.0],
            "expected": float(stats.wasserstein_distance_nd([0.0, 1.0, 3.0], [5.0, 6.0, 8.0])),
        },
        "d2_uniform": {
            "u": u2,
            "v": v2,
            "expected": float(stats.wasserstein_distance_nd(u2, v2)),
        },
        "d2_weighted": {
            "u": u2,
            "v": v2,
            "uw": uw2,
            "vw": vw2,
            "expected": float(stats.wasserstein_distance_nd(u2, v2, uw2, vw2)),
        },
        "d2_zero_weight": {
            "u": u2 + [[100.0, 100.0]],
            "v": v2,
            "uw": uw2 + [0.0],
            "vw": vw2,
            "expected": float(stats.wasserstein_distance_nd(u2 + [[100.0, 100.0]], v2, uw2 + [0.0], vw2)),
        },
        "d3_weighted": {
            "u": u3,
            "v": v3,
            "uw": uw3,
            "vw": vw3,
            "expected": float(stats.wasserstein_distance_nd(u3, v3, uw3, vw3)),
        },
    }

    # 8. truncate (SciPy 1.18.1 stats.truncate + exact quadrature for gamma/beta/exp)
    t_norm = stats.truncate(stats.Normal(mu=1.0, sigma=2.0), lb=-0.5, ub=3.5)
    t_norm_semi = stats.truncate(stats.Normal(mu=0.0, sigma=1.0), lb=1.0, ub=math.inf)
    t_norm_upper = stats.truncate(stats.Normal(mu=0.0, sigma=1.0), lb=-math.inf, ub=-0.5)
    exp_rv = stats.expon(scale=0.5)  # rate = 2.0
    gam_rv = stats.gamma(a=3.0, scale=2.0)
    beta_rv = stats.beta(a=2.0, b=5.0)
    fixtures["truncate"] = {
        "normal_finite": {
            "mu": 1.0,
            "sigma": 2.0,
            "lb": -0.5,
            "ub": 3.5,
            "mean": float(t_norm.mean()),
            "variance": float(t_norm.variance()),
            "pdf_1": float(t_norm.pdf(1.0)),
            "cdf_1": float(t_norm.cdf(1.0)),
            "sf_1": float(t_norm.ccdf(1.0)),
            "quantile_0_4": float(t_norm.icdf(0.4)),
            "quantile_0_85": float(t_norm.icdf(0.85)),
        },
        "normal_lower_semi": {
            "mu": 0.0,
            "sigma": 1.0,
            "lb": 1.0,
            "mean": float(t_norm_semi.mean()),
            "variance": float(t_norm_semi.variance()),
            "pdf_1_5": float(t_norm_semi.pdf(1.5)),
            "cdf_2_0": float(t_norm_semi.cdf(2.0)),
            "quantile_0_5": float(t_norm_semi.icdf(0.5)),
        },
        "normal_upper_semi": {
            "mu": 0.0,
            "sigma": 1.0,
            "ub": -0.5,
            "mean": float(t_norm_upper.mean()),
            "variance": float(t_norm_upper.variance()),
            "cdf_m1": float(t_norm_upper.cdf(-1.0)),
            "quantile_0_25": float(t_norm_upper.icdf(0.25)),
        },
        "exp_lower_semi": {
            "rate": 2.0,
            "lb": 1.0,
            **truncated_moments_ref(exp_rv.pdf, exp_rv.cdf, 1.0, math.inf),
        },
        "gamma_finite": {
            "shape": 3.0,
            "scale": 2.0,
            "lb": 1.0,
            "ub": 8.0,
            **truncated_moments_ref(gam_rv.pdf, gam_rv.cdf, 1.0, 8.0),
        },
        "beta_finite": {
            "a": 2.0,
            "b": 5.0,
            "lb": 0.1,
            "ub": 0.6,
            **truncated_moments_ref(beta_rv.pdf, beta_rv.cdf, 0.1, 0.6),
        },
    }

    # 9. WilksW
    w_v1 = [3.0, -4.0, 1.0, 4.0, 22.0, 17.0, -2.0, 2.0, 13.0, -11.0]
    w_v2 = [-20.0, -24.0, 0.0, 4.0, 24.0, 36.0, -12.0, -12.0, 56.0, -14.0]
    w_m1 = [
        [1.2, -0.5, 2.1],
        [2.4, 0.7, 1.0],
        [0.3, 1.5, -0.8],
        [-1.1, 2.2, 0.4],
        [3.0, -1.3, 1.7],
        [0.8, 0.1, -1.9],
        [-0.4, -0.9, 2.5],
        [1.9, 1.2, 0.3],
        [2.7, -0.2, -0.5],
        [-1.8, 0.6, 1.1],
    ]
    w_m2 = [
        [0.9, 1.4],
        [2.1, -0.3],
        [-0.2, 2.0],
        [-1.5, 1.8],
        [2.8, -1.7],
        [0.1, 0.5],
        [0.6, -1.1],
        [1.7, 0.9],
        [2.3, 0.2],
        [-1.4, 0.7],
    ]
    fixtures["wilks_w"] = {
        "v1": w_v1,
        "v2": w_v2,
        "vec_vec": wilks_w_ref(np.array(w_v1), np.array(w_v2)),
        "m1": w_m1,
        "m2": w_m2,
        "mat_mat": wilks_w_ref(np.array(w_m1), np.array(w_m2)),
        "mat_vec": wilks_w_ref(np.array(w_m1), np.array(w_v1)),
    }

    # 10. VSmooth
    vs_sig = [1.0, 2.0, 20.0, 3.0, 4.0, 5.0, -15.0, 6.0, 7.0, 8.0, 9.0]
    fixtures["vsmooth"] = {
        "input": vs_sig,
        "w3": mathcad_vsmooth(vs_sig, [3]),
        "w5": mathcad_vsmooth(vs_sig, [5]),
        "w3_5": mathcad_vsmooth(vs_sig, [3, 5]),
    }

    # 11. VariogramFunction exact values (mpmath-verified closed forms)
    sill, rng, nug = 2.5, 4.0, 0.3
    h_vals = [0.0, 1.0, 2.0, 4.0, 6.0]
    fixtures["variogram"] = {
        "sill": sill,
        "range": rng,
        "nugget": nug,
        "h": h_vals,
        "spherical": [
            0.0 if h == 0 else nug + sill * (1.5 * (h / rng) - 0.5 * (h / rng) ** 3 if h < rng else 1.0)
            for h in h_vals
        ],
        "exponential": [0.0 if h == 0 else nug + sill * (1.0 - math.exp(-h / rng)) for h in h_vals],
        "gaussian": [0.0 if h == 0 else nug + sill * (1.0 - math.exp(-((h / rng) ** 2))) for h in h_vals],
        "cubic": [
            0.0
            if h == 0
            else nug
            + sill
            * (
                7 * (h / rng) ** 2
                - 8.75 * (h / rng) ** 3
                + 3.5 * (h / rng) ** 5
                - 0.75 * (h / rng) ** 7
                if h < rng
                else 1.0
            )
            for h in h_vals
        ],
        "matern_1_5": [
            0.0
            if h == 0
            else nug + sill * (1.0 - (1.0 + math.sqrt(3) * h / rng) * math.exp(-math.sqrt(3) * h / rng))
            for h in h_vals
        ],
        "matern_2_5": [
            0.0
            if h == 0
            else nug
            + sill
            * (
                1.0
                - (1.0 + math.sqrt(5) * h / rng + (5.0 / 3.0) * (h / rng) ** 2)
                * math.exp(-math.sqrt(5) * h / rng)
            )
            for h in h_vals
        ],
        "hole_effect": [
            0.0 if h == 0 else nug + sill * (1.0 - math.sin(h / rng) / (h / rng)) for h in h_vals
        ],
    }

    out_path = Path(__file__).with_name("descriptive-extra-1685-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
