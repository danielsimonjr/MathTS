#!/usr/bin/env python3
"""Generate pinned SciPy 1.18.1 / NumPy 2.5.5 oracle fixtures for issue #1671.

Run:
    python3 functions/tests/image/parity-1671/image-1671-ref.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path
import numpy as np
from scipy import ndimage, signal


def to_list(arr: np.ndarray) -> list:
    return np.asarray(arr, dtype=np.float64).tolist()


def psf2otf_ref(psf: np.ndarray, out_shape: tuple[int, ...]) -> tuple[np.ndarray, np.ndarray]:
    padded = np.zeros(out_shape, dtype=np.float64)
    slices = tuple(slice(0, s) for s in psf.shape)
    padded[slices] = psf
    for ax, s in enumerate(psf.shape):
        padded = np.roll(padded, -(s // 2), axis=ax)
    otf = np.fft.fftn(padded)
    return otf.real, otf.imag


def otf2psf_ref(otf_re: np.ndarray, otf_im: np.ndarray, out_shape: tuple[int, ...]) -> np.ndarray:
    spatial = np.fft.ifftn(otf_re + 1j * otf_im).real
    for ax, s in enumerate(out_shape):
        spatial = np.roll(spatial, s // 2, axis=ax)
    slices = tuple(slice(0, s) for s in out_shape)
    return spatial[slices]


def main() -> None:
    rng = np.random.default_rng(1671)

    img1d = np.array([1.0, 4.0, 2.0, 8.0, 5.0, 7.0, 3.0, 6.0], dtype=np.float64)
    img2d = np.array(
        [
            [1.0, 2.0, 5.0, 3.0, 8.0, 4.0],
            [4.0, 7.0, 2.0, 9.0, 1.0, 6.0],
            [3.0, 8.0, 6.0, 4.0, 5.0, 2.0],
            [9.0, 1.0, 4.0, 7.0, 3.0, 8.0],
            [2.0, 5.0, 8.0, 2.0, 6.0, 1.0],
        ],
        dtype=np.float64,
    )
    img3d = np.arange(1, 2 * 4 * 3 + 1, dtype=np.float64).reshape((2, 4, 3))
    img3d = img3d + np.sin(img3d * 0.7)

    w1d_odd = np.array([0.25, 0.5, 0.25], dtype=np.float64)
    w1d_even = np.array([1.0, 2.0, 3.0, 4.0], dtype=np.float64)
    w2d_odd = np.array(
        [
            [0.0, -1.0, 0.0],
            [-1.0, 5.0, -1.0],
            [0.0, -1.0, 0.0],
        ],
        dtype=np.float64,
    )
    w2d_even = np.array([[1.0, 2.0], [3.0, 4.0]], dtype=np.float64)
    w3d = np.array(
        [
            [[0.5, 1.0], [1.5, 2.0]],
            [[2.5, 3.0], [3.5, 4.0]],
        ],
        dtype=np.float64,
    )

    cross_fp = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)

    # Gaussian 1D & ND fixtures
    gaussian1d_cases = []
    for mode in ["reflect", "constant", "nearest", "mirror", "wrap"]:
        for order in [0, 1, 2, 3]:
            res = ndimage.gaussian_filter1d(img1d, sigma=1.2, order=order, mode=mode, cval=-0.5)
            gaussian1d_cases.append(
                {
                    "mode": mode,
                    "order": order,
                    "sigma": 1.2,
                    "cval": -0.5,
                    "expected": to_list(res),
                }
            )
    gaussian1d_axis0 = to_list(ndimage.gaussian_filter1d(img2d, sigma=1.1, axis=0, mode="reflect"))
    gaussian1d_radius = to_list(
        ndimage.gaussian_filter1d(img1d, sigma=1.5, radius=2, mode="nearest")
    )

    gaussian_nd_cases = {
        "iso2d": to_list(ndimage.gaussian_filter(img2d, sigma=1.25, mode="reflect")),
        "aniso2d_deriv": to_list(
            ndimage.gaussian_filter(img2d, sigma=[1.0, 1.5], order=[1, 2], mode="constant", cval=0.25)
        ),
        "iso3d": to_list(ndimage.gaussian_filter(img3d, sigma=0.9, mode="nearest")),
        "axes_subset": to_list(ndimage.gaussian_filter(img2d, sigma=1.2, axes=(1,), mode="mirror")),
    }

    # Convolve & Correlate fixtures
    conv_corr_cases = {
        "correlate_1d_even_o0": to_list(ndimage.correlate(img1d, w1d_even, mode="constant", cval=0.0)),
        "convolve_1d_even_o0": to_list(ndimage.convolve(img1d, w1d_even, mode="constant", cval=0.0)),
        "correlate_1d_even_o1": to_list(
            ndimage.correlate(img1d, w1d_even, mode="reflect", origin=1)
        ),
        "convolve_1d_even_o1": to_list(ndimage.convolve(img1d, w1d_even, mode="reflect", origin=1)),
        "correlate_2d_odd_reflect": to_list(ndimage.correlate(img2d, w2d_odd, mode="reflect")),
        "convolve_2d_odd_mirror": to_list(ndimage.convolve(img2d, w2d_odd, mode="mirror")),
        "correlate_2d_even_wrap": to_list(ndimage.correlate(img2d, w2d_even, mode="wrap")),
        "convolve_2d_even_nearest": to_list(ndimage.convolve(img2d, w2d_even, mode="nearest")),
        "correlate_2d_constant": to_list(
            ndimage.correlate(img2d, w2d_odd, mode="constant", cval=2.5)
        ),
        "convolve_3d": to_list(ndimage.convolve(img3d, w3d, mode="reflect")),
        "correlate_3d": to_list(ndimage.correlate(img3d, w3d, mode="nearest")),
    }

    # Uniform filter fixtures
    uniform_cases = {
        "u1d_s3_reflect": to_list(ndimage.uniform_filter(img1d, size=3, mode="reflect")),
        "u1d_s4_constant": to_list(ndimage.uniform_filter(img1d, size=4, mode="constant", cval=1.0)),
        "u2d_s3_nearest": to_list(ndimage.uniform_filter(img2d, size=3, mode="nearest")),
        "u2d_s2x4_wrap": to_list(ndimage.uniform_filter(img2d, size=[2, 4], mode="wrap")),
        "u3d_s2_mirror": to_list(ndimage.uniform_filter(img3d, size=2, mode="mirror")),
    }

    # Min / Max / Median filter fixtures
    rank_cases = {
        "min_1d_s3_reflect": to_list(ndimage.minimum_filter(img1d, size=3, mode="reflect")),
        "max_1d_s4_constant": to_list(
            ndimage.maximum_filter(img1d, size=4, mode="constant", cval=-1.0)
        ),
        "min_2d_s3_nearest": to_list(ndimage.minimum_filter(img2d, size=3, mode="nearest")),
        "max_2d_s2x3_wrap": to_list(ndimage.maximum_filter(img2d, size=[2, 3], mode="wrap")),
        "min_2d_cross": to_list(ndimage.minimum_filter(img2d, footprint=cross_fp, mode="reflect")),
        "max_2d_cross": to_list(ndimage.maximum_filter(img2d, footprint=cross_fp, mode="mirror")),
        "max_3d_s2": to_list(ndimage.maximum_filter(img3d, size=2, mode="nearest")),
        "median_1d_s3": to_list(ndimage.median_filter(img1d, size=3, mode="reflect")),
        "median_1d_s4_const": to_list(
            ndimage.median_filter(img1d, size=4, mode="constant", cval=0.0)
        ),
        "median_2d_s3": to_list(ndimage.median_filter(img2d, size=3, mode="reflect")),
        "median_2d_s2": to_list(ndimage.median_filter(img2d, size=2, mode="constant", cval=0.0)),
        "median_2d_cross": to_list(
            ndimage.median_filter(img2d, footprint=cross_fp, mode="nearest")
        ),
        "median_3d_s2": to_list(ndimage.median_filter(img3d, size=2, mode="reflect")),
    }

    # Sobel fixtures
    sobel_cases = {
        "sobel_2d_ax0_reflect": to_list(ndimage.sobel(img2d, axis=0, mode="reflect")),
        "sobel_2d_ax1_reflect": to_list(ndimage.sobel(img2d, axis=1, mode="reflect")),
        "sobel_2d_ax0_const": to_list(ndimage.sobel(img2d, axis=0, mode="constant", cval=0.0)),
        "sobel_3d_ax2_nearest": to_list(ndimage.sobel(img3d, axis=2, mode="nearest")),
    }

    # Center of mass fixtures
    cm_lbl = np.array(
        [
            [0, 1, 1, 0, 2, 2],
            [0, 1, 1, 0, 2, 2],
            [0, 0, 0, 0, 0, 0],
            [3, 3, 0, 0, 2, 0],
            [3, 3, 0, 0, 0, 0],
        ],
        dtype=np.int32,
    )
    com_cases = {
        "unlabeled_2d": list(ndimage.center_of_mass(img2d)),
        "unlabeled_3d": list(ndimage.center_of_mass(img3d)),
        "labeled_all_pos": list(ndimage.center_of_mass(img2d, cm_lbl)),
        "labeled_single_2": list(ndimage.center_of_mass(img2d, cm_lbl, 2)),
        "labeled_multi": [list(c) for c in ndimage.center_of_mass(img2d, cm_lbl, [1, 2, 3])],
    }

    # PSF2OTF & OTF2PSF fixtures
    psf = np.array([[0.05, 0.1, 0.05], [0.1, 0.4, 0.1], [0.05, 0.1, 0.05]], dtype=np.float64)
    otf_re, otf_im = psf2otf_ref(psf, (6, 7))
    psf_back = otf2psf_ref(otf_re, otf_im, (3, 3))

    # Convmtx2 exact check
    H_mtx = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]], dtype=np.float64)
    X_mtx = np.array([[2.0, -1.0, 3.0], [0.5, 4.0, -2.0]], dtype=np.float64)
    conv_expected = signal.convolve2d(X_mtx, H_mtx, mode="full")

    # Integral image upright + box filter check
    ii_upright = np.zeros((img2d.shape[0] + 1, img2d.shape[1] + 1), dtype=np.float64)
    ii_upright[1:, 1:] = np.cumsum(np.cumsum(img2d, axis=0), axis=1)
    # 3x3 valid box sums via integral image
    box3 = (
        ii_upright[3:, 3:] - ii_upright[:-3, 3:] - ii_upright[3:, :-3] + ii_upright[:-3, :-3]
    ) / 9.0

    # 3D integral image
    ii3 = np.zeros(
        (img3d.shape[0] + 1, img3d.shape[1] + 1, img3d.shape[2] + 1), dtype=np.float64
    )
    ii3[1:, 1:, 1:] = np.cumsum(np.cumsum(np.cumsum(img3d, axis=0), axis=1), axis=2)

    # Wiener deconvolution oracle (exact circular blur -> Wiener restore)
    clean = np.zeros((16, 16), dtype=np.float64)
    clean[4:12, 4:12] = 1.0
    clean[6:10, 6:10] = 0.4
    clean += 0.1 * np.outer(np.linspace(0, 1, 16), np.linspace(1, 0, 16))
    h_re, h_im = psf2otf_ref(psf, (16, 16))
    H_c = h_re + 1j * h_im
    blurred = np.fft.ifft2(np.fft.fft2(clean) * H_c).real
    nsr = 0.005
    wnr_restored = np.fft.ifft2((np.conj(H_c) / (np.abs(H_c) ** 2 + nsr)) * np.fft.fft2(blurred)).real

    # fspecial('gaussian') & fspecial('laplacian') & fspecial('log')
    gy, gx = np.mgrid[-2:3, -2:3]
    g_raw = np.exp(-(gx**2 + gy**2) / (2.0 * 0.8**2))
    fspecial_gauss = g_raw / g_raw.sum()
    log_raw = fspecial_gauss * ((gx**2 + gy**2 - 2.0 * 0.8**2) / (0.8**4))
    fspecial_log = log_raw - log_raw.mean()

    payload = {
        "versions": {
            "numpy": np.__version__,
            "scipy": __import__("scipy").__version__,
        },
        "inputs": {
            "img1d": to_list(img1d),
            "img2d": to_list(img2d),
            "img3d": to_list(img3d),
            "w1d_odd": to_list(w1d_odd),
            "w1d_even": to_list(w1d_even),
            "w2d_odd": to_list(w2d_odd),
            "w2d_even": to_list(w2d_even),
            "w3d": to_list(w3d),
            "cross_fp": cross_fp.astype(int).tolist(),
            "cm_lbl": cm_lbl.tolist(),
            "psf": to_list(psf),
            "H_mtx": to_list(H_mtx),
            "X_mtx": to_list(X_mtx),
            "clean": to_list(clean),
            "blurred": to_list(blurred),
        },
        "gaussian1d": {
            "cases": gaussian1d_cases,
            "axis0": gaussian1d_axis0,
            "radius2": gaussian1d_radius,
        },
        "gaussian_nd": gaussian_nd_cases,
        "conv_corr": conv_corr_cases,
        "uniform": uniform_cases,
        "rank": rank_cases,
        "sobel": sobel_cases,
        "center_of_mass": com_cases,
        "psf_otf": {
            "otf_real": to_list(otf_re),
            "otf_imag": to_list(otf_im),
            "psf_back": to_list(psf_back),
        },
        "convmtx2": {
            "conv_expected": to_list(conv_expected),
        },
        "integral": {
            "upright": to_list(ii_upright),
            "box3": to_list(box3),
            "integral3": to_list(ii3),
        },
        "deconvwnr": {
            "nsr": nsr,
            "restored": to_list(wnr_restored),
        },
        "fspecial": {
            "gaussian_5x5_0p8": to_list(fspecial_gauss),
            "log_5x5_0p8": to_list(fspecial_log),
        },
    }

    out_path = Path(__file__).with_name("image-1671-ref.json")
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
