#!/usr/bin/env python3
"""
Generate pinned NumPy/SciPy reference fixtures for GitHub issue #1694 (STAT-12:
Missing data, outliers and moving-window statistics).

Usage:
    python3 statistics/tests/parity-1694-ref.py

Writes `statistics/tests/parity-1694-ref.json`. No live Python runs at test time.
"""
import json
from pathlib import Path
import numpy as np
import scipy
import scipy.interpolate as interp
import scipy.signal as sig
import scipy.stats as st

SCALED_MAD_C = float(-1.0 / (np.sqrt(2.0) * scipy.special.erfcinv(1.5)))


def to_json_list(arr):
    out = []
    for v in np.asarray(arr).tolist():
        if isinstance(v, list):
            out.append([None if (isinstance(x, float) and np.isnan(x)) else x for x in v])
        elif isinstance(v, float) and np.isnan(v):
            out.append(None)
        else:
            out.append(v)
    return out


def matlab_window_bounds(n, k, sp=None):
    is_scalar = isinstance(k, (int, float))
    kb = k / 2.0 if is_scalar else float(k[0])
    kf = k / 2.0 if is_scalar else float(k[1])
    t = np.arange(n, dtype=float) if sp is None else np.asarray(sp, dtype=float)
    bounds = []
    for i in range(n):
        ti = t[i]
        if is_scalar:
            idxs = [j for j in range(n) if (ti - kb) <= t[j] < (ti + kf)]
            in_b = (ti - kb >= t[0]) and (ti + kf <= t[-1] + (1.0 if sp is None else 0.0))
            if sp is None:
                ib = int(np.floor(kb))
                ifwd = max(0, int(np.ceil(kf)) - 1)
                in_b = (i - ib >= 0) and (i + ifwd < n)
        else:
            idxs = [j for j in range(n) if (ti - kb) <= t[j] <= (ti + kf)]
            in_b = (ti - kb >= t[0]) and (ti + kf <= t[-1])
        bounds.append((idxs, in_b))
    return bounds


def ref_mov(x, k, kind, omitnan=False, endpoints="shrink", sp=None, weight=0):
    arr = np.asarray(x, dtype=float)
    bounds = matlab_window_bounds(len(arr), k, sp)
    out = []
    for idxs, in_b in bounds:
        if endpoints == "discard" and not in_b:
            continue
        if endpoints == "fill" and not in_b:
            out.append(None)
            continue
        win = arr[idxs]
        has_nan = bool(np.any(np.isnan(win)))
        if not omitnan and has_nan:
            out.append(None)
            continue
        vals = win[~np.isnan(win)] if omitnan else win
        if kind == "sum":
            v = float(np.sum(vals)) if len(vals) > 0 else 0.0
        elif kind == "prod":
            v = float(np.prod(vals)) if len(vals) > 0 else 1.0
        elif kind == "mean":
            v = float(np.mean(vals)) if len(vals) > 0 else np.nan
        elif kind == "median":
            v = float(np.median(vals)) if len(vals) > 0 else np.nan
        elif kind == "min":
            v = float(np.min(vals)) if len(vals) > 0 else np.nan
        elif kind == "max":
            v = float(np.max(vals)) if len(vals) > 0 else np.nan
        elif kind == "var":
            if len(vals) == 0:
                v = np.nan
            elif len(vals) == 1:
                v = 0.0
            else:
                v = float(np.var(vals, ddof=0 if weight == 1 else 1))
        elif kind == "std":
            if len(vals) == 0:
                v = np.nan
            elif len(vals) == 1:
                v = 0.0
            else:
                v = float(np.std(vals, ddof=0 if weight == 1 else 1))
        elif kind == "mad":
            if len(vals) == 0:
                v = np.nan
            else:
                med = np.median(vals)
                v = float(np.median(np.abs(vals - med)))
        else:
            raise ValueError(kind)
        out.append(None if np.isnan(v) else v)
    return out


