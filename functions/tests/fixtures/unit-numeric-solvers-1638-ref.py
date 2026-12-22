"""Generate Pint/SciPy/SymPy/NumPy reference values for functions/tests/unit-numeric-solvers-1638.test.ts.

Run: python3 functions/tests/fixtures/unit-numeric-solvers-1638-ref.py
Writes unit-numeric-solvers-1638-ref.json next to this script. SciPy/NumPy/SymPy
compute the numerical and closed-form reference values; Pint 0.26 attaches and
verifies physical units and conversions for every case (issue #1638, UNITS-1).
"""
import json
import math
import os

import numpy as np
import pint
import scipy
import sympy as sp
from scipy.integrate import cumulative_trapezoid, quad, solve_ivp
from scipy.optimize import brentq, fsolve, minimize, minimize_scalar, newton

ureg = pint.UnitRegistry()
cases = {}


def record(name, quantity, unit=None):
    if unit is None:
        val = float(quantity.to_base_units().magnitude) if hasattr(quantity, "magnitude") else float(quantity)
        cases[name] = {"value": val, "unit": None}
    else:
        q = quantity.to(unit)
        cases[name] = {"value": float(q.magnitude), "unit": unit}


def record_vec(name, values, units):
    entries = []
    for val, unit in zip(values, units):
        if unit is None:
            entries.append({"value": float(val), "unit": None})
        else:
            q = val.to(unit)
            entries.append({"value": float(q.magnitude), "unit": unit})
    cases[name] = entries


# 1. Quadrature & definite integrals (quad, nintegrate, romberg, simpson, tanhSinh, integrate)
record("integrate_identity", quad(lambda x: x, 0.0, 2.0)[0] * ureg.m * ureg.m, "m^2")
record("integrate_accel", quad(lambda t: 3.0 * t, 0.0, 2.0)[0] * (ureg.m / ureg.s) * ureg.s, "m")
record("integrate_spring", quad(lambda x: 100.0 * x, 0.0, 0.2)[0] * ureg.N * ureg.m, "J")
record("integrate_mixed_time", quad(lambda t: 3.0, 0.0, 60.0)[0] * (ureg.m / ureg.s) * ureg.s, "m")
record("integrate_cubic_cm", quad(lambda x: x * x, 0.0, 3.0)[0] * (ureg.m ** 2) * ureg.m, "m^3")
record("integrate_dimensionless", quad(lambda x: 1.0 / x, 1.0, 2.0)[0], None)
record("tanhSinh_singular", quad(lambda x: 1.0 / math.sqrt(x), 0.0, 1.0)[0] * ureg.m, "m")

# 2. Discrete integration (trapz, cumtrapz)
record("trapz_work", float(np.trapezoid([1.0, 2.0], [0.0, 1.0])) * ureg.N * ureg.m, "J")
record("trapz_mixed", float(np.trapezoid([1.0, 2.0, 5.0], [0.0, 0.5, 2.0])) * ureg.N * ureg.m, "J")
record("trapz_dimensionless", float(np.trapezoid([1.0, 3.0], [0.0, 2.0])), None)

ct_work = cumulative_trapezoid([1.0, 2.0, 4.0], [0.0, 1.0, 3.0], initial=0.0)
record_vec("cumtrapz_work", [float(v) * ureg.N * ureg.m for v in ct_work], ["J", "J", "J"])

ct_dx = cumulative_trapezoid([2.0, 4.0, 6.0], dx=0.5, initial=0.0)
record_vec("cumtrapz_scalar_dx", [float(v) * (ureg.m / ureg.s) * ureg.s for v in ct_dx], ["m", "m", "m"])

# 3. Differentiation (derivativeAt, valueAndDerivativeAt) via SymPy exact derivatives
x_sym, t_sym = sp.symbols("x t")
record("deriv_x_squared", float(sp.diff(x_sym ** 2, x_sym).subs(x_sym, 3.0)) * ureg.m, "m")
record(
    "deriv_kinematics",
    float(sp.diff(sp.Rational(1, 2) * sp.Float("9.81") * t_sym ** 2, t_sym).subs(t_sym, 4.0))
    * (ureg.m / ureg.s),
    "m/s",
)
record(
    "deriv_trig_rate",
    float(sp.diff(sp.sin(t_sym), t_sym).subs(t_sym, 0.5)) / ureg.s,
    "s^-1",
)
record(
    "deriv_exp_decay",
    float(sp.diff(10 * sp.exp(-t_sym / 2), t_sym).subs(t_sym, 1.0)) * (ureg.m / ureg.s),
    "m/s",
)
record("deriv_dimensionless", float(sp.diff(3 * x_sym, x_sym).subs(x_sym, 2.0)), None)

# 4. Scalar root-finders (findRoot, newton, secant, halley)
t_freefall = brentq(lambda t: 0.5 * 9.81 * t * t - 20.0, 0.0, 5.0)
record("root_freefall", float(t_freefall) * ureg.s, "s")
record("root_linear_cm", float(brentq(lambda x: x - 0.5, 0.0, 1.0)) * ureg.m, "m")
record("root_cubic_vol", float(newton(lambda x: x ** 3 - 27.0, 2.0, fprime=lambda x: 3 * x * x)) * ureg.m, "m")
record("root_exp_time", float(newton(lambda t: math.exp(t) - 3.0, 1.0)) * ureg.s, "s")

