"""Reference values for the problem-based optimization tests of issue #1637.

Engines: SciPy (linprog, milp, minimize), CVXPY with Clarabel (quadratic and cone programs) and
SymPy (values and gradients of expressions). MATLAB is not available, so the problems are solved
here in matrix form and compared with the expression form of the same problem.
Run: python optim-problem-1637-ref.py
"""

import json
from pathlib import Path

import clarabel
import cvxpy as cp
import numpy as np
import scipy
import sympy as sp
from scipy.optimize import Bounds, LinearConstraint, linprog, milp, minimize

rng = np.random.default_rng(1637)
out = dict(engines=dict(scipy=scipy.__version__, numpy=np.__version__, sympy=sp.__version__,
                        cvxpy=cp.__version__, clarabel=clarabel.__version__))

# Transportation problem: 3 plants, 4 stores, x[i][j] >= 0
cost = np.round(rng.uniform(1, 10, (3, 4)), 2)
supply, demand = [20, 30, 25], [15, 20, 15, 18]
Aub = np.kron(np.eye(3), np.ones((1, 4)))
Aeq = np.kron(np.ones((1, 3)), np.eye(4))
r = linprog(cost.ravel(), A_ub=Aub, b_ub=supply, A_eq=Aeq, b_eq=demand, method="highs")
out["transport"] = dict(cost=cost.tolist(), supply=supply, demand=demand, fun=r.fun, x=r.x.reshape(3, 4).tolist(),
                        supplyDual=(-r.ineqlin.marginals).tolist(), demandDual=(-r.eqlin.marginals).tolist())

# Knapsack with a fixed charge: maximize v.x - 5 y, w.x <= 25 y, x integer in 0..3, y binary
v, w = [6, 10, 12, 7], [3, 5, 7, 4]
r = milp(np.r_[-np.array(v), 5], integrality=np.ones(5), bounds=Bounds(0, [3, 3, 3, 3, 1]),
         constraints=LinearConstraint([w + [-25]], -np.inf, 0))
out["knapsack"] = dict(value=v, weight=w, fun=-r.fun)

# Markowitz portfolio: QP and its form with a risk limit (second-order cone)
F = np.round(rng.normal(0, 1, (4, 4)), 2)
mu = np.round(rng.uniform(0.02, 0.2, 4), 3)
x = cp.Variable(4)
S = F.T @ F
tight = dict(tol_gap_abs=1e-11, tol_gap_rel=1e-11, tol_feas=1e-11)
qp = cp.Problem(cp.Minimize(cp.sum_squares(F @ x) - mu @ x), [cp.sum(x) == 1, x >= 0])
qp.solve(solver=cp.CLARABEL, **tight)
out["portfolio"] = dict(F=F.tolist(), mu=mu.tolist(), fun=float(qp.value), x=x.value.tolist())
soc = cp.Problem(cp.Maximize(mu @ x), [cp.sum(x) == 1, x >= 0, cp.norm(F @ x) <= 1.0])
soc.solve(solver=cp.CLARABEL, **tight)
out["riskLimit"] = dict(fun=float(soc.value), x=x.value.tolist())

# Nonlinear program with an equality
fun = lambda z: np.exp(z[0]) * (4 * z[0] ** 2 + 2 * z[1] ** 2 + 4 * z[0] * z[1] + 2 * z[1] + 1)
r = minimize(fun, [-1, 1], method="SLSQP", options=dict(ftol=1e-15, maxiter=500),
             constraints=[dict(type="ineq", fun=lambda z: -(1.5 + z[0] * z[1] - z[0] - z[1])),
                          dict(type="ineq", fun=lambda z: z[0] * z[1] + 10)])
out["expProgram"] = dict(fun=float(r.fun), x=r.x.tolist())

# Expression values and gradients
a, b, c = X = sp.symbols("a b c", real=True)
exprs = dict(
    poly=(a + 2 * b) ** 3 - a * b * c,
    ratio=(a * b + 1) / (c**2 + 1),
    trig=sp.sin(a * b) * sp.cos(c) + sp.exp(-a * c),
    root=sp.sqrt(a**2 + b**2 + c**2) + sp.log(1 + b**2),
    hyper=sp.tanh(a - c) + sp.atan(b * c) + sp.sinh(b) / sp.cosh(a),
)
points = [[0.5, -1.25, 2.0], [1.5, 0.3, -0.7]]
out["points"] = points
out["expressions"] = {k: [dict(value=float(sp.N(e.subs(dict(zip(X, p))), 30)),
                               grad=[float(sp.N(sp.diff(e, s).subs(dict(zip(X, p))), 30)) for s in X])
                          for p in points] for k, e in exprs.items()}

# Linear system
M, d = np.round(rng.normal(0, 2, (3, 3)), 2), np.round(rng.normal(0, 2, 3), 2)
out["system"] = dict(M=M.tolist(), d=d.tolist(), x=np.linalg.solve(M, d).tolist())

Path(__file__).with_suffix(".json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(json.dumps(out, indent=1)[:5000])
