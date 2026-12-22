"""Generate SciPy/SymPy/NumPy/Pint reference values for #1713 (PLOT-1) tests.

Run: python3 plot/tests/mathcad-plot-1713-ref.py
Writes mathcad-plot-1713-ref.json next to this script.

Mathcad Prime coordinate conventions (angles in radians):
- pol2xy(r, theta)        -> [r * cos(theta), r * sin(theta)]
- xy2pol(x, y)            -> [hypot(x, y), atan2(y, x)]
- cyl2xyz(r, theta, z)    -> [r * cos(theta), r * sin(theta), z]
- xyz2cyl(x, y, z)        -> [hypot(x, y), atan2(y, x), z]
- sph2xyz(r, theta, phi)  -> [r * sin(phi) * cos(theta),
                              r * sin(phi) * sin(theta),
                              r * cos(phi)]
  where theta is azimuth in the xy-plane and phi is polar angle from +z.
- xyz2sph(x, y, z)        -> [hypot(x, y, z), atan2(y, x), acos(z / r)] (phi = 0 when r = 0).
- createMesh(f, s0, s1, t0, t1, sGrid, tGrid) uses indexing='ij' (sGrid x tGrid).
"""
import json
import os

import numpy as np
import pint
import scipy
import sympy as sp

ureg = pint.UnitRegistry()


def sp_float(expr):
    return float(sp.N(expr, 30))


pi = sp.pi

# 1. Exact closed-form coordinate conversions via SymPy (30-digit eval -> float64)
pol2xy_cases = []
for label, r_expr, th_expr in [
    ("pos_x", sp.Integer(1), sp.Integer(0)),
    ("pos_y", sp.Integer(1), pi / 2),
    ("neg_x", sp.Integer(1), pi),
    ("neg_y", sp.Integer(1), -pi / 2),
    ("q1_30deg", sp.Integer(2), pi / 6),
    ("q2_135deg", sp.Integer(3), 3 * pi / 4),
    ("q3_neg120deg", sp.Integer(5), -2 * pi / 3),
    ("zero_radius", sp.Integer(0), sp.Rational(123, 100)),
    ("neg_radius", sp.Rational(-5, 2), pi / 3),
    ("q2_150deg", sp.Rational(21, 5), 5 * pi / 6),
]:
    x = r_expr * sp.cos(th_expr)
    y = r_expr * sp.sin(th_expr)
    pol2xy_cases.append(
        {
            "name": label,
            "input": [sp_float(r_expr), sp_float(th_expr)],
            "expected": [sp_float(x), sp_float(y)],
        }
    )

xy2pol_cases = []
for label, x_expr, y_expr in [
    ("pos_x", sp.Integer(1), sp.Integer(0)),
    ("pos_y", sp.Integer(0), sp.Integer(1)),
    ("neg_x", sp.Integer(-1), sp.Integer(0)),
    ("neg_y", sp.Integer(0), sp.Integer(-1)),
    ("pythag_q1", sp.Integer(3), sp.Integer(4)),
    ("pythag_q2", sp.Integer(-3), sp.Integer(4)),
    ("pythag_q3", sp.Integer(-3), sp.Integer(-4)),
    ("pythag_q4", sp.Integer(3), sp.Integer(-4)),
    ("diag_1_1", sp.Integer(1), sp.Integer(1)),
    ("origin", sp.Integer(0), sp.Integer(0)),
]:
    r = sp.sqrt(x_expr**2 + y_expr**2)
    th = sp.Integer(0) if (x_expr == 0 and y_expr == 0) else sp.atan2(y_expr, x_expr)
    xy2pol_cases.append(
        {
            "name": label,
            "input": [sp_float(x_expr), sp_float(y_expr)],
            "expected": [sp_float(r), sp_float(th)],
        }
    )

cyl2xyz_cases = []
for label, r_expr, th_expr, z_expr in [
    ("pos_x_z5", sp.Integer(1), sp.Integer(0), sp.Integer(5)),
    ("pos_y_zm3", sp.Integer(2), pi / 2, sp.Integer(-3)),
    ("q3_225deg", sp.Integer(3), 5 * pi / 4, sp.Rational(5, 2)),
    ("neg_radius", sp.Integer(-2), pi / 6, sp.Integer(7)),
    ("zero_radius", sp.Integer(0), sp.Rational(11, 10), sp.Rational(-9, 2)),
]:
    x = r_expr * sp.cos(th_expr)
    y = r_expr * sp.sin(th_expr)
    cyl2xyz_cases.append(
        {
            "name": label,
            "input": [sp_float(r_expr), sp_float(th_expr), sp_float(z_expr)],
            "expected": [sp_float(x), sp_float(y), sp_float(z_expr)],
        }
    )