# 5. Nonlinear systems (fsolve / root)
sol_2d = fsolve(lambda z: [z[1] * z[0] - 20.0, z[1] - 9.81 * z[0]], [1.5, 10.0])
record_vec("fsolve_2d_kinematics", [float(sol_2d[0]) * ureg.s, float(sol_2d[1]) * (ureg.m / ureg.s)], ["s", "m/s"])
sol_1d = fsolve(lambda x: x[0] ** 2 - 4.0, [1.0])
record("fsolve_1d_area", float(sol_1d[0]) * ureg.m, "m")

# 6. Scalar & multivariate minimization (minimizeScalar, minimize, minimizeConstrained)
res_ms = minimize_scalar(lambda x: 0.5 * 100.0 * (x - 0.5) ** 2 + 2.0, bounds=(-1.0, 3.0), method="bounded")
record("min_scalar_spring_x", float(res_ms.x) * ureg.m, "m")
record("min_scalar_spring_f", float(res_ms.fun) * ureg.J, "J")

res_q = minimize_scalar(lambda x: x ** 4 - 3.0 * x ** 3 + 2.0, bounds=(0.0, 3.0), method="bounded")
record("min_scalar_quartic_x", float(res_q.x) * ureg.m, "m")

res_nm_het = minimize(lambda v: (v[0] - 2.5) ** 2 + (v[1] - 1.5) ** 2, [0.0, 0.0], method="Nelder-Mead", options={"xatol": 1e-11, "fatol": 1e-11})
record_vec("minimize_2d_hetero", [float(res_nm_het.x[0]) * ureg.s, float(res_nm_het.x[1]) * ureg.m], ["s", "m"])

res_nm_hom = minimize(lambda v: (v[0] - 2.0) ** 2 + (v[1] - 3.0) ** 2, [0.0, 0.0], method="Nelder-Mead", options={"xatol": 1e-11, "fatol": 1e-11})
record_vec("minimize_2d_homo", [float(res_nm_hom.x[0]) * ureg.m, float(res_nm_hom.x[1]) * ureg.m], ["m", "m"])

res_eq = minimize(
    lambda v: v[0] ** 2 + v[1] ** 2,
    [0.0, 0.0],
    constraints={"type": "eq", "fun": lambda v: v[0] + v[1] - 1.0},
)
record_vec("min_constrained_eq_x", [float(res_eq.x[0]) * ureg.m, float(res_eq.x[1]) * ureg.m], ["m", "m"])
record("min_constrained_eq_f", float(res_eq.fun) * (ureg.m ** 2), "m^2")

res_ineq = minimize(
    lambda v: (v[0] - 2.0) ** 2 + (v[1] - 2.0) ** 2,
    [0.0, 0.0],
    constraints={"type": "ineq", "fun": lambda v: 2.0 - (v[0] + v[1])},
)
record_vec("min_constrained_ineq_x", [float(res_ineq.x[0]) * ureg.m, float(res_ineq.x[1]) * ureg.m], ["m", "m"])
record("min_constrained_ineq_f", float(res_ineq.fun) * (ureg.m ** 2), "m^2")

res_box = minimize(lambda v: (v[0] - 5.0) ** 2, [1.0], bounds=[(0.0, 3.0)])
record("min_constrained_box_x", float(res_box.x[0]) * ureg.m, "m")
record("min_constrained_box_f", float(res_box.fun) * (ureg.m ** 2), "m^2")

# 7. ODE solve block (row 1 sanity check)
sol_ode = solve_ivp(lambda _t, y: y, [0.0, 1.0], [1.0], rtol=1e-11, atol=1e-13)
record("ode_exp_1s", float(sol_ode.y[0, -1]) * ureg.m, "m")

# 8. PDE solvers (row 21: solvePDE and solveParabolicPDE)
# Heat equation u_t = alpha * u_xx on [0, L], L = 1 m, alpha = 1e-4 m^2/s, T = 100 s, u0 = 100 K * sin(pi*x/L)
alpha_val = 1e-4
L_val = 1.0
T_pde = 100.0
u_mid_exact = 100.0 * math.exp(-alpha_val * (math.pi ** 2) * T_pde / (L_val ** 2))
record("pde_heat_midpoint", u_mid_exact * ureg.K, "K")

# Parabolic Neumann insulated bar: u_t = D * u_xx on [0, 1 m], D = 1 m^2/s, T = 0.1 s, u0 = 10 K * cos(pi*x/L)
u_neumann_left = 10.0 * math.exp(-1.0 * (math.pi ** 2) * 0.1)
record("parabolic_neumann_left", u_neumann_left * ureg.K, "K")

# Parabolic manufactured reaction-diffusion: u = 50 K * exp(-t / 1 s) * sin(pi*x / 1 m) at T = 0.2 s, x = 0.5 m
u_mfg_mid = 50.0 * math.exp(-0.2)
record("parabolic_manufactured_mid", u_mfg_mid * ureg.K, "K")

out = {
    "pint": pint.__version__,
    "scipy": scipy.__version__,
    "numpy": np.__version__,
    "sympy": sp.__version__,
    "cases": cases,
}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "unit-numeric-solvers-1638-ref.json")
with open(path, "w") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print("wrote", path, len(cases), "cases")
