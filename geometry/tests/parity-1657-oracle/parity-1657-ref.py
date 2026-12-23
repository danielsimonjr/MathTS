#!/usr/bin/env python3
"""Reference values for issue #1657 (computational geometry and regions, part 3/4).

Engines: SciPy (rotations, rigid transforms, k-d tree, hulls, least squares), SymPy (exact
polytope integrals, fundamental forms), networkx (surface paths on a subdivided graph) and mpmath (closed forms). Nothing here comes from
MathTS. Usage: python parity-1657-ref.py  (writes parity-1657-ref.json next to it).
"""

import json
import math
import platform
from pathlib import Path

import mpmath as mp
import networkx as nx
import numpy as np
import scipy
import sympy as sp
from scipy.linalg import expm, logm
from scipy.optimize import brentq, least_squares, root
from scipy.spatial import ConvexHull, Delaunay, Rectangle, cKDTree
from scipy.spatial.transform import RigidTransform, Rotation, RotationSpline
from sympy.integrals.intpoly import polytope_integrate

mp.mp.dps = 40
rng = np.random.default_rng(1657)
ref = {}


def num(x):
    if isinstance(x, np.ndarray):
        return x.tolist()
    if isinstance(x, (list, tuple)):
        return [num(v) for v in x]
    if isinstance(x, (bool, np.bool_)):
        return bool(x)
    if isinstance(x, (int, np.integer)):
        return int(x)
    return float(x)


# ---- rotations and rigid transforms (rows 77, 80, 81) ----
q = Rotation.from_quat(rng.normal(size=(4, 4)))
t = rng.normal(size=(4, 3))
tf = RigidTransform.from_components(t, q)
exp = rng.normal(size=6)
dual = rng.normal(size=8)
weights = [1, 2, 0.5, 3]
pts = rng.normal(size=(3, 3))
ref["rigid"] = {
    "quat": num(q.as_quat()),
    "translation": num(t),
    "matrix": num(tf.as_matrix()),
    "exp": num(tf.as_exp_coords()),
    "dual": num(tf.as_dual_quat()),
    "dualFirst": num(tf.as_dual_quat(scalar_first=True)),
    "fromExpInput": num(exp),
    "fromExp": num(RigidTransform.from_exp_coords(exp).as_matrix()),
    "fromDualInput": num(dual),
    "fromDual": num(RigidTransform.from_dual_quat(dual).as_matrix()),
    # exp(n log T): SciPy 1.18.1 `tf ** 1.7` differs from this by 6e-8, the other powers agree.
    "pow": [[n, num(expm(n * logm(tf[1].as_matrix()).real))] for n in (0.5, -2, 3, 0, 1, -1, 1.7)],
    "product": num((tf[0] * tf[1]).as_matrix()),
    "inverse": num(tf[2].inv().as_matrix()),
    "mean": num(tf.mean().as_matrix()),
    "weights": weights,
    "weightedMean": num(tf.mean(weights=weights).as_matrix()),
    "points": num(pts),
    "applied": num(tf[3].apply(pts)),
    "appliedInverse": num(tf[3].apply(pts, inverse=True)),
}
times = [0, 0.7, 1.5, 2.1, 4]
knots = Rotation.from_quat(rng.normal(size=(5, 4)))
spline = RotationSpline(times, knots)
two = RotationSpline([1, 3], knots[:2])
at = [-0.4, 0, 0.3, 0.7, 1.1, 1.9, 2.1, 3.3, 4, 4.5]
ref["rotationSpline"] = {
    "times": times,
    "quat": num(knots.as_quat()),
    "at": at,
    "matrix": num(spline(at).as_matrix()),
    "rate": num(spline(at, 1)),
    "acceleration": num(spline(at, 2)),
    "two": num(two([1.5, 2.9]).as_matrix()),
    "twoRate": num(two([1.5, 2.9], 1)),
}
angles = rng.uniform(-1.4, 1.4, size=(4, 3))
ref["rollPitchYaw"] = {
    # roll about x, then pitch about y, then yaw about z (all fixed axes)
    "angles": num(angles),
    "matrix": num(Rotation.from_euler("xyz", angles).as_matrix()),
    "zyxMatrix": num(Rotation.from_euler("zyx", angles).as_matrix()),
}

