"""Generate NumPy 2.5.5 / SciPy 1.18.1 reference fixtures for #1695 (SIG-1: FFT completeness).

Run: python3 functions/tests/fixtures/fft-completeness/fft-completeness-1695-ref.py
Writes fft-completeness-1695-ref.json next to this script.
"""
import json
import os

import numpy as np
import scipy
import scipy.fft as sfft
import scipy.signal as ssig

out = {"numpy": np.__version__, "scipy": scipy.__version__}


def ri(z):
    z = np.asarray(z)
    return {"re": np.real(z).tolist(), "im": np.imag(z).tolist()}


rng = np.random.default_rng(1695)

# 1. fft / ifft with n, axis, norm
x1 = [1.0, -2.5, 3.25, 0.5, -1.75]
x2 = rng.normal(size=(3, 5)).round(6)
fft_cases = []
for norm in ["backward", "ortho", "forward"]:
    fft_cases.append({"x": x1, "n": 8, "axis": -1, "norm": norm,
                      "fft": ri(np.fft.fft(x1, n=8, axis=-1, norm=norm)),
                      "ifft": ri(np.fft.ifft(x1, n=8, axis=-1, norm=norm))})
    fft_cases.append({"x": x1, "n": 3, "axis": -1, "norm": norm,
                      "fft": ri(np.fft.fft(x1, n=3, axis=-1, norm=norm)),
                      "ifft": ri(np.fft.ifft(x1, n=3, axis=-1, norm=norm))})
    for axis in [0, 1]:
        fft_cases.append({"x": x2.tolist(), "n": 4, "axis": axis, "norm": norm,
                          "fft": ri(np.fft.fft(x2, n=4, axis=axis, norm=norm)),
                          "ifft": ri(np.fft.ifft(x2, n=4, axis=axis, norm=norm))})
out["fft1d"] = fft_cases

# 2. rfft / irfft with n, axis, norm
rfft_cases = []
for norm in ["backward", "ortho", "forward"]:
    for n in [None, 4, 5, 8]:
        spec = np.fft.rfft(x1, n=n, axis=-1, norm=norm)
        target_n = len(x1) if n is None else n
        back = np.fft.irfft(spec, n=target_n, axis=-1, norm=norm)
        rfft_cases.append({"x": x1, "n": n, "axis": -1, "norm": norm,
                           "rfft": ri(spec), "irfft": back.tolist(), "irfft_n": target_n})
    spec_ax0 = np.fft.rfft(x2, axis=0, norm=norm)
    back_ax0 = np.fft.irfft(spec_ax0, n=x2.shape[0], axis=0, norm=norm)
    rfft_cases.append({"x": x2.tolist(), "n": None, "axis": 0, "norm": norm,
                       "rfft": ri(spec_ax0), "irfft": back_ax0.tolist(), "irfft_n": x2.shape[0]})
out["rfft1d"] = rfft_cases

# 3. fft2 / ifft2 / fftn / ifftn / rfft2 / irfft2 / rfftn / irfftn
x3 = rng.normal(size=(2, 3, 5)).round(6)
nd_cases = {}
for norm in ["backward", "ortho", "forward"]:
    nd_cases[f"fft2_{norm}"] = {
        "x": x2.tolist(), "s": [4, 6], "norm": norm,
        "fft2": ri(sfft.fft2(x2, s=(4, 6), norm=norm)),
        "ifft2": ri(sfft.ifft2(sfft.fft2(x2, s=(4, 6), norm=norm), norm=norm)),
    }
    nd_cases[f"fftn3d_{norm}"] = {
        "x": x3.tolist(), "s": [3, 4], "axes": [0, 2], "norm": norm,
        "fftn": ri(sfft.fftn(x3, s=(3, 4), axes=(0, 2), norm=norm)),
        "ifftn": ri(sfft.ifftn(sfft.fftn(x3, s=(3, 4), axes=(0, 2), norm=norm), axes=(0, 2), norm=norm)),
    }
    r2 = sfft.rfft2(x2, s=(4, 5), norm=norm)
    nd_cases[f"rfft2_{norm}"] = {
        "x": x2.tolist(), "s": [4, 5], "norm": norm,
        "rfft2": ri(r2),
        "irfft2": sfft.irfft2(r2, s=(4, 5), norm=norm).tolist(),
    }
    rn = sfft.rfftn(x3, s=(3, 4, 5), norm=norm)
    nd_cases[f"rfftn3d_{norm}"] = {
        "x": x3.tolist(), "s": [3, 4, 5], "norm": norm,
        "rfftn": ri(rn),
        "irfftn": sfft.irfftn(rn, s=(3, 4, 5), norm=norm).tolist(),
    }
