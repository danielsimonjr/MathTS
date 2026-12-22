#!/usr/bin/env python3
"""
Differential reference oracle generator for MathTS parity issue #1673
(FN-IMG-1-p3: Image processing A part 3/3 — 83 rows).

Uses SciPy 1.18.1, NumPy 2.5.5, Python stdlib colorsys, SymPy 1.14.0, and
mpmath 1.3.0 to produce pinned JSON reference outputs at parity-1673-ref.json.
"""

from __future__ import annotations

import colorsys
import json
import math
from pathlib import Path
from typing import Any

import mpmath
import numpy as np
import scipy
import scipy.ndimage as ndi
import scipy.signal as sig
import sympy as sp


def to_jsonable(val: Any) -> Any:
    """Recursively convert NumPy/Python values into pure JSON-safe structures."""
    if isinstance(val, dict):
        return {k: to_jsonable(v) for k, v in val.items()}
    if isinstance(val, np.ndarray):
        return [to_jsonable(x) for x in val.tolist()]
    if isinstance(val, (list, tuple)):
        return [to_jsonable(x) for x in val]
    if isinstance(val, (np.bool_, bool)):
        return bool(val)
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating, float)):
        f = float(val)
        if math.isnan(f):
            return "NaN"
        if math.isinf(f):
            return "Infinity" if f > 0 else "-Infinity"
        return f
    return val