# ---- reflection, shear, rescaling (rows 47, 76, 83) ----
n = np.array([1.0, -2.0, 0.5])
p = np.array([0.3, 1.0, -2.0])
unit = n / np.linalg.norm(n)
house = np.eye(3) - 2 * np.outer(unit, unit)
ref["reflection"] = {
    "normal": num(n),
    "point": num(p),
    "points": num(pts),
    "image": num((pts - p) @ house.T + p),
}
theta = 0.6
v = np.array([2.0, 1.0, 1.0])
w = np.array([0.0, 1.0, -1.0])
v = v - (v @ w) / (w @ w) * w
shear = np.eye(3) + np.tan(theta) * np.outer(v / np.linalg.norm(v), w / np.linalg.norm(w))
ref["shear"] = {
    "theta": theta,
    "direction": [2, 1, 1],
    "normal": num(w),
    "point": num(p),
    "points": num(pts),
    "image": num((pts - p) @ shear.T + p),
}
ref["rescale"] = {
    "from": [[1, 3], [-2, 5]],
    "to": [[0, 10], [4, -4]],
    "points": [[2, 0], [1, 5], [4, -3]],
    "image": [
        [float(sp.Rational(5) * (x - 1)), float(4 - sp.Rational(8, 7) * (y + 2))]
        for x, y in [(2, 0), (1, 5), (4, -3)]
    ],
    "unit": [[float(sp.Rational(x - 1, 2)), float(sp.Rational(y + 2, 7))] for x, y in [(2, 0), (1, 5), (4, -3)]],
}

# ---- rectangle (row 46) ----
a, b = Rectangle([3, 4, 1], [0, 1, -1]), Rectangle([6, 9, 5], [5, 2, 0.5])
x = [4.5, 0, 0.25]
less, greater = a.split(1, 2.5)
ref["rectangle"] = {
    "volume": num(a.volume()),
    "point": x,
    "minPoint": [num(a.min_distance_point(x, q)) for q in (1, 2, 3)],
    "maxPoint": [num(a.max_distance_point(x, q)) for q in (1, 2, 3)],
    "minRect": [num(a.min_distance_rectangle(b, q)) for q in (1, 2, 3)],
    "maxRect": [num(a.max_distance_rectangle(b, q)) for q in (1, 2, 3)],
    "split": [num(less.maxes), num(greater.mins)],
}

# ---- normalized distance (row 25) ----
fu, fw = rng.normal(size=9), rng.normal(size=9)
ref["dissimilarity"] = {
    "x": num(fu),
    "y": num(fw),
    "normalizedSquaredEuclidean": num(np.var(fu - fw) / (2 * (np.var(fu) + np.var(fw)))),
}


# ---- nearest points (row 21) ----
data = rng.normal(size=(60, 3))
query = rng.normal(size=(5, 3))
tree = cKDTree(data)
ref["nearest"] = {
    "data": num(data),
    "query": num(query),
    "four": {str(m): num(tree.query(query, 4, p=q)[1]) for m, q in ((1, 1), (2, 2), ("Infinity", np.inf))},
    "radius": 1.1,
    "within": [sorted(num(r)) for r in tree.query_ball_point(query, 1.1)],
}

# ---- meshes (rows 1, 3, 4, 9, 10, 22) ----
cloud = rng.uniform(size=(12, 2))
tri = Delaunay(cloud)
cells = tri.simplices
corners = cloud[cells]
e1, e2 = corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]
area = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2
edges = {tuple(sorted((int(c[i]), int(c[(i + 1) % 3])))) for c in cells for i in range(3)}
squares = sum(((corners[:, i] - corners[:, (i + 1) % 3]) ** 2).sum(axis=1) for i in range(3))
cloud3 = rng.uniform(size=(9, 3))
tet = Delaunay(cloud3)
v3 = np.abs(np.linalg.det(cloud3[tet.simplices][:, 1:] - cloud3[tet.simplices][:, :1])) / 6
ref["mesh2"] = {
    "points": num(cloud),
    "cells": num(cells),
    "edgeCount": len(edges),
    "area": num(area),
    "centroid": num(corners.mean(axis=1)),
    # Mean-ratio quality of a triangle: 4 sqrt(3) A / (sum of squared edges)
    "quality": num(4 * math.sqrt(3) * area / squares),
    "find": {"points": num(corners.mean(axis=1) * 0.9 + corners[:, 0] * 0.1)},
}
ref["mesh3"] = {"points": num(cloud3), "cells": num(tet.simplices), "volume": num(v3)}

