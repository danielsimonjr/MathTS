#!/usr/bin/env python3
"""
Reference fixture generator for MathTS issue #1668 (PDE & FEM parity part 1/2).

Computes analytical and high-precision numerical PDE/FEM reference values using
NumPy, SciPy, and SymPy, recording exact library versions for reproducible tests.
Run manually to refresh fixtures (no live Python is invoked at test time):

    python3 functions/tests/pde/parity-1668/gen_pde_reference.py
"""

import json
import math
import numpy as np
import scipy
import scipy.optimize
import scipy.special
import sympy as sp


def generate() -> dict:
    x, y, z = sp.symbols("x y z", real=True)

    # 1. 2-D anisotropic diffusion manufactured solution:
    # u = sin(pi*x)*sin(pi*y), C = [[2, 0.5], [0.5, 3]]
    u_expr = sp.sin(sp.pi * x) * sp.sin(sp.pi * y)
    ux = sp.diff(u_expr, x)
    uy = sp.diff(u_expr, y)
    c11, c12, c21, c22 = sp.Rational(2, 1), sp.Rational(1, 2), sp.Rational(1, 2), sp.Rational(3, 1)
    flux_x = c11 * ux + c12 * uy
    flux_y = c21 * ux + c22 * uy
    f_aniso = sp.simplify(-(sp.diff(flux_x, x) + sp.diff(flux_y, y)))
    aniso_pts = [(0.25, 0.25), (0.5, 0.5), (0.75, 0.25), (0.3, 0.7)]
    aniso_ref = [
        {
            "x": px,
            "y": py,
            "u": float(u_expr.subs({x: px, y: py}).evalf(16)),
            "ux": float(ux.subs({x: px, y: py}).evalf(16)),
            "uy": float(uy.subs({x: px, y: py}).evalf(16)),
            "cux": float(flux_x.subs({x: px, y: py}).evalf(16)),
            "cuy": float(flux_y.subs({x: px, y: py}).evalf(16)),
            "f": float(f_aniso.subs({x: px, y: py}).evalf(16)),
        }
        for px, py in aniso_pts
    ]

    # 2. 2-D & 3-D Laplacian Dirichlet eigenvalues
    pi2 = math.pi ** 2
    square_eigs = sorted([float((m * m + n * n) * pi2) for m in range(1, 5) for n in range(1, 5)])[:8]
    cube_eigs = sorted(
        [float((m * m + n * n + p * p) * pi2) for m in range(1, 4) for n in range(1, 4) for p in range(1, 4)]
    )[:6]

    # Disk Dirichlet Laplacian eigenvalues: squared zeros of J_m (m=0 has mult 1; m>=1 has mult 2)
    disk_eigs = []
    for z0 in scipy.special.jn_zeros(0, 3):
        disk_eigs.append(float(z0 ** 2))
    for order in (1, 2, 3):
        for zval in scipy.special.jn_zeros(order, 2):
            disk_eigs.append(float(zval ** 2))
            disk_eigs.append(float(zval ** 2))
    disk_eigs = sorted(disk_eigs)[:6]

    # 3. 2-D Heat & Wave transient at center (0.5, 0.5)
    heat_times = [0.0, 0.02, 0.05, 0.1]
    heat_center_2d = [float(math.exp(-2.0 * pi2 * t)) for t in heat_times]

    wave_times = [0.0, 0.1, 0.2, 0.3, 0.5]
    omega_2d = math.sqrt(2.0) * math.pi
    wave_center_2d = [float(math.cos(omega_2d * t)) for t in wave_times]

    # 4. 1-D Steady radiation boundary:
    # -k T'' = 0 on [0, 1], T(0) = 600 K, -k T'(1) = eps * sigma * (T(1)^4 - T_amb^4)
    # Exact linear profile: T(x) = T0 + (T1 - T0) * x, so k * (T0 - T1) = eps * sigma * (T1^4 - T_amb^4)
    sigma = 5.670374419e-8
    k_rad, eps_rad, t0_rad, t_amb = 5.0, 0.8, 600.0, 300.0
    t1_rad = float(
        scipy.optimize.brentq(
            lambda T1: k_rad * (t0_rad - T1) - eps_rad * sigma * (T1 ** 4 - t_amb ** 4),
            t_amb,
            t0_rad,
            xtol=1e-14,
            rtol=1e-14,
        )
    )

    # 5. 1-D pdepe cylindrical (m=1) Bessel decay & steady annulus, spherical (m=2) decay & shell
    j01 = float(scipy.special.jn_zeros(0, 1)[0])
    r_pts = [0.0, 0.25, 0.5, 0.75, 1.0]
    t_cyl = 0.05
    cyl_decay = [float(scipy.special.j0(j01 * r) * math.exp(-(j01 ** 2) * t_cyl)) for r in r_pts]

    annulus_r = [1.0, 1.25, 1.5, 1.75, 2.0]
    annulus_u = [float(100.0 * math.log(r) / math.log(2.0)) for r in annulus_r]
    annulus_du = [float(100.0 / (r * math.log(2.0))) for r in annulus_r]

    t_sph = 0.05
    sph_decay = [
        float((1.0 if r == 0.0 else math.sin(math.pi * r) / (math.pi * r)) * math.exp(-pi2 * t_sph))
        for r in r_pts
    ]
    shell_u = [float(200.0 * (1.0 - 1.0 / r)) for r in annulus_r]
    shell_du = [float(200.0 / (r * r)) for r in annulus_r]

    # 6. 1-D Heat with Robin BC u(0,t)=0, u_x(1,t) + h*u(1,t) = 0:
    # First eigenvalue satisfies tan(lam) = -lam / h (for h = 1)
    lam_robin = float(
        scipy.optimize.brentq(lambda lam: math.tan(lam) + lam, 1.6, 3.0, xtol=1e-14, rtol=1e-14)
    )
    t_rob = 0.1
    robin_decay_mid = float(math.sin(lam_robin * 0.5) * math.exp(-(lam_robin ** 2) * t_rob))
    robin_decay_end = float(math.sin(lam_robin * 1.0) * math.exp(-(lam_robin ** 2) * t_rob))

    # 7. 1-D Hyperbolic wave u_tt = 4 u_xx, u(x,0)=sin(pi*x), u_t=0 -> cos(2*pi*t)*sin(pi*x)
    wave_1d_times = [0.0, 0.125, 0.25, 0.375, 0.5]
    wave_1d_mid = [float(math.cos(2.0 * math.pi * t)) for t in wave_1d_times]

    # 8. Hottel 2-D view factor for parallel plates of width W=1 separated by H=1
    hottel_vf_1_1 = float(math.sqrt(2.0) - 1.0)

    # 9. CSG exact areas
    plate_with_hole_area = float(4.0 - math.pi * 0.25)
    ellipse_area = float(math.pi * 2.0 * 1.0)

    return {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "sympy": sp.__version__,
        },
        "anisotropic2D": {
            "fSymbolic": str(f_aniso),
            "samples": aniso_ref,
        },
        "eigenvalues": {
            "unitSquare": square_eigs,
            "unitCube": cube_eigs,
            "unitDisk": disk_eigs,
        },
        "transient2D": {
            "heatTimes": heat_times,
            "heatCenter": heat_center_2d,
            "waveTimes": wave_times,
            "waveCenter": wave_center_2d,
        },
        "radiation1D": {
            "k": k_rad,
            "emissivity": eps_rad,
            "T0": t0_rad,
            "Tamb": t_amb,
            "T1": t1_rad,
            "Tmid": 0.5 * (t0_rad + t1_rad),
        },
        "pdepe": {
            "j01": j01,
            "rPts": r_pts,
            "tCyl": t_cyl,
            "cylDecay": cyl_decay,
            "annulusR": annulus_r,
            "annulusU": annulus_u,
            "annulusDu": annulus_du,
            "tSph": t_sph,
            "sphDecay": sph_decay,
            "shellU": shell_u,
            "shellDu": shell_du,
            "lamRobin": lam_robin,
            "tRobin": t_rob,
            "robinDecayMid": robin_decay_mid,
            "robinDecayEnd": robin_decay_end,
        },
        "wave1D": {
            "times": wave_1d_times,
            "midValues": wave_1d_mid,
        },
        "geometry": {
            "hottelParallelPlates": hottel_vf_1_1,
            "plateWithHoleArea": plate_with_hole_area,
            "ellipseArea": ellipse_area,
        },
    }


if __name__ == "__main__":
    print(json.dumps(generate(), indent=2))