out["nd_fft"] = nd_cases

# 4. hfft / ihfft / hfft2 / ihfft2 / hfftn / ihfftn
hfft_cases = {}
for norm in ["backward", "ortho", "forward"]:
    ih1 = sfft.ihfft(x1, norm=norm)
    h1 = sfft.hfft(ih1, n=len(x1), norm=norm)
    ih2 = sfft.ihfft2(x2, norm=norm)
    h2 = sfft.hfft2(ih2, s=x2.shape, norm=norm)
    ihn = sfft.ihfftn(x3, norm=norm)
    hn = sfft.hfftn(ihn, s=x3.shape, norm=norm)
    hfft_cases[norm] = {
        "x1": x1, "ihfft": ri(ih1), "hfft": h1.tolist(),
        "x2": x2.tolist(), "ihfft2": ri(ih2), "hfft2": h2.tolist(),
        "x3": x3.tolist(), "ihfftn": ri(ihn), "hfftn": hn.tolist(),
    }
out["hermitian"] = hfft_cases

# 5. fftshift / ifftshift with axes
shift_arr = np.arange(24).reshape(2, 3, 4).tolist()
out["shift"] = {
    "x": shift_arr,
    "fftshift_ax0": np.fft.fftshift(shift_arr, axes=0).tolist(),
    "fftshift_ax1": np.fft.fftshift(shift_arr, axes=1).tolist(),
    "fftshift_ax02": np.fft.fftshift(shift_arr, axes=(0, 2)).tolist(),
    "ifftshift_ax1": np.fft.ifftshift(shift_arr, axes=1).tolist(),
    "ifftshift_ax02": np.fft.ifftshift(shift_arr, axes=(0, 2)).tolist(),
}

# 6. DCT / IDCT / DST / IDST types 1..4 and norms + dctn/idctn/dstn/idstn
dct_cases = []
x_dct = [1.0, -2.5, 3.2, 4.1, -0.7, 2.3]
x_dct_odd = [0.5, -1.2, 3.7, -0.4, 2.1]
for label, xv in [("even6", x_dct), ("odd5", x_dct_odd)]:
    for t in [1, 2, 3, 4]:
        for norm in ["backward", "ortho", "forward"]:
            dct_cases.append({
                "label": label, "x": xv, "type": t, "norm": norm,
                "dct": sfft.dct(xv, type=t, norm=norm).tolist(),
                "idct": sfft.idct(xv, type=t, norm=norm).tolist(),
                "dst": sfft.dst(xv, type=t, norm=norm).tolist(),
                "idst": sfft.idst(xv, type=t, norm=norm).tolist(),
            })
out["dct_dst_1d"] = dct_cases

dctn_cases = []
x_2d_dct = [[1.0, -2.0, 3.0, 0.5], [4.0, 1.5, -0.5, 2.0], [-1.0, 2.5, 0.0, 3.5]]
for t in [1, 2, 3, 4]:
    for norm in ["backward", "ortho", "forward"]:
        dctn_cases.append({
            "x": x_2d_dct, "type": t, "norm": norm,
            "dctn": sfft.dctn(x_2d_dct, type=t, norm=norm).tolist(),
            "idctn": sfft.idctn(x_2d_dct, type=t, norm=norm).tolist(),
            "dstn": sfft.dstn(x_2d_dct, type=t, norm=norm).tolist(),
            "idstn": sfft.idstn(x_2d_dct, type=t, norm=norm).tolist(),
        })
out["dct_dst_nd"] = dctn_cases

