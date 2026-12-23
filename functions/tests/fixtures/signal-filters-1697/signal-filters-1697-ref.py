#!/usr/bin/env python3
"""Reference values for the differential tests of #1697 (filtering API and filter design, part 2).

Run: python signal-filters-1697-ref.py   (writes signal-filters-1697-ref.json next to this file)

Engines (recorded in the JSON): NumPy 2.5.5, SciPy 1.18.1, mpmath 1.3.0, PyWavelets, and GNU
Octave 8.4.0 with signal 1.4.5 (`zp2ss` only; 8.4.0 is the version on the build machine).

* SciPy rows: the SciPy function of the same name.
* MATLAB rows: Octave has no `ctf*`, `sos2ctf`, `zp2ctf`, `cascade` or `zerophase`. The filter that
  they describe is compared with SciPy (`sosfilt`, `zpk2tf`), and the zero-phase response with a
  phase that NumPy unwraps with period pi on a dense grid.
* Mathcad rows: the SciPy prototype, scaling and bilinear transform (`lp2*_zpk`, `bilinear_zpk`).
* Wolfram rows: there is no Wolfram kernel. The published definitions are written out again here
  with NumPy, SciPy (`remez`, `ndimage`) and mpmath, and share no code with the package.
"""
from __future__ import annotations

import json
import pathlib
import re
import subprocess
import warnings

import mpmath
import numpy as np
import pywt
import scipy
import scipy.ndimage as ndi
import scipy.optimize
import scipy.signal as sig

warnings.simplefilter("ignore")


def cplx(arr) -> list[dict[str, float]]:
    return [{"re": float(np.real(v)), "im": float(np.imag(v))} for v in np.asarray(arr).ravel()]


def real(arr) -> list:
    return np.asarray(arr, dtype=float).tolist()


def zpk(z, p, k) -> dict:
    return {"z": cplx(z), "p": cplx(p), "k": float(k)}


def ba(b, a) -> dict:
    return {"b": real(b), "a": real(a)}


def resp(w, h) -> dict:
    return {"w": real(w), "h": cplx(h)}


def reml_optimum(y, order, weights) -> float:
    """Optimum of the restricted likelihood in log(lamb), from Newton steps with 40 digits.

    The variance has (number of positive weights) - order degrees of freedom. SciPy 1.18.1 counts
    the zero weights too, and then its likelihood has no maximum: it returns lamb = 1.8e-30 here.
    """
    with mpmath.workdps(40):
        n = len(y)
        w = [mpmath.mpf(float(v)) for v in (np.ones(n) if weights is None else weights)]
        yv = mpmath.matrix([mpmath.mpf(float(v)) for v in y])
        d = np.diff(np.eye(n), order, axis=0).astype(int)
        seen = sum(v > 0 for v in w)
        pen = mpmath.matrix((d.T @ d).tolist())

        def cost(t):
            lam = mpmath.exp(t)
            m = pen * lam
            for i in range(n):
                m[i, i] += w[i]
            x = mpmath.lu_solve(m, mpmath.matrix([w[i] * yv[i] for i in range(n)]))
            r2 = sum(w[i] * (yv[i] - x[i]) ** 2 for i in range(n)) + lam * (x.T * pen * x)[0]
            chol = mpmath.cholesky(m)
            logdet = 2 * sum(mpmath.log(chol[i, i]) for i in range(n))
            return (seen - order) * mpmath.log(r2) - (n - order) * t + logdet

        found = scipy.optimize.minimize_scalar(lambda v: float(cost(mpmath.mpf(v))), bounds=(-5, 15), method="bounded")
        t, h = mpmath.mpf(found.x), mpmath.mpf(10) ** -10
        for _ in range(4):
            lo, mid, hi = cost(t - h), cost(t), cost(t + h)
            t -= h * (hi - lo) / 2 / (hi - 2 * mid + lo)
        return float(mpmath.exp(t))