# ---- polygon and polyhedron integrals (rows 20, 66, 68) ----
sx, sy, sz = sp.symbols("x y z")
house5 = [(0, 0), (4, 0), (4, 3), (2, 5), (0, 3)]
# SymPy wants clockwise vertices.
poly = sp.Polygon(*[sp.Point(*c) for c in reversed(house5)])


def poly_moment(i, j):
    return abs(polytope_integrate(poly, 1)) / polytope_integrate(poly, 1) * polytope_integrate(poly, sx**i * sy**j)


ref["polygonMoments"] = {
    "vertices": house5,
    "powers": [[i, j] for i in range(4) for j in range(4)],
    "values": [num(poly_moment(i, j)) for i in range(4) for j in range(4)],
}
# Tetrahedron with integer corners: exact iterated integrals over the unit simplex.
tv = [(0, 0, 0), (3, 1, 0), (1, 4, 1), (0, 1, 5)]
m = sp.Matrix([[tv[k + 1][i] - tv[0][i] for k in range(3)] for i in range(3)])
image = m * sp.Matrix([sx, sy, sz])


def tet_moment(i, j, k):
    f = sp.expand(image[0] ** i * image[1] ** j * image[2] ** k)
    return abs(m.det()) * sp.integrate(f, (sz, 0, 1 - sx - sy), (sy, 0, 1 - sx), (sx, 0, 1))


powers = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [2, 0, 0], [0, 2, 0], [0, 0, 2], [1, 1, 0], [1, 0, 1], [0, 1, 1], [2, 1, 3]]
values = {tuple(q): tet_moment(*q) for q in powers}
xx, yy, zz = values[2, 0, 0], values[0, 2, 0], values[0, 0, 2]
xy, xz, yz = values[1, 1, 0], values[1, 0, 1], values[0, 1, 1]
inertia = sp.Matrix([[yy + zz, -xy, -xz], [-xy, xx + zz, -yz], [-xz, -yz, xx + yy]])
vol = values[0, 0, 0]
c = sp.Matrix([values[1, 0, 0], values[0, 1, 0], values[0, 0, 1]]) / vol
central = inertia - vol * (c.dot(c) * sp.eye(3) - c * c.T)
ref["tetrahedron"] = {
    "vertices": tv,
    "powers": powers,
    "values": [num(values[tuple(q)]) for q in powers],
    "inertiaAtOrigin": [[num(inertia[i, j]) for j in range(3)] for i in range(3)],
    "inertia": [[num(central[i, j]) for j in range(3)] for i in range(3)],
}

# ---- hulls (rows 45, 78) ----
hull = ConvexHull(cloud)
hull3 = ConvexHull(data)
on = rng.normal(size=(150, 3))
on /= np.linalg.norm(on, axis=1)[:, None]
sphere_hull = ConvexHull(on)
ref["hull"] = {
    "area2": num(hull.volume),
    "count2": len(hull.vertices),
    "volume3": num(hull3.volume),
    "count3": len(hull3.vertices),
    "spherePoints": num(on),
    "sphereVolume": num(sphere_hull.volume),
}

# ---- curvature by fundamental forms (rows 60, 62, 63, 65) ----
su, sv = sp.symbols("u v")


def curvatures(f, u0, v0):
    f = sp.Matrix(f)
    fu, fv = f.diff(su), f.diff(sv)
    nrm = fu.cross(fv)
    at = {su: u0, sv: v0}
    val = lambda e: sp.N(e.subs(at), 40)
    length = sp.sqrt(val(nrm.dot(nrm)))
    e, ff, g = val(fu.dot(fu)), val(fu.dot(fv)), val(fv.dot(fv))
    # Sign: positive where the surface bends away from the outward normal fu x fv.
    l, mm, k = (-val(f.diff(*d).dot(nrm)) / length for d in ((su, su), (su, sv), (sv, sv)))
    det = e * g - ff**2
    gauss, mean = (l * k - mm**2) / det, (e * k - 2 * ff * mm + g * l) / (2 * det)
    root = sp.sqrt(mean**2 - gauss)
    return {"point": num(list(val(f))), "gauss": num(gauss), "mean": num(mean), "max": num(mean + root), "min": num(mean - root)}


