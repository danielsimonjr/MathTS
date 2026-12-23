#!/usr/bin/env python3
"""
Reference values for RectSphereBivariateSpline (issue #1642).

Engine: SciPy 1.14.1, whose FITPACK is the Fortran original. SciPy 1.18.1 uses
a C translation that returns NaN for every call with pole_continuity=True and a
free pole derivative. Where 1.18.1 returns numbers for s=0, they agree with
1.14.1.

Run from the repository root, with SciPy 1.14.1 installed:
  python3 functions/tests/numeric/dierckx-splines/rect-sphere-ref.py
"""

import json
from pathlib import Path

import numpy as np
import scipy
from scipy.interpolate import RectSphereBivariateSpline

rng = np.random.default_rng(16422)
u = np.round(np.linspace(0, np.pi, 14)[1:-1], 6)
v = np.round(np.linspace(-0.5, 2 * np.pi - 0.5, 17)[:-1], 6)
r = (np.cos(u)[:, None] + 0.3 * np.sin(u)[:, None] * np.cos(v)[None, :]
     + 0.1 * np.sin(2 * v)[None] * np.sin(u)[:, None] ** 2 + rng.normal(0, 0.02, (12, 16)))
r = np.round(r, 6)
uq = [0.0, 0.1, 0.9, 1.6, 2.9, 3.14]
vq = [-0.4, 1.0, 3.0, 5.5]

out = {"versions": {"scipy": scipy.__version__, "numpy": np.__version__}}
out["data"] = dict(u=u.tolist(), v=v.tolist(), r=r.tolist(), uq=uq, vq=vq)
options = [
    dict(),
    dict(pole_continuity=True),
    dict(pole_continuity=(True, False)),
    dict(pole_values=(1.02, -1.01)),
    dict(pole_values=(1.02, -1.01), pole_exact=True),
    dict(pole_values=(1.02, None), pole_exact=(True, False), pole_continuity=True),
    dict(pole_values=(1.02, -1.01), pole_continuity=True, pole_exact=True, pole_flat=True),
    dict(pole_continuity=True, pole_flat=(False, True)),
]
rows = []
for o in options:
    for s in (0, 0.002, 0.03, 0.06, 0.1, 1, 5, 300):
        f = RectSphereBivariateSpline(u, v, r, s=s, **o)
        tu, tv = f.get_knots()
        js = {k: list(q) if isinstance(q, tuple) else q for k, q in o.items()}
        rows.append(dict(options=js, s=s, tu=tu.tolist(), tv=tv.tolist(), fp=float(f.get_residual()),
                         values=f(uq, vq).tolist()))
out["rows"] = rows
Path(__file__).with_name("rect-sphere-ref.json").write_text(json.dumps(out) + "\n")
print(out["versions"], sum(np.isnan(np.array(q["values"])).any() for q in rows), len(rows))
