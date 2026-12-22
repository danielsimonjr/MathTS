#!/usr/bin/env python3
"""
Differential oracle generator for GitHub parity issue #1697 (SIG-2-p2):
Filtering API and filter design (part 2/2 — 59 rows).

Generates `signal-parity-1697-ref.json` using live SciPy (`scipy.signal`,
`scipy.special`), NumPy, and SymPy. The JSON fixture is checked in and consumed
by `signal-parity-1697.test.ts` with no live Python at test time.
"""

from __future__ import annotations

import json
import pathlib
import platform
import numpy as np
import scipy
from scipy import signal as sig
from scipy import special as sp
import sympy


def c_pair(v: complex | float) -> list[float]:
    c = complex(v)
    return [float(c.real), float(c.imag)]


def c_list(arr: np.ndarray) -> list[list[float]]:
    return [c_pair(v) for v in arr]


def c_mat(arr: np.ndarray) -> list[list[list[float]]]:
    return [[c_pair(v) for v in row] for row in arr]


def main() -> None:
    # Shared prototype: 3rd-order Chebyshev-I with 1 dB passband ripple
    z_ch3, p_ch3, k_ch3 = sig.cheb1ap(3, 1.0)
    z_el4, p_el4, k_el4 = sig.ellipap(4, 1.0, 40.0)
    z_bu4, p_bu4, k_bu4 = sig.buttap(4)

    # 1. ZPK transforms (lp2lp_zpk, lp2hp_zpk, lp2bp_zpk, lp2bs_zpk, bilinear_zpk)
    def pack_zpk(z, p, k):
        return {"z": c_list(z), "p": c_list(p), "k": float(np.real(k))}

    lp_zpk = pack_zpk(*sig.lp2lp_zpk(z_el4, p_el4, k_el4, wo=2.5))
    hp_zpk = pack_zpk(*sig.lp2hp_zpk(z_el4, p_el4, k_el4, wo=2.5))
    bp_zpk = pack_zpk(*sig.lp2bp_zpk(z_ch3, p_ch3, k_ch3, wo=3.0, bw=1.2))
    bs_zpk = pack_zpk(*sig.lp2bs_zpk(z_ch3, p_ch3, k_ch3, wo=3.0, bw=1.2))
    bilin_zpk = pack_zpk(*sig.bilinear_zpk(z_el4, p_el4, k_el4, fs=10.0))

    # 2. band_stop_obj across butter, cheby, ellip
    bso_butter = float(sig.band_stop_obj(0.45, 0, np.array([0.4, 0.7]), np.array([0.5, 0.6]), 1.0, 30.0, "butter"))
    bso_cheby = float(sig.band_stop_obj(0.45, 0, np.array([0.4, 0.7]), np.array([0.5, 0.6]), 1.0, 30.0, "cheby"))
    bso_ellip = float(sig.band_stop_obj(0.45, 0, np.array([0.4, 0.7]), np.array([0.5, 0.6]), 1.0, 30.0, "ellip"))

    # 3. findfreqs, freqs_zpk, freqz_zpk, sosfreqz, sos2zpk, sosfilt_zi
    ff_ba = sig.findfreqs([1.0, 0.0], [1.0, 8.0, 25.0], 9, kind="ba").tolist()
    ff_zp = sig.findfreqs(z_el4, p_el4, 11, kind="zp").tolist()

    w_an = np.array([0.1, 0.5, 1.0, 2.0, 5.0])
    _, h_freqs_zpk = sig.freqs_zpk(z_el4, p_el4, k_el4, worN=w_an)

    sos_bu4 = sig.butter(4, 0.3, output="sos")
    w_dig = np.array([0.0, 0.25, 0.5, 1.0, 2.0, np.pi])
    _, h_sos = sig.sosfreqz(sos_bu4, worN=w_dig)
    z_s4, p_s4, k_s4 = sig.sos2zpk(sos_bu4)
    _, h_freqz_zpk = sig.freqz_zpk(z_s4, p_s4, k_s4, worN=w_dig)
    zi_sos = sig.sosfilt_zi(sos_bu4).tolist()

    # 4. normalize
    nb1, na1 = sig.normalize([0.0, 2.0, 4.0], [0.0, 2.0, 6.0])
    nb2, na2 = sig.normalize([[0.0, 2.0, 4.0], [0.0, 6.0, 8.0]], [2.0, 4.0])

    # 5. unique_roots, invres, invresz
    roots_in = np.array([1.0, 1.0 + 1e-4, -2.0, -2.0 - 2e-4, 0.5 + 0.5j, 0.5 - 0.5j])
    ur_min_u, ur_min_m = sig.unique_roots(roots_in, tol=1e-3, rtype="min")
    ur_avg_u, ur_avg_m = sig.unique_roots(roots_in, tol=1e-3, rtype="avg")
    ur_max_u, ur_max_m = sig.unique_roots(roots_in, tol=1e-3, rtype="max")

    inv_b, inv_a = sig.invres([1.0, 2.0, -0.5], [-1.0, -1.0, -3.0], [2.0, 1.0])
    invz_b, invz_a = sig.invresz([0.5, -0.25, 1.0], [0.5, 0.5, -0.4], [1.0, 0.2])

    # 6. zp2ss (verify frequency response matches zpk & state-space matches zpk2ss)
    A_ss, B_ss, C_ss, D_ss = sig.zpk2ss(z_s4, p_s4, k_s4)

    # 7. minimum_phase (homomorphic half=True/False + hilbert)
    h_lin = sig.firwin(15, 0.35)
    mp_homo_half = sig.minimum_phase(h_lin, method="homomorphic", half=True).tolist()
    mp_homo_full = sig.minimum_phase(h_lin, method="homomorphic", half=False).tolist()
    mp_hilb = sig.minimum_phase(h_lin, method="hilbert", half=True).tolist()

    # 8. zerophase reference on symmetric Type-I FIR & antisymmetric Type-III FIR
    h_type1 = np.array([0.1, 0.25, 0.3, 0.25, 0.1])
    h_type3 = np.array([-0.2, -0.5, 0.0, 0.5, 0.2])
    w_zp = np.linspace(0.0, np.pi, 16, endpoint=False)
    _, H1 = sig.freqz(h_type1, [1.0], worN=w_zp)
    hr_type1 = np.real(H1 * np.exp(1j * w_zp * 2.0)).tolist()
    _, H3 = sig.freqz(h_type3, [1.0], worN=w_zp)
    hr_type3 = np.imag(H3 * np.exp(1j * w_zp * 2.0)).tolist()

    # 9. lfiltic
    b_ic, a_ic = sig.butter(3, 0.25)
    y_past = np.array([1.2, -0.4, 0.8])
    x_past = np.array([0.5, 0.1, -0.3])
    zi_ic = sig.lfiltic(b_ic, a_ic, y_past, x_past).tolist()
    zi_ic_nox = sig.lfiltic(b_ic, a_ic, y_past).tolist()

    # 10. check_COLA / check_NOLA / kaiser_atten / kaiser_beta / correlation_lags
    cola_cases = [
        {"win": "hann", "nperseg": 64, "noverlap": 32, "expected": bool(sig.check_COLA("hann", 64, 32))},
        {"win": "hann", "nperseg": 64, "noverlap": 16, "expected": bool(sig.check_COLA("hann", 64, 16))},
        {"win": "hamming", "nperseg": 32, "noverlap": 16, "expected": bool(sig.check_COLA("hamming", 32, 16))},
        {"win": "boxcar", "nperseg": 16, "noverlap": 0, "expected": bool(sig.check_COLA("boxcar", 16, 0))},
    ]
    nola_cases = [
        {"win": "hann", "nperseg": 64, "noverlap": 16, "expected": bool(sig.check_NOLA("hann", 64, 16))},
        {"win": "hann", "nperseg": 64, "noverlap": 0, "expected": bool(sig.check_NOLA("hann", 64, 0))},
        {"win": "hamming", "nperseg": 32, "noverlap": 8, "expected": bool(sig.check_NOLA("hamming", 32, 8))},
    ]
    kaiser_ref = {
        "atten_51_01": float(sig.kaiser_atten(51, 0.1)),
        "beta_15": float(sig.kaiser_beta(15.0)),
        "beta_35": float(sig.kaiser_beta(35.0)),
        "beta_65": float(sig.kaiser_beta(65.0)),
    }
    lags_ref = {
        "full": sig.correlation_lags(5, 3, mode="full").tolist(),
        "same": sig.correlation_lags(5, 3, mode="same").tolist(),
        "valid": sig.correlation_lags(5, 3, mode="valid").tolist(),
        "valid_rev": sig.correlation_lags(3, 5, mode="valid").tolist(),
    }

    # 11. correlate2d, sepfir2d, order_filter, oaconvolve
    m2d = np.array(
        [
            [1.0, 2.0, 3.0, 4.0],
            [5.0, 6.0, 7.0, 8.0],
            [9.0, 10.0, 11.0, 12.0],
        ]
    )
    k2d = np.array([[1.0, 2.0], [3.0, 4.0]])
    corr2d_ref = {
        "full": sig.correlate2d(m2d, k2d, mode="full").tolist(),
        "same_fill": sig.correlate2d(m2d, k2d, mode="same", boundary="fill", fillvalue=1.5).tolist(),
        "same_wrap": sig.correlate2d(m2d, k2d, mode="same", boundary="wrap").tolist(),
        "same_symm": sig.correlate2d(m2d, k2d, mode="same", boundary="symm").tolist(),
        "valid": sig.correlate2d(m2d, k2d, mode="valid").tolist(),
    }
    sepfir_ref = sig.sepfir2d(m2d, [1.0, 2.0, 3.0], [1.0, 4.0, 2.0]).tolist()
    cross_dom = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])
    order_2d_ref = sig.order_filter(m2d, cross_dom, 2).tolist()
    order_1d_ref = sig.order_filter(np.array([3.0, 1.0, 4.0, 1.0, 5.0, 9.0, 2.0]), [1, 1, 1], 1).tolist()

    oa_a = np.arange(1.0, 41.0)
    oa_b = np.array([0.25, 0.5, 0.25, -0.1])
    oaconv_ref = {
        "full": sig.oaconvolve(oa_a, oa_b, mode="full").tolist(),
        "same": sig.oaconvolve(oa_a, oa_b, mode="same").tolist(),
        "valid": sig.oaconvolve(oa_a, oa_b, mode="valid").tolist(),
        "2d_full": sig.oaconvolve(m2d, k2d, mode="full").tolist(),
    }

    # 12. firwin_2d, gammatone, hilbert2, iircomb, max_len_seq, whittaker_henderson
    fw2d_sep = sig.firwin_2d((5, 7), ("hamming", "hann"), fc=0.4).tolist()
    fw2d_circ = sig.firwin_2d((5, 7), "hamming", fc=0.4, circular=True).tolist()

    gt_fir_b, gt_fir_a = sig.gammatone(440.0, "fir", order=4, numtaps=32, fs=8000.0)
    gt_iir_b, gt_iir_a = sig.gammatone(440.0, "iir", fs=8000.0)

    h2_in = np.array(
        [
            [1.0, 2.0, 0.5, -1.0, 3.0],
            [0.0, 1.5, -2.0, 4.0, 1.0],
            [2.0, -0.5, 1.0, 0.5, -1.5],
            [-1.0, 3.0, 2.0, -0.5, 0.0],
        ]
    )
    h2_out = c_mat(sig.hilbert2(h2_in))

    comb_notch_b, comb_notch_a = sig.iircomb(0.25, 10.0, ftype="notch", fs=2.0, pass_zero=False)
    comb_peak_b, comb_peak_a = sig.iircomb(0.25, 10.0, ftype="peak", fs=2.0, pass_zero=True)

    mls4_seq, mls4_st = sig.max_len_seq(4)
    mls8_seq, mls8_st = sig.max_len_seq(8, state=[1, 0, 1, 1, 0, 0, 1, 0], length=25)

    wh_y = np.sin(np.linspace(0, 2 * np.pi, 24)) + 0.15 * np.cos(np.linspace(0, 14 * np.pi, 24))
    wh_fixed = sig.whittaker_henderson(wh_y, lamb=25.0, order=2)
    wh_reml = sig.whittaker_henderson(wh_y, lamb="reml", order=2)
    wh_weights = np.ones_like(wh_y)
    wh_weights[5] = 0.0
    wh_y_nan = wh_y.copy()
    wh_y_nan[5] = np.nan
    wh_weighted = sig.whittaker_henderson(wh_y_nan, lamb=10.0, order=2, weights=wh_weights)

    # 13. Mathcad IIR prototypes & band mapping (cheby, iirlow, iirhigh, iirpass, iirstop)
    iirlow_b, iirlow_a = sig.butter(4, 0.3, btype="low")
    iirhigh_b, iirhigh_a = sig.cheby1(3, 1.0, 0.4, btype="high")
    iirpass_b, iirpass_a = sig.cheby2(3, 35.0, [0.2, 0.5], btype="bandpass")
    iirstop_b, iirstop_a = sig.ellip(3, 1.0, 40.0, [0.25, 0.55], btype="bandstop")

    # 14. Wolfram KaiserBesselWindow exact I0(alpha * sqrt(1 - 4 x^2)) / I0(alpha)
    kb_xs = [-0.6, -0.5, -0.25, 0.0, 0.25, 0.5, 0.6]
    kb_vals = [
        float(sp.i0(3.0 * np.sqrt(1.0 - 4.0 * x * x)) / sp.i0(3.0)) if abs(x) <= 0.5 else 0.0
        for x in kb_xs
    ]

    out = {
        "meta": {
            "python": platform.python_version(),
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
        },
        "protos": {
            "cheb1_3_1": pack_zpk(z_ch3, p_ch3, k_ch3),
            "ellip_4_1_40": pack_zpk(z_el4, p_el4, k_el4),
            "butter_4": pack_zpk(z_bu4, p_bu4, k_bu4),
        },
        "zpk_transforms": {
            "lp2lp": lp_zpk,
            "lp2hp": hp_zpk,
            "lp2bp": bp_zpk,
            "lp2bs": bs_zpk,
            "bilinear": bilin_zpk,
        },
        "band_stop_obj": {
            "butter": bso_butter,
            "cheby": bso_cheby,
            "ellip": bso_ellip,
        },
        "responses": {
            "findfreqs_ba": ff_ba,
            "findfreqs_zp": ff_zp,
            "w_an": w_an.tolist(),
            "freqs_zpk_h": c_list(h_freqs_zpk),
            "sos_bu4": sos_bu4.tolist(),
            "w_dig": w_dig.tolist(),
            "sosfreqz_h": c_list(h_sos),
            "sos2zpk": pack_zpk(z_s4, p_s4, k_s4),
            "freqz_zpk_h": c_list(h_freqz_zpk),
            "sosfilt_zi": zi_sos,
        },
        "normalize": {
            "1d": {"b": nb1.tolist(), "a": na1.tolist()},
            "2d": {"b": nb2.tolist(), "a": na2.tolist()},
        },
        "unique_roots": {
            "input": c_list(roots_in),
            "min": {"unique": c_list(ur_min_u), "mult": ur_min_m.tolist()},
            "avg": {"unique": c_list(ur_avg_u), "mult": ur_avg_m.tolist()},
            "max": {"unique": c_list(ur_max_u), "mult": ur_max_m.tolist()},
        },
        "invres": {
            "s": {"b": np.real(inv_b).tolist(), "a": np.real(inv_a).tolist()},
            "z": {"b": np.real(invz_b).tolist(), "a": np.real(invz_a).tolist()},
        },
        "zp2ss": {
            "A": A_ss.tolist(),
            "B": B_ss.tolist(),
            "C": C_ss.tolist(),
            "D": D_ss.tolist(),
        },
        "minimum_phase": {
            "h_lin": h_lin.tolist(),
            "homo_half": mp_homo_half,
            "homo_full": mp_homo_full,
            "hilbert": mp_hilb,
        },
        "zerophase": {
            "w": w_zp.tolist(),
            "h_type1": h_type1.tolist(),
            "hr_type1": hr_type1,
            "h_type3": h_type3.tolist(),
            "hr_type3": hr_type3,
        },
        "lfiltic": {
            "b": b_ic.tolist(),
            "a": a_ic.tolist(),
            "y": y_past.tolist(),
            "x": x_past.tolist(),
            "zi": zi_ic,
            "zi_nox": zi_ic_nox,
        },
        "cola": cola_cases,
        "nola": nola_cases,
        "kaiser": kaiser_ref,
        "correlation_lags": lags_ref,
        "correlate2d": {"m2d": m2d.tolist(), "k2d": k2d.tolist(), **corr2d_ref},
        "sepfir2d": sepfir_ref,
        "order_filter": {"cross_dom": cross_dom.tolist(), "out_2d": order_2d_ref, "out_1d": order_1d_ref},
        "oaconvolve": {"a": oa_a.tolist(), "b": oa_b.tolist(), **oaconv_ref},
        "firwin_2d": {"sep": fw2d_sep, "circ": fw2d_circ},
        "gammatone": {
            "fir": {"b": gt_fir_b.tolist(), "a": gt_fir_a.tolist()},
            "iir": {"b": gt_iir_b.tolist(), "a": gt_iir_a.tolist()},
        },
        "hilbert2": {"input": h2_in.tolist(), "output": h2_out},
        "iircomb": {
            "notch": {"b": comb_notch_b.tolist(), "a": comb_notch_a.tolist()},
            "peak": {"b": comb_peak_b.tolist(), "a": comb_peak_a.tolist()},
        },
        "max_len_seq": {
            "mls4": {"seq": mls4_seq.tolist(), "state": mls4_st.tolist()},
            "mls8": {"seq": mls8_seq.tolist(), "state": mls8_st.tolist()},
        },
        "whittaker_henderson": {
            "y": wh_y.tolist(),
            "fixed": {"x": wh_fixed.x.tolist(), "lamb": float(wh_fixed.lamb)},
            "reml": {"x": wh_reml.x.tolist(), "lamb": float(wh_reml.lamb)},
            "weighted": {"x": wh_weighted.x.tolist(), "lamb": float(wh_weighted.lamb)},
        },
        "mathcad_iir": {
            "iirlow": {"b": iirlow_b.tolist(), "a": iirlow_a.tolist()},
            "iirhigh": {"b": iirhigh_b.tolist(), "a": iirhigh_a.tolist()},
            "iirpass": {"b": iirpass_b.tolist(), "a": iirpass_a.tolist()},
            "iirstop": {"b": iirstop_b.tolist(), "a": iirstop_a.tolist()},
        },
        "kaiser_bessel_window": {"xs": kb_xs, "vals": kb_vals},
    }

    target = pathlib.Path(__file__).with_name("signal-parity-1697-ref.json")
    target.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {target} (SciPy {scipy.__version__}, NumPy {np.__version__}, SymPy {sympy.__version__})")


if __name__ == "__main__":
    main()
