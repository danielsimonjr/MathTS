#!/usr/bin/env python3
"""
Differential oracle generator for GitHub parity issue #1672 (FN-IMG-1-p2):
Image processing A: filtering, enhancement, colour and histograms (part 2/3).

Generates `image-parity-1672-ref.json` using live SciPy (`scipy.ndimage`,
`scipy.fft`), NumPy, and Python stdlib `colorsys`. The JSON fixture is checked
in and consumed by `image-parity-1672.test.ts` with no live Python at test time.
"""

from __future__ import annotations

import colorsys
import json
import pathlib
import platform
import numpy as np
import scipy
from scipy import fft as sp_fft
from scipy import ndimage


def to_list(arr: np.ndarray) -> object:
    return arr.tolist()


def main() -> None:
    x1d = np.array([1.0, 2.5, -0.5, 4.0, 3.0, 0.25, -2.0], dtype=np.float64)
    x2d = np.array(
        [
            [1.0, 2.0, 3.5, 1.5, 0.5],
            [4.0, 0.5, 6.0, 2.5, 3.0],
            [2.0, 5.5, 1.0, 4.5, 2.0],
            [0.0, 3.0, 2.5, 1.0, 5.0],
        ],
        dtype=np.float64,
    )
    x3d = np.arange(1, 2 * 3 * 4 + 1, dtype=np.float64).reshape((2, 3, 4)) ** 1.1

    w_odd = np.array([1.0, 2.0, -1.0], dtype=np.float64)
    w_asym = np.array([1.0, 2.0, 4.0], dtype=np.float64)
    w_even = np.array([1.0, 2.0, 3.0, 4.0], dtype=np.float64)

    all_modes = [
        "reflect",
        "constant",
        "nearest",
        "mirror",
        "wrap",
        "grid-mirror",
        "grid-constant",
        "grid-wrap",
    ]

    # 1. correlate1d across all 8 modes, odd/even weights, origins, 2D & 3D
    corr1d_modes = {
        m: to_list(ndimage.correlate1d(x1d, w_odd, mode=m, cval=7.5))
        for m in all_modes
    }
    corr1d_origins_odd = {
        str(orig): to_list(ndimage.correlate1d(x1d, w_odd, mode="reflect", origin=orig))
        for orig in (-1, 0, 1)
    }
    corr1d_origins_even = {
        str(orig): to_list(ndimage.correlate1d(x1d, w_even, mode="constant", cval=1.5, origin=orig))
        for orig in (-2, -1, 0, 1)
    }
    corr1d_2d_ax0 = to_list(ndimage.correlate1d(x2d, w_odd, axis=0, mode="mirror"))
    corr1d_2d_ax1 = to_list(ndimage.correlate1d(x2d, w_odd, axis=1, mode="wrap"))
    corr1d_3d_ax1 = to_list(ndimage.correlate1d(x3d, w_odd, axis=1, mode="nearest"))

    # 2. convolve1d odd/even weights, modes, origins, 2D axes
    conv1d_odd_modes = {
        m: to_list(ndimage.convolve1d(x1d, w_asym, mode=m, cval=3.25))
        for m in ("reflect", "constant", "nearest", "mirror", "wrap")
    }
    conv1d_odd_origins = {
        str(orig): to_list(ndimage.convolve1d(x1d, w_asym, mode="constant", cval=2.0, origin=orig))
        for orig in (-1, 0, 1)
    }
    conv1d_even_origins = {
        str(orig): to_list(ndimage.convolve1d(x1d, w_even, mode="reflect", origin=orig))
        for orig in (-2, -1, 0, 1)
    }
    conv1d_2d_ax0 = to_list(ndimage.convolve1d(x2d, w_asym, axis=0, mode="reflect"))
    conv1d_2d_ax1 = to_list(ndimage.convolve1d(x2d, w_asym, axis=1, mode="constant", cval=-1.0))

    # 3. generic_filter1d (nonlinear ptp = max - min)
    def ptp_1d(in_line: np.ndarray, out_line: np.ndarray, size: int) -> None:
        for i in range(out_line.shape[0]):
            window = in_line[i : i + size]
            out_line[i] = float(np.max(window) - np.min(window))

    gf1d_1d_reflect = to_list(
        ndimage.generic_filter1d(x1d, lambda a, b: ptp_1d(a, b, 3), filter_size=3, mode="reflect")
    )
    gf1d_1d_const_even = to_list(
        ndimage.generic_filter1d(
            x1d,
            lambda a, b: ptp_1d(a, b, 4),
            filter_size=4,
            mode="constant",
            cval=2.0,
            origin=-1,
        )
    )
    gf1d_2d_ax0 = to_list(
        ndimage.generic_filter1d(
            x2d, lambda a, b: ptp_1d(a, b, 3), filter_size=3, axis=0, mode="nearest"
        )
    )
    gf1d_2d_ax1 = to_list(
        ndimage.generic_filter1d(
            x2d, lambda a, b: ptp_1d(a, b, 3), filter_size=3, axis=1, mode="wrap"
        )
    )

    # 4. generic_filter (2D size, non-square size, custom footprint)
    cross_fp = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)
    gf_median_3x3 = to_list(ndimage.generic_filter(x2d, np.median, size=3, mode="reflect"))
    gf_ptp_2x3 = to_list(ndimage.generic_filter(x2d, np.ptp, size=(2, 3), mode="nearest"))
    gf_median_cross = to_list(
        ndimage.generic_filter(x2d, np.median, footprint=cross_fp, mode="constant", cval=5.0)
    )

    # 5. black_tophat (1D, 2D size, footprint, non-flat structure)
    bt_1d = to_list(ndimage.black_tophat(x1d, size=3, mode="reflect"))
    bt_2d_size = to_list(ndimage.black_tophat(x2d, size=3, mode="reflect"))
    bt_2d_fp = to_list(ndimage.black_tophat(x2d, footprint=cross_fp, mode="nearest"))
    nonflat_struct = np.array([[0.0, 1.0, 0.0], [1.0, 2.0, 1.0], [0.0, 1.0, 0.0]], dtype=np.float64)
    bt_2d_struct = to_list(ndimage.black_tophat(x2d, structure=nonflat_struct, mode="constant", cval=0.0))

    # 6. generic_gradient_magnitude & generic_laplace
    def diff1(inp, axis, output, mode, cval):
        return ndimage.correlate1d(inp, [-1.0, 0.0, 1.0], axis=axis, output=output, mode=mode, cval=cval)

    def diff2(inp, axis, output, mode, cval):
        return ndimage.correlate1d(inp, [1.0, -2.0, 1.0], axis=axis, output=output, mode=mode, cval=cval)

    ggm_reflect = to_list(ndimage.generic_gradient_magnitude(x2d, diff1, mode="reflect"))
    ggm_const = to_list(ndimage.generic_gradient_magnitude(x2d, diff1, mode="constant", cval=1.0))
    glap_reflect = to_list(ndimage.generic_laplace(x2d, diff2, mode="reflect"))
    glap_nearest = to_list(ndimage.generic_laplace(x2d, diff2, mode="nearest"))

    # 7. gaussian_gradient_magnitude & gaussian_laplace
    ggrad_1d = to_list(ndimage.gaussian_gradient_magnitude(x1d, sigma=1.2, mode="reflect"))
    ggrad_2d = to_list(ndimage.gaussian_gradient_magnitude(x2d, sigma=1.0, mode="reflect"))
    ggrad_2d_aniso = to_list(
        ndimage.gaussian_gradient_magnitude(x2d, sigma=(0.8, 1.5), mode="nearest")
    )
    ggrad_2d_const = to_list(
        ndimage.gaussian_gradient_magnitude(x2d, sigma=1.0, mode="constant", cval=0.5)
    )
    ggrad_3d = to_list(ndimage.gaussian_gradient_magnitude(x3d, sigma=0.9, mode="reflect"))

    glap_g_1d = to_list(ndimage.gaussian_laplace(x1d, sigma=1.2, mode="reflect"))
    glap_g_2d = to_list(ndimage.gaussian_laplace(x2d, sigma=1.0, mode="reflect"))
    glap_g_2d_aniso = to_list(ndimage.gaussian_laplace(x2d, sigma=(0.8, 1.5), mode="nearest"))
    glap_g_2d_const = to_list(ndimage.gaussian_laplace(x2d, sigma=1.0, mode="constant", cval=0.5))
    glap_g_3d = to_list(ndimage.gaussian_laplace(x3d, sigma=0.9, mode="reflect"))

    # 8. extrema (unlabeled 1D/2D + labeled scalar, array, all-nonzero)
    labels_2d = np.array(
        [
            [0, 1, 1, 2, 2],
            [0, 1, 0, 2, 2],
            [3, 3, 0, 0, 2],
            [3, 3, 1, 0, 0],
        ],
        dtype=np.int64,
    )

    def pack_extrema_single(res):
        mn, mx, mn_pos, mx_pos = res
        return {
            "min": float(mn),
            "max": float(mx),
            "minPos": [int(v) for v in mn_pos],
            "maxPos": [int(v) for v in mx_pos],
        }

    def pack_extrema_multi(res):
        mn, mx, mn_pos, mx_pos = res
        return {
            "min": [float(v) for v in mn],
            "max": [float(v) for v in mx],
            "minPos": [[int(v) for v in p] for p in mn_pos],
            "maxPos": [[int(v) for v in p] for p in mx_pos],
        }

    extrema_ref = {
        "unlabeled_1d": pack_extrema_single(ndimage.extrema(x1d)),
        "unlabeled_2d": pack_extrema_single(ndimage.extrema(x2d)),
        "labeled_all": pack_extrema_single(ndimage.extrema(x2d, labels=labels_2d)),
        "labeled_scalar": pack_extrema_single(ndimage.extrema(x2d, labels=labels_2d, index=2)),
        "labeled_list": pack_extrema_multi(ndimage.extrema(x2d, labels=labels_2d, index=[1, 2, 3])),
    }

    # 9. ndimage.histogram
    hist_input = np.array(
        [
            [-1.0, 0.0, 2.0, 4.0, 10.0],
            [1.5, 3.5, 5.5, 7.5, 11.0],
            [0.0, 2.0, 6.0, 8.0, 10.0],
            [9.9, 5.0, 4.1, 2.0, 1.0],
        ],
        dtype=np.float64,
    )
    hist_ref = {
        "input": to_list(hist_input),
        "labels": to_list(labels_2d),
        "unlabeled": to_list(ndimage.histogram(hist_input, 0.0, 10.0, 5)),
        "labeled_all": to_list(ndimage.histogram(hist_input, 0.0, 10.0, 5, labels=labels_2d)),
        "labeled_scalar": to_list(
            ndimage.histogram(hist_input, 0.0, 10.0, 5, labels=labels_2d, index=2)
        ),
        "labeled_list": [
            to_list(h)
            for h in ndimage.histogram(hist_input, 0.0, 10.0, 5, labels=labels_2d, index=[1, 2, 3])
        ],
    }

    # 10. Mathcad / colorsys color conversions
    color_triples = [
        [0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0],
        [0.0, 0.5, 1.0],
        [1.0 / 6.0, 0.5, 1.0],
        [1.0 / 3.0, 0.5, 1.0],
        [0.5, 0.5, 1.0],
        [2.0 / 3.0, 0.5, 1.0],
        [5.0 / 6.0, 0.5, 1.0],
        [0.123, 0.65, 0.8],
        [0.777, 0.35, 0.45],
        [0.42, 0.72, 0.0],
        [0.95, 0.25, 0.9],
    ]
    hls_expected = [list(colorsys.hls_to_rgb(h, l, s)) for h, l, s in color_triples]
    hsv_expected = [list(colorsys.hsv_to_rgb(h, s, v)) for h, s, v in color_triples]

    # 11. Mathcad spatial operators & hist2d
    sobel_y = np.array([[1.0, 2.0, 1.0], [0.0, 0.0, 0.0], [-1.0, -2.0, -1.0]], dtype=np.float64)
    colgrad_ref = to_list(ndimage.convolve(x2d, sobel_y, mode="reflect"))

    kirsch = [
        np.array([[5, 5, 5], [-3, 0, -3], [-3, -3, -3]], dtype=np.float64),
        np.array([[5, 5, -3], [5, 0, -3], [-3, -3, -3]], dtype=np.float64),
        np.array([[5, -3, -3], [5, 0, -3], [5, -3, -3]], dtype=np.float64),
        np.array([[-3, -3, -3], [5, 0, -3], [5, 5, -3]], dtype=np.float64),
        np.array([[-3, -3, -3], [-3, 0, -3], [5, 5, 5]], dtype=np.float64),
        np.array([[-3, -3, -3], [-3, 0, 5], [-3, 5, 5]], dtype=np.float64),
        np.array([[-3, -3, 5], [-3, 0, 5], [-3, -3, 5]], dtype=np.float64),
        np.array([[-3, 5, 5], [-3, 0, 5], [-3, -3, -3]], dtype=np.float64),
    ]
    compgrad_ref = to_list(
        np.max([ndimage.convolve(x2d, k, mode="reflect") for k in kirsch], axis=0)
    )

    s2 = np.sqrt(2.0)
    inv2s2 = 1.0 / (2.0 * s2)
    fc_masks = [
        np.array([[1, s2, 1], [0, 0, 0], [-1, -s2, -1]], dtype=np.float64) * inv2s2,
        np.array([[1, 0, -1], [s2, 0, -s2], [1, 0, -1]], dtype=np.float64) * inv2s2,
        np.array([[0, -1, s2], [1, 0, -1], [-s2, 1, 0]], dtype=np.float64) * inv2s2,
        np.array([[s2, -1, 0], [-1, 0, 1], [0, 1, -s2]], dtype=np.float64) * inv2s2,
    ]
    freichen_ref = to_list(
        np.sqrt(sum(ndimage.convolve(x2d, m, mode="reflect") ** 2 for m in fc_masks))
    )

    kernel_2d = np.array([[0.0, 1.0, 0.0], [1.0, -4.0, 1.0], [0.0, 1.0, 0.0]], dtype=np.float64)
    funconv_ref = to_list(ndimage.convolve(x2d, kernel_2d, mode="reflect"))
    centsmooth_1d = to_list(ndimage.uniform_filter1d(x1d, size=3, mode="reflect"))
    centsmooth_2d = to_list(ndimage.uniform_filter(x2d, size=3, mode="reflect"))

    h2_counts, h2_xedges, h2_yedges = np.histogram2d(
        x2d.ravel(), (x2d[::-1, :]).ravel(), bins=[3, 4], range=[[0.0, 6.0], [0.0, 6.0]]
    )

    # 12. Wolfram FourierDCTFilter via scipy.fft.dctn / idctn
    dct_c = sp_fft.dctn(x2d, type=2, norm="ortho")
    dct_hard = np.where(np.abs(dct_c) < 1.5, 0.0, dct_c)
    dct_soft = np.where(np.abs(dct_c) < 1.5, 0.0, np.sign(dct_c) * (np.abs(dct_c) - 1.5))
    fourier_dct_hard = to_list(sp_fft.idctn(dct_hard, type=2, norm="ortho"))
    fourier_dct_soft = to_list(sp_fft.idctn(dct_soft, type=2, norm="ortho"))

    # 13. MATLAB 3D bwvolumefilt reference (two 3D components: vol=1 and vol=8)
    vol3d = np.zeros((5, 5, 5), dtype=np.int64)
    vol3d[0, 0, 0] = 1
    vol3d[2:4, 2:4, 2:4] = 1
    labeled3d, _ = ndimage.label(vol3d)  # 6-connected default
    vol_filtered_6 = ((labeled3d == labeled3d[2, 2, 2]).astype(np.int64)).tolist()

    out = {
        "meta": {
            "python": platform.python_version(),
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "inputs": {
            "x1d": to_list(x1d),
            "x2d": to_list(x2d),
            "x3d": to_list(x3d),
            "w_odd": to_list(w_odd),
            "w_asym": to_list(w_asym),
            "w_even": to_list(w_even),
            "labels_2d": to_list(labels_2d),
            "cross_fp": cross_fp.astype(int).tolist(),
            "nonflat_struct": to_list(nonflat_struct),
            "kernel_2d": to_list(kernel_2d),
            "vol3d": vol3d.tolist(),
        },
        "correlate1d": {
            "modes": corr1d_modes,
            "origins_odd": corr1d_origins_odd,
            "origins_even": corr1d_origins_even,
            "ax0_2d": corr1d_2d_ax0,
            "ax1_2d": corr1d_2d_ax1,
            "ax1_3d": corr1d_3d_ax1,
        },
        "convolve1d": {
            "odd_modes": conv1d_odd_modes,
            "odd_origins": conv1d_odd_origins,
            "even_origins": conv1d_even_origins,
            "ax0_2d": conv1d_2d_ax0,
            "ax1_2d": conv1d_2d_ax1,
        },
        "generic_filter1d": {
            "1d_reflect": gf1d_1d_reflect,
            "1d_const_even": gf1d_1d_const_even,
            "2d_ax0": gf1d_2d_ax0,
            "2d_ax1": gf1d_2d_ax1,
        },
        "generic_filter": {
            "median_3x3": gf_median_3x3,
            "ptp_2x3": gf_ptp_2x3,
            "median_cross": gf_median_cross,
        },
        "black_tophat": {
            "1d": bt_1d,
            "2d_size": bt_2d_size,
            "2d_fp": bt_2d_fp,
            "2d_struct": bt_2d_struct,
        },
        "generic_gradient_magnitude": {
            "reflect": ggm_reflect,
            "constant": ggm_const,
        },
        "generic_laplace": {
            "reflect": glap_reflect,
            "nearest": glap_nearest,
        },
        "gaussian_gradient_magnitude": {
            "1d": ggrad_1d,
            "2d": ggrad_2d,
            "2d_aniso": ggrad_2d_aniso,
            "2d_const": ggrad_2d_const,
            "3d": ggrad_3d,
        },
        "gaussian_laplace": {
            "1d": glap_g_1d,
            "2d": glap_g_2d,
            "2d_aniso": glap_g_2d_aniso,
            "2d_const": glap_g_2d_const,
            "3d": glap_g_3d,
        },
        "extrema": extrema_ref,
        "ndimageHistogram": hist_ref,
        "colorsys": {
            "triples": color_triples,
            "hls_to_rgb": hls_expected,
            "hsv_to_rgb": hsv_expected,
        },
        "mathcad": {
            "colgrad": colgrad_ref,
            "compgrad": compgrad_ref,
            "freichen": freichen_ref,
            "funconv": funconv_ref,
            "centsmooth_1d": centsmooth_1d,
            "centsmooth_2d": centsmooth_2d,
            "hist2d": {
                "counts": h2_counts.astype(int).tolist(),
                "xEdges": to_list(h2_xedges),
                "yEdges": to_list(h2_yedges),
            },
        },
        "wolfram": {
            "fourier_dct_hard": fourier_dct_hard,
            "fourier_dct_soft": fourier_dct_soft,
        },
        "matlab": {
            "bwvolumefilt_6": vol_filtered_6,
        },
    }

    target = pathlib.Path(__file__).with_name("image-parity-1672-ref.json")
    target.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {target} (SciPy {scipy.__version__}, NumPy {np.__version__})")


if __name__ == "__main__":
    main()
