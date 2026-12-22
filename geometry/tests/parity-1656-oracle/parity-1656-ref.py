#!/usr/bin/env python3
"""
Differential reference oracle generator for MathTS parity issue #1656
(FN-GEOM-1 part 2/4: Computational geometry and regions, 90 rows).

Uses installed NumPy, SciPy, SymPy, and mpmath (Wolfram conventions applied) to
emit pinned high-precision expected values into parity-1656-ref.json.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import mpmath as mp
import numpy as np
import scipy
import scipy.ndimage as ndi
import scipy.spatial.distance as spdist
from scipy.spatial.transform import Rotation
import sympy as sp

mp.mp.dps = 50


def vincenty_inverse_wgs84(lat1_deg: float, lon1_deg: float, lat2_deg: float, lon2_deg: float) -> dict[str, float]:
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
            return {"distance": 0.0, "bearing": 0.0}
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
    s = b * A * (sigma - deltaSigma)
    alpha1 = mp.atan2(cosU2 * mp.sin(lam), cosU1 * sinU2 - sinU1 * cosU2 * mp.cos(lam))
    bearing = float((mp.degrees(alpha1) % 360 + 360) % 360)
    return {"distance": float(s), "bearing": bearing}


def vincenty_direct_wgs84(lat1_deg: float, lon1_deg: float, dist_m: float, bearing_deg: float) -> dict[str, float]:
    a = mp.mpf("6378137.0")
    f = mp.mpf(1) / mp.mpf("298.257223563")
    b = a * (1 - f)

    phi1 = mp.radians(mp.mpf(str(lat1_deg)))
    lam1 = mp.radians(mp.mpf(str(lon1_deg)))
    alpha1 = mp.radians(mp.mpf(str(bearing_deg)))
    s = mp.mpf(str(dist_m))

    sinA1, cosA1 = mp.sin(alpha1), mp.cos(alpha1)
    tanU1 = (1 - f) * mp.tan(phi1)
    cosU1 = 1 / mp.sqrt(1 + tanU1 ** 2)
    sinU1 = tanU1 * cosU1
    sigma1 = mp.atan2(tanU1, cosA1)
    sinAlpha = cosU1 * sinA1
    cos2Alpha = 1 - sinAlpha ** 2
    u2 = cos2Alpha * (a ** 2 - b ** 2) / (b ** 2)
    A = 1 + (u2 / 16384) * (4096 + u2 * (-768 + u2 * (320 - 175 * u2)))
    B = (u2 / 1024) * (256 + u2 * (-128 + u2 * (74 - 47 * u2)))

    sigma = s / (b * A)
    for _ in range(200):
        cos2SigmaM = mp.cos(2 * sigma1 + sigma)
        sinSigma, cosSigma = mp.sin(sigma), mp.cos(sigma)
        deltaSigma = B * sinSigma * (
            cos2SigmaM
            + (B / 4)
            * (
                cosSigma * (-1 + 2 * cos2SigmaM ** 2)
                - (B / 6) * cos2SigmaM * (-3 + 4 * sinSigma ** 2) * (-3 + 4 * cos2SigmaM ** 2)
            )
        )
        sigma_prev = sigma
        sigma = s / (b * A) + deltaSigma
        if abs(sigma - sigma_prev) < mp.mpf("1e-30"):
            break

    sinSigma, cosSigma = mp.sin(sigma), mp.cos(sigma)
    cos2SigmaM = mp.cos(2 * sigma1 + sigma)
    tmp = sinU1 * sinSigma - cosU1 * cosSigma * cosA1
    phi2 = mp.atan2(sinU1 * cosSigma + cosU1 * sinSigma * cosA1, (1 - f) * mp.sqrt(sinAlpha ** 2 + tmp ** 2))
    lam = mp.atan2(sinSigma * sinA1, cosU1 * cosSigma - sinU1 * sinSigma * cosA1)
    C = (f / 16) * cos2Alpha * (4 + f * (4 - 3 * cos2Alpha))
    L = lam - (1 - C) * f * sinAlpha * (
        sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM ** 2))
    )
    lon2 = float(((mp.degrees(lam1 + L) + 540) % 360) - 180)
    return {"latitude": float(mp.degrees(phi2)), "longitude": lon2}


def astro_sep_deg(ra1_deg: float, dec1_deg: float, ra2_deg: float, dec2_deg: float) -> float:
    a1 = mp.radians(mp.mpf(str(ra1_deg)))
    d1 = mp.radians(mp.mpf(str(dec1_deg)))
    a2 = mp.radians(mp.mpf(str(ra2_deg)))
    d2 = mp.radians(mp.mpf(str(dec2_deg)))
    da = a2 - a1
    num = mp.sqrt((mp.cos(d2) * mp.sin(da)) ** 2 + (mp.cos(d1) * mp.sin(d2) - mp.sin(d1) * mp.cos(d2) * mp.cos(da)) ** 2)
    den = mp.sin(d1) * mp.sin(d2) + mp.cos(d1) * mp.cos(d2) * mp.cos(da)
    return float(mp.degrees(mp.atan2(num, den)))


def ctw_reference(X_in: list[Any], Y_in: list[Any], lam: float = 1e-9, max_iter: int = 20) -> float:
    X = np.array(X_in, dtype=np.float64)
    Y = np.array(Y_in, dtype=np.float64)
    if X.ndim == 1:
        X = X[:, None]
    if Y.ndim == 1:
        Y = Y[:, None]
    n, d1 = X.shape
    m, d2 = Y.shape
    r = min(d1, d2)
    L = max(n, m)
    idx1 = [0 if n == 1 else int(math.floor((k * (n - 1)) / max(1, L - 1) + 0.5)) for k in range(L)]
    idx2 = [0 if m == 1 else int(math.floor((k * (m - 1)) / max(1, L - 1) + 0.5)) for k in range(L)]

    best_dist = float("inf")
    for _ in range(max_iter):
        Xw = X[idx1]
        Yw = Y[idx2]
        mx = Xw.mean(axis=0)
        my = Yw.mean(axis=0)
        Xc = Xw - mx
        Yc = Yw - my
        Lw = len(idx1)
        Sxx = (Xc.T @ Xc) / Lw + lam * np.eye(d1)
        Syy = (Yc.T @ Yc) / Lw + lam * np.eye(d2)
        Sxy = (Xc.T @ Yc) / Lw

        ex, Vx = np.linalg.eigh(Sxx)
        invSx = Vx @ np.diag(np.where(ex > 1e-15, 1.0 / np.sqrt(np.maximum(ex, 0.0)), 0.0)) @ Vx.T
        ey, Vy = np.linalg.eigh(Syy)
        invSy = Vy @ np.diag(np.where(ey > 1e-15, 1.0 / np.sqrt(np.maximum(ey, 0.0)), 0.0)) @ Vy.T
        M = invSx @ Sxy @ invSy
        U, _, Vt = np.linalg.svd(M, full_matrices=False)
        U = U[:, :r]
        V = Vt[:r, :].T
        for c in range(r):
            if float(U[:, c] @ M @ V[:, c]) < 0:
                U[:, c] = -U[:, c]
        A = invSx @ U
        B = invSy @ V
        P1 = (X - mx) @ A
        P2 = (Y - my) @ B

        dp = np.full((n + 1, m + 1), np.inf)
        back = np.zeros((n + 1, m + 1), dtype=np.int8)
        dp[0, 0] = 0.0
        for i in range(1, n + 1):
            for j in range(1, m + 1):
                cost = float(np.linalg.norm(P1[i - 1] - P2[j - 1]))
                opts = (dp[i - 1, j - 1], dp[i - 1, j], dp[i, j - 1])
                d = int(np.argmin(opts))
                dp[i, j] = cost + opts[d]
                back[i, j] = d
        ni, nj = [], []
        ci, cj = n, m
        while ci > 0 and cj > 0:
            ni.append(ci - 1)
            nj.append(cj - 1)
            d = int(back[ci, cj])
            if d == 0:
                ci -= 1
                cj -= 1
            elif d == 1:
                ci -= 1
            else:
                cj -= 1
        ni.reverse()
        nj.reverse()
        best_dist = float(dp[n, m])
        if ni == idx1 and nj == idx2:
            break
        idx1, idx2 = ni, nj
    return best_dist


def geodesic_recon_2d(marker: list[list[float]], mask: list[list[float]], mode: str, corner: bool = True) -> list[list[float]]:
    cur = np.array(marker, dtype=np.float64)
    msk = np.array(mask, dtype=np.float64)
    if mode == "dilation":
        cur = np.minimum(cur, msk)
    else:
        cur = np.maximum(cur, msk)
    struct = np.ones((3, 3), dtype=bool) if corner else np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], dtype=bool)
    for _ in range(1000):
        if mode == "dilation":
            nxt = np.minimum(ndi.grey_dilation(cur, footprint=struct, mode="nearest"), msk)
        else:
            nxt = np.maximum(ndi.grey_erosion(cur, footprint=struct, mode="nearest"), msk)
        if np.allclose(nxt, cur, atol=1e-15, rtol=0):
            break
        cur = nxt
    return cur.tolist()


def geom_mean_filter_1d(arr: list[float], r: int) -> list[float]:
    n = len(arr)
    out = []
    for i in range(n):
        vals = [mp.mpf(str(arr[j])) for j in range(max(0, i - r), min(n, i + r + 1))]
        prod = mp.mpf(1)
        for v in vals:
            prod *= v
        out.append(float(prod ** (mp.mpf(1) / len(vals))))
    return out


def geom_mean_filter_2d(arr: list[list[float]], r: int) -> list[list[float]]:
    rows = len(arr)
    cols = len(arr[0])
    out = []
    for i in range(rows):
        row = []
        for j in range(cols):
            prod = mp.mpf(1)
            cnt = 0
            for ii in range(max(0, i - r), min(rows, i + r + 1)):
                for jj in range(max(0, j - r), min(cols, j + r + 1)):
                    prod *= mp.mpf(str(arr[ii][jj]))
                    cnt += 1
            row.append(float(prod ** (mp.mpf(1) / cnt)))
        out.append(row)
    return out


def build_fixture() -> dict[str, Any]:
    # 1. Triangles (AASTriangle, ASATriangle)
    alpha_aas = mp.pi / 6
    beta_aas = mp.pi / 4
    gamma_aas = mp.pi - alpha_aas - beta_aas
    a_aas = mp.mpf(5)
    b_aas = a_aas * mp.sin(beta_aas) / mp.sin(alpha_aas)
    c_aas = a_aas * mp.sin(gamma_aas) / mp.sin(alpha_aas)
    area_aas = mp.mpf("0.5") * b_aas * c_aas * mp.sin(alpha_aas)

    alpha_asa = mp.pi / 3
    c_asa = mp.mpf(4)
    beta_asa = mp.pi / 4
    gamma_asa = mp.pi - alpha_asa - beta_asa
    a_asa = c_asa * mp.sin(alpha_asa) / mp.sin(gamma_asa)
    b_asa = c_asa * mp.sin(beta_asa) / mp.sin(gamma_asa)
    area_asa = mp.mpf("0.5") * a_asa * b_asa * mp.sin(gamma_asa)

    # 2. Circles & Spheres (exact SymPy)
    tri_pts = [sp.Point(0, 0), sp.Point(4, 0), sp.Point(1, 3)]
    tri_sym = sp.Triangle(*tri_pts)
    cc_center = [float(tri_sym.circumcenter.x), float(tri_sym.circumcenter.y)]
    cc_radius = float(tri_sym.circumradius)
    ic_center = [float(tri_sym.incenter.x), float(tri_sym.incenter.y)]
    ic_radius = float(tri_sym.inradius)

    # 3-D tetrahedron circumsphere & insphere
    tet = [
        sp.Matrix([0, 0, 0]),
        sp.Matrix([2, 0, 0]),
        sp.Matrix([0, 3, 0]),
        sp.Matrix([0, 0, 4]),
    ]
    A_cs = sp.Matrix([[2 * (tet[i][j] - tet[0][j]) for j in range(3)] for i in range(1, 4)])
    b_cs = sp.Matrix([tet[i].dot(tet[i]) - tet[0].dot(tet[0]) for i in range(1, 4)])
    cs3_center = [float(v) for v in A_cs.LUsolve(b_cs)]
    cs3_radius = float(math.dist(cs3_center, [0.0, 0.0, 0.0]))

    # Insphere of orthogonal corner tetrahedron (0,0,0), (2,0,0), (0,3,0), (0,0,4)
    # Volume V = (2*3*4)/6 = 4; face areas: A0 = 6 (opposite origin), A1 = 6, A2 = 4, A3 = 3
    # Wait: compute exact face areas with cross products!
    faces_tet = [(1, 2, 3), (0, 2, 3), (0, 1, 3), (0, 1, 2)]
    opp_verts = [0, 1, 2, 3]
    face_areas = []
    for i0, i1, i2 in faces_tet:
        e1 = tet[i1] - tet[i0]
        e2 = tet[i2] - tet[i0]
        face_areas.append(sp.Rational(1, 2) * e1.cross(e2).norm())
    vol_tet = abs((tet[1] - tet[0]).dot((tet[2] - tet[0]).cross(tet[3] - tet[0]))) / 6
    total_area = sum(face_areas)
    ins3_radius = float(3 * vol_tet / total_area)
    ins3_center_sym = sum((face_areas[k] * tet[opp_verts[k]] for k in range(4)), sp.Matrix([0, 0, 0])) / total_area
    ins3_center = [float(v) for v in ins3_center_sym]

    # 3. EulerAngles: all 12 intrinsic sequences via scipy Rotation
    euler_orders = ["ZXZ", "XYX", "YZY", "ZYZ", "XZX", "YXY", "XYZ", "YZX", "ZXY", "XZY", "ZYX", "YXZ"]
    test_angles = [0.42, 0.73, -0.58]
    euler_cases = []
    for order in euler_orders:
        rot = Rotation.from_euler(order, test_angles, degrees=False)
        R = rot.as_matrix().tolist()
        euler_cases.append({"order": order, "angles": test_angles, "matrix": R})

    # 4. Region primitive measures
    r_ann = (mp.mpf("1.5"), mp.mpf("3.5"))
    ang_ann = (mp.pi / 6, mp.mpf(5) * mp.pi / 6)
    ann_area_sector = float(mp.mpf("0.5") * (r_ann[1] ** 2 - r_ann[0] ** 2) * (ang_ann[1] - ang_ann[0]))
    ann_area_full = float(mp.pi * (r_ann[1] ** 2 - r_ann[0] ** 2))

    # DiskSegment (circular & elliptical chord-bounded segments)
    ds_span_1 = mp.mpf(3) * mp.pi / 4
    ds_area_circle = float(mp.mpf("0.5") * (mp.mpf(2) ** 2) * (ds_span_1 - mp.sin(ds_span_1)))
    ds_span_2 = mp.mpf(4) * mp.pi / 3
    ds_area_ellipse = float(mp.mpf("0.5") * mp.mpf(3) * mp.mpf(2) * (ds_span_2 - mp.sin(ds_span_2)))

    # Ellipsoid (3-D axis-aligned and 3-D SPD matrix)
    ell_axes_vol = float((mp.mpf(4) / 3) * mp.pi * 2 * 3 * 5)
    sigma_mat = np.array([[4.0, 1.0, 0.5], [1.0, 5.0, -0.5], [0.5, -0.5, 3.0]])
    ell_spd_vol = float((4.0 / 3.0) * math.pi * math.sqrt(float(np.linalg.det(sigma_mat))))

    # FilledTorus (default {1/2, 1} and custom {2, 5})
    def torus_vol(r_in: str, r_out: str) -> float:
        ri, ro = mp.mpf(r_in), mp.mpf(r_out)
        R = (ri + ro) / 2
        r = (ro - ri) / 2
        return float(2 * mp.pi ** 2 * R * r ** 2)

    # 5. Boolean dissimilarities via SciPy
    b1 = [1, 0, 1, 1, 0, 1, 0, 0]
    b2 = [1, 1, 1, 0, 0, 1, 1, 0]
    dice_val = float(spdist.dice(b1, b2))
    jaccard_val = float(spdist.jaccard(b1, b2))

    # 6. Distance transform via SciPy ndimage
    grid2d = [
        [0, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 0, 1],
        [1, 1, 1, 1, 1],
    ]
    dt_edt = ndi.distance_transform_edt(grid2d).tolist()
    dt_manh = ndi.distance_transform_cdt(grid2d, metric="taxicab").astype(float).tolist()
    dt_cheb = ndi.distance_transform_cdt(grid2d, metric="chessboard").astype(float).tolist()

    # 7. Geodesic morphology (2-D)
    marker2d = [
        [0.0, 0.0, 0.0, 0.0, 0.0],
        [0.0, 0.5, 0.0, 0.0, 0.0],
        [0.0, 0.0, 0.0, 0.0, 0.0],
        [0.0, 0.0, 0.0, 0.2, 0.0],
        [0.0, 0.0, 0.0, 0.0, 0.0],
    ]
    mask2d = [
        [0.1, 0.2, 0.2, 0.1, 0.0],
        [0.2, 0.8, 0.6, 0.2, 0.1],
        [0.1, 0.7, 0.9, 0.5, 0.2],
        [0.0, 0.3, 0.4, 0.6, 0.1],
        [0.0, 0.1, 0.2, 0.1, 0.0],
    ]
    geo_dil_8 = geodesic_recon_2d(marker2d, mask2d, "dilation", corner=True)
    geo_dil_4 = geodesic_recon_2d(marker2d, mask2d, "dilation", corner=False)
    ero_marker2d = [
        [1.0, 1.0, 1.0, 1.0, 1.0],
        [1.0, 0.2, 1.0, 1.0, 1.0],
        [1.0, 1.0, 1.0, 1.0, 1.0],
        [1.0, 1.0, 1.0, 0.4, 1.0],
        [1.0, 1.0, 1.0, 1.0, 1.0],
    ]
    geo_ero_8 = geodesic_recon_2d(ero_marker2d, mask2d, "erosion", corner=True)

    # 8. Geometric mean filter
    gm_1d_in = [1.0, 4.0, 9.0, 16.0, 25.0]
    gm_1d_out = geom_mean_filter_1d(gm_1d_in, 1)
    gm_2d_in = [
        [1.0, 2.0, 4.0],
        [2.0, 4.0, 8.0],
        [4.0, 8.0, 16.0],
    ]
    gm_2d_out = geom_mean_filter_2d(gm_2d_in, 1)

    # 9. Canonical Time Warping (CTW)
    ctw_s1 = [0.0, 1.0, 2.0, 3.0, 2.0, 1.0, 0.0]
    ctw_s2 = [10.0, 12.0, 14.0, 16.0, 16.0, 14.0, 12.0, 10.0]
    ctw_a = [1.0, 3.0, 2.0, 5.0, 4.0, 2.0]
    ctw_b = [2.0, 1.5, 4.0, 3.5, 6.0, 3.0, 1.0]
    ctw_vec1 = [[0.0, 0.0], [1.0, 0.5], [2.0, 1.5], [3.0, 1.0], [4.0, 0.0]]
    ctw_vec2 = [[1.0, 2.0, 0.5], [2.0, 3.5, 1.0], [3.0, 5.5, 2.0], [4.0, 5.0, 1.5], [5.0, 4.0, 0.5]]

    # 10. Geodesy (WGS-84 Vincenty via 50-digit mpmath)
    nyc = (40.7128, -74.0060)
    lon = (51.5074, -0.1278)
    tokyo = (35.6762, 139.6503)
    sydney = (-33.8688, 151.2093)
    inv_nyc_lon = vincenty_inverse_wgs84(*nyc, *lon)
    inv_tok_syd = vincenty_inverse_wgs84(*tokyo, *sydney)
    dest_nyc = vincenty_direct_wgs84(nyc[0], nyc[1], inv_nyc_lon["distance"], inv_nyc_lon["bearing"])
    dest_eq = vincenty_direct_wgs84(0.0, 0.0, 1_000_000.0, 90.0)

    # 11. Astronomy angular separation (Sirius vs Betelgeuse in ICRS degrees)
    sirius = (101.287155, -16.716116)
    betelgeuse = (88.792939, 7.407064)
    sep_sirius_betel = astro_sep_deg(*sirius, *betelgeuse)

    # 12. Pentagram crossingPolygon exact even-odd area (unit circumradius R=1)
    # 5 outer vertices at angles 2*pi*k/5, connected with step 2 -> {5/2} star
    # Even-odd area = area of 5 outer star tips (excluding inner pentagon, which has winding 2)
    # Outer triangle tip base = inner pentagon side; exact closed form via SymPy:
    # Inner pentagon circumradius r_in = cos(2*pi/5) / cos(pi/5)
    # Star total (nonzero) area = 5 * (1/2) * R * r_in * sin(pi/5) * 2 = 5 * r_in * sin(pi/5)
    # Wait: let's compute exact inner pentagon area and outer 5-point area via exact intersection!
    ang_pent = [mp.mpf(2) * mp.pi * ((2 * k) % 5) / 5 for k in range(5)]
    pent_verts = [[float(mp.cos(t)), float(mp.sin(t))] for t in ang_pent]
    r_in = mp.cos(mp.mpf(2) * mp.pi / 5) / mp.cos(mp.pi / 5)
    inner_pent_area = mp.mpf(5) * mp.mpf("0.5") * (r_in ** 2) * mp.sin(mp.mpf(2) * mp.pi / 5)
    # Each of the 5 outer triangles has base = 2 * r_in * sin(pi/5) and height = 1 - r_in * cos(pi/5)
    outer_tri_area = mp.mpf("0.5") * (2 * r_in * mp.sin(mp.pi / 5)) * (1 - r_in * mp.cos(mp.pi / 5))
    pentagram_evenodd_area = float(5 * outer_tri_area)
    pentagram_inner_area = float(inner_pent_area)

    # 13. LinearFractionalTransform exact matrix ops (SymPy)
    M2 = sp.Matrix([[2, 1, 3], [-1, 4, 2], [sp.Rational(1, 5), sp.Rational(-1, 10), 1]])
    M2_inv = M2.inv()
    pt2 = sp.Matrix([1.5, -2.0, 1.0])
    img2_h = M2 * pt2
    img2 = [float(img2_h[0] / img2_h[2]), float(img2_h[1] / img2_h[2])]

    # 14. InverseFunction high-precision scalar inverses (mpmath)
    inv_cubic_5 = float(mp.findroot(lambda x: x ** 3 + x - 5, 1.5))
    inv_kepler_1 = float(mp.findroot(lambda x: x + mp.mpf("0.5") * mp.sin(x) - 1, 0.7))

    # 15. GeometricSolveValues: circle-circle intersection (0,0) r=5 and (6,0) r=5, y>0
    # x = 3, y = 4
    solve_c_pt = [3.0, 4.0]

    return {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
            "mpmath": mp.__version__,
        },
        "triangles": {
            "aas": {
                "alpha": float(alpha_aas),
                "beta": float(beta_aas),
                "a": float(a_aas),
                "sides": [float(a_aas), float(b_aas), float(c_aas)],
                "angles": [float(alpha_aas), float(beta_aas), float(gamma_aas)],
                "area": float(area_aas),
                "perimeter": float(a_aas + b_aas + c_aas),
            },
            "asa": {
                "alpha": float(alpha_asa),
                "c": float(c_asa),
                "beta": float(beta_asa),
                "sides": [float(a_asa), float(b_asa), float(c_asa)],
                "angles": [float(alpha_asa), float(beta_asa), float(gamma_asa)],
                "area": float(area_asa),
                "perimeter": float(a_asa + b_asa + c_asa),
            },
        },
        "circlesAndSpheres": {
            "triPoints": [[0, 0], [4, 0], [1, 3]],
            "circumcircle": {"center": cc_center, "radius": cc_radius},
            "incircle": {"center": ic_center, "radius": ic_radius},
            "tetPoints": [[0, 0, 0], [2, 0, 0], [0, 3, 0], [0, 0, 4]],
            "circumsphere": {"center": cs3_center, "radius": cs3_radius},
            "insphere": {"center": ins3_center, "radius": ins3_radius},
        },
        "eulerAngles": euler_cases,
        "regions": {
            "annulusSectorArea": ann_area_sector,
            "annulusFullArea": ann_area_full,
            "diskSegmentCircleArea": ds_area_circle,
            "diskSegmentEllipseArea": ds_area_ellipse,
            "ellipsoidAxesVol": ell_axes_vol,
            "ellipsoidSpdMatrix": sigma_mat.tolist(),
            "ellipsoidSpdVol": ell_spd_vol,
            "filledTorusDefaultVol": torus_vol("0.5", "1"),
            "filledTorusCustomVol": torus_vol("2", "5"),
            "cylinderDefaultVol": float(2 * mp.pi),
            "coneDefaultVol": float(2 * mp.pi / 3),
        },
        "fractals": {
            "cantor1DMeasure3": float((mp.mpf(2) / 3) ** 3),
            "cantor2DMeasure2": float((mp.mpf(4) / 9) ** 2),
            "kochLength3": float((mp.mpf(4) / 3) ** 3),
        },
        "distances": {
            "b1": b1,
            "b2": b2,
            "dice": dice_val,
            "jaccard": jaccard_val,
            "grid2d": grid2d,
            "dtEdt": dt_edt,
            "dtManhattan": dt_manh,
            "dtChessboard": dt_cheb,
            "marker2d": marker2d,
            "eroMarker2d": ero_marker2d,
            "mask2d": mask2d,
            "geoDil8": geo_dil_8,
            "geoDil4": geo_dil_4,
            "geoEro8": geo_ero_8,
            "gm1dIn": gm_1d_in,
            "gm1dOut": gm_1d_out,
            "gm2dIn": gm_2d_in,
            "gm2dOut": gm_2d_out,
            "ctwScaled": {"s1": ctw_s1, "s2": ctw_s2, "dist": ctw_reference(ctw_s1, ctw_s2)},
            "ctwGeneral": {"s1": ctw_a, "s2": ctw_b, "dist": ctw_reference(ctw_a, ctw_b)},
            "ctwCrossDim": {"s1": ctw_vec1, "s2": ctw_vec2, "dist": ctw_reference(ctw_vec1, ctw_vec2)},
        },
        "geodesyAstro": {
            "nyc": list(nyc),
            "london": list(lon),
            "tokyo": list(tokyo),
            "sydney": list(sydney),
            "nycToLondon": inv_nyc_lon,
            "tokyoToSydney": inv_tok_syd,
            "destNycToLondon": dest_nyc,
            "destEquator1000kmEast": dest_eq,
            "sirius": list(sirius),
            "betelgeuse": list(betelgeuse),
            "sepSiriusBetelgeuseDeg": sep_sirius_betel,
        },
        "polygons": {
            "pentagramVerts": pent_verts,
            "pentagramEvenOddArea": pentagram_evenodd_area,
            "pentagramInnerArea": pentagram_inner_area,
        },
        "transforms": {
            "lftM2": [[float(M2[i, j]) for j in range(3)] for i in range(3)],
            "lftM2Inv": [[float(M2_inv[i, j]) for j in range(3)] for i in range(3)],
            "lftPt2": [1.5, -2.0],
            "lftImg2": img2,
            "invCubic5": inv_cubic_5,
            "invKepler1": inv_kepler_1,
            "solveCircleIntersection": solve_c_pt,
        },
    }


def main() -> None:
    out_path = Path(__file__).with_name("parity-1656-ref.json")
    data = build_fixture()
    out_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