ref["curvature"] = {
    "ellipsoid": curvatures([3 * sp.sin(su) * sp.cos(sv), 2 * sp.sin(su) * sp.sin(sv), sp.cos(su)], 1, 2),
    "torus": [
        curvatures([(3 + sp.cos(sv)) * sp.cos(su), (3 + sp.cos(sv)) * sp.sin(su), sp.sin(sv)], sp.Rational(1, 2), q)
        for q in (sp.Rational(1, 3), 2, 3)
    ],
    # z = x^2 - y^2 / 2 with normal +z side
    "saddle": curvatures([su, sv, su**2 - sv**2 / 2], sp.Rational(1, 5), sp.Rational(-3, 10)),
}

# ---- fits (row 59) ----


def orthogonal_ellipse(p, c, axes):
    """Signed distance to an axis-aligned ellipsoid by a root of the secular equation."""
    z = np.abs(p - c)
    g = lambda s: ((axes * z / (s + axes**2)) ** 2).sum() - 1
    lo, hi = -min(axes) ** 2 + min(axes) * z[np.argmin(axes)] * (1 - 1e-15), np.linalg.norm(axes * z)
    s = brentq(g, lo, hi, xtol=1e-15, rtol=1e-15)
    foot = axes**2 * z / (s + axes**2)
    return math.copysign(np.linalg.norm(z - foot), s)


def fit(residuals, start):
    """least_squares, then a root of the gradient: the cost alone fixes x only to 1e-8."""
    f = lambda s: np.asarray(residuals(s))
    found = least_squares(f, start, jac="3-point", xtol=1e-15, ftol=1e-15, gtol=1e-15)

    def gradient(s):
        h = 1e-5 * np.eye(len(s))
        return np.array([(f(s + e) - f(s - e)) / 2e-5 for e in h]) @ f(s)

    x = root(gradient, found.x, tol=1e-15).x
    assert np.abs(x - found.x).max() < 1e-6
    return x, 0.5 * (f(x) ** 2).sum()


ring = rng.uniform(0, 2 * np.pi, 25)
circle = np.c_[2 + 3 * np.cos(ring), -1 + 3 * np.sin(ring)] + rng.normal(size=(25, 2)) * 0.1
fc = fit(lambda s: np.hypot(*(circle - s[:2]).T) - s[2], [2, -1, 3])
ball = np.array([1, 2, 3]) + 2 * on[:30] + rng.normal(size=(30, 3)) * 0.05
fs = fit(lambda s: np.linalg.norm(ball - s[:3], axis=1) - s[3], [1, 2, 3, 2])
oval = np.array([1, -2]) + np.array([3, 1.5]) * np.c_[np.cos(ring), np.sin(ring)] + rng.normal(size=(25, 2)) * 0.05


def oval_residuals(s):
    co, si = math.cos(s[4]), math.sin(s[4])
    turn = np.array([[co, -si], [si, co]])
    return [orthogonal_ellipse((q - s[:2]) @ turn, np.zeros(2), np.abs(s[2:4])) for q in oval]


fo = fit(oval_residuals, [1, -2, 3, 1.5, 0.05])
turn = Rotation.from_rotvec([0.4, -0.7, 0.2]).as_matrix()
height = rng.uniform(0, 5, 40)
phi = rng.uniform(0, 2 * np.pi, 40)
radius = 1.5 + rng.normal(size=40) * 0.03
tube = np.c_[radius * np.cos(phi), radius * np.sin(phi), height] @ turn.T + [1, 0, 2]


def tube_residuals(s):
    d = turn @ np.array([s[0], s[1], 1.0])
    d /= np.linalg.norm(d)
    base = turn @ np.array([s[2], s[3], 0.0]) + [1, 0, 2]
    return np.linalg.norm(np.cross(tube - base, d), axis=1) - s[4]