def scipy_rows() -> dict:
    out: dict = {}
    rng = np.random.default_rng(1697)

    # zero-pole-gain transforms
    z, p, k = [-1.5, 0.5 + 2j, 0.5 - 2j], [-2, -1 + 1j, -1 - 1j, -0.3], 1.7
    out["proto"] = zpk(z, p, k)
    out["lp2lp_zpk"] = zpk(*sig.lp2lp_zpk(z, p, k, wo=2.5))
    out["lp2hp_zpk"] = zpk(*sig.lp2hp_zpk(z, p, k, wo=2.5))
    out["lp2bp_zpk"] = zpk(*sig.lp2bp_zpk(z, p, k, wo=2.5, bw=0.7))
    out["lp2bs_zpk"] = zpk(*sig.lp2bs_zpk(z, p, k, wo=2.5, bw=0.7))
    out["bilinear_zpk"] = zpk(*sig.bilinear_zpk(z, p, k, fs=3.0))
    out["findfreqs_ba"] = real(sig.findfreqs([1, 0], [1, 8, 25], 9))
    out["findfreqs_zp"] = real(sig.findfreqs(z, p, 7, kind="zp"))
    out["findfreqs_const"] = real(sig.findfreqs([2.0], [3.0], 5))
    out["freqs_zpk_auto"] = resp(*sig.freqs_zpk(z, p, k, worN=6))
    out["freqs_zpk_w"] = resp(*sig.freqs_zpk(z, p, k, worN=[0, 0.1, 2, 50]))
    zd, pd, kd = sig.ellip(5, 1, 40, 0.3, output="zpk")
    out["digital"] = zpk(zd, pd, kd)
    out["freqz_zpk"] = resp(*sig.freqz_zpk(zd, pd, kd, worN=9))
    out["freqz_zpk_whole"] = resp(*sig.freqz_zpk(zd, pd, kd, worN=8, whole=True, fs=100))
    out["freqz_zpk_w"] = resp(*sig.freqz_zpk(zd, pd, kd, worN=[1, 12.5, 40], fs=100))

    # second-order sections
    sos = sig.ellip(5, 1, 40, 0.3, output="sos")
    out["sos"] = real(sos)
    out["sosfilt_zi"] = real(sig.sosfilt_zi(sos))
    out["sosfreqz"] = resp(*sig.sosfreqz(sos, worN=7, fs=10))
    out["sos2zpk"] = zpk(*sig.sos2zpk(sos))
    odd = [[2, 1, 0, 1, -0.25, 0], [0, 3, 1.5, 2, 0.5, 0.25]]
    out["sos_odd"] = odd
    out["sos2zpk_odd"] = zpk(*sig.sos2zpk(odd))
    b, a = sig.butter(3, 0.2)
    out["butter3"] = ba(b, a)
    out["lfiltic"] = real(sig.lfiltic(b, a, [0.5, -0.25, 1.0], [1.0, 2.0]))
    out["lfiltic_fir"] = real(sig.lfiltic([1, 2, 3], [2.0], [], [4.0, 5.0]))

    # partial fractions
    cases = {
        "simple": ([3, -1], [-1, -2], []),
        "repeated": ([1, 2, -0.5], [-1, -1, -3], [2, 0, 1]),
        "complex": ([1 + 1j, 1 - 1j, 2], [-1 + 2j, -1 - 2j, 0.5], [0, 1.5]),
        "not_real": ([1 + 1j, 2], [1j, -1], []),
    }
    out["invres"] = {}
    out["invresz"] = {}
    for name, (r, q, d) in cases.items():
        args = {"r": cplx(r), "p": cplx(q), "k": real(d)}
        for key, fn in (("invres", sig.invres), ("invresz", sig.invresz)):
            num, den = fn(r, q, d)
            out[key][name] = {**args, "b": cplx(num), "a": cplx(den)}
    roots = [0, 1.3, 1.31, 2.8, 1.25, 2.2, 10.3]
    croots = [1 + 1j, 1 - 1j, 1.0005 + 1j, 1 - 1.0002j, 2]
    out["unique_roots"] = []
    for data, tol in ((roots, 2e-2), (croots, 1e-3)):
        for rtype in ("min", "max", "avg"):
            u, m = sig.unique_roots(data, tol=tol, rtype=rtype)
            out["unique_roots"].append(
                {"p": cplx(data), "tol": tol, "rtype": rtype, "u": cplx(u), "m": m.tolist()}
            )
    num, den = sig.normalize([0, 0, 4, 2], [0, 2, 6, 1])
    out["normalize"] = ba(num, den)
    num, den = sig.normalize([[0, 1, 2], [0, 0, 5]], [4, 2])
    out["normalize_2d"] = ba(num, den)

    # arrays
    x = np.round(rng.normal(size=(5, 6)), 3)
    y = np.round(rng.normal(size=(3, 2)), 3)
    out["x2d"], out["y2d"] = real(x), real(y)
    out["correlate2d"] = [
        {"mode": m, "boundary": bd, "fillvalue": fv,
         "out": real(sig.correlate2d(x, y, mode=m, boundary=bd, fillvalue=fv))}
        for m in ("full", "same", "valid")
        for bd, fv in (("fill", 0), ("fill", 1.5), ("wrap", 0), ("symm", 0))
    ]
    out["correlate2d_swapped"] = real(sig.correlate2d(y, x, mode="valid"))
    out["correlate2d_small"] = real(sig.correlate2d(y, x, mode="same", boundary="symm"))
    out["correlation_lags"] = [
        {"n1": n1, "n2": n2, "mode": m, "out": sig.correlation_lags(n1, n2, mode=m).tolist()}
        for n1, n2 in ((4, 2), (5, 5), (3, 8), (8, 3), (1, 1))
        for m in ("full", "same", "valid")
    ]
    hr, hc = [1.0, -2.0, 0.5, 3.0, 1.0], [0.25, 1.0, -0.5]
    out["sepfir2d"] = {"hrow": hr, "hcol": hc, "out": real(sig.sepfir2d(x, hr, hc))}
    dom = [[1, 0, 1], [0, 1, 1], [1, 1, 0]]
    out["order_filter"] = {
        "domain": dom,
        "out": {str(r): real(sig.order_filter(x, np.array(dom), r)) for r in (0, 2, 5)},
        "d1": real(sig.order_filter(x[0], np.ones(3), 1)),
        "d3": real(sig.order_filter(x.reshape(2, 5, 3), np.ones((1, 3, 3)), 4)),
        "x3": real(x.reshape(2, 5, 3)),
    }
    for key, args in {
        "default": {}, "n4x7": {"N": (4, 7)}, "n8": {"N": 8}, "axes": {"axes": (1, 0), "N": (3, 9)}
    }.items():
        out.setdefault("hilbert2", {})[key] = [cplx(row) for row in sig.hilbert2(x, **args)]
    long, short = np.round(rng.normal(size=60), 3), np.round(rng.normal(size=5), 3)
    out["oaconvolve"] = {
        "long": real(long), "short": real(short),
        **{m: real(sig.oaconvolve(long, short, mode=m)) for m in ("full", "same", "valid")},
        "x2d": real(sig.oaconvolve(x, y)),
    }

    # windows, sequences
    out["kaiser_atten"] = [[n, w, float(sig.kaiser_atten(n, w))] for n, w in ((211, 0.0375), (20, 0.3))]
    out["kaiser_beta"] = [[v, float(sig.kaiser_beta(v))] for v in (10, 21, 21.5, 50, 50.5, 65, 120)]
    out["check"] = [
        {"window": w if isinstance(w, str) else list(w), "nperseg": n, "noverlap": o,
         "cola": bool(sig.check_COLA(w, n, o)), "nola": bool(sig.check_NOLA(w, n, o))}
        for w, n, o in (
            ("boxcar", 100, 0), ("boxcar", 120, 60), ("bartlett", 50, 25), ("hann", 120, 60),
            ("hann", 120, 80), ("hann", 120, 61), ("hann", 64, 0), ("hann", 64, 1), ("hann", 7, 5),
            ("blackman", 90, 60), (("tukey", 0.25), 40, 5), (("kaiser", 8.6), 32, 20),
        )
    ]
    out["max_len_seq"] = []
    for args in (
        {"nbits": 4}, {"nbits": 8}, {"nbits": 5, "length": 12},
        {"nbits": 6, "state": [0, 1, 0, 0, 1, 1], "length": 80}, {"nbits": 5, "taps": [4, 3, 2, 2]},
    ):
        s, st = sig.max_len_seq(**args)
        out["max_len_seq"].append({**args, "seq": s.tolist(), "final": st.tolist()})

    # filter design
    out["iircomb"] = [
        {"w0": w0, "Q": Q, "ftype": t, "fs": fs, "passZero": pz,
         **ba(*sig.iircomb(w0, Q, t, fs, pass_zero=pz))}
        for w0, Q, fs in ((20, 30, 200), (0.25, 5, 2.0))
        for t in ("notch", "peak") for pz in (False, True)
    ]
    out["gammatone"] = {
        "iir": ba(*sig.gammatone(440, "iir", fs=16000)),
        "fir": ba(*sig.gammatone(440, "fir", order=3, numtaps=12, fs=8000)),
        "fir_default": ba(*sig.gammatone(1000, "fir", fs=2500)),
    }
    out["band_stop_obj"] = [
        {"wp": wp, "ind": i, "passb": pb, "stopb": sb, "type": t,
         "out": float(sig.band_stop_obj(wp, i, np.array(pb), np.array(sb), 1, 40, t))}
        for wp, i, pb, sb in ((1.1, 0, [1.0, 4.0], [1.8, 3.0]), (3.9, 1, [1.0, 4.0], [1.8, 3.0]))
        for t in ("butter", "cheby", "ellip")
    ]
    out["firwin_2d"] = {
        "separable": real(sig.firwin_2d((5, 4), ("hamming", "blackman"), fc=0.4)),
        "fs": real(sig.firwin_2d((3, 5), (("kaiser", 5.0), "hann"), fc=10, fs=50)),
        "circular": real(sig.firwin_2d((5, 5), "hamming", fc=0.4, circular=True)),
        # SciPy returns this array with the axes exchanged.
        "circular_rect": real(sig.firwin_2d((5, 3), "hamming", fc=0.4, circular=True).T),
    }
    h_lin = sig.firwin(21, 0.3)
    h_rem = sig.remez(31, [0, 0.2, 0.3, 1.0], [1, 0], fs=2)
    # The amplitude 1.02 (1 + cos w) / 2 (0.8 + 0.2 cos w) has one minimum, at the grid point pi.
    h_smooth = 1.02 * np.convolve([0.25, 0.5, 0.25], [0.1, 0.8, 0.1])
    out["minimum_phase"] = {
        "h": real(h_lin), "h_remez": real(h_rem),
        "default": real(sig.minimum_phase(h_lin)),
        "full": real(sig.minimum_phase(h_lin, half=False)),
        "even_nfft": real(sig.minimum_phase(sig.firwin(12, 0.4), n_fft=512)),
        "h_even": real(sig.firwin(12, 0.4)),
        "odd_nfft": real(sig.minimum_phase(h_lin, n_fft=601)),
        "hilbert": real(sig.minimum_phase(h_rem, method="hilbert")),
        "h_smooth": real(h_smooth), "hilbert_smooth": real(sig.minimum_phase(h_smooth, method="hilbert")),
    }
    noisy = np.round(np.sin(np.linspace(0, 6, 40)) + 0.2 * rng.normal(size=40), 4)
    wts = np.round(rng.uniform(0.2, 2, 40), 3)
    wts[7] = 0
    cases = {
        "fixed": {"lamb": 10.0}, "order1": {"lamb": 3.0, "order": 1}, "order3": {"lamb": 50.0, "order": 3},
        "weighted": {"lamb": 10.0, "weights": wts}, "zero": {"lamb": 0.0}, "limit": {"lamb": 1e18},
        "reml": {}, "reml3": {"order": 3}, "reml_weights": {"weights": wts}, "reml_positive": {"weights": wts + 0.1},
    }
    out["whittaker"] = {"y": real(noisy), "weights": real(wts)}
    for name, kw in cases.items():
        r = sig.whittaker_henderson(noisy, **kw)
        out["whittaker"][name] = {"x": real(r.x), "lamb": float(r.lamb)}
        if name.startswith("reml"):
            out["whittaker"][name]["exact"] = reml_optimum(noisy, kw.get("order", 2), kw.get("weights"))
    r = sig.whittaker_henderson([1.0, 3.0, 2.0, 4.0], lamb=2.0, order=2)
    out["whittaker"]["short"] = real(r.x)
    return out


