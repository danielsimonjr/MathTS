#!/usr/bin/env python3
"""Reference values of the Fourier-domain filters and the 2-D cosine transform (#1674 rows 16, 17,
22, 74-77) from scipy, and of the centred spectrum (row 62) from numpy.fft.fftshift.

Run: python3 functions/tests/image/parity-1674/fourier-dct-ref.py
"""
from pathlib import Path

import numpy as np
import scipy
from scipy import fft as sfft
from scipy import ndimage as ndi

from refcases import UNDEFINED, Cases

rng = np.random.default_rng(16742)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__})


def parts(z):
    return {"real": z.real, "imag": z.imag}


arrays = {"line": rng.normal(size=7) * 10, "image": rng.normal(size=(4, 5)) * 10,
          "volume": rng.normal(size=(2, 3, 4)) * 10, "row": rng.normal(size=(1, 6)) * 10}
FILTERS = {"fourierGaussian": ndi.fourier_gaussian, "fourierUniform": ndi.fourier_uniform,
           "fourierEllipsoid": ndi.fourier_ellipsoid, "fourierShift": ndi.fourier_shift}
for name, a in arrays.items():
    f = np.fft.fftn(a)
    half = np.fft.rfft(a, axis=-1)
    F, H = c.input(f"{name}Fft", parts(f)), c.input(f"{name}Rfft", parts(half))
    R = c.input(name, a)
    sizes = [2.5, 0.75, 3][: a.ndim]
    n = a.shape[-1]
    for js, func in FILTERS.items():
        for label, p in (("scalar", 1.7), ("per axis", sizes)):
            c.add(js, f"{name} {label}", [F, p], parts(func(f, p)))
            c.add(js, f"{name} {label} rfft", [H, p, {"n": n}], parts(func(half, p, n)))
        if js != "fourierShift":
            c.add(js, f"{name} real input", [R, 2], func(a, 2))
        # A box of width 0 is the identity, as for the other filters; scipy.ndimage.fourier_uniform
        # returns zeros at every non-zero frequency instead.
        c.add(js, f"{name} zero", [F, 0],
              parts(f if js == "fourierUniform" else func(f, 0)))
    c.add("fourierGaussian", f"{name} wide", [F, 40], parts(ndi.fourier_gaussian(f, 40)))
g = np.fft.rfft(arrays["image"], axis=0)
for js, func in FILTERS.items():
    c.add(js, "first axis", [parts(g), 1.3, {"n": 4, "axis": 0}], parts(func(g, 1.3, 4, 0)))


def dct2(a, size):
    return sfft.dctn(a, type=2, s=size, norm="ortho")


for name, a in {"image": arrays["image"], "row": arrays["row"], "one": np.array([[3.0]])}.items():
    A = c.input(f"dct_{name}", a)
    for size in (None, (4, 5), (9, 8)):
        arg = UNDEFINED if size is None else list(size)
        c.add("dct2", f"{name} {size}", [A, arg], dct2(a, size))
        c.add("idct2", f"{name} {size}", [A, arg], sfft.idctn(a, type=2, s=size, norm="ortho"))
for n in (1, 2, 5, 8):
    c.add("dctmtx", str(n), [n], sfft.dct(np.eye(n), axis=0, norm="ortho"))

for shape in ((4, 6), (5, 7), (1, 4)):
    m = rng.integers(0, 99, shape)
    c.add("fftshift", str(shape), [m], np.fft.fftshift(m), tol=0)

c.write(Path(__file__).with_name("fourier-dct-ref.json"))
