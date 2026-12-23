"""Generate NumPy 2.5.5 / SciPy 1.18.1 / SymPy 1.14.0 / mpmath 1.3.0 reference fixtures
for #1700 (SIG-4: Windows, waveform generation and smoothing).

Run: python3 functions/tests/fixtures/windows-waveforms-1700/windows-waveforms-1700-ref.py
Writes windows-waveforms-1700-ref.json next to this script.
"""
import json
import math
import os

import mpmath
import numpy as np
import scipy
import scipy.signal as ssig
import scipy.signal.windows as swin
import scipy.stats as sstats
import sympy

mpmath.mp.dps = 50

out = {
    "numpy": np.__version__,
    "scipy": scipy.__version__,
    "sympy": sympy.__version__,
    "mpmath": mpmath.__version__,
}

# 1. SciPy windows (symmetric & periodic)
win_cases = {
    "get_window_hann_5_periodic": swin.get_window("hann", 5, fftbins=True).tolist(),
    "get_window_hann_5_sym": swin.get_window("hann", 5, fftbins=False).tolist(),
    "get_window_hamming_6_periodic": swin.get_window("hamming", 6, fftbins=True).tolist(),
    "get_window_blackman_7_periodic": swin.get_window("blackman", 7, fftbins=True).tolist(),
    "get_window_kaiser_tuple": swin.get_window(("kaiser", 8.6), 9, fftbins=True).tolist(),
    "get_window_chebwin_tuple": swin.get_window(("chebwin", 60.0), 9, fftbins=False).tolist(),
    "get_window_general_gaussian_tuple": swin.get_window(("general_gaussian", 1.5, 2.0), 8, fftbins=True).tolist(),
    "barthann_7_sym": swin.barthann(7, sym=True).tolist(),
    "barthann_8_per": swin.barthann(8, sym=False).tolist(),
    "triang_7_sym": swin.triang(7, sym=True).tolist(),
    "triang_6_sym": swin.triang(6, sym=True).tolist(),
    "triang_6_per": swin.triang(6, sym=False).tolist(),
    "chebwin_7_60_sym": swin.chebwin(7, 60.0, sym=True).tolist(),
    "chebwin_8_80_sym": swin.chebwin(8, 80.0, sym=True).tolist(),
    "chebwin_7_100_per": swin.chebwin(7, 100.0, sym=False).tolist(),
    "taylor_9_4_30_norm": swin.taylor(9, nbar=4, sll=30, norm=True, sym=True).tolist(),
    "taylor_8_5_35_unnorm": swin.taylor(8, nbar=5, sll=35, norm=False, sym=True).tolist(),
    "taylor_8_4_30_per": swin.taylor(8, nbar=4, sll=30, norm=True, sym=False).tolist(),
    "general_cosine_9": swin.general_cosine(9, [0.42, 0.5, 0.08], sym=True).tolist(),
    "general_cosine_8_per": swin.general_cosine(8, [0.54, 0.46], sym=False).tolist(),
    "general_gaussian_9": swin.general_gaussian(9, 1.5, 2.5, sym=True).tolist(),
    "general_gaussian_8_per": swin.general_gaussian(8, 2.0, 1.75, sym=False).tolist(),
    "general_hamming_9": swin.general_hamming(9, 0.54, sym=True).tolist(),
    "general_hamming_8_per": swin.general_hamming(8, 0.62, sym=False).tolist(),
    "kbd_8_4": swin.kaiser_bessel_derived(8, 4.0).tolist(),
    "kbd_10_6": swin.kaiser_bessel_derived(10, 6.5).tolist(),
    "lanczos_9_sym": swin.lanczos(9, sym=True).tolist(),
    "lanczos_8_sym": swin.lanczos(8, sym=True).tolist(),
    "lanczos_8_per": swin.lanczos(8, sym=False).tolist(),
    "gausswin_9_2p5": swin.gaussian(9, (9 - 1) / (2 * 2.5), sym=True).tolist(),
    "gausswin_8_3p0": swin.gaussian(8, (8 - 1) / (2 * 3.0), sym=True).tolist(),
    "costaper_9_0p4": swin.tukey(9, 0.4, sym=True).tolist(),
    "taprect_11": swin.tukey(11, 0.2, sym=True).tolist(),
}

