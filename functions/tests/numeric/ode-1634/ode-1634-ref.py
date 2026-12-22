"""Generate pinned reference values for issue #1634 ODE/BVP/DDE/DAE/dynamical-systems tests.

Run: python3 functions/tests/numeric/ode-1634/ode-1634-ref.py
Writes ode-1634-ref.json alongside this script.

Reference engines recorded in the JSON output:
  - SciPy 1.18.1 (solve_ivp RK23/RK45/DOP853/Radau/BDF/LSODA, odeint, solve_bvp)
  - NumPy 2.5.5
  - SymPy 1.14.0
  - mpmath 1.3.0
"""
from __future__ import annotations

import json
import math
import os

import mpmath
import numpy as np
import scipy
from scipy.integrate import odeint, solve_bvp, solve_ivp
import sympy

out: dict[str, object] = {
    "versions": {
        "scipy": scipy.__version__,
        "numpy": np.__version__,
        "sympy": sympy.__version__,
        "mpmath": mpmath.__version__,
    }
}

# 1. Lotka-Volterra nonlinear IVP (high-precision DOP853 reference)
def lv_rhs(_t: float, y: np.ndarray) -> list[float]:
    return [1.5 * y[0] - y[0] * y[1], -3.0 * y[1] + y[0] * y[1]]

lv_teval = [0.0, 2.5, 5.0, 7.5, 10.0, 12.5, 15.0]
lv_dense_pts = [0.37, 3.14159, 6.28, 11.73, 14.91]
lv_sol = solve_ivp(lv_rhs, [0.0, 15.0], [10.0, 5.0], method="DOP853", rtol=1e-13, atol=1e-15, dense_output=True)
out["lotkaVolterra"] = {
    "tEval": lv_teval,
    "yEval": [lv_sol.sol(t).tolist() for t in lv_teval],
    "densePts": lv_dense_pts,
    "denseY": [lv_sol.sol(t).tolist() for t in lv_dense_pts],
    "yFinal": lv_sol.y[:, -1].tolist(),
}

# 2. Stiff Van der Pol (mu=50 on [0, 100]) with BDF, Radau, LSODA
def vdp_rhs(_t: float, y: np.ndarray, mu: float = 50.0) -> list[float]:
    return [y[1], mu * (1.0 - y[0] * y[0]) * y[1] - y[0]]

def vdp_jac(_t: float, y: np.ndarray, mu: float = 50.0) -> list[list[float]]:
    return [[0.0, 1.0], [-2.0 * mu * y[0] * y[1] - 1.0, mu * (1.0 - y[0] * y[0])]]

vdp_teval = [0.0, 20.0, 40.0, 60.0, 80.0, 100.0]
vdp_ref = solve_ivp(vdp_rhs, [0.0, 100.0], [2.0, 0.0], method="Radau", jac=vdp_jac, rtol=1e-11, atol=1e-13, t_eval=vdp_teval)
vdp_lsoda = solve_ivp(vdp_rhs, [0.0, 100.0], [2.0, 0.0], method="LSODA", jac=vdp_jac, rtol=1e-10, atol=1e-12, t_eval=vdp_teval)
out["vanDerPolMu50"] = {
    "tEval": vdp_teval,
    "radauY": vdp_ref.y.T.tolist(),
    "lsodaY": vdp_lsoda.y.T.tolist(),
}

# 3. Robertson stiff kinetics on [0, 40]
def rob_rhs(_t: float, y: np.ndarray) -> list[float]:
    y1, y2, y3 = y
    return [-0.04 * y1 + 1e4 * y2 * y3, 0.04 * y1 - 1e4 * y2 * y3 - 3e7 * y2 * y2, 3e7 * y2 * y2]

def rob_jac(_t: float, y: np.ndarray) -> list[list[float]]:
    _, y2, y3 = y
    return [[-0.04, 1e4 * y3, 1e4 * y2], [0.04, -1e4 * y3 - 6e7 * y2, -1e4 * y2], [0.0, 6e7 * y2, 0.0]]

rob_teval = [0.0, 0.4, 4.0, 40.0]
rob_sol = solve_ivp(rob_rhs, [0.0, 40.0], [1.0, 0.0, 0.0], method="Radau", jac=rob_jac, rtol=1e-11, atol=1e-13, t_eval=rob_teval)
out["robertson"] = {
    "tEval": rob_teval,
    "yEval": rob_sol.y.T.tolist(),
}