def generate() -> dict[str, Any]:
    """Compute pinned reference cases across SciPy, Mathcad, and Wolfram rows."""
    arr1d = np.array([1.0, 2.0, 4.0, 3.0, 7.0, 5.0])
    img2d = np.array(
        [
            [1.0, 2.0, 4.0, 3.0],
            [5.0, 1.0, 2.0, 0.0],
            [3.0, 6.0, 1.0, 2.0],
            [2.0, 4.0, 5.0, 1.0],
        ]
    )
    img5 = np.array(
        [
            [2.0, 3.0, 3.0, 3.0, 2.0],
            [3.0, 4.0, 5.0, 4.0, 3.0],
            [3.0, 5.0, 9.0, 5.0, 3.0],
            [3.0, 4.0, 5.0, 4.0, 3.0],
            [2.0, 3.0, 3.0, 3.0, 2.0],
        ]
    )
    lbl2d = np.array(
        [
            [1, 1, 0, 2],
            [1, 2, 2, 0],
            [3, 3, 1, 2],
            [0, 3, 3, 2],
        ]
    )
    cross = np.array(
        [
            [False, True, False],
            [True, True, True],
            [False, True, False],
        ]
    )

    # 1. SciPy ndimage rows
    modes = ["reflect", "constant", "nearest", "mirror", "wrap"]
    u1d_modes = {
        m: ndi.uniform_filter1d(arr1d, size=3, mode=m, cval=-1.0) for m in modes
    }
    u1d_even_origin = ndi.uniform_filter1d(arr1d, size=4, mode="constant", cval=-1.0, origin=-1)
    max1d_modes = {
        m: ndi.maximum_filter1d(arr1d, size=3, mode=m, cval=-1.0) for m in modes
    }
    min1d_modes = {
        m: ndi.minimum_filter1d(arr1d, size=3, mode=m, cval=10.0) for m in modes
    }

    it_s2, it_orig2 = ndi.iterate_structure(cross, 2, origin=[1, -1])
    it_s3 = ndi.iterate_structure(cross, 3)

    struct_nonflat = np.array([[0.0, 1.0, 0.0], [1.0, 2.0, 1.0], [0.0, 1.0, 0.0]])
    vec_mean_reflect = ndi.vectorized_filter(
        img2d, lambda x, axis: np.mean(x, axis=axis), size=3, mode="reflect"
    )
    vec_mean_valid = ndi.vectorized_filter(
        img2d, lambda x, axis: np.mean(x, axis=axis), size=3, mode="valid"
    )

    prewitt_x = ndi.prewitt(img2d, axis=-1, mode="reflect")
    prewitt_y = ndi.prewitt(img2d, axis=0, mode="reflect")
    prewitt_mag = np.hypot(prewitt_x, prewitt_y)

    scipy_cases = {
        "arr1d": arr1d,
        "img2d": img2d,
        "img5": img5,
        "lbl2d": lbl2d,
        "cross": cross,
        "iterateStructure_2_origin": {"structure": it_s2, "origin": it_orig2},
        "iterateStructure_3": it_s3,
        "ndLaplace_reflect": ndi.laplace(img2d, mode="reflect"),
        "ndLaplace_constant": ndi.laplace(img2d, mode="constant", cval=1.0),
        "ndLaplace_axis0": ndi.laplace(img2d, mode="reflect", axes=(0,)),
        "prewitt_axis_neg1": prewitt_x,
        "prewitt_axis_0": prewitt_y,
        "prewitt_magnitude": prewitt_mag,
        "uniformFilter1d_modes": u1d_modes,
        "uniformFilter1d_even_origin": u1d_even_origin,
        "uniformFilter1d_2d_axis0": ndi.uniform_filter1d(img2d, size=3, axis=0, mode="mirror"),
        "maximumFilter1d_modes": max1d_modes,
        "minimumFilter1d_modes": min1d_modes,
        "rankFilter_neg1": ndi.rank_filter(img2d, rank=-1, size=3),
        "rankFilter_2_footprint": ndi.rank_filter(img2d, rank=2, footprint=cross, mode="nearest"),
        "percentileFilter_25": ndi.percentile_filter(img2d, percentile=25, size=3),
        "percentileFilter_neg20": ndi.percentile_filter(img2d, percentile=-20, size=3),
        "percentileFilter_100": ndi.percentile_filter(img2d, percentile=100, footprint=cross),
        "whiteTophat_size3": ndi.white_tophat(img5, size=3),
        "whiteTophat_footprint": ndi.white_tophat(img5, footprint=cross),
        "whiteTophat_structure": ndi.white_tophat(img5, structure=struct_nonflat),
        "vectorizedFilter_reflect": vec_mean_reflect,
        "vectorizedFilter_valid": vec_mean_valid,
        "labeled": {
            "sum_none": ndi.sum_labels(img2d),
            "sum_lbl_none": ndi.sum_labels(img2d, lbl2d),
            "sum_lbl_1": ndi.sum_labels(img2d, lbl2d, 1),
            "sum_lbl_list": ndi.sum_labels(img2d, lbl2d, [1, 2, 3, 99]),
            "mean_none": ndi.mean(img2d),
            "mean_lbl_none": ndi.mean(img2d, lbl2d),
            "mean_lbl_list": ndi.mean(img2d, lbl2d, [1, 2, 3, 99]),
            "median_none": ndi.median(img2d),
            "median_lbl_none": ndi.median(img2d, lbl2d),
            "median_lbl_list": ndi.median(img2d, lbl2d, [1, 2, 3, 99]),
            "variance_none": ndi.variance(img2d),
            "variance_lbl_none": ndi.variance(img2d, lbl2d),
            "variance_lbl_list": ndi.variance(img2d, lbl2d, [1, 2, 3, 99]),
            "std_none": ndi.standard_deviation(img2d),
            "std_lbl_none": ndi.standard_deviation(img2d, lbl2d),
            "std_lbl_list": ndi.standard_deviation(img2d, lbl2d, [1, 2, 3, 99]),
            "min_none": ndi.minimum(img2d),
            "min_lbl_none": ndi.minimum(img2d, lbl2d),
            "min_lbl_list": ndi.minimum(img2d, lbl2d, [1, 2, 3]),
            "max_none": ndi.maximum(img2d),
            "max_lbl_none": ndi.maximum(img2d, lbl2d),
            "max_lbl_list": ndi.maximum(img2d, lbl2d, [1, 2, 3]),
            "min_pos_none": ndi.minimum_position(img2d),
            "min_pos_lbl_none": ndi.minimum_position(img2d, lbl2d),
            "min_pos_lbl_list": ndi.minimum_position(img2d, lbl2d, [1, 2, 3]),
            "max_pos_none": ndi.maximum_position(img2d),
            "max_pos_lbl_none": ndi.maximum_position(img2d, lbl2d),
            "max_pos_lbl_list": ndi.maximum_position(img2d, lbl2d, [1, 2, 3]),
        },
    }

    # 2. Mathcad rows (verified via NumPy / SciPy / colorsys / SymPy)
    hist_counts, hist_edges = np.histogram(img2d.ravel(), bins=4, range=(0.0, 6.0))
    hist2_counts, hist2_xe, hist2_ye = np.histogram2d(
        img2d.ravel(), (img2d.T).ravel(), bins=[3, 2], range=[[0.0, 6.0], [0.0, 6.0]]
    )

    conv_k = np.array([[1.0, 0.0, -1.0], [2.0, 0.0, -2.0]])
    rgb_samples = [
        [0.2, 0.5, 0.8],
        [0.0, 0.0, 0.0],
        [1.0, 1.0, 1.0],
        [0.9, 0.25, 0.1],
        [0.15, 0.85, 0.35],
    ]
    # Exact SymPy BT.601 unit-range conversion
    kr, kg, kb = sp.Rational(299, 1000), sp.Rational(587, 1000), sp.Rational(114, 1000)
    ycbcr_unit = []
    for r_f, g_f, b_f in rgb_samples:
        r_s, g_s, b_s = sp.Rational(str(r_f)), sp.Rational(str(g_f)), sp.Rational(str(b_f))
        y_s = kr * r_s + kg * g_s + kb * b_s
        cb_s = (b_s - y_s) / (2 * (1 - kb)) + sp.Rational(1, 2)
        cr_s = (r_s - y_s) / (2 * (1 - kr)) + sp.Rational(1, 2)
        ycbcr_unit.append([float(y_s), float(cb_s), float(cr_s)])

    # Exact Kirsch, Robinson3, Robinson5, Roberts, Rowgrad via SciPy correlate
    kirsch_masks = [
        [[5, 5, 5], [-3, 0, -3], [-3, -3, -3]],
        [[5, 5, -3], [5, 0, -3], [-3, -3, -3]],
        [[5, -3, -3], [5, 0, -3], [5, -3, -3]],
        [[-3, -3, -3], [5, 0, -3], [5, 5, -3]],
        [[-3, -3, -3], [-3, 0, -3], [5, 5, 5]],
        [[-3, -3, -3], [-3, 0, 5], [-3, 5, 5]],
        [[-3, -3, 5], [-3, 0, 5], [-3, -3, 5]],
        [[-3, 5, 5], [-3, 0, 5], [-3, -3, -3]],
    ]
    kirsch_ref = np.max(
        [ndi.correlate(img2d, np.array(m, dtype=float), mode="reflect") for m in kirsch_masks],
        axis=0,
    )
    rob3_masks = [
        [[1, 1, 1], [0, 0, 0], [-1, -1, -1]],
        [[1, 1, 0], [1, 0, -1], [0, -1, -1]],
        [[1, 0, -1], [1, 0, -1], [1, 0, -1]],
        [[0, -1, -1], [1, 0, -1], [1, 1, 0]],
    ]
    rob3_ref = np.max(
        [np.abs(ndi.correlate(img2d, np.array(m, dtype=float), mode="reflect")) for m in rob3_masks],
        axis=0,
    )
    rob5_masks = [
        [[1, 2, 1], [0, 0, 0], [-1, -2, -1]],
        [[2, 1, 0], [1, 0, -1], [0, -1, -2]],
        [[1, 0, -1], [2, 0, -2], [1, 0, -1]],
        [[0, -1, -2], [1, 0, -1], [2, 1, 0]],
    ]
    rob5_ref = np.max(
        [np.abs(ndi.correlate(img2d, np.array(m, dtype=float), mode="reflect")) for m in rob5_masks],
        axis=0,
    )
    rowgrad_ref = ndi.correlate1d(img2d, np.array([-1.0, 0.0, 1.0]), axis=1, mode="reflect")
    quantfilt_ref = ndi.vectorized_filter(
        img2d, lambda x, axis: np.quantile(x, 0.25, axis=axis), size=3, mode="reflect"
    )

    mathcad_cases = {
        "imhist": {"counts": hist_counts, "edges": hist_edges},
        "imhist2": {"counts": hist2_counts, "xEdges": hist2_xe, "yEdges": hist2_ye},
        "conv_kernel": conv_k,
        "matconv_full": sig.convolve2d(img2d, conv_k, mode="full"),
        "matconv_same": sig.convolve2d(img2d, conv_k, mode="same"),
        "matconv_valid": sig.convolve2d(img2d, conv_k, mode="valid"),
        "wiener2d_auto": sig.wiener(img5, mysize=3),
        "wiener2d_noise": sig.wiener(img5, mysize=3, noise=0.5),
        "kirsch": kirsch_ref,
        "robinson3": rob3_ref,
        "robinson5": rob5_ref,
        "rowgrad": rowgrad_ref,
        "quantfilt_q25": quantfilt_ref,
        "rgb_samples": rgb_samples,
        "rgb_to_hls": [list(colorsys.rgb_to_hls(*c)) for c in rgb_samples],
        "rgb_to_hsv": [list(colorsys.rgb_to_hsv(*c)) for c in rgb_samples],
        "rgb_to_yiq": [list(colorsys.rgb_to_yiq(*c)) for c in rgb_samples],
        "yiq_to_rgb": [
            list(colorsys.yiq_to_rgb(*colorsys.rgb_to_yiq(*c))) for c in rgb_samples
        ],
        "rgb_to_ycbcr_unit": ycbcr_unit,
    }

    # 3. Wolfram rows (verified via SciPy / SymPy / mpmath)
    bin_shape = np.array(
        [
            [0, 0, 0, 0, 0, 0, 0],
            [0, 1, 1, 1, 1, 1, 0],
            [0, 1, 1, 1, 1, 1, 0],
            [0, 1, 1, 1, 1, 1, 0],
            [0, 1, 1, 1, 1, 1, 0],
            [0, 1, 1, 1, 1, 1, 0],
            [0, 0, 0, 0, 0, 0, 0],
        ],
        dtype=float,
    )
    edt_ref = ndi.distance_transform_edt(bin_shape)
    comp_bin = np.array(
        [
            [1, 1, 0, 0, 1],
            [1, 0, 0, 1, 1],
            [0, 0, 1, 0, 0],
            [1, 0, 0, 0, 1],
        ],
        dtype=int,
    )
    lbl8, _ = ndi.label(comp_bin, structure=np.ones((3, 3), dtype=int))
    lbl4, _ = ndi.label(comp_bin, structure=[[0, 1, 0], [1, 1, 1], [0, 1, 0]])
    range_ref = ndi.maximum_filter(img2d, size=3, mode="reflect") - ndi.minimum_filter(
        img2d, size=3, mode="reflect"
    )
    std_ddof1_ref = ndi.vectorized_filter(
        img2d, lambda x, axis: np.std(x, axis=axis, ddof=1), size=3, mode="reflect"
    )
    std_ddof0_ref = ndi.vectorized_filter(
        img2d, lambda x, axis: np.std(x, axis=axis, ddof=0), size=3, mode="reflect"
    )
    # Analytical Radon chord length of disk radius R=8 at offset t=3 via mpmath
    disk_chord_mp = float(2 * mpmath.sqrt(mpmath.mpf(8) ** 2 - mpmath.mpf(3) ** 2))
    lighter_sym = [
        float(sp.Rational(c_num, 10) + sp.Rational(1, 3) * (1 - sp.Rational(c_num, 10)))
        for c_num in (2, 5, 8)
    ]

    wolfram_cases = {
        "laplacianGaussianFilter_sigma1": ndi.gaussian_laplace(img5, sigma=1.0, mode="reflect"),
        "rangeFilter_r1": range_ref,
        "standardDeviationFilter_ddof1": std_ddof1_ref,
        "standardDeviationFilter_ddof0": std_ddof0_ref,
        "opening_r1": ndi.grey_opening(img5, size=3, mode="reflect"),
        "topHatTransform_r1": ndi.white_tophat(img5, size=3, mode="reflect"),
        "comp_bin": comp_bin,
        "morphologicalComponents_8": lbl8,
        "morphologicalComponents_4": lbl4,
        "bin_shape": bin_shape,
        "edt_bin_shape": edt_ref,
        "radon_disk_chord_r8_t3": disk_chord_mp,
        "lighter_default_02_05_08": lighter_sym,
    }

    return {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mpmath.__version__,
        },
        "scipy": to_jsonable(scipy_cases),
        "mathcad": to_jsonable(mathcad_cases),
        "wolfram": to_jsonable(wolfram_cases),
    }


def main() -> None:
    out_path = Path(__file__).resolve().parent / "parity-1673-ref.json"
    data = generate()
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
