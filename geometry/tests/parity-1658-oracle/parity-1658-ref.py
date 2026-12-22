#!/usr/bin/env python3
"""
Differential reference oracle generator for MathTS parity issue #1658
(FN-GEOM-1 part 4/4: Computational geometry and regions, 26 rows).

Uses installed NumPy, SciPy, SymPy, and mpmath (Wolfram conventions applied) to
emit pinned high-precision expected values into parity-1658-ref.json.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import mpmath as mp
import numpy as np
import scipy
import scipy.spatial.distance as spdist
import sympy as sp

mp.mp.dps = 50


def vincenty_km_wgs84(lat1_deg: float, lon1_deg: float, lat2_deg: float, lon2_deg: float) -> float:
    a = mp.mpf("6378137.0")
    f = mp.mpf(1) / mp.mpf("298.257223563")
    b = a * (1 - f)
    phi1 = mp.radians(mp.mpf(str(lat1_deg)))
    phi2 = mp.radians(mp.mpf(str(lat2_deg)))
    L = mp.radians(mp.mpf(str(lon2_deg)) - mp.mpf(str(lon1_deg)))
    U1 = mp.atan((1 - f) * mp.tan(phi1))
    U2 = mp.atan((1 - f) * mp.tan(phi2))
    sinU1, cosU1 = mp.sin(U1), mp.cos(U1)
    sinU2, cosU2 = mp.sin(U2), mp.cos(U2)
    lam = L
    for _ in range(200):
        sinLam, cosLam = mp.sin(lam), mp.cos(lam)
        sinSigma = mp.sqrt((cosU2 * sinLam) ** 2 + (cosU1 * sinU2 - sinU1 * cosU2 * cosLam) ** 2)
        if sinSigma == 0:
            return 0.0
        cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLam
        sigma = mp.atan2(sinSigma, cosSigma)
        sinAlpha = cosU1 * cosU2 * sinLam / sinSigma
        cos2Alpha = 1 - sinAlpha ** 2
        cos2SigmaM = cosSigma - 2 * sinU1 * sinU2 / cos2Alpha if cos2Alpha != 0 else mp.mpf(0)
        C = (f / 16) * cos2Alpha * (4 + f * (4 - 3 * cos2Alpha))
        lam_prev = lam
        lam = L + (1 - C) * f * sinAlpha * (
            sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM ** 2))
        )
        if abs(lam - lam_prev) < mp.mpf("1e-30"):
            break
    u2 = cos2Alpha * (a ** 2 - b ** 2) / (b ** 2)
    A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)))
    B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))
    deltaSigma = B * sinSigma * (
        cos2SigmaM
        + (B / 4)
        * (
            cosSigma * (-1 + 2 * cos2SigmaM ** 2)
            - (B / 6) * cos2SigmaM * (-3 + 4 * sinSigma ** 2) * (-3 + 4 * cos2SigmaM ** 2)
        )
    )
    return float(b * A * (sigma - deltaSigma) / 1000)


def build_fixture() -> dict[str, Any]:
    # 1. Sphere, SphericalShell, Torus, Tube, Tetrahedron closed forms (mpmath 50-dps)
    sphere_3d_r3_area = float(4 * mp.pi * 9)
    sphere_4d_r2_area = float(2 * mp.pi ** 2 * 8)  # 2 * pi^2 * r^3
    shell_3d_1_2_vol = float((mp.mpf(4) / 3) * mp.pi * (8 - 1))
    shell_2d_1_3_area = float(mp.pi * (9 - 1))
    torus_default_area = float(4 * mp.pi ** 2 * mp.mpf("0.75") * mp.mpf("0.25"))
    torus_2_5_area = float(4 * mp.pi ** 2 * mp.mpf("3.5") * mp.mpf("1.5"))
    tube_seg_vol = float(mp.pi * 4 * 10 + (mp.mpf(4) / 3) * mp.pi * 8)  # L=10, r=2
    tet_unit_vol = float(mp.sqrt(2) / 12)

    # 2. SSSTriangle (sides 5, 6, 7) via SymPy/mpmath
    a, b, c = mp.mpf(5), mp.mpf(6), mp.mpf(7)
    s = (a + b + c) / 2
    sss_area = float(mp.sqrt(s * (s - a) * (s - b) * (s - c)))
    alpha = float(mp.acos((b ** 2 + c ** 2 - a ** 2) / (2 * b * c)))
    beta = float(mp.acos((a ** 2 + c ** 2 - b ** 2) / (2 * a * c)))
    gamma = float(mp.pi - mp.mpf(str(alpha)) - mp.mpf(str(beta)))

    # 3. TriangleCenter exact SymPy coordinates on triangle (0,0), (6,0), (2,5)
    tA, tB, tC = sp.Point(0, 0), sp.Point(6, 0), sp.Point(2, 5)
    tri = sp.Triangle(tA, tB, tC)
    centroid_pt = [float(tri.centroid.x), float(tri.centroid.y)]
    circum_pt = [float(tri.circumcenter.x), float(tri.circumcenter.y)]
    in_pt = [float(tri.incenter.x), float(tri.incenter.y)]
    ortho_pt = [float(tri.orthocenter.x), float(tri.orthocenter.y)]
    ninept_pt = [0.5 * (circum_pt[0] + ortho_pt[0]), 0.5 * (circum_pt[1] + ortho_pt[1])]
    # Exact side lengths for Symmedian, Spieker, Gergonne, Nagel, Excenter(0)
    sa = float(tB.distance(tC))
    sb = float(tC.distance(tA))
    sc = float(tA.distance(tB))
    sp_s = 0.5 * (sa + sb + sc)
    def bary(w0: float, w1: float, w2: float) -> list[float]:
        tot = w0 + w1 + w2
        return [(w0 * 0 + w1 * 6 + w2 * 2) / tot, (w0 * 0 + w1 * 0 + w2 * 5) / tot]

    symmedian_pt = bary(sa ** 2, sb ** 2, sc ** 2)
    spieker_pt = bary(sb + sc, sc + sa, sa + sb)
    gergonne_pt = bary(1 / (sp_s - sa), 1 / (sp_s - sb), 1 / (sp_s - sc))
    nagel_pt = bary(sp_s - sa, sp_s - sb, sp_s - sc)
    excenter0_pt = bary(-sa, sb, sc)

    # 4. WindingPolygon pentagram {5/2} exact areas (nonzero vs evenodd vs winding===2)
    ang_pent = [mp.mpf(2) * mp.pi * ((2 * k) % 5) / 5 for k in range(5)]
    pent_verts = [[float(mp.cos(t)), float(mp.sin(t))] for t in ang_pent]
    r_in = mp.cos(mp.mpf(2) * mp.pi / 5) / mp.cos(mp.pi / 5)
    inner_pent_area = float(mp.mpf(5) * mp.mpf("0.5") * (r_in ** 2) * mp.sin(mp.mpf(2) * mp.pi / 5))
    outer_tips_area = float(5 * mp.mpf("0.5") * (2 * r_in * mp.sin(mp.pi / 5)) * (1 - r_in * mp.cos(mp.pi / 5)))
    pent_nonzero_area = inner_pent_area + outer_tips_area

    # 5. UniformPolyhedron exact unit-edge volumes (all 13!)
    sqrt2 = mp.sqrt(2)
    sqrt5 = mp.sqrt(5)
    uniform_vols = {
        "Tetrahedron": float(sqrt2 / 12),
        "Cube": 1.0,
        "Octahedron": float(sqrt2 / 3),
        "Dodecahedron": float((15 + 7 * sqrt5) / 4),
        "Icosahedron": float(5 * (3 + sqrt5) / 12),
        "Cuboctahedron": float(5 * sqrt2 / 3),
        "Icosidodecahedron": float((45 + 17 * sqrt5) / 6),
        "TruncatedTetrahedron": float(23 * sqrt2 / 12),
        "TruncatedCube": float(7 + 14 * sqrt2 / 3),
        "TruncatedOctahedron": float(8 * sqrt2),
        "TruncatedDodecahedron": float(5 * (99 + 47 * sqrt5) / 12),
        "TruncatedIcosahedron": float((125 + 43 * sqrt5) / 4),
        "Rhombicuboctahedron": float((12 + 10 * sqrt2) / 3),
    }

    # 6. Boolean dissimilarities (SciPy exact) & SquaredEuclideanDistance
    b1 = [1, 0, 1, 1, 0, 1, 0, 0, 1, 0]
    b2 = [1, 1, 1, 0, 0, 1, 1, 0, 0, 1]
    sokal_sneath = float(spdist.sokalsneath(b1, b2))
    yule = float(spdist.yule(b1, b2))
    u_vec = [1.5, -2.25, 4.0, 0.75]
    v_vec = [-0.5, 1.75, 2.5, -3.25]
    sq_euclid = float(spdist.sqeuclidean(u_vec, v_vec))

    # 7. TransformationFunction & TransformationMatrix (SymPy exact)
    M3 = sp.Matrix([[2, -1, 0, 3], [1, 3, 2, -4], [0, -1, 4, 1], [0, 0, 0, 1]])
    M3_inv = M3.inv()
    pt3 = sp.Matrix([2, -1, 5, 1])
    img3 = [float((M3 * pt3)[i]) for i in range(3)]

    # 8. SmoothMesh hand-verified 1-step Laplacian on square with center vertex displaced
    # 5 vertices: 4 corners (0,0),(2,0),(2,2),(0,2) and center (1.4, 0.8), fixBoundary=True, lambda=0.5
    # Center avg of 4 corners = (1, 1) -> new center = (1.4 + 0.5*(1-1.4), 0.8 + 0.5*(1-0.8)) = (1.2, 0.9)
    smooth_center_expected = [1.2, 0.9]

    # 9. TravelDistance & TravelTime (WGS-84 Vincenty via 50-dps mpmath)
    nyc = [40.7128, -74.0060]
    bos = [42.3601, -71.0589]
    dc = [38.9072, -77.0369]
    d_nyc_bos_km = vincenty_km_wgs84(nyc[0], nyc[1], bos[0], bos[1])
    d_dc_nyc_bos_km = vincenty_km_wgs84(dc[0], dc[1], nyc[0], nyc[1]) + d_nyc_bos_km

    return {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mp.__version__,
        },
        "primitives": {
            "sphere3dR3Area": sphere_3d_r3_area,
            "sphere4dR2Area": sphere_4d_r2_area,
            "shell3d12Vol": shell_3d_1_2_vol,
            "shell2d13Area": shell_2d_1_3_area,
            "torusDefaultArea": torus_default_area,
            "torus25Area": torus_2_5_area,
            "tubeSegVol": tube_seg_vol,
            "tetUnitVol": tet_unit_vol,
        },
        "triangles": {
            "sss567": {
                "sides": [5.0, 6.0, 7.0],
                "area": sss_area,
                "angles": [alpha, beta, gamma],
            },
            "centerTri": [[0, 0], [6, 0], [2, 5]],
            "centers": {
                "Centroid": centroid_pt,
                "Circumcenter": circum_pt,
                "Incenter": in_pt,
                "Orthocenter": ortho_pt,
                "NinePointCenter": ninept_pt,
                "SymmedianPoint": symmedian_pt,
                "SpiekerCenter": spieker_pt,
                "GergonnePoint": gergonne_pt,
                "NagelPoint": nagel_pt,
                "Excenter0": excenter0_pt,
            },
        },
        "winding": {
            "pentagramVerts": pent_verts,
            "innerPentArea": inner_pent_area,
            "outerTipsArea": outer_tips_area,
            "nonzeroArea": pent_nonzero_area,
        },
        "uniformPolyhedra": uniform_vols,
        "distances": {
            "b1": b1,
            "b2": b2,
            "sokalSneath": sokal_sneath,
            "yule": yule,
            "uVec": u_vec,
            "vVec": v_vec,
            "sqEuclidean": sq_euclid,
        },
        "transforms": {
            "M3": [[float(M3[i, j]) for j in range(4)] for i in range(4)],
            "M3Inv": [[float(M3_inv[i, j]) for j in range(4)] for i in range(4)],
            "pt3": [2.0, -1.0, 5.0],
            "img3": img3,
        },
        "smoothCenterExpected": smooth_center_expected,
        "travel": {
            "nyc": nyc,
            "bos": bos,
            "dc": dc,
            "nycToBosKm": d_nyc_bos_km,
            "dcNycBosKm": d_dc_nyc_bos_km,
        },
    }


def main() -> None:
    out_path = Path(__file__).with_name("parity-1658-ref.json")
    data = build_fixture()
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