xyz2cyl_cases = []
for label, x_expr, y_expr, z_expr in [
    ("pos_x_z5", sp.Integer(1), sp.Integer(0), sp.Integer(5)),
    ("pos_y_zm3", sp.Integer(0), sp.Integer(2), sp.Integer(-3)),
    ("q3_pythag", sp.Integer(-3), sp.Integer(-4), sp.Rational(5, 2)),
    ("unit_diag", sp.Integer(1), sp.Integer(1), sp.Integer(1)),
    ("z_axis", sp.Integer(0), sp.Integer(0), sp.Rational(-9, 2)),
]:
    r = sp.sqrt(x_expr**2 + y_expr**2)
    th = sp.Integer(0) if (x_expr == 0 and y_expr == 0) else sp.atan2(y_expr, x_expr)
    xyz2cyl_cases.append(
        {
            "name": label,
            "input": [sp_float(x_expr), sp_float(y_expr), sp_float(z_expr)],
            "expected": [sp_float(r), sp_float(th), sp_float(z_expr)],
        }
    )

sph2xyz_cases = []
for label, r_expr, th_expr, phi_expr in [
    ("north_pole", sp.Integer(1), sp.Integer(0), sp.Integer(0)),
    ("south_pole", sp.Integer(1), sp.Integer(0), pi),
    ("equator_x", sp.Integer(1), sp.Integer(0), pi / 2),
    ("equator_y", sp.Integer(1), pi / 2, pi / 2),
    ("octant1", sp.Integer(2), pi / 4, pi / 3),
    ("octant_neg", sp.Rational(7, 2), -2 * pi / 3, 3 * pi / 4),
    ("neg_radius", sp.Integer(-2), pi / 6, pi / 4),
    ("zero_radius", sp.Integer(0), sp.Rational(7, 10), sp.Rational(6, 5)),
]:
    x = r_expr * sp.sin(phi_expr) * sp.cos(th_expr)
    y = r_expr * sp.sin(phi_expr) * sp.sin(th_expr)
    z = r_expr * sp.cos(phi_expr)
    sph2xyz_cases.append(
        {
            "name": label,
            "input": [sp_float(r_expr), sp_float(th_expr), sp_float(phi_expr)],
            "expected": [sp_float(x), sp_float(y), sp_float(z)],
        }
    )

xyz2sph_cases = []
for label, x_expr, y_expr, z_expr in [
    ("diag_1_1_1", sp.Integer(1), sp.Integer(1), sp.Integer(1)),
    ("north_pole_5", sp.Integer(0), sp.Integer(0), sp.Integer(5)),
    ("south_pole_5", sp.Integer(0), sp.Integer(0), sp.Integer(-5)),
    ("equator_3_4_0", sp.Integer(3), sp.Integer(4), sp.Integer(0)),
    ("pythag_3d", sp.Integer(-2), sp.Integer(3), sp.Integer(-6)),
    ("origin", sp.Integer(0), sp.Integer(0), sp.Integer(0)),
]:
    r = sp.sqrt(x_expr**2 + y_expr**2 + z_expr**2)
    th = sp.Integer(0) if (x_expr == 0 and y_expr == 0) else sp.atan2(y_expr, x_expr)
    phi = sp.Integer(0) if r == 0 else sp.acos(z_expr / r)
    xyz2sph_cases.append(
        {
            "name": label,
            "input": [sp_float(x_expr), sp_float(y_expr), sp_float(z_expr)],
            "expected": [sp_float(r), sp_float(th), sp_float(phi)],
        }
    )

# 2. createMesh oracles via NumPy meshgrid(indexing='ij') and Pint
s_saddle = np.linspace(-2.0, 2.0, 5)
t_saddle = np.linspace(-1.0, 3.0, 4)
X_sad, Y_sad = np.meshgrid(s_saddle, t_saddle, indexing="ij")
Z_sad = X_sad**2 - Y_sad**2

u_sph = np.linspace(0.0, 2.0 * np.pi, 5)
v_sph = np.linspace(0.0, np.pi, 4)
U_sph, V_sph = np.meshgrid(u_sph, v_sph, indexing="ij")
X_sph = np.sin(V_sph) * np.cos(U_sph)
Y_sph = np.sin(V_sph) * np.sin(U_sph)
Z_sph = np.cos(V_sph)

# Unit-aware explicit mesh: x in [0 m, 200 cm] (0..2 m), y in [0 m, 1 m], z = x * y (m^2)
x_u_max = (200.0 * ureg.cm).to("m").magnitude
x_u = np.linspace(0.0, x_u_max, 3)
y_u = np.linspace(0.0, 1.0, 3)
X_u, Y_u = np.meshgrid(x_u, y_u, indexing="ij")
Z_u = ((X_u * ureg.m) * (Y_u * ureg.m)).to("m^2").magnitude

