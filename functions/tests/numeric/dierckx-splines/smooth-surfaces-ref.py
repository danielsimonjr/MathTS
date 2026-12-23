#!/usr/bin/env python3
"""
Reference values for the scattered bivariate and spherical splines of issue
#1642 (SmoothBivariateSpline, LSQBivariateSpline, SmoothSphereBivariateSpline,
LSQSphereBivariateSpline). Engine: SciPy 1.18.1 (versions in the JSON file).

Run from the repository root:
  python3 functions/tests/numeric/dierckx-splines/smooth-surfaces-ref.py
"""

import json
import warnings
from pathlib import Path

import numpy as np
import scipy
import scipy.interpolate as si

from scipy.interpolate._fitpack2 import _surfit_messages


def with_status(make):
    """The object and the FITPACK status that SciPy reports as a warning (0: no warning)."""
    with warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter("always")
        f = make()
    codes = [k for k, v in _surfit_messages.items() for c in caught if v == str(c.message)]
    return f, codes[0] if codes else 0


rng = np.random.default_rng(16421)
r6 = lambda a: np.round(a, 6)

m = 120
x = r6(rng.uniform(0, 2, m))
y = r6(rng.uniform(-1, 1, m))
z = r6(np.sin(2 * x) * np.cos(1.5 * y) + 0.2 * x * y + rng.normal(0, 0.05, m))
w = r6(1 / rng.uniform(0.04, 0.08, m))
xq = [0.3, 0.9, 1.4, 1.7]
yq = [-0.7, -0.1, 0.25, 0.8]
out = {"versions": {"scipy": scipy.__version__, "numpy": np.__version__}}
out["data"] = dict(x=x.tolist(), y=y.tolist(), z=z.tolist(), w=w.tolist(), xq=xq, yq=yq)

smooth = []
for kx, ky in ((3, 3), (1, 1), (2, 3), (5, 2), (4, 5)):
    for s in (0.15, 0.25, 0.6, 3.0, 1000.0):
        for ww in (None, w):
            ss = s if ww is None else 300 * s
            f, ier = with_status(lambda: si.SmoothBivariateSpline(x, y, z, w=ww, kx=kx, ky=ky, s=ss))
            tx, ty = f.get_knots()
            smooth.append(dict(kx=kx, ky=ky, s=ss, weighted=ww is not None, tx=tx.tolist(), ty=ty.tolist(),
                               fp=float(f.get_residual()), ier=ier,
                               values=f(xq, yq).tolist()))
out["smooth"] = smooth

lsq = []
for kx, ky in ((3, 3), (1, 2), (4, 3)):
    for ww in (None, w):
        bbox = [0, 2, -1, 1]
        f = si.LSQBivariateSpline(x, y, z, [0.6, 1.3], [-0.2, 0.4], w=ww, bbox=bbox, kx=kx, ky=ky)
        lsq.append(dict(kx=kx, ky=ky, weighted=ww is not None, fp=float(f.get_residual()), values=f(xq, yq).tolist(),
                        c=f.get_coeffs().tolist()))
out["lsq"] = lsq
# Rank deficient: a panel without data. FITPACK returns the minimum-norm solution.
keep = ~((x > 1.0) & (y > 0.1))
f = si.LSQBivariateSpline(x[keep], y[keep], z[keep], [0.7, 1.2, 1.6], [-0.3, 0.2, 0.5], bbox=[0, 2, -1, 1])
out["lsqDeficient"] = dict(keep=np.flatnonzero(keep).tolist(), fp=float(f.get_residual()), c=f.get_coeffs().tolist())

ms = 150
theta = r6(np.arccos(rng.uniform(-0.98, 0.98, ms)))
phi = r6(rng.uniform(0, 2 * np.pi, ms))
r = r6(1 + 0.5 * np.cos(theta) + 0.3 * np.sin(theta) * np.cos(phi) + 0.2 * np.sin(theta) ** 2 * np.sin(2 * phi)
       + rng.normal(0, 0.03, ms))
ws = r6(1 / rng.uniform(0.02, 0.05, ms))
tq = [0.0, 0.4, 1.3, 2.2, 3.1]
pq = [0.0, 1.1, 2.9, 4.4, 6.2]
out["sphereData"] = dict(theta=theta.tolist(), phi=phi.tolist(), r=r.tolist(), w=ws.tolist(), tq=tq, pq=pq)
sph = []
for s in (0.11, 0.13, 0.2, 0.5, 2.0, 1000.0):
    for ww in (None, ws):
        ss = s if ww is None else 900 * s
        f = si.SmoothSphereBivariateSpline(theta, phi, r, w=ww, s=ss)
        tt, tp = f.get_knots()
        sph.append(dict(s=ss, weighted=ww is not None, tt=tt.tolist(), tp=tp.tolist(), fp=float(f.get_residual()),
                        values=f(tq, pq).tolist()))
out["smoothSphere"] = sph
lsqs = []
for tt, tp in (([1.0, 2.0], [1.0, 2.2, 3.4, 5.0]), ([np.pi / 2], [np.pi / 2, np.pi, 1.5 * np.pi]),
               ([0.8, 1.4, 2.1], [0.7, 1.9, 3.0, 4.1, 5.5])):
    for ww in (None, ws):
        f = si.LSQSphereBivariateSpline(theta, phi, r, tt, tp, w=ww)
        lsqs.append(dict(tt=list(tt), tp=list(tp), weighted=ww is not None, fp=float(f.get_residual()),
                         values=f(tq, pq).tolist(), c=f.get_coeffs().tolist()))
out["lsqSphere"] = lsqs

Path(__file__).with_name("smooth-surfaces-ref.json").write_text(json.dumps(out) + "\n")
print(out["versions"], [round(q["fp"], 4) for q in smooth], [round(q["fp"], 4) for q in sph])
print([(len(q["tx"]), len(q["ty"])) for q in smooth], [(len(q["tt"]), len(q["tp"])) for q in sph])