# DPSS cases
dpss_single, ratio_single = swin.dpss(16, 3.0, sym=True, return_ratios=True)
dpss_multi, ratio_multi = swin.dpss(16, 3.0, Kmax=4, sym=True, return_ratios=True)
dpss_per = swin.dpss(15, 2.5, Kmax=3, sym=False, norm=2)
dpss_sub = swin.dpss(16, 3.0, norm="subsample", sym=True)
win_cases["dpss_16_3_single"] = dpss_single.tolist()
win_cases["dpss_16_3_single_ratio"] = float(ratio_single)
win_cases["dpss_16_3_k4"] = dpss_multi.tolist()
win_cases["dpss_16_3_k4_ratios"] = ratio_multi.tolist()
win_cases["dpss_15_2p5_k3_per"] = dpss_per.tolist()
win_cases["dpss_16_3_subsample"] = dpss_sub.tolist()

# Mathematica windows sampled on [-1/2, 1/2] via mpmath
def wolfram_grid(n):
    return [mpmath.mpf(i) / (n - 1) - mpmath.mpf("0.5") for i in range(n)]

xs9 = wolfram_grid(9)
win_cases["mathematica_cauchy_9_3"] = [float(1 / (1 + 4 * 9 * x * x)) for x in xs9]
win_cases["mathematica_connes_9"] = [float((1 - 4 * x * x) ** 2) for x in xs9]
win_cases["mathematica_poisson_9_3"] = [float(mpmath.exp(-6 * abs(x))) for x in xs9]
win_cases["mathematica_hann_poisson_9_1"] = [
    float(mpmath.mpf("0.5") * (1 + mpmath.cos(2 * mpmath.pi * x)) * mpmath.exp(-2 * abs(x)))
    for x in xs9
]
win_cases["mathematica_welch_9_1p5"] = [
    float((mpmath.mpf("1.5") ** 2 - 4 * x * x) / (mpmath.mpf("1.5") ** 2)) for x in xs9
]
win_cases["mathematica_blackman_nuttall_9"] = swin.nuttall(9, sym=True).tolist()
out["windows"] = win_cases

# 2. Waveforms & pulses
t_grid = np.linspace(0.0, 1.0, 9)
t_sym = np.linspace(-0.005, 0.005, 9)
yi_gp, yq_gp, yenv_gp = ssig.gausspulse(t_sym, fc=500, bw=0.5, bwr=-6, retquad=True, retenv=True)
tc_gp = float(ssig.gausspulse("cutoff", fc=500, bw=0.5, bwr=-6, tpr=-60))

out["waveforms"] = {
    "t_grid": t_grid.tolist(),
    "chirp_quad_vz_true": ssig.chirp(t_grid, 1.0, 1.0, 5.0, method="quadratic", phi=45.0, vertex_zero=True).tolist(),
    "chirp_quad_vz_false": ssig.chirp(t_grid, 1.0, 1.0, 5.0, method="quadratic", phi=45.0, vertex_zero=False).tolist(),
    "chirp_log": ssig.chirp(t_grid, 1.0, 1.0, 8.0, method="logarithmic", phi=30.0).tolist(),
    "chirp_hyp": ssig.chirp(t_grid, 2.0, 1.0, 6.0, method="hyperbolic", phi=0.0).tolist(),
    "gauspuls_t": t_sym.tolist(),
    "gauspuls_yi": yi_gp.tolist(),
    "gauspuls_yq": yq_gp.tolist(),
    "gauspuls_yenv": yenv_gp.tolist(),
    "gauspuls_cutoff": tc_gp,
    "gmonopuls_t": t_sym.tolist(),
    "gmonopuls_fc500": [
        float(mpmath.sqrt(mpmath.e) * (2 * mpmath.pi * 500 * t) * mpmath.exp(-2 * (mpmath.pi * 500 * t) ** 2))
        for t in t_sym
    ],
    "gmonopuls_cutoff_500": float(1 / (mpmath.pi * 500)),
    "diric_x": [0.0, 0.5, math.pi, 2 * math.pi, -2 * math.pi, 3.7],
    "diric_n5": [
        1.0,
        float(mpmath.sin(5 * mpmath.mpf("0.5") / 2) / (5 * mpmath.sin(mpmath.mpf("0.5") / 2))),
        float(mpmath.sin(5 * mpmath.pi / 2) / (5 * mpmath.sin(mpmath.pi / 2))),
        1.0,
        1.0,
        float(mpmath.sin(5 * mpmath.mpf("3.7") / 2) / (5 * mpmath.sin(mpmath.mpf("3.7") / 2))),
    ],
    "diric_n4": [
        1.0,
        float(mpmath.sin(4 * mpmath.mpf("0.5") / 2) / (4 * mpmath.sin(mpmath.mpf("0.5") / 2))),
        0.0,
        -1.0,
        -1.0,
        float(mpmath.sin(4 * mpmath.mpf("3.7") / 2) / (4 * mpmath.sin(mpmath.mpf("3.7") / 2))),
    ],
}