def main():
    # 1. Histcounts & histcounts2
    hx = np.array([1.0, 2.0, 2.0, 3.0, 5.0, 8.0, 13.0, 21.0, 2.5, 4.5, 6.5, 9.0])
    h_edges = [0.0, 5.0, 10.0, 25.0]
    hc_raw, _ = np.histogram(hx, bins=h_edges)
    widths = np.diff(h_edges)
    hc_prob = hc_raw / len(hx)
    hc_pct = 100.0 * hc_prob
    hc_cd = hc_raw / widths
    hc_pdf = hc_raw / (len(hx) * widths)
    hc_cum = np.cumsum(hc_raw)
    hc_cdf = hc_cum / len(hx)

    hx2 = np.array([1.0, 1.5, 2.5, 3.5, 4.5, 2.0, 3.0, 4.0])
    hy2 = np.array([10.0, 12.0, 15.0, 18.0, 22.0, 19.0, 11.0, 24.0])
    xe2 = [0.0, 2.5, 5.0]
    ye2 = [10.0, 17.0, 25.0]
    h2_counts, _, _ = np.histogram2d(hx2, hy2, bins=[xe2, ye2])
    h2_pdf, _, _ = np.histogram2d(hx2, hy2, bins=[xe2, ye2], density=True)

    # 2. Detrend (constant, linear, quadratic, cubic, discontinuous & continuous breakpoints)
    t_det = np.arange(10, dtype=float)
    y_quad = 2.0 + 3.0 * t_det - 0.5 * t_det**2 + np.array([0.1, -0.2, 0.3, -0.1, 0.0, 0.2, -0.3, 0.1, 0.05, -0.15])
    poly2 = np.polyval(np.polyfit(t_det, y_quad, 2), t_det)
    det_quad = y_quad - poly2
    y_cub = 1.0 - 2.0 * t_det + 0.5 * t_det**2 + 0.1 * t_det**3 + np.sin(t_det)
    det_cub = y_cub - np.polyval(np.polyfit(t_det, y_cub, 3), t_det)

    # Discontinuous piecewise linear (matches scipy.signal.detrend) and continuous piecewise linear
    y_pw = np.array([1.0, 2.1, 3.0, 4.2, 5.0, 4.1, 3.0, 2.1, 1.0, 0.1])
    # SciPy detrend with bp=[4] fits segments [0:4] and [4:10] independently?
    # Note scipy.signal.detrend uses [0,4] inclusive at 4 as endpoint in its internal split;
    # compute exact independent segment fits for [0..3] and [4..9] AND continuous truncated-power fit at knot 4:
    seg1_t = np.arange(4, dtype=float)
    seg2_t = np.arange(4, 10, dtype=float)
    disc_pw_lin = np.concatenate([
        y_pw[:4] - np.polyval(np.polyfit(seg1_t, y_pw[:4], 1), seg1_t),
        y_pw[4:] - np.polyval(np.polyfit(seg2_t, y_pw[4:], 1), seg2_t),
    ])
    A_cont = np.column_stack([np.ones(10), t_det, np.maximum(0.0, t_det - 4.0)])
    c_cont, _, _, _ = np.linalg.lstsq(A_cont, y_pw, rcond=None)
    cont_pw_lin = y_pw - A_cont @ c_cont

    # 3. Moving window
    mx = [1.0, 2.0, 3.0, 4.0, 5.0]
    mx_med = [1.0, 5.0, 2.0, 8.0, 3.0]
    mx_nan = [1.0, 2.0, np.nan, 4.0, 5.0, 6.0]
    mx_var = [4.0, 8.0, 6.0, -1.0, -2.0, -3.0, -1.0, 3.0, 4.0, 5.0]
    mx_sp_t = [0.0, 1.0, 2.5, 5.0, 6.0, 9.0]
    mx_sp_v = [2.0, 4.0, 6.0, 8.0, 10.0, 12.0]

    # 4. Smoothing (Savitzky-Golay) & SSA trend decomposition
    sg_x = [1.0, 2.5, 3.2, 5.8, 7.1, 6.4, 4.9, 3.0, 2.2, 4.1, 6.5]
    sg_ref = sig.savgol_filter(sg_x, window_length=5, polyorder=2, mode="interp")

    ssa_n, ssa_L = 48, 24
    ssa_t = np.arange(ssa_n, dtype=float)
    ssa_series = 10.0 + 0.5 * ssa_t + 4.0 * np.sin(2.0 * np.pi * ssa_t / 12.0)
    ssa_K = ssa_n - ssa_L + 1
    ssa_X = np.array([[ssa_series[i + j] for j in range(ssa_K)] for i in range(ssa_L)])
    ssa_U, ssa_S, ssa_Vt = np.linalg.svd(ssa_X, full_matrices=False)

    def _hank(r):
        M = ssa_S[r] * np.outer(ssa_U[:, r], ssa_Vt[r, :])
        out = np.zeros(ssa_n)
        cnt = np.zeros(ssa_n)
        for i in range(ssa_L):
            for j in range(ssa_K):
                out[i + j] += M[i, j]
                cnt[i + j] += 1.0
        return out / cnt

    ssa_lt = _hank(0) + _hank(3)
    ssa_st = _hank(1) + _hank(2)

    # 5. Missing interpolation (linear, not-a-knot spline, pchip, makima)
    ix_all = np.array([0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0])
    iy_known_idx = np.array([0, 1, 3, 5, 6, 7])
    iy_known_x = ix_all[iy_known_idx]
    iy_known_y = np.array([0.0, 1.2, 2.8, 1.5, 3.1, 4.0])
    iy_with_nan = np.array([0.0, 1.2, np.nan, 2.8, np.nan, 1.5, 3.1, 4.0])

    cs_ref = interp.CubicSpline(iy_known_x, iy_known_y, bc_type="not-a-knot")(ix_all)
    pchip_ref = interp.PchipInterpolator(iy_known_x, iy_known_y)(ix_all)
    makima_ref = interp.Akima1DInterpolator(iy_known_x, iy_known_y, method="makima")(ix_all)
    lin_ref = np.interp(ix_all, iy_known_x, iy_known_y)

    # 2D linear interpolation on a 4x4 grid with interior missing cell
    grid_vals = np.array([
        [0.0, 1.0, 2.0, 3.0],
        [2.0, np.nan, 4.0, 5.0],
        [4.0, 5.0, np.nan, 7.0],
        [6.0, 7.0, 8.0, 9.0],
    ])  # exact plane z = 2*r + c!
    grid_plane_expected = np.array([[2.0 * r + c for c in range(4)] for r in range(4)])

    # 6. Outliers (median, mean, quartiles, grubbs, gesd)
    ox = np.array([57.0, 59.0, 60.0, 100.0, 59.0, 58.0, 57.0, 58.0, 300.0, 61.0, 62.0, 60.0, 62.0, 58.0, 57.0])
    omed = float(np.median(ox))
    osmad = SCALED_MAD_C * float(np.median(np.abs(ox - omed)))
    out_median = ((ox < omed - 3.0 * osmad) | (ox > omed + 3.0 * osmad)).tolist()

    # Single strong outlier for Grubbs
    gx = np.array([10.0, 11.0, 10.5, 10.2, 9.8, 10.4, 9.9, 10.1, 50.0, 10.3])
    N = len(gx)
    t_crit = float(st.t.ppf(1.0 - 0.05 / (2.0 * N), N - 2))
    g_crit = ((N - 1) / np.sqrt(N)) * np.sqrt(t_crit**2 / (N - 2 + t_crit**2))

    # 7. Peaks & Prominences
    px = np.array([0.0, 2.0, 1.0, 5.0, 5.0, 5.0, 2.0, 3.0, 1.0, 4.0, 0.0])
    pk_idx, _ = sig.find_peaks(px)
    pk_proms, _, _ = sig.peak_prominences(px, pk_idx)

    # 8. Normalize, zscore, rescale, rms
    nx = np.array([1.0, 2.0, 3.0, 4.0, 5.0])
    nz_ddof0 = st.zscore(nx, ddof=0)
    nz_ddof1 = st.zscore(nx, ddof=1)
    n_norm2 = nx / np.linalg.norm(nx, ord=2)
    n_norm1 = nx / np.linalg.norm(nx, ord=1)
    n_norminf = nx / np.linalg.norm(nx, ord=np.inf)
    n_range = (nx - nx.min()) / (nx.max() - nx.min())
    n_rescale_m1_1 = -1.0 + 2.0 * n_range
    rms_val = float(np.sqrt(np.mean(nx**2)))

    fixtures = {
        "meta": {
            "issue": 1694,
            "batch": "STAT-12",
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "histcounts": {
            "x": hx.tolist(),
            "edges": h_edges,
            "count": hc_raw.tolist(),
            "probability": hc_prob.tolist(),
            "percentage": hc_pct.tolist(),
            "countdensity": hc_cd.tolist(),
            "pdf": hc_pdf.tolist(),
            "cumcount": hc_cum.tolist(),
            "cdf": hc_cdf.tolist(),
        },
        "histcounts2": {
            "x": hx2.tolist(),
            "y": hy2.tolist(),
            "xEdges": xe2,
            "yEdges": ye2,
            "counts": h2_counts.tolist(),
            "pdf": h2_pdf.tolist(),
        },
        "detrend": {
            "yQuad": y_quad.tolist(),
            "detQuad": det_quad.tolist(),
            "yCub": y_cub.tolist(),
            "detCub": det_cub.tolist(),
            "yPw": y_pw.tolist(),
            "discPwLin": disc_pw_lin.tolist(),
            "contPwLin": cont_pw_lin.tolist(),
        },
        "moving": {
            "mx": mx,
            "mxMed": mx_med,
            "mxNan": to_json_list(mx_nan),
            "mxVar": mx_var,
            "mxSpT": mx_sp_t,
            "mxSpV": mx_sp_v,
            "movmean_k3": ref_mov(mx, 3, "mean"),
            "movmean_k4": ref_mov(mx, 4, "mean"),
            "movmean_kb2_kf0": ref_mov(mx, [2, 0], "mean"),
            "movmean_k3_discard": ref_mov(mx, 3, "mean", endpoints="discard"),
            "movmean_k3_fill": ref_mov(mx, 3, "mean", endpoints="fill"),
            "movmean_nan_inc": ref_mov(mx_nan, 3, "mean", omitnan=False),
            "movmean_nan_omit": ref_mov(mx_nan, 3, "mean", omitnan=True),
            "movmean_sp_k3": ref_mov(mx_sp_v, 3.0, "mean", sp=mx_sp_t),
            "movmedian_k3": ref_mov(mx_med, 3, "median"),
            "movsum_k3": ref_mov(mx, 3, "sum"),
            "movprod_k3": ref_mov(mx, 3, "prod"),
            "movmin_k3": ref_mov(mx_med, 3, "min", omitnan=True),
            "movmax_k3": ref_mov(mx_med, 3, "max", omitnan=True),
            "movvar_w0_k3": ref_mov(mx_var, 3, "var", weight=0),
            "movvar_w1_k3": ref_mov(mx_var, 3, "var", weight=1),
            "movstd_w0_k3": ref_mov(mx_var, 3, "std", weight=0),
            "movstd_w1_k3": ref_mov(mx_var, 3, "std", weight=1),
            "movmad_k3": ref_mov(mx_var, 3, "mad"),
        },
        "smoothdata": {
            "sgX": sg_x,
            "sgRef": sg_ref.tolist(),
            "ssaLongTerm": ssa_lt.tolist(),
            "ssaSeasonal": ssa_st.tolist(),
        },
        "fillmissing": {
            "x": ix_all.tolist(),
            "yWithNaN": to_json_list(iy_with_nan),
            "linear": lin_ref.tolist(),
            "spline": cs_ref.tolist(),
            "pchip": pchip_ref.tolist(),
            "makima": makima_ref.tolist(),
            "gridWithNaN": to_json_list(grid_vals),
            "gridPlaneExpected": grid_plane_expected.tolist(),
        },
        "outliers": {
            "ox": ox.tolist(),
            "scaledMadFactor": SCALED_MAD_C,
            "medianMask": out_median,
            "gx": gx.tolist(),
            "grubbsCrit": g_crit,
        },
        "peaks": {
            "px": px.tolist(),
            "peakIndices": pk_idx.tolist(),
            "prominences": pk_proms.tolist(),
        },
        "normalize": {
            "x": nx.tolist(),
            "zscoreDdof0": nz_ddof0.tolist(),
            "zscoreDdof1": nz_ddof1.tolist(),
            "norm2": n_norm2.tolist(),
            "norm1": n_norm1.tolist(),
            "normInf": n_norminf.tolist(),
            "range01": n_range.tolist(),
            "rescaleM11": n_rescale_m1_1.tolist(),
            "rms": rms_val,
        },
    }

    out_path = Path(__file__).with_name("parity-1694-ref.json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({len(json.dumps(fixtures))} bytes)")


if __name__ == "__main__":
    main()
