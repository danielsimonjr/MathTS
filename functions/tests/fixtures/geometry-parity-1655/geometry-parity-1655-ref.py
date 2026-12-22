"""Generate SciPy 1.18.1 / NumPy 2.5.5 / SymPy 1.14 / mpmath 1.3 reference fixtures
for issue #1655 computational geometry differential oracle tests.

Run: python3 functions/tests/fixtures/geometry-parity-1655/geometry-parity-1655-ref.py
Writes geometry-parity-1655-ref.json next to this script.
"""

import json
import math
import os

import mpmath
import numpy as np
import scipy
import sympy
from scipy.spatial import ConvexHull, Delaunay, KDTree, Voronoi, distance
from scipy.spatial.transform import Rotation

out = {
    "versions": {
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "sympy": sympy.__version__,
        "mpmath": mpmath.__version__,
    }
}

# ---------------------------------------------------------------------------
# 1. ConvexHull / convhulln (2D, 3D, 4D)
# ---------------------------------------------------------------------------
rng = np.random.default_rng(1655)
pts_2d = rng.uniform(-2, 2, size=(20, 2)).round(6)
pts_3d = rng.uniform(-2, 2, size=(24, 3)).round(6)
pts_4d_simplex = np.array(
    [
        [0, 0, 0, 0],
        [1, 0, 0, 0],
        [0, 2, 0, 0],
        [0, 0, 3, 0],
        [0, 0, 0, 4],
    ],
    dtype=float,
)
pts_4d_cross = np.array(
    [
        [1, 0, 0, 0],
        [-1, 0, 0, 0],
        [0, 1, 0, 0],
        [0, -1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, -1, 0],
        [0, 0, 0, 1],
        [0, 0, 0, -1],
        [0.1, -0.1, 0.05, 0.05],
    ],
    dtype=float,
)
pts_4d_rand = rng.uniform(-1, 1, size=(16, 4)).round(5)

hulls = {}
for label, pts in [
    ("rand2d", pts_2d),
    ("rand3d", pts_3d),
    ("simplex4d", pts_4d_simplex),
    ("cross4d", pts_4d_cross),
    ("rand4d", pts_4d_rand),
]:
    h = ConvexHull(pts)
    hulls[label] = {
        "points": pts.tolist(),
        "vertices": sorted(int(v) for v in h.vertices.tolist()),
        "area": float(h.area),
        "volume": float(h.volume),
        "nSimplices": int(len(h.simplices)),
        "equations": h.equations.tolist(),
    }
out["convexHull"] = hulls

# ---------------------------------------------------------------------------
# 2. Delaunay / delaunayn (2D, 3D, 4D)
# ---------------------------------------------------------------------------
del_pts_2d = rng.uniform(0, 1, size=(15, 2)).round(6)
del_q_2d = np.array([[0.5, 0.5], [0.25, 0.75], [2.0, 2.0], [-0.5, 0.5]], dtype=float)
d2 = Delaunay(del_pts_2d)

del_pts_3d = rng.uniform(0, 1, size=(12, 3)).round(5)
del_q_3d = np.array([[0.5, 0.5, 0.5], [0.4, 0.4, 0.4], [2.0, 2.0, 2.0]], dtype=float)
d3 = Delaunay(del_pts_3d)

del_pts_4d = np.vstack([pts_4d_simplex, [[0.15, 0.2, 0.25, 0.3]]])
del_q_4d = np.array([[0.1, 0.2, 0.3, 0.4], [5.0, 5.0, 5.0, 5.0]], dtype=float)
d4 = Delaunay(del_pts_4d)

out["delaunay"] = {
    "d2": {
        "points": del_pts_2d.tolist(),
        "queries": del_q_2d.tolist(),
        "inHull": [bool(x >= 0) for x in d2.find_simplex(del_q_2d).tolist()],
        "hullVolume": float(ConvexHull(del_pts_2d).volume),
        "nSimplices": int(len(d2.simplices)),
    },
    "d3": {
        "points": del_pts_3d.tolist(),
        "queries": del_q_3d.tolist(),
        "inHull": [bool(x >= 0) for x in d3.find_simplex(del_q_3d).tolist()],
        "hullVolume": float(ConvexHull(del_pts_3d).volume),
    },
    "d4": {
        "points": del_pts_4d.tolist(),
        "queries": del_q_4d.tolist(),
        "inHull": [bool(x >= 0) for x in d4.find_simplex(del_q_4d).tolist()],
        "hullVolume": float(ConvexHull(del_pts_4d).volume),
    },
}