# 3. Marcum Q-function verified via scipy.stats.ncx2.sf(b**2, 2*m, a**2)
marcum_cases = []
for a, b, m in [
    (0.0, 1.5, 1),
    (0.0, 2.0, 3),
    (1.0, 0.0, 2),
    (1.0, 1.5, 1),
    (2.5, 2.0, 1),
    (3.0, 5.0, 2),
    (0.5, 3.5, 4),
    (10.0, 11.0, 1),
    (15.0, 12.0, 3),
    (25.0, 26.0, 5),
    (50.0, 48.0, 2),
]:
    if a == 0.0:
        ref = float(scipy.special.gammaincc(m, 0.5 * b * b))
    elif b == 0.0:
        ref = 1.0
    else:
        ref = float(sstats.ncx2.sf(b * b, 2 * m, a * a))
    marcum_cases.append({"a": a, "b": b, "m": m, "q": ref})
out["marcumq"] = marcum_cases

# 4. Savitzky-Golay (savgol_coeffs, savgol_filter, sgolay)
sig_sg = [1.2, 2.5, 2.1, 4.0, 5.3, 4.8, 6.2, 7.9, 8.1, 9.4, 8.7, 10.2]
out["savgol"] = {
    "signal": sig_sg,
    "coeffs_7_3_d0": ssig.savgol_coeffs(7, 3, deriv=0, delta=1.0).tolist(),
    "coeffs_7_3_d1_dt05": ssig.savgol_coeffs(7, 3, deriv=1, delta=0.5).tolist(),
    "coeffs_7_3_d2_dot": ssig.savgol_coeffs(7, 3, deriv=2, delta=0.25, use="dot").tolist(),
    "coeffs_6_2_even": ssig.savgol_coeffs(6, 2, deriv=0).tolist(),
    "coeffs_7_3_pos1": ssig.savgol_coeffs(7, 3, deriv=1, pos=1).tolist(),
    "filter_interp_d0": ssig.savgol_filter(sig_sg, 5, 2, deriv=0, mode="interp").tolist(),
    "filter_interp_d1": ssig.savgol_filter(sig_sg, 5, 2, deriv=1, delta=0.5, mode="interp").tolist(),
    "filter_interp_d2": ssig.savgol_filter(sig_sg, 7, 3, deriv=2, delta=0.25, mode="interp").tolist(),
    "filter_mirror": ssig.savgol_filter(sig_sg, 5, 2, mode="mirror").tolist(),
    "filter_nearest": ssig.savgol_filter(sig_sg, 5, 2, mode="nearest").tolist(),
    "filter_wrap": ssig.savgol_filter(sig_sg, 5, 2, mode="wrap").tolist(),
    "filter_constant": ssig.savgol_filter(sig_sg, 5, 2, mode="constant", cval=2.0).tolist(),
}

# MATLAB sgolay weighted reference
t_sg = np.arange(-2, 3, dtype=float)
S_sg = np.column_stack([t_sg ** k for k in range(3)])
w_sg = np.array([1.0, 2.0, 4.0, 2.0, 1.0])
W_sg = np.diag(w_sg)
G_sg = W_sg @ S_sg @ np.linalg.inv(S_sg.T @ W_sg @ S_sg)
B_sg = S_sg @ G_sg.T
out["savgol"]["sgolay_2_5_weighted_b"] = B_sg.tolist()
out["savgol"]["sgolay_2_5_weighted_g"] = G_sg.tolist()

# 5. medfilt2d
mat2d = [
    [1.0, 5.0, 2.0, 8.0, 3.0],
    [3.0, 1.0, 9.0, 4.0, 7.0],
    [2.0, 7.0, 3.0, 6.0, 1.0],
    [8.0, 2.0, 5.0, 9.0, 4.0],
]
out["medfilt2d"] = {
    "input": mat2d,
    "k3": ssig.medfilt2d(np.array(mat2d), 3).tolist(),
    "k3x5": ssig.medfilt2d(np.array(mat2d), [3, 5]).tolist(),
}