# 7. FHT / IFHT / fhtoffset (scipy.fft)
fht_cases = []
for n, dln, mu, initial, bias in [
    (16, 0.1, 0.0, 0.0, 0.0),
    (15, 0.12, 1.5, 0.5, 0.0),
    (16, 0.15, 2.0, -0.3, 0.4),
    (12, 0.2, -0.5, 0.2, -0.25),
]:
    off = float(sfft.fhtoffset(dln, mu, initial=initial, bias=bias))
    r = np.exp((np.arange(n) - (n - 1) / 2.0) * dln)
    a = (r ** (mu + 1) * np.exp(-0.5 * r * r)).round(8)
    A = sfft.fht(a, dln, mu, offset=off, bias=bias)
    a_back = sfft.ifht(A, dln, mu, offset=off, bias=bias)
    fht_cases.append({
        "a": a.tolist(), "dln": dln, "mu": mu, "initial": initial, "bias": bias,
        "offset": off, "fht": A.tolist(), "ifht": a_back.tolist(),
    })
out["fht"] = fht_cases

# 8. next_fast_len / prev_fast_len
targets = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 17, 19, 23, 29, 31, 63, 64, 65, 100, 101, 257, 1000, 1009, 4097]
out["fast_len"] = {
    "targets": targets,
    "next_complex": [int(sfft.next_fast_len(t, False)) for t in targets],
    "next_real": [int(sfft.next_fast_len(t, True)) for t in targets],
    "prev_complex": [int(sfft.prev_fast_len(t, False)) for t in targets],
    "prev_real": [int(sfft.prev_fast_len(t, True)) for t in targets],
}

# 9. convn / fftconvolve / oaconvolve
a_long = rng.normal(size=100).round(5).tolist()
b_short = [0.25, -0.5, 1.0, 0.5, -0.25]
a_3d = rng.normal(size=(3, 4, 3)).round(4)
b_3d = rng.normal(size=(2, 2, 2)).round(4)
out["conv"] = {
    "long_short": {
        "a": a_long, "b": b_short,
        "full": ssig.oaconvolve(a_long, b_short, mode="full").tolist(),
        "same": ssig.oaconvolve(a_long, b_short, mode="same").tolist(),
        "valid": ssig.oaconvolve(a_long, b_short, mode="valid").tolist(),
        "fftfilt": ssig.lfilter(b_short, [1.0], a_long).tolist(),
    },
    "conv3d": {
        "a": a_3d.tolist(), "b": b_3d.tolist(),
        "full": ssig.fftconvolve(a_3d, b_3d, mode="full").tolist(),
        "same": ssig.fftconvolve(a_3d, b_3d, mode="same").tolist(),
        "valid": ssig.fftconvolve(a_3d, b_3d, mode="valid").tolist(),
    },
}

# 10. lfilter with zi
b_lf = [0.2, 0.3, 0.1]
a_lf = [1.0, -0.5, 0.25]
x_lf = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0]
zi_lf = (ssig.lfilter_zi(b_lf, a_lf) * x_lf[0]).tolist()
y_lf, zf_lf = ssig.lfilter(b_lf, a_lf, x_lf, zi=zi_lf)
out["lfilter_zi"] = {
    "b": b_lf, "a": a_lf, "x": x_lf, "zi": zi_lf,
    "y": y_lf.tolist(), "zf": zf_lf.tolist(),
}

# 11. scipy.signal.stft with boundary='zeros', padded=True, onesided=True, periodic Hann
x_stft = rng.normal(size=32).round(6)
_, _, Zxx_spec = ssig.stft(x_stft, fs=1.0, window="hann", nperseg=8, noverlap=4,
                           boundary="zeros", padded=True, scaling="spectrum")
_, _, Zxx_psd = ssig.stft(x_stft, fs=2.0, window="hann", nperseg=8, noverlap=4,
                          boundary="zeros", padded=True, scaling="psd")
# scipy returns shape (n_freq, n_frames); MathTS stft returns (n_frames, n_freq) -> transpose
out["stft_scipy"] = {
    "x": x_stft.tolist(),
    "spectrum": ri(Zxx_spec.T),
    "psd": ri(Zxx_psd.T),
}

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fft-completeness-1695-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, separators=(",", ":"))
    fh.write("\n")
print("Wrote", path, "size=", os.path.getsize(path))