def octave_zp2ss() -> dict:
    """Coefficients of the transfer function of Octave's zp2ss realization."""
    code = (
        "pkg load signal; printf('V %s %s\\n', version(), pkg('describe','signal'){1}.version);"
        "[A,B,C,D]=zp2ss([-1.5;0.5+2i;0.5-2i],[-2;-1+1i;-1-1i;-0.3],1.7);"
        "[n,d]=ss2tf(A,B,C,D); printf('N %.17g\\n', n); printf('D %.17g\\n', d);"
    )
    text = subprocess.run(["octave-cli", "-q", "--eval", code], capture_output=True, text=True, check=True).stdout
    grab = lambda tag: [float(v) for v in re.findall(rf"^{tag} (\S+)$", text, flags=re.M)]
    versions = re.search(r"^V (\S+) (\S+)$", text, flags=re.M)
    return {"b": grab("N"), "a": grab("D"), "octave": versions[1], "signal": versions[2]}


def zerophase_ref(b, a, w) -> dict:
    """|H| with the sign and phase that a dense unwrap with period pi follows from w = 0."""
    dense = np.linspace(0, np.pi, 200001)
    _, h = sig.freqz(b, a, worN=dense)
    phase = np.angle(h)
    phase = np.unwrap(phase, period=np.pi)
    phase -= np.pi * np.round(phase[1] / np.pi)
    phi = np.interp(w, dense, phase)
    _, hw = sig.freqz(b, a, worN=w)
    hr = np.real(hw * np.exp(-1j * phi))
    # The interpolated branch picks the exact phase modulo pi.
    exact = np.angle(hw)
    exact = exact + np.pi * np.round((phi - exact) / np.pi)
    return {**ba(b, a), "w": real(w), "h": real(np.sign(hr) * np.abs(hw)), "phi": real(exact)}