# 6. symiirorder1 & symiirorder2
x_iir = [float(np.sin(0.3 * i) + 0.5 * np.cos(0.7 * i)) for i in range(40)]
x_iir_2d = [x_iir[:32], [v * 0.5 + 1.0 for v in x_iir[8:40]]]
out["symiir"] = {
    "x": x_iir,
    "x2d": x_iir_2d,
    "order1": ssig.symiirorder1(np.array(x_iir), 0.7, 0.35, 1e-10).tolist(),
    "order1_neg": ssig.symiirorder1(np.array(x_iir), 1.2, -0.25, 1e-10).tolist(),
    "order1_2d": ssig.symiirorder1(np.array(x_iir_2d), 0.7, 0.25, 1e-12).tolist(),
    "order2": ssig.symiirorder2(np.array(x_iir), 0.4, 0.6, 1e-14).tolist(),
    "order2_w0": ssig.symiirorder2(np.array(x_iir), 0.35, 0.0, 1e-14).tolist(),
    "order2_2d": ssig.symiirorder2(np.array(x_iir_2d), 0.3, 0.5, 1e-14).tolist(),
}

# 7. resample_poly
x_rp = [float(np.sin(2 * np.pi * i / 12) + 0.3 * np.cos(2 * np.pi * i / 5)) for i in range(24)]
out["resample_poly"] = {
    "x": x_rp,
    "up3_down2_const": ssig.resample_poly(x_rp, 3, 2).tolist(),
    "up2_down3_mean": ssig.resample_poly(x_rp, 2, 3, padtype="mean").tolist(),
    "up3_down4_edge": ssig.resample_poly(x_rp, 3, 4, padtype="edge").tolist(),
    "up2_down1_custom": ssig.resample_poly(x_rp, 2, 1, window=[0.25, 0.5, 0.25]).tolist(),
}

# 8. unwrap, standardize, lcorr, transferFunctionTransform
p_wrap = [0.0, 1.5, 3.0, -2.5, -1.0, 0.5, 2.0, -3.0]
x_std = [2.0, 4.0, 4.0, 4.0, 5.0, 5.0, 7.0, 9.0]
a_corr = [1.0, 2.0, 3.0, 4.0]
b_corr = [0.5, -1.0, 2.0]
b_lp, a_lp = [1.0], [1.0, math.sqrt(2.0), 1.0] # 2nd-order Butterworth prototype

out["misc"] = {
    "unwrap_input": p_wrap,
    "unwrap_default": np.unwrap(p_wrap).tolist(),
    "unwrap_tol4": np.unwrap(p_wrap, discont=4.0).tolist(),
    "standardize_input": x_std,
    "standardize_ddof1": sstats.zscore(x_std, ddof=1).tolist(),
    "lcorr_a": a_corr,
    "lcorr_b": b_corr,
    "lcorr_ref": ssig.correlate(b_corr, a_corr, mode="full").tolist(),
    "tf_proto": {"b": b_lp, "a": a_lp},
    "tf_lp2lp": {
        "b": ssig.lp2lp(b_lp, a_lp, wo=2.5)[0].tolist(),
        "a": ssig.lp2lp(b_lp, a_lp, wo=2.5)[1].tolist(),
    },
    "tf_lp2hp": {
        "b": ssig.lp2hp(b_lp, a_lp, wo=2.5)[0].tolist(),
        "a": ssig.lp2hp(b_lp, a_lp, wo=2.5)[1].tolist(),
    },
    "tf_lp2bp": {
        "b": ssig.lp2bp(b_lp, a_lp, wo=3.0, bw=1.2)[0].tolist(),
        "a": ssig.lp2bp(b_lp, a_lp, wo=3.0, bw=1.2)[1].tolist(),
    },
    "tf_lp2bs": {
        "b": ssig.lp2bs(b_lp, a_lp, wo=3.0, bw=1.2)[0].tolist(),
        "a": ssig.lp2bs(b_lp, a_lp, wo=3.0, bw=1.2)[1].tolist(),
    },
    "tf_bilinear": {
        "b": ssig.bilinear(b_lp, a_lp, fs=10.0)[0].tolist(),
        "a": ssig.bilinear(b_lp, a_lp, fs=10.0)[1].tolist(),
    },
}

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "windows-waveforms-1700-ref.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print("Wrote", out_path)
