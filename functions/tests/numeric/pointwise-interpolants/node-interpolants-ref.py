#!/usr/bin/env python3
"""
Reference values for KroghInterpolator, krogh_interpolate,
FloaterHormannInterpolator, NearestNDInterpolator, NdBSpline, NdPPoly (SciPy
1.18.1), and for rationalint and Thiele (issue #1642).

Mathcad is not available. The rational interpolants are computed from their
definition instead: the diagonal rational function p/q with deg p = n // 2 and
deg q = n - n // 2 (Bulirsch-Stoer), and deg p = n - n // 2, deg q = n // 2 with
n = number of points - 1 for the Thiele fraction, as linear systems in mpmath
with 60 digits.

Run from the repository root:
  python3 functions/tests/numeric/pointwise-interpolants/node-interpolants-ref.py
"""

import json
from pathlib import Path

import mpmath as mp
import numpy as np
import scipy
import scipy.interpolate as si

mp.mp.dps = 60
rng = np.random.default_rng(16424)
r6 = lambda a: np.round(a, 6)
out = {"versions": {"scipy": scipy.__version__, "numpy": np.__version__, "mpmath": mp.__version__}}

xi = [0, 0, 0.5, 1, 1, 1, 2]
yi = [1, 2, 1.5, 0.3, -1, 4, 0.7]
q = [-0.3, 0.0, 0.4, 1.0, 1.7]
k = si.KroghInterpolator(xi, yi)
yv = r6(rng.normal(size=(7, 2)))
kv = si.KroghInterpolator(xi, yv)
out["krogh"] = dict(xi=xi, yi=yi, q=q, values=k(q).tolist(), d2=k.derivative(q, 2).tolist(),
                    all=k.derivatives(q).tolist(), yv=yv.tolist(), vector=kv(q).tolist(),
                    vectorAll=kv.derivatives(q, 3).tolist(),
                    list=np.array(si.krogh_interpolate(xi, yi, q, der=[1, 3])).tolist())

fh = []
x = r6(np.sort(rng.uniform(-5, 5, 14)))
f = r6(1 / (1 + x**2) - 0.3 * np.sin(x))
xq = r6(np.linspace(-4.9, 4.9, 11))
for d in (0, 1, 3, 5, 13):
    r = si.FloaterHormannInterpolator(x, f, d=d)
    # Discard the spurious large eigenvalues of the generalized problem.
    keep = lambda z: sorted([[float(v.real), float(v.imag)] for v in z if abs(v) < 1e3])
    p = r.poles()
    res = r.residues()
    order = [i for i in np.lexsort((p.imag, p.real)) if abs(p[i]) < 1e3]
    fh.append(dict(d=d, values=r(xq).tolist(), weights=r.weights.tolist(), poles=[[p[i].real, p[i].imag] for i in order],
                   residues=[[res[i].real, res[i].imag] for i in order], roots=keep(r.roots())))
out["floaterHormann"] = dict(x=x.tolist(), y=f.tolist(), q=xq.tolist(), rows=fh)

pts = r6(rng.uniform(0, 1, (40, 3)) * [1, 100, 0.01])
val = r6(rng.normal(size=40))
xn = r6(rng.uniform(0, 1, (15, 3)) * [1, 100, 0.01])
near = si.NearestNDInterpolator(pts, val)
near2 = si.NearestNDInterpolator(pts, val, rescale=True)
nan = lambda a: [None if np.isnan(v) else float(v) for v in a]
out["nearest"] = dict(x=pts.tolist(), y=val.tolist(), xi=xn.tolist(), plain=near(xn).tolist(), rescaled=near2(xn).tolist(),
                      p1=near2(xn, p=1).tolist(), bounded=nan(near2(xn, distance_upper_bound=0.2)))