def matlab_rows() -> dict:
    out: dict = {"zp2ss": octave_zp2ss()}
    rng = np.random.default_rng(59)
    w = np.array([0.05, 0.4, 0.9, 1.3, 1.8, 2.4, 3.0])
    out["zerophase"] = {
        "ellip": zerophase_ref(*sig.ellip(4, 1, 30, 0.35), w),
        "cheby2_bs": zerophase_ref(*sig.cheby2(3, 25, [0.3, 0.6], "bandstop"), w),
        "mixed_phase": zerophase_ref([1.0, -2.6, 1.2, 0.3], [1, -0.5, 0.4], w),
        "delay": zerophase_ref([0, 1.0, 0.4, 0.0], [1, 0.3], w),
    }
    x = np.round(rng.normal(size=25), 3)
    sos = sig.butter(4, 0.3, output="sos")
    zi = np.array([[0.1, -0.2], [0.3, 0.05]])
    y, zf = sig.sosfilt(sos, x, zi=zi)
    out["ctffilt"] = {
        "sos": real(sos), "x": real(x), "y": real(sig.sosfilt(sos, x)),
        "zi": real(zi), "y_zi": real(y), "zf": real(zf),
        "x2": real(x.reshape(5, 5)),
        "y2_rows": real(sig.sosfilt(sos, x.reshape(5, 5), axis=1)),
        "y2_cols": real(sig.sosfilt(sos, x.reshape(5, 5), axis=0)),
    }
    z, p, k = sig.cheby1(7, 1, 0.4, output="zpk")
    out["zp2ctf"] = {**zpk(z, p, k), "tf": ba(*sig.zpk2tf(z, p, k)), "x": real(x),
                     "y": real(sig.sosfilt(sig.zpk2sos(z, p, k), x))}
    s2 = sig.cheby1(4, 1, 0.5, "highpass", output="sos")
    out["cascade"] = {"sos1": real(sos), "sos2": real(s2), "y": real(sig.sosfilt(np.vstack([sos, s2]), x))}
    return out


