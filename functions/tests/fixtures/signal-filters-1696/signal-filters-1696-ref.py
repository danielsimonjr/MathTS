#!/usr/bin/env python3
"""Generate reference differential oracle fixture for #1696 (SIG-2-p1).

Uses NumPy 2.5.5, SciPy 1.18.1, SymPy 1.14.0, and mpmath 1.3.0.
Outputs functions/tests/fixtures/signal-filters-1696/signal-filters-1696-ref.json.
"""
from __future__ import annotations

import json
import pathlib
import numpy as np
import scipy
import scipy.signal as sig
import sympy
import mpmath


def c_list(arr) -> list[dict[str, float]]:
    return [{"re": float(np.real(v)), "im": float(np.imag(v))} for v in np.asarray(arr).ravel()]


def f_list(arr) -> list:
    return np.asarray(arr, dtype=float).tolist()


def main() -> None:
    out: dict = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
            "mpmath": mpmath.__version__,
        },
        "prototypes": {},
        "transforms": {},
        "iir": {},
        "ord": {},
        "bilinear": {},
        "fir": {},
        "filtering": {},
        "responses": {},
        "conversions": {},
    }

    # --- Group I: Analog Prototypes ---
    for n in [0, 1, 3, 4]:
        z, p, k = sig.buttap(n)
        out["prototypes"][f"buttap_{n}"] = {"z": c_list(z), "p": c_list(p), "k": float(k)}
    for n, rp in [(0, 1.0), (3, 1.0), (4, 0.5)]:
        z, p, k = sig.cheb1ap(n, rp)
        out["prototypes"][f"cheb1ap_{n}_{rp}"] = {"z": c_list(z), "p": c_list(p), "k": float(k)}
    for n, rs in [(0, 40.0), (3, 40.0), (4, 30.0)]:
        z, p, k = sig.cheb2ap(n, rs)
        out["prototypes"][f"cheb2ap_{n}_{rs}"] = {"z": c_list(z), "p": c_list(p), "k": float(k)}
    for n, rp, rs in [(0, 1.0, 40.0), (1, 1.0, 40.0), (3, 1.0, 40.0), (4, 0.5, 50.0)]:
        z, p, k = sig.ellipap(n, rp, rs)
        out["prototypes"][f"ellipap_{n}_{rp}_{rs}"] = {"z": c_list(z), "p": c_list(p), "k": float(k)}
    for n in [1, 2, 3, 4, 5]:
        for norm in ["phase", "delay", "mag"]:
            z, p, k = sig.besselap(n, norm=norm)
            out["prototypes"][f"besselap_{n}_{norm}"] = {"z": c_list(z), "p": c_list(p), "k": float(k)}

    # --- Group X: Analog Band Transforms (TF and ZPK) ---
    b0, a0 = sig.butter(3, 1.0, analog=True)
    z0, p0, k0 = sig.buttap(3)
    b_lp, a_lp = sig.lp2lp(b0, a0, wo=2.5)
    z_lp, p_lp, k_lp = sig.lp2lp_zpk(z0, p0, k0, wo=2.5)
    b_hp, a_hp = sig.lp2hp(b0, a0, wo=2.5)
    z_hp, p_hp, k_hp = sig.lp2hp_zpk(z0, p0, k0, wo=2.5)
    b_bp, a_bp = sig.lp2bp(b0, a0, wo=5.0, bw=2.0)
    z_bp, p_bp, k_bp = sig.lp2bp_zpk(z0, p0, k0, wo=5.0, bw=2.0)
    b_bs, a_bs = sig.lp2bs(b0, a0, wo=5.0, bw=2.0)
    z_bs, p_bs, k_bs = sig.lp2bs_zpk(z0, p0, k0, wo=5.0, bw=2.0)
    out["transforms"] = {
        "b0": f_list(b0),
        "a0": f_list(a0),
        "lp2lp_ba": {"b": f_list(b_lp), "a": f_list(a_lp)},
        "lp2lp_zpk": {"z": c_list(z_lp), "p": c_list(p_lp), "k": float(k_lp)},
        "lp2hp_ba": {"b": f_list(b_hp), "a": f_list(a_hp)},
        "lp2hp_zpk": {"z": c_list(z_hp), "p": c_list(p_hp), "k": float(k_hp)},
        "lp2bp_ba": {"b": f_list(b_bp), "a": f_list(a_bp)},
        "lp2bp_zpk": {"z": c_list(z_bp), "p": c_list(p_bp), "k": float(k_bp)},
        "lp2bs_ba": {"b": f_list(b_bs), "a": f_list(a_bs)},
        "lp2bs_zpk": {"z": c_list(z_bs), "p": c_list(p_bs), "k": float(k_bs)},
    }

    # --- Group I: IIR Designers (analog, output=ba/zpk/sos, fs) ---
    b_ba, a_ba = sig.butter(4, 200, btype="low", fs=1000)
    z_zpk, p_zpk, k_zpk = sig.butter(4, 0.25, btype="high", output="zpk")
    sos_b = sig.butter(4, 0.2, output="sos")
    b_an, a_an = sig.butter(3, 100.0, btype="low", analog=True)
    sos_c1 = sig.cheby1(4, 1.0, [100, 300], btype="bandpass", output="sos", fs=1000)
    b_c2, a_c2 = sig.cheby2(4, 40.0, 200.0, btype="high", analog=True)
    sos_el = sig.ellip(4, 1.0, 40.0, 0.3, output="sos")
    b_bes, a_bes = sig.bessel(4, 0.3, btype="low", norm="phase")
    b_bes_an, a_bes_an = sig.bessel(3, 10.0, btype="low", analog=True, norm="delay")
    b_bes_mag, a_bes_mag = sig.bessel(4, 0.25, btype="high", norm="mag")
    sos_iirf = sig.iirfilter(3, [0.2, 0.5], rp=1, rs=40, btype="bandpass", ftype="ellip", output="sos")
    sos_iird = sig.iirdesign(0.2, 0.3, 3, 40, ftype="cheby1", output="sos")
    b_iird_an, a_iird_an = sig.iirdesign(20.0, 30.0, 3, 40, analog=True, ftype="butter")
    out["iir"] = {
        "butter_fs_ba": {"b": f_list(b_ba), "a": f_list(a_ba)},
        "butter_high_zpk": {"z": c_list(z_zpk), "p": c_list(p_zpk), "k": float(k_zpk)},
        "butter_sos": f_list(sos_b),
        "butter_analog": {"b": f_list(b_an), "a": f_list(a_an)},
        "cheby1_bp_fs_sos": f_list(sos_c1),
        "cheby2_hp_analog": {"b": f_list(b_c2), "a": f_list(a_c2)},
        "ellip_sos": f_list(sos_el),
        "bessel_phase": {"b": f_list(b_bes), "a": f_list(a_bes)},
        "bessel_delay_analog": {"b": f_list(b_bes_an), "a": f_list(a_bes_an)},
        "bessel_mag_hp": {"b": f_list(b_bes_mag), "a": f_list(a_bes_mag)},
        "iirfilter_ellip_bp_sos": f_list(sos_iirf),
        "iirdesign_cheby1_sos": f_list(sos_iird),
        "iirdesign_butter_analog": {"b": f_list(b_iird_an), "a": f_list(a_iird_an)},
    }

    # --- Group I: Order Estimators ---
    for name, fn in [
        ("buttord", sig.buttord),
        ("cheb1ord", sig.cheb1ord),
        ("cheb2ord", sig.cheb2ord),
        ("ellipord", sig.ellipord),
    ]:
        cases = {}
        n1, w1 = fn(0.2, 0.3, 3, 40)
        cases["lp"] = {"N": int(n1), "Wn": float(w1)}
        n2, w2 = fn(0.3, 0.2, 3, 40)
        cases["hp"] = {"N": int(n2), "Wn": float(w2)}
        n3, w3 = fn([0.2, 0.5], [0.1, 0.6], 3, 40)
        cases["bp"] = {"N": int(n3), "Wn": f_list(w3)}
        n4, w4 = fn([0.1, 0.6], [0.2, 0.5], 3, 40)
        cases["bs"] = {"N": int(n4), "Wn": f_list(w4)}
        n5, w5 = fn(20.0, 30.0, 3, 40, analog=True)
        cases["analog_lp"] = {"N": int(n5), "Wn": float(w5)}
        n6, w6 = fn(200.0, 300.0, 3, 40, fs=2000.0)
        cases["fs_lp"] = {"N": int(n6), "Wn": float(w6)}
        out["ord"][name] = cases

    # --- Bilinear (TF, ZPK, prewarp) ---
    zb, pb, kb = sig.bilinear_zpk(z0, p0, k0, fs=2.0)
    # Prewarped analog s-domain filter H(s) = 1/(s + 2*pi*50) at fs=1000, fp=50
    fp = 50.0
    fs_b = 1000.0
    fs_pre = np.pi * fp / np.tan(np.pi * fp / fs_b)
    b_pre, a_pre = sig.bilinear([1.0], [1.0, 2.0 * np.pi * fp], fs=fs_pre)
    out["bilinear"] = {
        "zpk": {"z": c_list(zb), "p": c_list(pb), "k": float(kb)},
        "prewarp_ba": {"b": f_list(b_pre), "a": f_list(a_pre)},
    }

    # --- Group F: FIR Design ---
    out["fir"] = {
        "firwin_hp": f_list(sig.firwin(21, 0.3, pass_zero="highpass", window="hann")),
        "firwin_bp": f_list(sig.firwin(21, [0.2, 0.5], pass_zero="bandpass", window="blackman")),
        "firwin_bs": f_list(sig.firwin(21, [0.2, 0.5], pass_zero="bandstop", window=("kaiser", 5.0))),
        "firwin_multi": f_list(sig.firwin(31, [0.1, 0.3, 0.6, 0.8], pass_zero=False)),
        "firwin_width": f_list(sig.firwin(31, 0.25, width=0.05)),
        "firwin_fs": f_list(sig.firwin(15, 250.0, fs=1000.0, window="hamming")),
        "firwin_noscale": f_list(sig.firwin(11, 0.3, scale=False)),
        "firwin2_basic": f_list(sig.firwin2(15, [0.0, 0.3, 0.4, 1.0], [1.0, 1.0, 0.0, 0.0])),
        "firwin2_step": f_list(sig.firwin2(15, [0.0, 0.3, 0.3, 1.0], [1.0, 1.0, 0.0, 0.0])),
        "firwin2_antisym": f_list(
            sig.firwin2(11, [0.0, 0.2, 0.5, 0.8, 1.0], [0.0, 1.0, 1.0, 0.0, 0.0], antisymmetric=True)
        ),
        "firwin2_fs": f_list(sig.firwin2(15, [0.0, 150.0, 200.0, 500.0], [1.0, 1.0, 0.0, 0.0], fs=1000.0)),
        "firls_weighted": f_list(sig.firls(11, [0, 0.3, 0.4, 1], [1, 1, 0, 0], weight=[1, 10])),
        "firls_fs": f_list(sig.firls(11, [0, 150, 200, 500], [1, 1, 0, 0], fs=1000)),
        "remez_weight": f_list(sig.remez(21, [0, 0.15, 0.25, 0.5], [1, 0], weight=[1, 10])),
        "remez_diff": f_list(sig.remez(15, [0.05, 0.45], [1], type="differentiator")),
        "remez_hilbert": f_list(sig.remez(15, [0.05, 0.45], [1], type="hilbert")),
        "remez_fs": f_list(sig.remez(21, [0, 150, 250, 500], [1, 0], fs=1000)),
        "kaiserord_60_01": {"numtaps": int(sig.kaiserord(60, 0.1)[0]), "beta": float(sig.kaiserord(60, 0.1)[1])},
        "kaiserord_40_005": {"numtaps": int(sig.kaiserord(40, 0.05)[0]), "beta": float(sig.kaiserord(40, 0.05)[1])},
        "kaiserord_15_02": {"numtaps": int(sig.kaiserord(15, 0.2)[0]), "beta": float(sig.kaiserord(15, 0.2)[1])},
    }

    # --- Group S: Filtering (lfilter axis, filtic, filtfilt, sosfiltfilt, hilbert, fftconvolve) ---
    b4, a4 = sig.butter(4, 0.2)
    sos4 = sig.butter(4, 0.2, output="sos")
    x1d = np.sin(0.5 * np.arange(30)) + 0.05 * np.arange(30)
    x2d = np.vstack([np.sin(0.4 * np.arange(25)), np.cos(0.3 * np.arange(25))])
    zi_ic = sig.lfiltic([0.2, 0.3, 0.1], [1.0, -0.5, 0.25], [1.0, 2.0], [3.0, 4.0])
    zi_ic_nox = sig.lfiltic([0.2, 0.3, 0.1], [1.0, -0.5, 0.25], [1.0, 2.0])
    out["filtering"] = {
        "b4": f_list(b4),
        "a4": f_list(a4),
        "sos4": f_list(sos4),
        "x1d": f_list(x1d),
        "x2d": f_list(x2d),
        "lfilter_2d_axis1": f_list(sig.lfilter(b4, a4, x2d, axis=1)),
        "lfilter_2d_axis0": f_list(sig.lfilter([0.5, 0.5], [1.0], x2d, axis=0)),
        "filtic_yx": f_list(zi_ic),
        "filtic_y": f_list(zi_ic_nox),
        "filtfilt_odd": f_list(sig.filtfilt(b4, a4, x1d, padtype="odd")),
        "filtfilt_even": f_list(sig.filtfilt(b4, a4, x1d, padtype="even")),
        "filtfilt_constant": f_list(sig.filtfilt(b4, a4, x1d, padtype="constant")),
        "filtfilt_none": f_list(sig.filtfilt(b4, a4, x1d, padtype=None)),
        "filtfilt_gust": f_list(sig.filtfilt(b4, a4, x1d, method="gust")),
        "filtfilt_2d_axis1": f_list(sig.filtfilt(b4, a4, x2d, axis=1)),
        "sosfiltfilt_odd": f_list(sig.sosfiltfilt(sos4, x1d, padtype="odd")),
        "sosfiltfilt_even": f_list(sig.sosfiltfilt(sos4, x1d, padtype="even")),
        "sosfiltfilt_constant": f_list(sig.sosfiltfilt(sos4, x1d, padtype="constant")),
        "sosfiltfilt_none": f_list(sig.sosfiltfilt(sos4, x1d, padtype=None)),
        "sosfiltfilt_2d_axis1": f_list(sig.sosfiltfilt(sos4, x2d, axis=1)),
        "hilbert_1d": c_list(sig.hilbert([1.0, 2.0, 3.0, 4.0, 3.0, 1.0])),
        "hilbert_N8": c_list(sig.hilbert([1.0, 2.0, 3.0, 4.0, 3.0, 1.0], N=8)),
        "fftconvolve_valid_swapped": f_list(sig.fftconvolve([1.0, 2.0], [1.0, 2.0, 3.0, 4.0], mode="valid")),
    }

    # --- Group S: Responses (freqz whole/fs, freqs, freqz_sos) ---
    w_fw, h_fw = sig.freqz([1, 2], [1, -0.5], worN=8, whole=True)
    w_ffs, h_ffs = sig.freqz([1, 2], [1, -0.5], worN=8, fs=1000.0)
    w_fhz, h_fhz = sig.freqz([1, 2], [1, -0.5], worN=[0.0, 100.0, 250.0], fs=1000.0)
    w_an, h_an = sig.freqs(b_an, a_an, worN=[1.0, 10.0, 100.0, 1000.0])
    w_an_auto, h_an_auto = sig.freqs(b_an, a_an, worN=5)
    w_sos, h_sos = sig.freqz_sos(sos4, worN=8)
    w_sos_w, h_sos_w = sig.freqz_sos(sos4, worN=8, whole=True, fs=1000.0)
    out["responses"] = {
        "freqz_whole": {"w": f_list(w_fw), "h": c_list(h_fw)},
        "freqz_fs": {"w": f_list(w_ffs), "h": c_list(h_ffs)},
        "freqz_hz_vec": {"w": f_list(w_fhz), "h": c_list(h_fhz)},
        "freqs_explicit": {"w": f_list(w_an), "h": c_list(h_an)},
        "freqs_auto5": {"w": f_list(w_an_auto), "h": c_list(h_an_auto)},
        "freqz_sos_default": {"w": f_list(w_sos), "h": c_list(h_sos)},
        "freqz_sos_whole_fs": {"w": f_list(w_sos_w), "h": c_list(h_sos_w)},
    }

    # --- Group S: Conversions & residuez ---
    r1, p1, k1 = sig.residuez([1.0, 2.0, 3.0], [1.0, -1.5, 0.5])
    r2, p2, k2 = sig.residuez([1.0, 0.0, 0.0, 1.0], [1.0, -1.0, 0.25])
    sos_tf = sig.tf2sos(b4, a4)
    z_s, p_s, k_s = sig.sos2zpk(sos4)
    A_ss, B_ss, C_ss, D_ss = sig.tf2ss(b4, a4)
    z_ss, p_ss, k_ss = sig.ss2zpk(A_ss, B_ss, C_ss, D_ss)
    out["conversions"] = {
        "residuez_simple": {"r": c_list(r1), "p": c_list(p1), "k": f_list(k1)},
        "residuez_repeated_improper": {"r": c_list(r2), "p": c_list(p2), "k": f_list(k2)},
        "tf2sos_b4": f_list(sos_tf),
        "sos2zpk_sos4": {"z": c_list(z_s), "p": c_list(p_s), "k": float(k_s)},
        "ss2zpk_b4": {"z": c_list(z_ss), "p": c_list(p_ss), "k": float(k_ss)},
    }

    dest = pathlib.Path(__file__).with_suffix(".json")
    dest.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {dest} ({dest.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
