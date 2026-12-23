#!/usr/bin/env python3
"""Oracle for the FITPACK smoothing of splrep, UnivariateSpline and
bisplrep, and for the MATLAB functions spaps and spap2.

The first group is pinned from SciPy 1.18.1. MATLAB is not available. For spaps the
minimiser is computed from its definition on the full B-spline space (a linear system in
the coefficients, 40-digit arithmetic); for m = 2 the generator checks it against SciPy
make_smoothing_spline. spap2 is numpy.linalg.lstsq on the design matrix.

Run: python fitpack-smoothing-ref.py
"""

import json
import os
import warnings

import mpmath as mp
import numpy as np
from scipy.interpolate import (
    BSpline,
    LSQBivariateSpline,
    UnivariateSpline,
    bisplrep,
    make_smoothing_spline,
    splrep,
)

warnings.simplefilter("ignore")
mp.mp.dps = 40
rng = np.random.default_rng(1643)


def arr(v):
    return [float(q) for q in np.ravel(v)]


def curve(m, noise):
    x = np.sort(rng.uniform(0, 10, m)).round(6)
    y = (np.sin(x) + 0.3 * x + noise * rng.standard_normal(m)).round(8)
    w = rng.uniform(0.5, 2, m).round(6)
    return x, y, w


def splrep_cases():
    out = []
    for m, noise in ((12, 0.05), (40, 0.1), (90, 0.2)):
        x, y, w = curve(m, noise)
        for k in range(1, 6):
            for f in (0.05, 0.5, 1.0, 5.0, 1e6):
                kw = {"k": k, "s": f * m * noise**2}
                (t, c, _), fp, ier, _ = splrep(x, y, full_output=1, **kw)
                out.append({"x": arr(x), "y": arr(y), "o": kw, "t": arr(t), "c": arr(c[: len(t) - k - 1]),
                            "fp": float(fp), "ier": int(ier)})
        # default s with weights, and a wider base interval
        for kw in ({"w": w / noise}, {"w": w, "s": m * noise**2, "xb": -1.0, "xe": 11.5}):
            (t, c, k), fp, ier, _ = splrep(x, y, full_output=1, **kw)
            o = {q: arr(v) if q == "w" else v for q, v in kw.items()}
            out.append({"x": arr(x), "y": arr(y), "o": o, "t": arr(t), "c": arr(c[: len(t) - k - 1]),
                        "fp": float(fp), "ier": int(ier)})
    # given knots, open and closed
    x, y, w = curve(40, 0.1)
    for per in (0, 1):
        for k in (2, 3, 5):
            inner = [2.0, 3.5, 5.0, 8.0]
            (t, c, _), fp, ier, _ = splrep(x, y, w=w, k=k, t=inner, task=-1, per=per, full_output=1)
            o = {"w": arr(w), "k": k, "t": inner, "task": -1, "per": bool(per)}
            out.append({"x": arr(x), "y": arr(y), "o": o, "t": arr(t), "c": arr(c[: len(t) - k - 1]),
                        "fp": None, "ier": int(ier)})
    return out


def univariate_cases():
    """Sequences of smoothing factors for set_smoothing_factor."""
    out = []
    for m, noise in ((14, 0.05), (60, 0.1), (75, 0.1)):
        x, y, w = curve(m, noise)
        base = m * noise**2
        for k in (1, 3, 4, 5):
            for factors in ((None,), (0.05,), (5, 1, 0.2, 0.05, 1, 40), (0.3, 3, 0.1), (0, 0.5), (1e7, 0.4)):
                fits = []
                u = None
                for f in factors:
                    s = None if f is None else f * base
                    if u is None:
                        u = UnivariateSpline(x, y, w=w, k=k, s=s)
                    else:
                        u.set_smoothing_factor(s)
                    fits.append({"s": s, "knots": arr(u.get_knots()), "c": arr(u.get_coeffs()),
                                 "fp": float(u.get_residual()), "ier": int(u._data[-1])})
                out.append({"x": arr(x), "y": arr(y), "w": arr(w), "k": k, "fits": fits})
    return out


def scattered_cases():
    out = []
    for m, noise in ((60, 0.05), (150, 0.1)):
        x = rng.uniform(0, 3, m).round(6)
        y = rng.uniform(0, 2, m).round(6)
        z = (np.sin(2 * x) * np.exp(-y) + noise * rng.standard_normal(m)).round(8)
        w = rng.uniform(0.5, 2, m).round(6)
        for kx, ky in ((3, 3), (1, 2), (2, 3)):
            for kw in ({"s": 1.2 * m * noise**2}, {"s": 3 * m * noise**2}, {"w": w / noise}, {"s": 1e6},
                       {"s": 1.5 * m * noise**2, "xb": -0.2, "xe": 3.3, "yb": -0.1, "ye": 2.2}):
                tck, fp, ier, _ = bisplrep(x, y, z, kx=kx, ky=ky, full_output=1, **kw)
                o = {q: arr(v) if q == "w" else v for q, v in kw.items()}
                out.append({"x": arr(x), "y": arr(y), "z": arr(z), "o": {**o, "kx": kx, "ky": ky},
                            "tx": arr(tck[0]), "ty": arr(tck[1]), "c": arr(tck[2]), "fp": float(fp), "ier": int(ier)})
            # bisplrep(task=-1) of SciPy 1.18.1 ends with a segmentation fault; LSQBivariateSpline
            # solves the same problem.
            b = LSQBivariateSpline(x, y, z, [1.0, 2.0], [1.1], w=w, bbox=[0, 3, 0, 2], kx=kx, ky=ky)
            tx, ty = b.get_knots()
            full_x = [0.0] * (kx + 1) + [1.0, 2.0] + [3.0] * (kx + 1)
            full_y = [0.0] * (ky + 1) + [1.1] + [2.0] * (ky + 1)
            out.append({"x": arr(x), "y": arr(y), "z": arr(z),
                        "o": {"w": arr(w), "kx": kx, "ky": ky, "tx": full_x, "ty": full_y, "xb": 0, "xe": 3, "yb": 0, "ye": 2},
                        "tx": arr(tx), "ty": arr(ty), "c": arr(b.get_coeffs()), "fp": float(b.get_residual()), "ier": 0})
    return out


