#!/usr/bin/env python3
"""Reference values for RectBivariateSpline with smoothing, degrees and bbox.

Engine: SciPy 1.14.1, whose FITPACK is the Fortran original. The C translation in
SciPy 1.18.1 replaces the knots of one direction when the other one reaches its limit,
which gives other knots for the smallest s of these cases (and for some s in between a
knot vector that is not sorted). For larger s both versions agree.

Run with SciPy 1.14.1 installed: python rect-grid-ref.py
"""

import json
import os

import numpy as np
import scipy
from scipy.interpolate import RectBivariateSpline

assert scipy.__version__.startswith("1.14.")
rng = np.random.default_rng(1643)


def arr(v):
    return [float(q) for q in np.ravel(v)]


def grid_cases():
    out = []
    for mx, my, noise in ((9, 8, 0.05), (20, 14, 0.1), (13, 25, 0.02)):
        x = np.sort(rng.uniform(0, 4, mx)).round(6)
        y = np.sort(rng.uniform(-1, 2, my)).round(6)
        z = (np.sin(1.7 * x)[:, None] * np.cos(2 * y) + 0.2 * x[:, None] + noise * rng.standard_normal((mx, my))).round(8)
        for kx, ky in ((3, 3), (1, 2), (5, 4), (2, 5)):
            for f in (0.0, 0.2, 0.8, 1.5, 10, 1e6):
                for bbox in ([None] * 4, [-0.5, None, -1.25, 2.5]):
                    if bbox[0] is not None and f not in (0.0, 0.8):
                        continue
                    s = f * mx * my * noise**2
                    try:
                        b = RectBivariateSpline(x, y, z, kx=kx, ky=ky, s=s, bbox=bbox)
                    except ValueError:  # no convergence in 20 steps; SciPy returns no spline
                        continue
                    out.append({"x": arr(x), "y": arr(y), "z": z.tolist(), "o": {"kx": kx, "ky": ky, "s": s, "bbox": bbox},
                                "tx": arr(b.tck[0]), "ty": arr(b.tck[1]), "c": arr(b.tck[2]), "fp": float(b.fp)})
    return out


with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "rect-grid-ref.json"), "w") as f:
    json.dump(grid_cases(), f)
    f.write("\n")
