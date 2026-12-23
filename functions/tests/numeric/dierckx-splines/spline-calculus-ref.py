#!/usr/bin/env python3
"""
Reference values for splder, splantider, splint, sproot, spalde, insert,
InterpolatedUnivariateSpline, LSQUnivariateSpline and the Durbin-Watson
probability of Spline2 (issues #1642 and #1643).

Engines: SciPy 1.18.1 for the spline functions. Mathcad is not available, so the
Durbin-Watson probability is computed from the eigenvalues of M A M with the
integral of Imhof (Biometrika 48 (1961) 419-426) in NumPy/SciPy.

Run from the repository root:
  python3 functions/tests/numeric/dierckx-splines/spline-calculus-ref.py
"""

import json
from pathlib import Path

import numpy as np
import scipy
import scipy.interpolate as si
from scipy.integrate import quad

rng = np.random.default_rng(16423)
r6 = lambda a: np.round(a, 6)
x = r6(np.linspace(0, 9, 24) + np.r_[0, rng.uniform(-0.1, 0.1, 22), 0])
y = r6(np.sin(1.3 * x) + 0.1 * x * np.cos(x) + rng.normal(0, 0.05, 24))
w = r6(1 / rng.uniform(0.04, 0.08, 24))
q = [0.2, 1.0, 3.3, 4.8, 7.7, 8.9]
out = {"versions": {"scipy": scipy.__version__, "numpy": np.__version__}}
out["data"] = dict(x=x.tolist(), y=y.tolist(), w=w.tolist(), q=q)

rows = []
for k in (1, 2, 3, 4, 5):
    t, c, _ = si.splrep(x, y, k=k)
    n = len(t) - k - 1
    row = dict(k=k, t=t.tolist(), c=c[:n].tolist(), der=[], anti=[])
    for d in range(1, k + 1):
        td, cd, kd = si.splder((t, c, k), d)
        row["der"].append(dict(t=td.tolist(), c=cd[: len(td) - kd - 1].tolist(), k=int(kd)))
    for d in (1, 2):
        td, cd, kd = si.splantider((t, c, k), d)
        row["anti"].append(dict(t=td.tolist(), c=cd[: len(td) - kd - 1].tolist(), k=int(kd)))
    row["splint"] = [float(si.splint(a, b, (t, c, k))) for a, b in ((0, 9), (1.2, 4.7), (6, 2), (-3, 20))]
    row["spalde"] = [d.tolist() for d in si.spalde(q, (t, c, k))]
    row["insert"] = []
    for at, m in ((2.345, 1), (5.0, 2)):
        ti, ci, ki = si.insert(at, (t, c, k), m)
        row["insert"].append(dict(x=at, m=m, t=ti.tolist(), c=ci[: len(ti) - ki - 1].tolist()))
    if k == 3:
        row["sproot"] = si.sproot((t, c, k)).tolist()
    rows.append(row)
out["tuples"] = rows

xp = r6(np.linspace(0, 2 * np.pi, 15))
yp = r6(np.sin(xp) + 0.3 * np.cos(2 * xp) + rng.normal(0, 0.05, 15))
yp[-1] = yp[0]
per = []
for k in (3, 5):
    for s in (0, 0.02):
        t, c, _ = si.splrep(xp, yp, k=k, s=s, per=1)
        n = len(t) - k - 1
        e = dict(k=k, s=s, t=t.tolist(), c=c[:n].tolist(), insert=[])
        for at, m in ((0.1, 1), (3.0, 1), (6.2, 1), (2.0, 2)):
            try:
                ti, ci, ki = si.insert(at, (t, c, k), m, per=1)
            except ValueError:  # FITPACK refuses a knot that is close to both ends of a short knot vector
                continue
            e["insert"].append(dict(x=at, m=m, t=ti.tolist(), c=ci[: len(ti) - ki - 1].tolist()))
        per.append(e)
out["periodic"] = dict(x=xp.tolist(), y=yp.tolist(), rows=per)

uni = []
for k in (1, 3, 4, 5):
    for bbox in ([None, None], [-0.5, 9.5]):
        f = si.InterpolatedUnivariateSpline(x, y, k=k, bbox=bbox)
        g = si.LSQUnivariateSpline(x, y, [2, 3.5, 6], k=k, bbox=bbox, w=w)
        for name, h in (("interpolated", f), ("lsq", g)):
            uni.append(dict(kind=name, k=k, bbox=None if bbox[0] is None else bbox, values=h(q).tolist(),
                            knots=h.get_knots().tolist(), c=h.get_coeffs().tolist(),
                            residual=float(h.get_residual()), integral=float(h.integral(1, 7)),
                            derivatives=h.derivatives(3.3).tolist()))
out["univariate"] = uni


def imhof(design, d):
    n = design.shape[0]
    a = np.diag(np.r_[1, 2 * np.ones(n - 2), 1]) - np.diag(np.ones(n - 1), 1) - np.diag(np.ones(n - 1), -1)
    qf, _ = np.linalg.qr(design)
    m = np.eye(n) - qf @ qf.T
    ev = np.linalg.eigvalsh(m @ (a - d * np.eye(n)) @ m)
    ev = ev[np.abs(ev) > 1e-10]
    f = lambda u: np.sin(0.5 * np.sum(np.arctan(ev * u))) / (u * np.prod((1 + (ev * u) ** 2) ** 0.25))
    val = quad(f, 0, 1, limit=500, epsabs=1e-12)[0] + quad(f, 1, np.inf, limit=2000, epsabs=1e-10)[0]
    return 0.5 - val / np.pi  # P(Q < 0)


dw = []
for n, k, inner in ((20, 1, []), (30, 3, [10, 20]), (60, 3, [12, 25, 40, 50]), (60, 2, [])):
    xs = np.arange(n, dtype=float)
    t = np.r_[[0] * (k + 1), inner, [n - 1] * (k + 1)]
    design = si.BSpline.design_matrix(xs, t.astype(float), k).toarray()
    for d in (1.0, 1.4, 1.8, 2.2, 2.6):
        dw.append(dict(n=n, k=k, t=t.tolist(), d=d, p=float(imhof(design, d))))
out["durbinWatson"] = dw
Path(__file__).with_name("spline-calculus-ref.json").write_text(json.dumps(out) + "\n")
print(out["versions"], [round(q["p"], 4) for q in dw])
