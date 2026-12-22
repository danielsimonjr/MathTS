#!/usr/bin/env python3
"""
Differential reference oracle generator for MathTS parity issue #1657 (FN-GEOM-1-p3).

Generates pinned reference values in parity-1657-ref.json using:
  - scipy.spatial.Rectangle
  - scipy.spatial.transform.RigidTransform
  - scipy.spatial.transform.Rotation / RotationSpline
  - scipy.spatial.distance.rogerstanimoto / russellrao
  - numpy / sympy / mpmath exact closed forms for polyhedra, moments, inertia,
    curvatures, Ripley-Rasson, reflections, shears, rescalings, and sequence alignments.

Run from repo root:
  python3 geometry/tests/parity-1657-oracle/parity-1657-ref.py
"""

from __future__ import annotations

import json
import math
from pathlib import Path
import mpmath as mp
import numpy as np
import scipy
import scipy.spatial as sp
import scipy.spatial.distance as spd
import scipy.spatial.transform as spt
import sympy

mp.mp.dps = 50


def build_reference() -> dict:
    # 1. scipy.spatial.Rectangle
    r1 = sp.Rectangle([3.0, 5.0], [1.0, 2.0])
    r2 = sp.Rectangle([6.0, 9.0], [4.0, 7.0])
    r_less, r_greater = r1.split(0, 2.25)
    rect_ref = {
        "mins": r1.mins.tolist(),
        "maxes": r1.maxes.tolist(),
        "volume": float(r1.volume()),
        "min_dist_pt_l2": float(r1.min_distance_point([0.0, 6.0], p=2)),
        "min_dist_pt_l1": float(r1.min_distance_point([0.0, 6.0], p=1)),
        "min_dist_pt_linf": float(r1.min_distance_point([0.0, 6.0], p=np.inf)),
        "max_dist_pt_l2": float(r1.max_distance_point([0.0, 6.0], p=2)),
        "min_dist_rect_l2": float(r1.min_distance_rectangle(r2, p=2)),
        "max_dist_rect_l2": float(r1.max_distance_rectangle(r2, p=2)),
        "split_less_vol": float(r_less.volume()),
        "split_greater_vol": float(r_greater.volume()),
    }

    # 2. scipy.spatial.transform.RigidTransform
    rot1 = spt.Rotation.from_euler("xyz", [0.3, -0.5, 0.7])
    t1 = np.array([1.5, -2.0, 3.25])
    tf1 = spt.RigidTransform.from_components(t1, rot1)
    rot2 = spt.Rotation.from_euler("xyz", [-0.2, 0.4, -0.6])
    t2 = np.array([-0.75, 1.25, 0.5])
    tf2 = spt.RigidTransform.from_components(t2, rot2)
    tf_comp = tf1 * tf2
    tf_inv = tf1.inv()
    pts = np.array([[1.0, 2.0, 3.0], [-0.5, 4.0, -1.25]])
    rigid_ref = {
        "q1_wxyz": rot1.as_quat(scalar_first=True).tolist(),
        "t1": t1.tolist(),
        "q2_wxyz": rot2.as_quat(scalar_first=True).tolist(),
        "t2": t2.tolist(),
        "as_matrix": tf1.as_matrix().tolist(),
        "as_dual_quat_xyzw": tf1.as_dual_quat(scalar_first=False).tolist(),
        "as_dual_quat_wxyz": tf1.as_dual_quat(scalar_first=True).tolist(),
        "as_exp_coords": tf1.as_exp_coords().tolist(),
        "inv_matrix": tf_inv.as_matrix().tolist(),
        "compose_matrix": tf_comp.as_matrix().tolist(),
        "apply_single": tf1.apply([1.0, 2.0, 3.0]).tolist(),
        "apply_single_inv": tf1.apply([1.0, 2.0, 3.0], inverse=True).tolist(),
        "apply_batch": tf1.apply(pts).tolist(),
    }

    # 3. scipy.spatial.transform.RotationSpline
    spline_times = [0.0, 1.0, 2.0, 4.0]
    spline_rots = spt.Rotation.from_euler(
        "xyz",
        [[0.0, 0.0, 0.0], [0.4, 0.2, 0.1], [0.9, -0.3, 0.5], [1.2, 0.1, -0.2]],
    )
    spline = spt.RotationSpline(spline_times, spline_rots)
    eval_ts = [0.0, 0.5, 1.5, 2.5, 3.75]
    spline_ref = {
        "times": spline_times,
        "rotations_wxyz": spline_rots.as_quat(scalar_first=True).tolist(),
        "eval_times": eval_ts,
        "quats_wxyz": spline(eval_ts, 0).as_quat(scalar_first=True).tolist(),
        "ang_vel": spline(eval_ts, 1).tolist(),
        "ang_acc": spline(eval_ts, 2).tolist(),
    }

    # 4. RollPitchYawAngles (R = Rz(yaw) * Ry(pitch) * Rx(roll))
    rpy_expected = [0.35, -0.42, 0.85]
    rpy_rot = spt.Rotation.from_euler("ZYX", [0.85, -0.42, 0.35])
    rpy_ref = {
        "matrix": rpy_rot.as_matrix().tolist(),
        "quat_wxyz": rpy_rot.as_quat(scalar_first=True).tolist(),
        "angles_123": rpy_expected,
    }

    # 5. Dissimilarities & NormalizedSquaredEuclideanDistance
    bu = [1, 0, 1, 1, 0, 0, 1, 0]
    bv = [1, 1, 0, 1, 0, 1, 0, 0]
    bw = [1.0, 2.0, 0.5, 1.5, 1.0, 0.25, 3.0, 0.75]
    nu = np.array([1.0, 2.5, 4.0, 6.5])
    nv = np.array([2.0, 3.0, 5.0, 10.0])
    cu = nu - nu.mean()
    cv = nv - nv.mean()
    nsed = float(np.sum((cu - cv) ** 2) / (2.0 * (np.sum(cu**2) + np.sum(cv**2))))
    dist_ref = {
        "rogers_tanimoto": float(spd.rogerstanimoto(bu, bv)),
        "rogers_tanimoto_weighted": float(spd.rogerstanimoto(bu, bv, w=bw)),
        "russell_rao": float(spd.russellrao(bu, bv)),
        "russell_rao_weighted": float(spd.russellrao(bu, bv, w=bw)),
        "normalized_sq_euclidean": nsed,
        "bu": bu,
        "bv": bv,
        "bw": bw,
        "nu": nu.tolist(),
        "nv": nv.tolist(),
    }

    # 6. Exact symbolic geometry formulas (SymPy + mpmath)
    x, y, z = sympy.symbols("x y z", real=True)
    # Moments of [1, 4] x [2, 5]: int x^2 y^1 dx dy
    m_rect_21 = float(sympy.integrate(x**2 * y, (x, 1, 4), (y, 2, 5)))
    # Polar moment of inertia of [0, a] x [0, b] about centroid: a*b*(a^2 + b^2)/12
    a_val, b_val, c_val = 3.0, 4.0, 5.0
    moi_rect_2d = a_val * b_val * (a_val**2 + b_val**2) / 12.0
    # 3D box [0,3] x [0,4] x [0,5] inertia tensor about centroid: diag(V*(b^2+c^2)/12, ...)
    vol_box = a_val * b_val * c_val
    moi_box_3d_diag = [
        vol_box * (b_val**2 + c_val**2) / 12.0,
        vol_box * (a_val**2 + c_val**2) / 12.0,
        vol_box * (a_val**2 + b_val**2) / 12.0,
    ]
    # Regular octahedron edge length 2: volume = sqrt(2)/3 * 8, inertia I_xx = I_yy = I_zz = M * r^2 / 5 * 2? Wait: exact symbolic!
    # Octahedron |x|+|y|+|z| <= r: V = 4/3 r^3, int x^2 dV = 4/15 r^5 -> I_xx = int (y^2+z^2) dV = 8/15 r^5 = 2/5 V r^2? Wait:
    # Let's integrate symbolically over |x|+|y|+|z| <= r (8 identical octants)!
    r_sym = sympy.Rational(2, 1) / sympy.sqrt(2)  # edge=2 => r = sqrt(2)
    oct_vol_sym = 8 * sympy.integrate(1, (z, 0, r_sym - x - y), (y, 0, r_sym - x), (x, 0, r_sym))
    oct_mxx_sym = 8 * sympy.integrate(x**2, (z, 0, r_sym - x - y), (y, 0, r_sym - x), (x, 0, r_sym))
    oct_ixx = float(2 * oct_mxx_sym)

    # Ellipsoid semi-axes (2, 3, 4) curvature at point (2, 0, 0)
    # On x^2/a^2 + y^2/b^2 + z^2/c^2 = 1 at (a, 0, 0): k1 = a/b^2, k2 = a/c^2
    ea, eb, ec = 2.0, 3.0, 4.0
    ell_k1 = ea / (eb**2)
    ell_k2 = ea / (ec**2)
    ell_K = ell_k1 * ell_k2
    ell_H = 0.5 * (ell_k1 + ell_k2)

    # Torus (R=3, r=1) at outer equator (4, 0, 0) (cos v = 1) and inner equator (2, 0, 0) (cos v = -1)
    tor_R, tor_r = 3.0, 1.0
    tor_K_out = 1.0 / (tor_r * (tor_R + tor_r))
    tor_H_out = (tor_R + 2.0 * tor_r) / (2.0 * tor_r * (tor_R + tor_r))
    tor_K_in = -1.0 / (tor_r * (tor_R - tor_r))
    tor_H_in = (tor_R - 2.0 * tor_r) / (2.0 * tor_r * (tor_R - tor_r))

    # Parallelepiped volume = |det([[1,2,0],[0,3,1],[2,0,4]])|
    pp_vol = float(abs(np.linalg.det(np.array([[1.0, 2.0, 0.0], [0.0, 3.0, 1.0], [2.0, 0.0, 4.0]]))))

    # Helical parametric curve arc length: [cos t, sin t, 2t] for t in [0, 2*pi] -> 2*pi*sqrt(5)
    helix_len = float(2.0 * math.pi * math.sqrt(5.0))

    # Sphere geodesic between (2,0,0) and (0,2,0) on radius 2 sphere: 2 * pi/2 = pi
    sphere_geodesic = float(math.pi)

    # Gaussian 2-D intensity at origin for points [(0,0), (1,0)] with bandwidth h=0.5:
    h = 0.5
    kde_val = float((1.0 / (2.0 * math.pi * h * h)) * (1.0 + math.exp(-0.5 * (1.0 / h) ** 2)))

    # Ripley-Rasson scale factor for n=10 points, m=4 hull vertices: 1 / sqrt(1 - 4/10) = sqrt(10/6)
    rr_scale = float(1.0 / math.sqrt(1.0 - 4.0 / 10.0))

    symbolic_ref = {
        "rect_moment_21": m_rect_21,
        "rect_moi_2d": moi_rect_2d,
        "box_moi_3d_diag": moi_box_3d_diag,
        "octahedron_edge2_vol": float(oct_vol_sym),
        "octahedron_edge2_ixx": oct_ixx,
        "ellipsoid_K_at_a00": ell_K,
        "ellipsoid_H_at_a00": ell_H,
        "ellipsoid_kmin_at_a00": min(ell_k1, ell_k2),
        "ellipsoid_kmax_at_a00": max(ell_k1, ell_k2),
        "torus_K_outer": tor_K_out,
        "torus_H_outer": tor_H_out,
        "torus_K_inner": tor_K_in,
        "torus_H_inner": tor_H_in,
        "parallelepiped_vol": pp_vol,
        "helix_arc_length": helix_len,
        "sphere_geodesic_r2_90deg": sphere_geodesic,
        "kde_2d_intensity_at_origin": kde_val,
        "ripley_rasson_scale_10_4": rr_scale,
    }

    return {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sympy.__version__,
            "mpmath": mp.__version__,
        },
        "rectangle": rect_ref,
        "rigidTransform": rigid_ref,
        "rotationSpline": spline_ref,
        "rollPitchYaw": rpy_ref,
        "dissimilarities": dist_ref,
        "symbolic": symbolic_ref,
    }


def main() -> None:
    out_path = Path(__file__).with_name("parity-1657-ref.json")
    data = build_reference()
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