# ---------------------------------------------------------------------------
# 3. Voronoi / voronoin (2D, 3D)
# ---------------------------------------------------------------------------
vor2 = Voronoi(del_pts_2d)
vor3 = Voronoi(del_pts_3d)
out["voronoi"] = {
    "d2": {
        "points": del_pts_2d.tolist(),
        "nVertices": int(len(vor2.vertices)),
        "nRidges": int(len(vor2.ridge_points)),
    },
    "d3": {
        "points": del_pts_3d.tolist(),
        "nVertices": int(len(vor3.vertices)),
    },
}

# ---------------------------------------------------------------------------
# 4. KDTree / cKDTree (2D & 3D, multiple Minkowski p norms)
# ---------------------------------------------------------------------------
kd_a = rng.uniform(-5, 5, size=(18, 3)).round(5)
kd_b = rng.uniform(-5, 5, size=(10, 3)).round(5)
kd_q = np.array([[0.1, -0.2, 0.3], [4.5, 4.5, 4.5], [-3.0, 1.0, 0.0]], dtype=float)
tA = KDTree(kd_a)
tB = KDTree(kd_b)

kd_cases = {}
for p_label, p_val in [("p1", 1.0), ("p2", 2.0), ("p3", 3.0), ("pinf", np.inf)]:
    d1, i1 = tA.query(kd_q[0], k=1, p=p_val)
    d3, i3 = tA.query(kd_q, k=3, p=p_val)
    db, ib = tA.query(kd_q[0], k=4, p=p_val, distance_upper_bound=4.0)
    ball = sorted(tA.query_ball_point(kd_q[0], r=4.5, p=p_val))
    pairs = sorted([list(pair) for pair in tA.query_pairs(r=3.5, p=p_val)])
    cnt_cum = tA.count_neighbors(tB, r=[2.0, 4.0, 6.0], p=p_val, cumulative=True).tolist()
    cnt_diff = tA.count_neighbors(tB, r=[2.0, 4.0, 6.0], p=p_val, cumulative=False).tolist()
    sdm = tA.sparse_distance_matrix(tB, max_distance=4.0, p=p_val)
    sdm_entries = sorted([[int(r), int(c), float(v)] for (r, c), v in sdm.items()])
    kd_cases[p_label] = {
        "p": p_val if math.isfinite(p_val) else "Infinity",
        "singleK1": {"distance": float(d1), "index": int(i1)},
        "batchK3": {"distances": d3.tolist(), "indices": i3.tolist()},
        "boundedK4": {
            "distances": [v if math.isfinite(v) else "Infinity" for v in db.tolist()],
            "indices": [int(v) for v in ib.tolist()],
        },
        "ballPoint": [int(v) for v in ball],
        "pairs": pairs,
        "countCumulative": [int(v) for v in cnt_cum],
        "countDiff": [int(v) for v in cnt_diff],
        "sparseMatrix": sdm_entries,
    }
out["kdtree"] = {
    "pointsA": kd_a.tolist(),
    "pointsB": kd_b.tolist(),
    "queries": kd_q.tolist(),
    "cases": kd_cases,
}

# ---------------------------------------------------------------------------
# 5. Distance metrics (BrayCurtis, Canberra, Correlation, Cosine)
# ---------------------------------------------------------------------------
dist_pairs = [
    ([1.0, 2.0, 3.0], [2.0, 4.0, 6.0]),
    ([1.0, 0.0, -2.0, 3.5], [0.5, 0.0, 1.5, -1.0]),
    ([0.0, 1.0, 2.0], [0.0, 2.0, 1.0]),
    ([1.0, 2.0, 3.0, 4.0], [1.0, 2.0, 3.0, 5.0]),
    ([1.0, 0.0, 0.0], [0.0, 1.0, 0.0]),
    ([2.0, 3.0, 5.0], [-2.0, -3.0, -5.0]),
]
def safe_num(v):
    fv = float(v)
    if math.isnan(fv):
        return None
    if math.isinf(fv):
        return "Infinity" if fv > 0 else "-Infinity"
    return fv


out["distances"] = [
    {
        "u": u,
        "v": v,
        "braycurtis": safe_num(distance.braycurtis(u, v)),
        "canberra": safe_num(distance.canberra(u, v)),
        "correlation": safe_num(distance.correlation(u, v)),
        "cosine": safe_num(distance.cosine(u, v)),
    }
    for u, v in dist_pairs
]