def mathcad_rows() -> dict:
    def digital(proto, btype, f):
        warped = 2 * np.tan(np.pi * np.asarray(f, dtype=float))
        if btype in ("low", "high"):
            z, p, k = (sig.lp2lp_zpk if btype == "low" else sig.lp2hp_zpk)(*proto, wo=float(warped))
        else:
            args = {"wo": float(np.sqrt(warped[0] * warped[1])), "bw": float(warped[1] - warped[0])}
            z, p, k = (sig.lp2bp_zpk if btype == "pass" else sig.lp2bs_zpk)(*proto, **args)
        return ba(*sig.zpk2tf(*sig.bilinear_zpk(z, p, k, fs=1.0)))

    out: dict = {"cheby": [], "designs": {}}
    for n, eps in ((1, 0.5), (2, 1.0), (5, 0.3)):
        db = 10 * np.log10(1 + eps**2)
        z, p, k = sig.cheb1ap(n, db)
        out["cheby"].append({"n": n, "eps": eps, "db": float(db), **ba(*sig.zpk2tf(z, p, k))})
    protos = {"butter3": sig.buttap(3), "cheby4": sig.cheb1ap(4, 10 * np.log10(1 + 0.25)),
              "cheby2_4": sig.cheb2ap(4, 40), "bessel3": sig.besselap(3)}
    for name, proto in protos.items():
        proto = tuple(np.asarray(v) if i < 2 else v for i, v in enumerate(proto))
        out["designs"][name] = {
            "proto": zpk(*proto), "tf": ba(*sig.zpk2tf(*proto)),
            "low": digital(proto, "low", 0.12), "high": digital(proto, "high", 0.31),
            "pass": digital(proto, "pass", [0.1, 0.22]), "stop": digital(proto, "stop", [0.1, 0.22]),
        }
    return out