# 4. Tridiagonal 5-var diffusion ODE for sparse & vectorized Jacobian test
def diff5_rhs(_t: float, y: np.ndarray) -> np.ndarray:
    y = np.asarray(y)
    dy = np.zeros_like(y, dtype=float)
    dy[0] = -2.0 * y[0] + y[1]
    for i in range(1, 4):
        dy[i] = y[i - 1] - 2.0 * y[i] + y[i + 1]
    dy[4] = y[3] - 2.0 * y[4]
    return dy

diff5_sol = solve_ivp(diff5_rhs, [0.0, 2.0], [1.0, 0.0, 0.5, 0.0, -1.0], method="BDF", rtol=1e-12, atol=1e-14)
out["diffusion5"] = {
    "y0": [1.0, 0.0, 0.5, 0.0, -1.0],
    "tSpan": [0.0, 2.0],
    "yFinal": diff5_sol.y[:, -1].tolist(),
}

# 5. Events with DOP853: damped oscillator y'' + 0.2 y' + 4 y = 0
def damped_osc(_t: float, y: np.ndarray) -> list[float]:
    return [y[1], -0.2 * y[1] - 4.0 * y[0]]

def ev_zero(_t: float, y: np.ndarray) -> float:
    return float(y[0])

ev_zero.direction = -1  # type: ignore[attr-defined]
ev_zero.terminal = False  # type: ignore[attr-defined]

def ev_peak(_t: float, y: np.ndarray) -> float:
    return float(y[1])

ev_peak.direction = -1  # type: ignore[attr-defined]
ev_peak.terminal = 2  # type: ignore[attr-defined]

ev_sol = solve_ivp(damped_osc, [0.0, 10.0], [1.0, 0.0], method="DOP853", events=[ev_zero, ev_peak], rtol=1e-12, atol=1e-14)
out["dampedEvents"] = {
    "tEvents0": ev_sol.t_events[0].tolist(),
    "yEvents0": ev_sol.y_events[0].tolist(),
    "tEvents1": ev_sol.t_events[1].tolist(),
    "yEvents1": ev_sol.y_events[1].tolist(),
    "tFinal": float(ev_sol.t[-1]),
}

# 6. SciPy odeint: damped pendulum theta'' + b*theta' + c*sin(theta) = 0
def pend_yt(y: np.ndarray, _t: float, b: float, c: float) -> list[float]:
    return [y[1], -b * y[1] - c * math.sin(y[0])]

pend_t = np.linspace(0.0, 10.0, 11).tolist()
pend_y = odeint(pend_yt, [math.pi - 0.1, 0.0], pend_t, args=(0.25, 5.0), rtol=1e-11, atol=1e-13)
out["odeintPendulum"] = {
    "t": pend_t,
    "y": pend_y.tolist(),
}

# 7. BVP collocation: Bratu's problem y'' + exp(y) = 0, y(0)=0, y(1)=0 (lower branch)
def bratu_ode(_x: np.ndarray, y: np.ndarray) -> np.ndarray:
    return np.vstack((y[1], -np.exp(y[0])))

def bratu_bc(ya: np.ndarray, yb: np.ndarray) -> np.ndarray:
    return np.array([ya[0], yb[0]])

x_init = np.linspace(0.0, 1.0, 6)
y_init = np.zeros((2, x_init.size))
bratu_res = solve_bvp(bratu_ode, bratu_bc, x_init, y_init, tol=1e-10)
bratu_pts = [0.0, 0.25, 0.5, 0.75, 1.0]
out["bvpBratu"] = {
    "pts": bratu_pts,
    "y": bratu_res.sol(bratu_pts).T.tolist(),
}

# 8. BVP with unknown parameter: Mathieu equation y'' + (lambda - 2*q*cos(2x)) y = 0, q=5
def mathieu_ode(x: np.ndarray, y: np.ndarray, p: np.ndarray) -> np.ndarray:
    lam = p[0]
    return np.vstack((y[1], -(lam - 10.0 * np.cos(2.0 * x)) * y[0]))

def mathieu_bc(ya: np.ndarray, yb: np.ndarray, _p: np.ndarray) -> np.ndarray:
    return np.array([ya[0] - 1.0, ya[1], yb[1]])