# ---------------------------------------------------------------------------
# 6. Rotation (all 24 Euler sequences, rotvec, MRP, align_vectors, mean)
# ---------------------------------------------------------------------------
all_seqs = [
    "xyz", "xzy", "yxz", "yzx", "zxy", "zyx",
    "xyx", "xzx", "yxy", "yzy", "zxz", "zyz",
    "XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX",
    "XYX", "XZX", "YXY", "YZY", "ZXZ", "ZYZ",
]
angles_sample = [0.35, -0.42, 0.78]
euler_cases = []
for seq in all_seqs:
    r = Rotation.from_euler(seq, angles_sample)
    euler_cases.append(
        {
            "seq": seq,
            "angles": angles_sample,
            "quat_xyzw": r.as_quat().tolist(),
            "quat_wxyz": r.as_quat(scalar_first=True).tolist(),
            "matrix": r.as_matrix().tolist(),
            "rotvec": r.as_rotvec().tolist(),
            "mrp": r.as_mrp().tolist(),
            "as_euler": r.as_euler(seq).tolist(),
            "magnitude": float(r.magnitude()),
            "apply_vec": r.apply([1.0, -2.0, 0.5]).tolist(),
        }
    )

align_a = np.array([[0.2, 1.1, -0.5], [-0.9, 0.3, 0.7], [0.4, -0.6, 1.2], [1.0, 0.8, -0.2]])
true_r = Rotation.from_euler("ZYX", [0.6, -0.3, 1.1])
align_b = true_r.inv().apply(align_a) + np.array([[0.02, -0.01, 0.03], [-0.01, 0.02, 0.0], [0.0, 0.01, -0.02], [0.01, -0.02, 0.01]])
align_w = np.array([1.0, 2.0, 0.5, 1.5])
rot_u, rmsd_u = Rotation.align_vectors(align_a, align_b)
rot_w, rmsd_w = Rotation.align_vectors(align_a, align_b, weights=align_w)

mean_rots = Rotation.from_euler("xyz", [[0.1, 0.2, 0.3], [0.2, 0.3, 0.4], [0.4, 0.1, 0.2]])
mean_w = np.array([1.0, 2.0, 3.0])

out["rotation"] = {
    "eulerCases": euler_cases,
    "align": {
        "a": align_a.tolist(),
        "b": align_b.tolist(),
        "weights": align_w.tolist(),
        "unweighted": {"matrix": rot_u.as_matrix().tolist(), "rmsd": float(rmsd_u)},
        "weighted": {"matrix": rot_w.as_matrix().tolist(), "rmsd": float(rmsd_w)},
    },
    "mean": {
        "eulers_xyz": [[0.1, 0.2, 0.3], [0.2, 0.3, 0.4], [0.4, 0.1, 0.2]],
        "weights": mean_w.tolist(),
        "unweightedMatrix": mean_rots.mean().as_matrix().tolist(),
        "weightedMatrix": mean_rots.mean(weights=mean_w).as_matrix().tolist(),
    },
}

# ---------------------------------------------------------------------------
# 7. SymPy / mpmath exact formulas for Platonic solids, Balls, SASTriangle,
#    RegularPolygon, Simplex, and Turning Distance
# ---------------------------------------------------------------------------
sqrt5 = sympy.sqrt(5)
out["sympyExact"] = {
    "dodecahedron": {
        "volume": float((15 + 7 * sqrt5) / 4),
        "surfaceArea": float(3 * sympy.sqrt(25 + 10 * sqrt5)),
    },
    "icosahedron": {
        "volume": float(5 * (3 + sqrt5) / 12),
        "surfaceArea": float(5 * sympy.sqrt(3)),
    },
    "ballUnitVolume": {
        str(d): float(mpmath.pi ** (mpmath.mpf(d) / 2) / mpmath.gamma(mpmath.mpf(d) / 2 + 1))
        for d in [2, 3, 4, 5]
    },
    "sasTriangle": {
        "a": 3.0,
        "gamma": math.pi / 3,
        "b": 4.0,
        "area": float(sympy.Rational(1, 2) * 3 * 4 * sympy.sin(sympy.pi / 3)),
        "perimeter": float(3 + 4 + sympy.sqrt(9 + 16 - 24 * sympy.cos(sympy.pi / 3))),
    },
    "regularPolygon": {
        "n": 6,
        "radius": 2.0,
        "area": float(sympy.Integer(6) / 2 * 4 * sympy.sin(2 * sympy.pi / 6)),
        "perimeter": float(2 * 6 * 2 * sympy.sin(sympy.pi / 6)),
    },
}

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "geometry-parity-1655-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, separators=(",", ":"), allow_nan=False)
    fh.write("\n")
print("Wrote", path)