def biquad_response(kind: str, w0: float, q: float, g: float, w: float) -> complex:
    """The transfer functions in their usual, not normalized form, evaluated at s = i w."""
    s = mpmath.mpc(0, w) / w0
    amp = mpmath.sqrt(g)
    root = mpmath.sqrt(amp)
    low = s**2 + s / q + 1
    table = {
        "Lowpass": 1 / low, "Highpass": s**2 / low, "Bandpass": (s / q) / low,
        "Bandstop": (s**2 + 1) / low, "Allpass": (s**2 - s / q + 1) / low,
        "Peaking": (s**2 + s * amp / q + 1) / (s**2 + s / (amp * q) + 1),
        "LowShelf": amp * (s**2 + s * root / q + amp) / (amp * s**2 + s * root / q + 1),
        "HighShelf": amp * (amp * s**2 + s * root / q + 1) / (s**2 + s * root / q + amp),
    }
    return complex(table[kind])


def fir_filter_ref(x, wc, n, window, kind) -> np.ndarray:
    """Convolve edge-padded data with the windowed inverse Fourier integral of the ideal response."""
    kernel = []
    for i in range(n):
        m = mpmath.mpf(2 * i - n + 1) / 2
        if kind == "diff":
            f = lambda w: -w * mpmath.sin(w * m) / mpmath.pi  # noqa: B023
        else:
            f = lambda w: mpmath.sin(w * m) / mpmath.pi  # noqa: B023
        kernel.append(float(mpmath.quad(f, mpmath.linspace(0, wc, 9))))
    kernel = np.array(kernel) * window
    c = n // 2
    padded = np.concatenate([np.full(n, x[0]), x, np.full(n, x[-1])])
    full = np.convolve(padded, kernel)
    return full[n + c : n + c + len(x)]


def gaussian_kernels(radius: int, sigma: float):
    """Sampled Gaussian derivatives; g1 has unit slope on x and g2 has unit curvature on x^2/2."""
    t = np.arange(-radius, radius + 1, dtype=float)
    g = np.exp(-(t**2) / (2 * sigma**2))
    g0 = g / g.sum()
    g1 = -t * g0 / sigma**2
    g1 = g1 / np.sum(-t * g1)
    g2 = (t**2 - sigma**2) / sigma**4 * g0
    g2 = g2 - g2.mean()
    g2 = g2 / np.sum(t**2 / 2 * g2)
    return g0, g1, g2