xm_init = np.linspace(0.0, math.pi, 11)
ym_init = np.vstack((np.cos(4.0 * xm_init), -4.0 * np.sin(4.0 * xm_init)))
mathieu_res = solve_bvp(mathieu_ode, mathieu_bc, xm_init, ym_init, p=[15.0], tol=1e-10)
mathieu_pts = [0.0, math.pi / 4, math.pi / 2, 3 * math.pi / 4, math.pi]
out["bvpMathieu"] = {
    "lambda": float(mathieu_res.p[0]),
    "pts": mathieu_pts,
    "y": mathieu_res.sol(mathieu_pts).T.tolist(),
}

# 9. State-dependent mass matrix M(t, y) y' = f(t, y)
# M(t, y) = [[2 + y0^2, 0.5], [0.5, 3]], f(t, y) = [-y0 + y1, -2*y1 + cos(t)]
def mass_explicit(t: float, y: np.ndarray) -> list[float]:
    M = np.array([[2.0 + y[0] * y[0], 0.5], [0.5, 3.0]])
    f = np.array([-y[0] + y[1], -2.0 * y[1] + math.cos(t)])
    return np.linalg.solve(M, f).tolist()

mass_sol = solve_ivp(mass_explicit, [0.0, 4.0], [1.0, -0.5], method="DOP853", rtol=1e-13, atol=1e-15)
out["massMatrixNonlinear"] = {
    "tSpan": [0.0, 4.0],
    "y0": [1.0, -0.5],
    "yFinal": mass_sol.y[:, -1].tolist(),
}

# 10. Forward parameter sensitivity of Lotka-Volterra wrt [alpha, beta] at t=5.0
# dx/dt = alpha*x - beta*x*y, dy/dt = -3*y + x*y; nominal p = [1.5, 1.0]
def lv_param_y(p0: float, p1: float, t_end: float = 5.0) -> np.ndarray:
    sol = solve_ivp(
        lambda _t, y: [p0 * y[0] - p1 * y[0] * y[1], -3.0 * y[1] + y[0] * y[1]],
        [0.0, t_end],
        [10.0, 5.0],
        method="DOP853",
        rtol=1e-13,
        atol=1e-15,
    )
    return sol.y[:, -1]

h_sens = 1e-6
lv_p_nom = lv_param_y(1.5, 1.0, 5.0)
dp0 = (lv_param_y(1.5 + h_sens, 1.0, 5.0) - lv_param_y(1.5 - h_sens, 1.0, 5.0)) / (2.0 * h_sens)
dp1 = (lv_param_y(1.5, 1.0 + h_sens, 5.0) - lv_param_y(1.5, 1.0 - h_sens, 5.0)) / (2.0 * h_sens)
out["sensitivityLV"] = {
    "tEnd": 5.0,
    "yFinal": lv_p_nom.tolist(),
    "SFinal": [[float(dp0[0]), float(dp1[0])], [float(dp0[1]), float(dp1[1])]],
}

# 11. Pantograph DDE y'(t) = -y(t) + 0.5*y(0.5*t), y(0)=1 -> exact power series via mpmath
mpmath.mp.dps = 40
# y(t) = sum_{n>=0} a_n t^n / n!, where a_0 = 1, a_{n+1} = (-1 + 0.5 * 0.5^n) * a_n
def pantograph_exact(t: float) -> float:
    a = mpmath.mpf(1)
    s = mpmath.mpf(1)
    t_mp = mpmath.mpf(t)
    t_pow = mpmath.mpf(1)
    fact = mpmath.mpf(1)
    for n in range(60):
        a = a * (mpmath.mpf(-1) + mpmath.mpf("0.5") ** (n + 1))
        t_pow *= t_mp
        fact *= (n + 1)
        s += a * t_pow / fact
    return float(s)

panto_ts = [0.0, 1.0, 2.0, 4.0]
out["pantographDDE"] = {
    "t": panto_ts,
    "y": [pantograph_exact(tv) for tv in panto_ts],
}

