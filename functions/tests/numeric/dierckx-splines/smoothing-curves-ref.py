#!/usr/bin/env python3
"""
Reference values for the FITPACK-family smoothing curves of issue #1642
(generate_knots, make_splrep, make_splprep, splprep, make_lsq_spline,
make_smoothing_spline). Engine: SciPy 1.18.1 (the versions are recorded in the
JSON file).

Run from the repository root:
  python3 functions/tests/numeric/dierckx-splines/smoothing-curves-ref.py
"""

import json
from pathlib import Path

import numpy as np
import scipy
import scipy.interpolate as si
import scipy.interpolate._bsplines as bsplines_module

rng = np.random.default_rng(1642)
r6 = lambda a: np.round(a, 6)

x = np.linspace(0, 8, 41)
x[1:-1] += r6(rng.uniform(-0.06, 0.06, 39))
x = r6(x)
y = r6(np.sin(x) + 0.3 * np.cos(2.5 * x) + rng.normal(0, 0.08, 41))
w = r6(1 / rng.uniform(0.05, 0.12, 41))

xp = r6(np.linspace(0, 2 * np.pi, 31))
yp = r6(np.sin(xp) + 0.4 * np.cos(3 * xp) + rng.normal(0, 0.05, 31))
yp[-1] = yp[0]
q = r6(np.linspace(0.05, 6.2, 9))

out = {"versions": {"scipy": scipy.__version__, "numpy": np.__version__}}
out["data"] = dict(x=x.tolist(), y=y.tolist(), w=w.tolist(), xp=xp.tolist(), yp=yp.tolist(), q=q.tolist())

knots = []
for name, xs, ys, per in (("open", x, y, None), ("periodic", xp, yp, "periodic")):
    for k in (1, 2, 3, 4, 5):
        if per and k in (2, 4):
            continue
        for s in (0, 0.02, 0.2, 1.0, 5.0, 100.0):
            seq = [t.tolist() for t in si.generate_knots(xs, ys, k=k, s=s, bc_type=per)]
            knots.append(dict(data=name, k=k, s=s, knots=seq))
out["generateKnots"] = knots

splrep = []
for name, xs, ys, per in (("open", x, y, None), ("periodic", xp, yp, "periodic")):
    for k in (1, 2, 3, 5):
        if per and k == 2:
            continue
        for s in (0.05, 0.2, 1.0, 100.0):
            for ww in (None, w) if name == "open" else (None,):
                ss = s if ww is None else s * 100
                spl = si.make_splrep(xs, ys, w=ww, k=k, s=ss, bc_type=per)
                splrep.append(dict(data=name, k=k, s=ss, weighted=ww is not None, t=spl.t.tolist(),
                                   values=spl(q).tolist(), d1=spl(q, 1).tolist()))
out["makeSplrep"] = splrep

curves = []
u0 = np.linspace(0, 1.5, 30)
cx = r6(np.cos(2 * np.pi * u0) * (1 + u0) + rng.normal(0, 0.03, 30))
cy = r6(np.sin(2 * np.pi * u0) + rng.normal(0, 0.03, 30))
cz = r6(u0 + rng.normal(0, 0.03, 30))
out["data"]["curve"] = [cx.tolist(), cy.tolist(), cz.tolist()]
uq = [0.0, 0.13, 0.4, 0.77, 1.0]
for k in (1, 3, 5):
    for s in (0, 0.03, 0.2, 5):
        spl, u = si.make_splprep([cx, cy, cz], k=k, s=s)
        curves.append(dict(k=k, s=s, t=spl.t.tolist(), u=u.tolist(), values=spl(uq).T.tolist()))
out["makeSplprep"] = curves

old = []
ang = np.linspace(0, 2 * np.pi, 25)
loop = np.stack([r6(np.cos(ang) + rng.normal(0, 0.03, 25)), r6(np.sin(ang) * 0.7 + rng.normal(0, 0.03, 25))])
loop[:, -1] = loop[:, 0]
out["data"]["loop"] = loop.tolist()
for k in (1, 3, 5):
    for s in (0, 0.03, 0.3, 50):
        for per in (0, 1):
            pts = loop if per else np.stack([cx, cy, cz])
            (tck, u), fp, ier, _ = si.splprep(list(pts), k=k, s=s, per=per, full_output=1, quiet=2)
            old.append(dict(k=k, s=s, per=per, t=tck[0].tolist(), fp=float(fp), ier=int(ier), u=u.tolist(),
                            values=np.array(si.splev(uq, tck)).T.tolist()))
out["splprep"] = old
t_in = np.array([0, 0, 0, 0, 0.2, 0.45, 0.7, 1, 1, 1, 1.0])
(tck, u), fp, ier, _ = si.splprep([cx, cy], t=t_in, task=-1, full_output=1)
out["splprepTask"] = dict(t=t_in.tolist(), fp=float(fp), ier=int(ier), c=[np.asarray(c)[:7].tolist() for c in tck[1]])

lsq = []
for k in (1, 2, 3, 5):
    t = np.r_[[x[0]] * (k + 1), [1.5, 3, 3.9, 6.1], [x[-1]] * (k + 1)]
    for ww in (None, w):
        spl = si.make_lsq_spline(x, y, t, k=k, w=ww)
        lsq.append(dict(k=k, weighted=ww is not None, t=t.tolist(), c=spl.c.tolist()))
out["makeLsqSpline"] = lsq

# SciPy stops its scalar search for lam at xatol 1e-5; the reference uses a tight tolerance.
from scipy.optimize import minimize_scalar


def tight(f, bounds=None, method=None, args=()):
    return minimize_scalar(f, bounds=bounds, method=method, args=args, options={"xatol": 1e-11, "maxiter": 1000})


bsplines_module.minimize_scalar = tight
smooth = []
for lam in (None, 0, 1e-3, 0.05, 2.0, 1e4):
    for ww in (None, w):
        spl = si.make_smoothing_spline(x, y, w=ww, lam=lam)
        smooth.append(dict(lam=lam, weighted=ww is not None, t=spl.t.tolist(), values=spl(q).tolist(),
                           d2=spl(q, 2).tolist()))
out["makeSmoothingSpline"] = smooth

path = Path(__file__).with_name("smoothing-curves-ref.json")
path.write_text(json.dumps(out) + "\n")
print(out["versions"])