ft = fit(tube_residuals, [0, 0, 0, 0, 1.5])
axis = turn @ np.array([ft[0][0], ft[0][1], 1.0])
line = np.c_[np.linspace(0, 5, 12), 2 * np.linspace(0, 5, 12), -np.linspace(0, 5, 12)] + rng.normal(size=(12, 3)) * 0.1
_, sl, vl = np.linalg.svd(line - line.mean(axis=0))
ref["fit"] = {
    "circlePoints": num(circle),
    "circle": num(fc[0]),
    "circleRms": num(math.sqrt(2 * fc[1] / 25)),
    "spherePoints": num(ball),
    "sphere": num(fs[0]),
    "sphereRms": num(math.sqrt(2 * fs[1] / 30)),
    "ellipsePoints": num(oval),
    "ellipseCenter": num(fo[0][:2]),
    "ellipseAxes": num(sorted(np.abs(fo[0][2:4]))),
    "ellipseRms": num(math.sqrt(2 * fo[1] / 25)),
    "cylinderPoints": num(tube),
    "cylinderAxis": num(axis / np.linalg.norm(axis)),
    "cylinderRadius": num(ft[0][4]),
    "cylinderRms": num(math.sqrt(2 * ft[1] / 40)),
    "linePoints": num(line),
    "lineDirection": num(vl[0]),
    "lineRms": num(math.sqrt((sl[1:] ** 2).sum() / 12)),
    "planeNormal": num(vl[2]),
    "planeRms": num(sl[2] / math.sqrt(12)),
}

# ---- shortest paths on a surface (row 85) ----
# Star-shaped surface over the convex hull of 14 directions.
dirs = on[:14]
sh = ConvexHull(dirs)
star = dirs * rng.uniform(0.5, 1, size=(14, 1))
faces = []
for f, eq in zip(sh.simplices, sh.equations):
    a0, b0, c0 = dirs[f]
    faces.append([int(i) for i in (f if np.cross(b0 - a0, c0 - a0) @ eq[:3] > 0 else f[::-1])])
steps = 40
g = nx.Graph()
where = {}


def node(i, j, s):
    if i > j:
        i, j, s = j, i, steps - s
    key = i if s == 0 else j if s == steps else (i, j, s)
    where[key] = star[i] + (star[j] - star[i]) * s / steps
    return key


for f in faces:
    rim = list({node(f[k], f[(k + 1) % 3], s): None for k in range(3) for s in range(steps + 1)})
    for i, r in enumerate(rim):
        for s in rim[:i]:
            g.add_edge(r, s, weight=float(np.linalg.norm(where[r] - where[s])))
dist = nx.single_source_dijkstra_path_length(g, 0)
ref["surfacePath"] = {
    "vertices": num(star),
    "faces": faces,
    # Upper bounds: paths that cross the edges only at the 39 inner grid points.
    "upper": [num(dist[i]) for i in range(14)],
}

# ---- closed forms with mpmath (rows 52, 57, 84, 85) ----

d = mp.mpf(1)
lens = 2 * mp.acos(d / 2) - d / 2 * mp.sqrt(4 - d**2)
ref["closed"] = {
    "twoDisks": num(mp.pi * 2 - 2 * lens),
    "twoBalls": num(2 * mp.mpf(4) / 3 * mp.pi - 2 * mp.pi * 5 / 12),
    # Steiner formula of the 4-3-5 triangle, r = 0.7
    "triangleDilation": num(6 + 12 * mp.mpf("0.7") + mp.pi * mp.mpf("0.49")),
    # Similar triangle with inradius 1 - 0.4
    "triangleErosion": num(6 * mp.mpf("0.6") ** 2),
    # Box 2 x 3 x 4, r = 0.5
    "boxDilation": num(24 + 52 * mp.mpf("0.5") + mp.pi * 9 * mp.mpf("0.25") + mp.mpf(4) / 3 * mp.pi / 8),
    # L-shape: every convex corner adds a quarter disk, the reflex one removes r^2
    "lDilation": num(3 + 8 * mp.mpf("0.25") + 5 * mp.pi / 4 / 16 - mp.mpf(1) / 16),
    # erosion of the L-shape: rounded reflex corner
    "lErosion": num(3 - 8 * mp.mpf("0.25") + 5 * mp.mpf(1) / 16 - mp.pi / 4 / 16),
    "annulusPath": num(2 * mp.sqrt(3) + mp.pi / 3),
}

out = {
    "_meta": {
        "issue": 1657,
        "python": platform.python_version(),
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "sympy": sp.__version__,
        "mpmath": mp.__version__,
        "networkx": nx.__version__,
    },
    **ref,
}
path = Path(__file__).with_name("parity-1657-ref.json")
path.write_text(json.dumps(out, indent=1) + "\n")
print(path, path.stat().st_size)