def sep(img, row_kernel, col_kernel):
    tmp = ndi.convolve1d(img, row_kernel, axis=1, mode="nearest")
    return ndi.convolve1d(tmp, col_kernel, axis=0, mode="nearest")


def wolfram_rows() -> dict:
    out: dict = {}
    rng = np.random.default_rng(1705)
    out["biquad"] = [
        {"type": t, "w0": 3.0, "q": 0.8, "gain": g, "w": [0.1, 2.0, 3.0, 20.0],
         "h": cplx([biquad_response(t, 3.0, 0.8, g, w) for w in (0.1, 2.0, 3.0, 20.0)])}
        for t, g in (("Lowpass", 1), ("Highpass", 1), ("Bandpass", 1), ("Bandstop", 1),
                     ("Allpass", 1), ("Peaking", 4.0), ("LowShelf", 4.0), ("HighShelf", 0.25))
    ]
    two_pi = 2 * np.pi
    out["equiripple"] = {
        "multiband": real(sig.remez(21, np.array([0, 1, 1.5, np.pi]) / two_pi, [1, 0], weight=[1, 5], fs=1)),
        "differentiator": real(sig.remez(20, np.array([0, 3.0]) / two_pi, [two_pi * 0.5],
                                         type="differentiator", fs=1)),
        "hilbert": real(sig.remez(19, np.array([0.3, 2.8]) / two_pi, [1], type="hilbert", fs=1)),
    }
    amps = [1.0, 0.9, 0.4, 0.1]
    fs_ref = {}
    for m in (1, 2, 3, 4):
        k = len(amps)
        n = {1: 2 * k - 1, 2: 2 * k, 3: 2 * k + 1, 4: 2 * k}[m]
        spectrum = np.zeros(n, dtype=complex)
        for s, amp in enumerate(amps):
            j = s + (m >= 3)
            phase = np.exp(-1j * np.pi * j * (n - 1) / n) * (1j if m >= 3 else 1)
            spectrum[j] = amp * phase
            if j not in (0, n - j):
                spectrum[n - j] = np.conj(spectrum[j])
        fs_ref[str(m)] = real(np.fft.ifft(spectrum).real)
    out["freq_sampling"] = {"amplitudes": amps, "kernels": fs_ref}

    x = np.round(rng.normal(size=16), 3)
    ham = sig.get_window("hamming", 9, fftbins=False)
    pos = np.linspace(-0.5, 0.5, 8)
    kb = (402 + 498 * np.cos(two_pi * pos) + 99 * np.cos(2 * two_pi * pos) + np.cos(3 * two_pi * pos)) / 1000
    img = np.round(rng.normal(size=(6, 7)), 3)
    step1 = np.apply_along_axis(lambda c: fir_filter_ref(c, 1.5, 5, np.hamming(5), "diff"), 0, img)
    out["fir_filters"] = {
        "x": real(x), "image": real(img),
        "diff_9": real(fir_filter_ref(x, 1.2, 9, ham, "diff")),
        "diff_8_kb": real(fir_filter_ref(x, 1.2, 8, kb, "diff")),
        "hilbert_9": real(fir_filter_ref(x, 2.0, 9, ham, "hilbert")),
        "hilbert_4": real(fir_filter_ref(x, np.pi, 4, np.hamming(4), "hilbert")),
        "diff_2d": real(np.apply_along_axis(lambda c: fir_filter_ref(c, 0.7, 5, np.hamming(5), "diff"), 1, step1)),
        # data length 16 limits the automatic length to 15
        "diff_auto": real(fir_filter_ref(x, 1.2, 15, np.hamming(15), "diff")),
        "diff_auto_long": real(fir_filter_ref(np.arange(40.0) ** 2, 3.0, 15, np.hamming(15), "diff")),
    }
    out["kaiser_bessel"] = [
        [t, float((402 + 498 * mpmath.cos(2 * mpmath.pi * t) + 99 * mpmath.cos(4 * mpmath.pi * t)
                   + mpmath.cos(6 * mpmath.pi * t)) / 1000)] for t in (-0.5, -0.31, 0.0, 0.2, 0.5)
    ]

    grid = rng.integers(0, 4, size=(6, 7)).astype(float)
    boxes = {"1": (1, 1), "2x1": (2, 1), "3": (3, 3)}
    nb: dict = {"image": real(grid), "min": {}, "max": {}, "entropy": {}, "kuwahara": {}}
    for name, (r0, r1) in boxes.items():
        lo, hi, ent = np.empty_like(grid), np.empty_like(grid), np.empty_like(grid)
        for i, j in np.ndindex(grid.shape):
            win = grid[max(0, i - r0) : i + r0 + 1, max(0, j - r1) : j + r1 + 1]
            lo[i, j], hi[i, j] = win.min(), win.max()
            _, c = np.unique(win, return_counts=True)
            ent[i, j] = scipy.stats.entropy(c)
        nb["min"][name], nb["max"][name], nb["entropy"][name] = real(lo), real(hi), real(ent)
    for r in (1, 2):
        kuw = np.empty_like(img)
        for i, j in np.ndindex(img.shape):
            quads = [img[a : b + 1, c : d + 1]
                     for a, b in ((max(0, i - r), i), (i, i + r)) for c, d in ((max(0, j - r), j), (j, j + r))]
            kuw[i, j] = min(quads, key=np.var).mean()
        nb["kuwahara"][str(r)] = real(kuw)
    out["neighborhood"] = nb

    square = np.zeros((9, 10))
    square[3:, 4:] = 1.0
    square += 0.05 * img.mean() + 0.02 * np.add.outer(np.arange(9.0), np.arange(10.0) ** 2) / 10
    g0, g1, _ = gaussian_kernels(2, 1.0)
    dx, dy = sep(square, g1, g0), sep(square, g0, g1)
    tensor = np.stack([np.stack([sep(dx * dx, g0, g0), sep(dx * dy, g0, g0)], -1),
                       np.stack([sep(dx * dy, g0, g0), sep(dy * dy, g0, g0)], -1)], -1)
    ev = np.linalg.eigvalsh(tensor)
    out["corner"] = {
        "image": real(square), "shi": real(ev[..., 0]),
        "harris": real(ev[..., 0] * ev[..., 1] - 0.06 * (ev.sum(-1)) ** 2),
        "harmonic": real(2 / (1 / ev[..., 0] + 1 / ev[..., 1])),
    }
    g0, g1, g2 = gaussian_kernels(5, 1.2)
    xx, yy, xy = sep(img, g2, g0), sep(img, g0, g2), sep(img, g1, g1)
    hess = np.stack([np.stack([xx, xy], -1), np.stack([xy, yy], -1)], -1)
    line = x
    out["ridge"] = {
        "sigma": 1.2, "d2": real(np.maximum(0, -np.linalg.eigvalsh(hess)[..., 0])),
        "d1": real(np.maximum(0, -ndi.convolve1d(line, g2, mode="nearest"))),
    }
    wave = {}
    for name in ("haar", "db2", "db4", "sym3", "coif1"):
        wv = pywt.Wavelet(name)
        lo = np.array(wv.rec_lo) / np.sqrt(2)
        start = -2 * int(name[4:]) if name.startswith("coif") else 0
        table = {start + i: v for i, v in enumerate(lo)}
        idx = sorted(1 - n for n in table)
        wave[name] = {"low": [[n, float(v)] for n, v in sorted(table.items())],
                      "high": [[n, float((-1.0) ** n * table[1 - n])] for n in idx]}
    out["wavelet"] = wave
    return out


def main() -> None:
    out = {
        "scipy": scipy_rows(),
        "matlab": matlab_rows(),
        "mathcad": mathcad_rows(),
        "wolfram": wolfram_rows(),
    }
    out["versions"] = {
        "numpy": np.__version__, "scipy": scipy.__version__, "mpmath": mpmath.__version__,
        "pywavelets": pywt.__version__, "octave": out["matlab"]["zp2ss"].pop("octave"),
        "octaveSignal": out["matlab"]["zp2ss"].pop("signal"),
    }
    path = pathlib.Path(__file__).with_suffix(".json")
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(path, path.stat().st_size)


if __name__ == "__main__":
    main()