rat = []
for n in (2, 3, 4, 5, 6, 7):
    xs = [mp.mpf(i) / 2 + mp.mpf(i * i) / 40 for i in range(n)]
    ys = [mp.mpf(float(mp.exp(v) / (1 + v))) for v in xs]
    xs = [mp.mpf(float(v)) for v in xs]
    at = mp.mpf("0.8125")
    row = dict(x=[float(v) for v in xs], y=[float(v) for v in ys], at=float(at))
    for name, dp in (("bulirschStoer", (n - 1) // 2), ("thiele", n - 1 - (n - 1) // 2)):
        dq = n - 1 - dp
        # p(x) - y q(x) = 0 with q(0) = 1
        a = mp.matrix(n, n)
        b = mp.matrix(n, 1)
        for i in range(n):
            for j in range(dp + 1):
                a[i, j] = xs[i] ** j
            for j in range(1, dq + 1):
                a[i, dp + j] = -ys[i] * xs[i] ** j
            b[i] = ys[i]
        s = mp.lu_solve(a, b)
        num = sum(s[j] * at**j for j in range(dp + 1))
        den = 1 + sum(s[dp + j] * at**j for j in range(1, dq + 1))
        row[name] = float(num / den)
    rat.append(row)
out["rational"] = rat

ks = (3, 1, 2)
t = [np.r_[[0] * 4, 0.3, 0.6, [1] * 4], np.r_[0, 0, 0.5, 1, 1], np.r_[0, 0, 0, 0.4, 1, 1, 1]]
shape = tuple(len(a) - b - 1 for a, b in zip(t, ks))
c = r6(rng.normal(size=shape))
c2 = r6(rng.normal(size=shape + (2,)))
nb = si.NdBSpline(tuple(t), c, ks)
nb2 = si.NdBSpline(tuple(t), c2, ks)
xb = r6(rng.uniform(0, 1, (8, 3)))
xb[-1] = [1.2, 0.5, -0.1]
der = nb.derivative((1, 1, 0))
out["ndBSpline"] = dict(
    t=[a.tolist() for a in t], k=list(ks), c=c.tolist(), c2=c2.tolist(), xi=xb.tolist(), values=nb(xb).tolist(),
    nu=nb(xb, nu=(2, 0, 1)).tolist(), vector=nb2(xb).tolist(), inside=nan(nb(xb, extrapolate=False)),
    derivative=der(xb).tolist(), derivativeT=[a.tolist() for a in der.t], derivativeC=np.asarray(der.c).tolist(),
    design=si.NdBSpline.design_matrix(xb[:7], tuple(t), ks).toarray().tolist())

cp = r6(rng.normal(size=(4, 3, 3, 2)))
cp2 = r6(rng.normal(size=(4, 3, 3, 2, 2)))
bx = ([0, 0.7, 1.5, 2.0], [-1, 0.2, 1])
pp = si.NdPPoly(cp, bx)
pp2 = si.NdPPoly(cp2, bx)
xp = r6(rng.uniform([0, -1], [2, 1], (8, 2)))
xp[-1] = [2.4, -1.2]
i0 = pp.integrate_1d(0.2, 1.9, 0)
i1 = pp.integrate_1d(-0.5, 0.9, 1)
out["ndPPoly"] = dict(
    c=cp.tolist(), c2=cp2.tolist(), x=[list(b) for b in bx], xi=xp.tolist(), values=pp(xp).tolist(),
    vector=pp2(xp).tolist(), nu=pp(xp, nu=(1, 2)).tolist(), inside=nan(pp(xp, extrapolate=False)),
    derivative=pp.derivative((2, 1))(xp).tolist(), derivativeC=pp.derivative((2, 1)).c.tolist(),
    zero=pp.derivative((4, 0)).c.tolist(), anti=pp.antiderivative((1, 2))(xp).tolist(),
    antiC=pp.antiderivative((1, 2)).c.tolist(), integral0=i0([[0.1], [-0.9]]).tolist(),
    integral1=i1([[0.1], [1.6]]).tolist(), box=float(pp.integrate([(0.2, 1.9), (-0.5, 0.9)])),
    vectorBox=pp2.integrate([(0.2, 1.9), (-0.5, 0.9)]).tolist())
Path(__file__).with_name("node-interpolants-ref.json").write_text(json.dumps(out) + "\n")
print(out["versions"])