def grid_as_points():
    """bisplrep with s = 0 on the points of a complete grid."""
    g = np.linspace(0, 3, 8)
    h = np.linspace(0, 2, 7)
    z = np.sin(g)[:, None] * np.cos(h) + 0.1 * g[:, None]
    a, b = np.meshgrid(g, h, indexing="ij")
    tck, fp, ier, _ = bisplrep(a, b, z, s=0, full_output=1)
    return {"x": arr(a), "y": arr(b), "z": arr(z), "tx": arr(tck[0]), "ty": arr(tck[1]), "c": arr(tck[2]),
            "fp": float(fp), "ier": int(ier)}


def basis_mp(t, k, x, nu=0):
    """All B-splines of degree k (or a derivative) at x by the recurrence, right end included."""
    n = len(t) - k - 1
    if nu > 0:
        low = basis_mp(t, k - 1, x, nu - 1)
        div = lambda a, b: a / b if b else mp.mpf(0)
        return [k * (div(low[j], t[j + k] - t[j]) - div(low[j + 1], t[j + k + 1] - t[j + 1])) for j in range(n)]
    span = max(j for j in range(len(t) - 1) if t[j] < t[j + 1] and t[j] <= x)
    b = [mp.mpf(int(j == span)) for j in range(len(t) - 1)]
    for d in range(1, k + 1):
        for j in range(len(t) - 1 - d):
            left = (x - t[j]) / (t[j + d] - t[j]) * b[j] if t[j + d] > t[j] else 0
            right = (t[j + d + 1] - x) / (t[j + d + 1] - t[j + 1]) * b[j + 1] if t[j + d + 1] > t[j + 1] else 0
            b[j] = left + right
    return b[:n]


def spaps_cases():
    out = []
    for n in (7, 15):
        x = np.sort(rng.uniform(0, 6, n)).round(4)
        y = (np.sin(x) + 0.1 * rng.standard_normal(n)).round(6)
        w = rng.uniform(0.5, 2, n).round(4)
        trapezoid = np.gradient(x) * 0
        trapezoid[1:-1] = (x[2:] - x[:-2]) / 2
        trapezoid[[0, -1]] = (x[1] - x[0]) / 2, (x[-1] - x[-2]) / 2
        xm = [mp.mpf(str(v)) for v in x]
        for weights in (None, w):
            wm = [mp.mpf(float(v)) for v in (trapezoid if weights is None else weights)]
            for m in (1, 2, 3):
                k = 2 * m - 1
                t = [xm[0]] * k + xm + [xm[-1]] * k
                size = n + k - 1
                rows = [basis_mp(t, k, v) for v in xm]
                gram = mp.zeros(size)
                node = mp.sqrt(mp.mpf(3) / 5)
                for a, b in zip(xm, xm[1:]):
                    for g, q in ((-node, mp.mpf(5) / 9), (mp.mpf(0), mp.mpf(8) / 9), (node, mp.mpf(5) / 9)):
                        d = basis_mp(t, k, (a + b) / 2 + g * (b - a) / 2, m)
                        for i in range(size):
                            for j in range(size):
                                gram[i, j] += q * (b - a) / 2 * d[i] * d[j]
                for rho in (0.05, 2.0, 300.0):
                    lhs = gram.copy()
                    rhs = mp.zeros(size, 1)
                    for r, wi, yi in zip(rows, wm, y):
                        for i in range(size):
                            rhs[i] += rho * wi * r[i] * mp.mpf(float(yi))
                            for j in range(size):
                                lhs[i, j] += rho * wi * r[i] * r[j]
                    c = mp.lu_solve(lhs, rhs)
                    values = [mp.fsum(r[i] * c[i] for i in range(size)) for r in rows]
                    e = mp.fsum(wi * (mp.mpf(float(yi)) - v) ** 2 for wi, yi, v in zip(wm, y, values))
                    if m == 2:
                        s = make_smoothing_spline(x, y, w=[float(v) for v in wm], lam=1 / rho)
                        assert max(abs(s(x) - np.array([float(v) for v in values]))) < 1e-9
                    out.append({"x": arr(x), "y": arr(y), "w": None if weights is None else arr(weights), "m": m,
                                "rho": rho, "tol": float(e), "values": [float(v) for v in values],
                                "knots": [float(v) for v in t], "c": [float(v) for v in c]})
    return out


def spap2_case():
    x, y, w = curve(25, 0.1)
    out = []
    for order in (2, 4):
        t = np.r_[[x[0]] * order, [2.5, 6.0], [x[-1]] * order]
        a = BSpline.design_matrix(x, t, order - 1).toarray()
        c = np.linalg.lstsq(a * np.sqrt(w)[:, None], y * np.sqrt(w), rcond=None)[0]
        out.append({"x": arr(x), "y": arr(y), "w": arr(w), "order": order, "t": arr(t), "c": arr(c)})
    return out


data = {
    "splrep": splrep_cases(),
    "univariate": univariate_cases(),
    "scattered": scattered_cases(),
    "gridAsPoints": grid_as_points(),
    "spaps": spaps_cases(),
    "spap2": spap2_case(),
}
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fitpack-smoothing-ref.json"), "w") as f:
    json.dump(data, f)
    f.write("\n")
