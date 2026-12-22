#!/usr/bin/env python3
"""Generate exact SciPy 1.18.1 reference fixtures for MathTS issue #1690 (STAT-9 QMC).

Run from repository root:
    python3 statistics/tests/qmc-1690-scipy-ref.py

Writes statistics/tests/qmc-1690-scipy-ref.json (checked into git; no live Python at test time).
"""

import json
import pathlib
import numpy as np
import scipy
from scipy.stats import qmc


def to_list(arr):
    return np.asarray(arr, dtype=np.float64).tolist()


def main() -> None:
    fixtures = {
        "meta": {
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "issue": 1690,
            "batch": "STAT-9",
        },
        "halton": {},
        "sobol": {},
        "discrepancy": {},
        "updateDiscrepancy": {},
        "geometricDiscrepancy": {},
        "scale": {},
        "multivariateNormalQMC": {},
        "multinomialQMC": {},
    }

    # --- 1. Halton (unscrambled) ---
    fixtures["halton"]["d1_n16"] = to_list(qmc.Halton(1, scramble=False).random(16))
    fixtures["halton"]["d2_n10"] = to_list(qmc.Halton(2, scramble=False).random(10))
    fixtures["halton"]["d5_n16"] = to_list(qmc.Halton(5, scramble=False).random(16))
    fixtures["halton"]["d15_n10"] = to_list(qmc.Halton(15, scramble=False).random(10))
    h_ff = qmc.Halton(4, scramble=False)
    h_ff.fast_forward(7)
    fixtures["halton"]["d4_ff7_n5"] = to_list(h_ff.random(5))
    fixtures["halton"]["integers_scalar"] = qmc.Halton(3, scramble=False).integers(
        10, n=6
    ).tolist()
    fixtures["halton"]["integers_bounds_excl"] = qmc.Halton(3, scramble=False).integers(
        [-2, 0, 5], u_bounds=[4, 8, 12], n=6, endpoint=False
    ).tolist()
    fixtures["halton"]["integers_bounds_incl"] = qmc.Halton(3, scramble=False).integers(
        [-2, 0, 5], u_bounds=[4, 8, 12], n=6, endpoint=True
    ).tolist()

    # --- 2. Sobol (unscrambled, Joe & Kuo direction numbers) ---
    fixtures["sobol"]["d1_n8"] = to_list(qmc.Sobol(1, scramble=False).random_base2(3))
    fixtures["sobol"]["d3_base2_3"] = to_list(
        qmc.Sobol(3, scramble=False).random_base2(3)
    )
    fixtures["sobol"]["d10_base2_4"] = to_list(
        qmc.Sobol(10, scramble=False).random_base2(4)
    )
    fixtures["sobol"]["d50_base2_3"] = to_list(
        qmc.Sobol(50, scramble=False).random_base2(3)
    )
    # Verify tail dimensions up to d=256 (store dims 0, 1, 50, 100, 199, 255 to keep JSON compact).
    s256 = qmc.Sobol(256, scramble=False).random_base2(3)
    cols_256 = [0, 1, 10, 50, 100, 150, 200, 255]
    fixtures["sobol"]["d256_cols"] = cols_256
    fixtures["sobol"]["d256_base2_3_slice"] = to_list(s256[:, cols_256])
    fixtures["sobol"]["d5_bits53_base2_3"] = to_list(
        qmc.Sobol(5, scramble=False, bits=53).random_base2(3)
    )
    s_ff = qmc.Sobol(4, scramble=False)
    s_ff.fast_forward(13)
    fixtures["sobol"]["d4_ff13_n5"] = to_list(s_ff.random(5))
    fixtures["sobol"]["integers_excl"] = qmc.Sobol(3, scramble=False).integers(
        [0, -5, 10], u_bounds=[4, 5, 20], n=8, endpoint=False
    ).tolist()
    fixtures["sobol"]["integers_incl"] = qmc.Sobol(3, scramble=False).integers(
        [0, -5, 10], u_bounds=[4, 5, 20], n=8, endpoint=True
    ).tolist()

    # --- 3. discrepancy ---
    sample_2d = [[0.1, 0.2], [0.4, 0.7], [0.8, 0.3], [0.6, 0.9]]
    sample_3d = [
        [0.1, 0.2, 0.7],
        [0.4, 0.7, 0.15],
        [0.8, 0.3, 0.9],
        [0.6, 0.9, 0.45],
        [0.25, 0.55, 0.35],
    ]
    sample_corners = [[0.0, 0.0], [1.0, 1.0], [0.5, 0.5]]
    for label, pts in [
        ("sample_2d", sample_2d),
        ("sample_3d", sample_3d),
        ("sample_corners", sample_corners),
    ]:
        entry = {"points": pts, "regular": {}, "iterative": {}}
        for method in ["CD", "WD", "MD", "L2-star"]:
            entry["regular"][method] = float(
                qmc.discrepancy(pts, method=method, iterative=False)
            )
            entry["iterative"][method] = float(
                qmc.discrepancy(pts, method=method, iterative=True)
            )
        fixtures["discrepancy"][label] = entry

    # --- 4. update_discrepancy ---
    raw_space = np.array([[1, 3], [2, 6], [3, 2], [4, 5], [5, 1], [6, 4]], dtype=float)
    unit_space = qmc.scale(raw_space, [0.5, 0.5], [6.5, 6.5], reverse=True)
    disc_init_doc = float(qmc.discrepancy(unit_space[:-1], method="CD", iterative=True))
    disc_upd_doc = float(
        qmc.update_discrepancy(unit_space[-1], unit_space[:-1], disc_init_doc)
    )
    disc_full_doc = float(qmc.discrepancy(unit_space, method="CD", iterative=False))
    fixtures["updateDiscrepancy"]["scipy_doc_example"] = {
        "sample": to_list(unit_space[:-1]),
        "xNew": to_list(unit_space[-1]),
        "initialDisc": disc_init_doc,
        "updated": disc_upd_doc,
        "full": disc_full_doc,
    }

    base_3d = np.array(sample_3d[:-1], dtype=float)
    x_new_3d = np.array(sample_3d[-1], dtype=float)
    disc_init_3d = float(qmc.discrepancy(base_3d, method="CD", iterative=True))
    disc_upd_3d = float(qmc.update_discrepancy(x_new_3d, base_3d, disc_init_3d))
    fixtures["updateDiscrepancy"]["sample_3d"] = {
        "sample": to_list(base_3d),
        "xNew": to_list(x_new_3d),
        "initialDisc": disc_init_3d,
        "updated": disc_upd_3d,
    }

    # --- 5. geometric_discrepancy ---
    dup_sample = [[0.1, 0.2], [0.1, 0.2], [0.5, 0.6], [0.8, 0.1]]
    for label, pts in [
        ("sample_2d", sample_2d),
        ("sample_3d", sample_3d),
        ("dup_sample", dup_sample),
    ]:
        entry = {"points": pts, "results": {}}
        for method in ["mindist", "mst"]:
            entry["results"][method] = {}
            for metric in ["euclidean", "cityblock", "chebyshev", "sqeuclidean"]:
                entry["results"][method][metric] = float(
                    qmc.geometric_discrepancy(pts, method=method, metric=metric)
                )
        fixtures["geometricDiscrepancy"][label] = entry

    # --- 6. scale ---
    scale_pts = [[0.0, 0.0], [0.5, 0.75], [0.5, 0.5], [0.75, 0.25], [1.0, 1.0]]
    lb = [-2.0, 0.0]
    ub = [6.0, 5.0]
    fwd = qmc.scale(scale_pts, lb, ub, reverse=False)
    rev = qmc.scale(fwd, lb, ub, reverse=True)
    fwd_scalar = qmc.scale(scale_pts, -1.0, 3.0, reverse=False)
    fixtures["scale"] = {
        "input": scale_pts,
        "lBounds": lb,
        "uBounds": ub,
        "forward": to_list(fwd),
        "reverse": to_list(rev),
        "forwardScalar": to_list(fwd_scalar),
    }

    # --- 7. MultivariateNormalQMC ---
    cov2 = [[2.0, 0.5], [0.5, 1.0]]
    mean2 = [1.0, 2.0]
    mvn_sobol = qmc.MultivariateNormalQMC(
        mean2, cov=cov2, inv_transform=True, engine=qmc.Sobol(2, scramble=False)
    )
    fixtures["multivariateNormalQMC"]["sobol_d2_inv"] = {
        "mean": mean2,
        "cov": cov2,
        "covRoot": to_list(np.linalg.cholesky(cov2).T),
        "samples": to_list(mvn_sobol.random(8)),
    }

    cov3 = [[1.5, 0.3, -0.2], [0.3, 2.0, 0.4], [-0.2, 0.4, 1.0]]
    mean3 = [-1.0, 0.0, 2.5]
    mvn_halton = qmc.MultivariateNormalQMC(
        mean3, cov=cov3, inv_transform=True, engine=qmc.Halton(3, scramble=False)
    )
    fixtures["multivariateNormalQMC"]["halton_d3_inv"] = {
        "mean": mean3,
        "cov": cov3,
        "samples": to_list(mvn_halton.random(6)),
    }

    mvn_ident = qmc.MultivariateNormalQMC(
        [0.5, -0.5], inv_transform=True, engine=qmc.Sobol(2, scramble=False)
    )
    fixtures["multivariateNormalQMC"]["identity_d2_inv"] = {
        "mean": [0.5, -0.5],
        "samples": to_list(mvn_ident.random(4)),
    }

    # Box-Muller (inv_transform=False), skip index 0 so log(0) is avoided.
    eng_bm2 = qmc.Sobol(2, scramble=False)
    eng_bm2.fast_forward(1)
    mvn_bm2 = qmc.MultivariateNormalQMC(
        mean2, cov=cov2, inv_transform=False, engine=eng_bm2
    )
    fixtures["multivariateNormalQMC"]["sobol_d2_boxmuller_ff1"] = {
        "mean": mean2,
        "cov": cov2,
        "samples": to_list(mvn_bm2.random(6)),
    }

    eng_bm3 = qmc.Sobol(4, scramble=False)
    eng_bm3.fast_forward(1)
    mvn_bm3 = qmc.MultivariateNormalQMC(
        mean3, cov=cov3, inv_transform=False, engine=eng_bm3
    )
    fixtures["multivariateNormalQMC"]["sobol_d3_boxmuller_ff1"] = {
        "mean": mean3,
        "cov": cov3,
        "samples": to_list(mvn_bm3.random(5)),
    }

    # --- 8. MultinomialQMC ---
    fixtures["multinomialQMC"]["halton_p235_t10"] = {
        "pvals": [0.2, 0.3, 0.5],
        "nTrials": 10,
        "samples": qmc.MultinomialQMC(
            [0.2, 0.3, 0.5], 10, engine=qmc.Halton(1, scramble=False)
        )
        .random(4)
        .astype(int)
        .tolist(),
    }
    fixtures["multinomialQMC"]["sobol_p25_25_50_t16"] = {
        "pvals": [0.25, 0.25, 0.5],
        "nTrials": 16,
        "samples": qmc.MultinomialQMC(
            [0.25, 0.25, 0.5], 16, engine=qmc.Sobol(1, scramble=False)
        )
        .random(4)
        .astype(int)
        .tolist(),
    }
    fixtures["multinomialQMC"]["halton_zero_prob"] = {
        "pvals": [0.0, 0.5, 0.5],
        "nTrials": 10,
        "samples": qmc.MultinomialQMC(
            [0.0, 0.5, 0.5], 10, engine=qmc.Halton(1, scramble=False)
        )
        .random(3)
        .astype(int)
        .tolist(),
    }

    out_path = pathlib.Path(__file__).with_suffix(".json")
    out_path.write_text(json.dumps(fixtures, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