# 12. Neutral DDE y'(t) = y(t - 1) + 0.5 * y'(t - 1), y(t) = 1 for t <= 0 (so y'(t) = 0 for t <= 0)
# Exact piecewise polynomial via SymPy:
# [0, 1]: y'(t) = 1 + 0 = 1 => y(t) = 1 + t
# [1, 2]: y'(t) = (1 + (t-1)) + 0.5*1 = t + 0.5 => y(t) = 2 + int_1^t (s + 0.5) ds = 2 + 0.5*(t^2 - 1) + 0.5*(t - 1)
# [2, 3]: y'(t) = y(t-1) + 0.5*y'(t-1)
t_sym = sympy.Symbol("t")
y_seg1 = 1 + t_sym
y_seg2 = 2 + sympy.integrate(y_seg1.subs(t_sym, t_sym - 1) + sympy.Rational(1, 2) * sympy.diff(y_seg1, t_sym).subs(t_sym, t_sym - 1), (t_sym, 1, t_sym))
y_seg3 = y_seg2.subs(t_sym, 2) + sympy.integrate(y_seg2.subs(t_sym, t_sym - 1) + sympy.Rational(1, 2) * sympy.diff(y_seg2, t_sym).subs(t_sym, t_sym - 1), (t_sym, 2, t_sym))
out["neutralDDE"] = {
    "yAt1": float(y_seg1.subs(t_sym, 1)),
    "yAt2": float(y_seg2.subs(t_sym, 2)),
    "yAt3": float(y_seg3.subs(t_sym, 3)),
}

# 13. Mathcad rkfixed exact 4-step RK4 on y' = -y, y(0)=1, [0, 1], npoints=4
y_rk = 1.0
h_rk = 0.25
rk_vals = [y_rk]
for _ in range(4):
    k1 = -y_rk
    k2 = -(y_rk + 0.5 * h_rk * k1)
    k3 = -(y_rk + 0.5 * h_rk * k2)
    k4 = -(y_rk + h_rk * k3)
    y_rk = y_rk + (h_rk / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4)
    rk_vals.append(y_rk)
out["rkfixedExp"] = {
    "t": [0.0, 0.25, 0.5, 0.75, 1.0],
    "y": rk_vals,
}

# 14. Dynamical systems: Henon map fixed points & eigenvalues, Mandelbrot/Julia Bottcher & distance
# Henon: x' = 1 - 1.4*x^2 + y, y' = 0.3*x -> 1.4*x^2 + 0.7*x - 1 = 0
x_sym = sympy.Symbol("x")
henon_roots = sorted([float(r) for r in sympy.solve(sympy.Rational(7, 5) * x_sym**2 + sympy.Rational(7, 10) * x_sym - 1, x_sym)])
henon_eigs = []
for xr in henon_roots:
    J = np.array([[-2.8 * xr, 1.0], [0.3, 0.0]])
    ev = sorted(np.linalg.eigvals(J).real.tolist())
    henon_eigs.append({"x": xr, "y": 0.3 * xr, "eigs": ev, "spectralRadius": float(max(abs(v) for v in ev))})

def bottcher_julia(c: complex, z: complex, steps: int = 80) -> complex:
    # Phi_c(z) = z * prod_{n=0}^{inf} (1 + c / z_n^2)^{2^{-(n+1)}}
    zk = mpmath.mpc(z.real, z.imag)
    c_mp = mpmath.mpc(c.real, c.imag)
    log_phi = mpmath.log(zk)
    weight = mpmath.mpf("0.5")
    for _ in range(steps):
        if abs(zk) > mpmath.mpf("1e100"):
            break
        log_phi += weight * mpmath.log(1 + c_mp / (zk * zk))
        zk = zk * zk + c_mp
        weight *= mpmath.mpf("0.5")
    val = mpmath.exp(log_phi)
    return complex(float(val.real), float(val.imag))

def mandelbrot_distance(c: complex, max_iter: int = 1000) -> float:
    z = 0j
    dz = 0j
    for _ in range(max_iter):
        dz = 2.0 * z * dz + 1.0
        z = z * z + c
        r = abs(z)
        if r > 1e6:
            return float(r * math.log(r) / abs(dz))
    return 0.0

jb = bottcher_julia(complex(-0.5, 0.25), complex(3.0, 1.0))
mb = bottcher_julia(complex(2.0, 1.0), complex(2.0, 1.0))
md = mandelbrot_distance(complex(1.5, 0.5))
out["dynamicalSystems"] = {
    "henon": henon_eigs,
    "juliaBoettcher": {"c": [-0.5, 0.25], "z": [3.0, 1.0], "val": [jb.real, jb.imag]},
    "mandelbrotBoettcher": {"c": [2.0, 1.0], "val": [mb.real, mb.imag]},
    "mandelbrotDistance": {"c": [1.5, 0.5], "dist": md},
}

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ode-1634-ref.json")
with open(out_path, "w") as fh:
    json.dump(out, fh, indent=2)
    fh.write("\n")
print("Wrote:", out_path)