# 3. createSpace oracles via NumPy and Pint
t_helix = np.linspace(0.0, 4.0 * np.pi, 9)
helix_X = 2.0 * np.cos(t_helix)
helix_Y = 2.0 * np.sin(t_helix)
helix_Z = 0.5 * t_helix

t_knot = np.linspace(0.0, 2.0 * np.pi, 7)
knot_X = np.sin(t_knot) + 2.0 * np.sin(2.0 * t_knot)
knot_Y = np.cos(t_knot) - 2.0 * np.cos(2.0 * t_knot)
knot_Z = -np.sin(3.0 * t_knot)

# Unit-aware projectile: t in [0 s, 2000 ms] (0..2 s)
t_proj_max = (2000.0 * ureg.ms).to("s").magnitude
t_proj = np.linspace(0.0, t_proj_max, 5) * ureg.s
proj_X = (10.0 * (ureg.m / ureg.s) * t_proj).to("m").magnitude
proj_Y = (5.0 * (ureg.m / ureg.s) * t_proj).to("m").magnitude
proj_Z = (
    (12.0 * (ureg.m / ureg.s) * t_proj - 0.5 * 9.81 * (ureg.m / ureg.s**2) * t_proj**2)
    .to("m")
    .magnitude
)

# 4. Polar plot geometry oracle (Cartesian conversion + Pint angle/length units)
cardioid_thetas = np.array([0.0, np.pi / 3, np.pi / 2, np.pi, 3.0 * np.pi / 2])
cardioid_r = 1.0 + np.cos(cardioid_thetas)
cardioid_xy = [[float(r * np.cos(th)), float(r * np.sin(th))] for r, th in zip(cardioid_r, cardioid_thetas)]

rose_thetas = np.array([0.0, np.pi / 4, np.pi / 2, 3.0 * np.pi / 4, np.pi])
rose_r = np.cos(2.0 * rose_thetas)
rose_xy = [[float(r * np.cos(th)), float(r * np.sin(th))] for r, th in zip(rose_r, rose_thetas)]

polar_deg = np.array([0.0, 90.0, 180.0, 270.0]) * ureg.deg
polar_rad = polar_deg.to("rad").magnitude
polar_r_cm = np.array(
    [
        (100.0 * ureg.cm).to("cm").magnitude,
        (2.0 * ureg.m).to("cm").magnitude,
        (150.0 * ureg.cm).to("cm").magnitude,
        (0.5 * ureg.m).to("cm").magnitude,
    ]
)
polar_unit_xy = [[float(r * np.cos(th)), float(r * np.sin(th))] for r, th in zip(polar_r_cm, polar_rad)]

out = {
    "versions": {
        "numpy": np.__version__,
        "scipy": scipy.__version__,
        "sympy": sp.__version__,
        "pint": pint.__version__,
    },
    "coordinates": {
        "pol2xy": pol2xy_cases,
        "xy2pol": xy2pol_cases,
        "cyl2xyz": cyl2xyz_cases,
        "xyz2cyl": xyz2cyl_cases,
        "sph2xyz": sph2xyz_cases,
        "xyz2sph": xyz2sph_cases,
    },
    "createMesh": {
        "saddle": {
            "X": X_sad.tolist(),
            "Y": Y_sad.tolist(),
            "Z": Z_sad.tolist(),
        },
        "sphere": {
            "X": X_sph.tolist(),
            "Y": Y_sph.tolist(),
            "Z": Z_sph.tolist(),
        },
        "unitArea": {
            "X": X_u.tolist(),
            "Y": Y_u.tolist(),
            "Z": Z_u.tolist(),
            "xUnit": "m",
            "yUnit": "m",
            "zUnit": "m^2",
        },
    },
    "createSpace": {
        "helix": {
            "X": helix_X.tolist(),
            "Y": helix_Y.tolist(),
            "Z": helix_Z.tolist(),
        },
        "trefoil": {
            "X": knot_X.tolist(),
            "Y": knot_Y.tolist(),
            "Z": knot_Z.tolist(),
        },
        "unitProjectile": {
            "X": proj_X.tolist(),
            "Y": proj_Y.tolist(),
            "Z": proj_Z.tolist(),
            "unit": "m",
        },
    },
    "polar": {
        "cardioid": {
            "theta": cardioid_thetas.tolist(),
            "r": cardioid_r.tolist(),
            "xy": cardioid_xy,
        },
        "roseNegR": {
            "theta": rose_thetas.tolist(),
            "r": rose_r.tolist(),
            "xy": rose_xy,
        },
        "unitPolar": {
            "thetaRad": polar_rad.tolist(),
            "rCm": polar_r_cm.tolist(),
            "xyCm": polar_unit_xy,
        },
    },
}

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mathcad-plot-1713-ref.json")
with open(out_path, "w", encoding="utf-8") as fh:
    json.dump(out, fh, indent=2)
    fh.write("\n")
print(f"wrote {out_path}")
