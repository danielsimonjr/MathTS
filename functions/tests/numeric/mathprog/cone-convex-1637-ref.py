"""Reference values for cone-convex-1637.test.ts.

Engines: cvxpy + Clarabel for the cone, geometric, convex and robust programs (the robust ones in
their exact deterministic form), and Dinkelbach iteration on SciPy HiGHS for the linear fractional programs.
Run: python cone-convex-1637-ref.py
"""

import json
import warnings
from pathlib import Path

import clarabel
import cvxpy as cp
import numpy as np
import scipy
from scipy.optimize import linprog

rng = np.random.default_rng(16370)
out = {}


def lst(a):
    return np.asarray(a, dtype=float).tolist()


def solve(p, **extra):
    """Solve to the tightest tolerance that Clarabel reaches."""
    for tol in (1e-12, 1e-11, 1e-10, 1e-9):
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            p.solve(solver=cp.CLARABEL, tol_gap_abs=tol, tol_gap_rel=tol, tol_feas=tol, **extra)
        if p.status == "optimal":
            return float(p.value)
    raise AssertionError(p.status)


# coneprog / SecondOrderConeOptimization
rows = []
for _ in range(8):
    n, k = int(rng.integers(2, 5)), int(rng.integers(1, 4))
    f = np.round(rng.uniform(-2, 2, n), 2)
    x = cp.Variable(n)
    x0 = rng.uniform(-0.5, 0.5, n)
    cones, cons = [], []
    for _ in range(k):
        A = np.round(rng.uniform(-2, 2, (int(rng.integers(1, 4)), n)), 2)
        b = np.round(rng.uniform(-1, 1, len(A)), 2)
        d = np.round(rng.uniform(-0.5, 0.5, n), 2)
        gamma = float(np.round(d @ x0 - np.linalg.norm(A @ x0 - b) - rng.uniform(0.2, 1), 2))
        cones.append(dict(A=lst(A), b=lst(b), d=lst(d), gamma=gamma))
        cons.append(cp.SOC(d @ x - gamma, A @ x - b))
    G = np.round(rng.uniform(-1, 1, (2, n)), 2)
    g = np.round(G @ x0 + 0.5, 2)
    p = cp.Problem(cp.Minimize(f @ x), cons + [G @ x <= g, x >= -3, x <= 3])
    fun = solve(p)
    rows.append(dict(f=lst(f), cones=cones, A=lst(G), b=lst(g), x=lst(x.value), fun=fun))
out["cones"] = rows

# SemidefiniteOptimization: min c.x with a0 + sum x_i a_i >= 0
rows = []
for _ in range(6):
    n, m = int(rng.integers(1, 4)), int(rng.integers(2, 5))
    mats = []
    for _ in range(n):
        M = np.round(rng.uniform(-1, 1, (m, m)), 2)
        mats.append((M + M.T) / 2)
    x0 = rng.uniform(-1, 1, n)
    P = np.eye(m)
    a0 = np.round(P - sum(v * M for v, M in zip(x0, mats)), 2)
    a0 = (a0 + a0.T) / 2
    # c = <S, a_i> with S > 0 keeps the problem bounded
    S = rng.uniform(-1, 1, (m, m))
    S = S @ S.T + 0.1 * np.eye(m)
    c = np.round([np.sum(S * M) for M in mats], 3)
    x = cp.Variable(n)
    p = cp.Problem(cp.Minimize(c @ x), [a0 + sum(x[i] * mats[i] for i in range(n)) >> 0])
    try:
        fun = solve(p)
    except AssertionError:
        continue
    rows.append(dict(c=lst(c), matrices=[lst(a0)] + [lst(M) for M in mats], fun=fun, x=lst(x.value)))
out["sdp"] = rows

# ConicOptimization: exponential and power cones
x = cp.Variable(3)
A = np.array([[1.0, 2, 1], [2, 1, 3]])
w = np.array([0.5, 1, 2])
p = cp.Problem(cp.Minimize(-cp.sum(cp.multiply(w, cp.log(x)))), [A @ x <= [4, 6]])
out["logSum"] = dict(A=lst(A), b=[4, 6], w=lst(w), fun=solve(p), x=lst(x.value))
t = cp.Variable(4)
p = cp.Problem(cp.Maximize(t[2]), [cp.PowCone3D(t[0], t[1], t[2], 0.3), t[0] + 2 * t[1] <= 3, t[3] == 0])
out["power"] = dict(alpha=0.3, fun=solve(p), x=lst(t.value[:3]))

# GeometricOptimization
rows = []
for _ in range(5):
    n = int(rng.integers(2, 4))
    y = cp.Variable(n, pos=True)

    def posy(count):
        return [dict(coef=float(np.round(rng.uniform(0.3, 3), 2)), powers=lst(np.round(rng.uniform(-2, 2, n), 1)))
                for _ in range(count)]

    def build(terms):
        total = 0
        for m in terms:
            mono = m["coef"]
            for j, e in enumerate(m["powers"]):
                mono = mono * y[j] ** e
            total = total + mono
        return total

    objective = posy(3) + [dict(coef=0.1, powers=lst(s * np.eye(n)[j])) for j in range(n) for s in (1, -1)]
    limit = posy(2)
    scale = sum(m["coef"] for m in limit)
    for m in limit:
        m["coef"] = float(np.round(m["coef"] / scale * 0.9, 3))
    p = cp.Problem(cp.Minimize(build(objective)), [build(limit) <= 1])
    solve(p, gp=True)
    rows.append(dict(objective=objective, limit=limit, fun=float(p.value), x=lst(y.value)))
out["geometric"] = rows

# ConvexOptimization: log-sum-exp with a quadratic and a norm constraint
rows = []
for _ in range(5):
    n = int(rng.integers(2, 5))
    A = np.round(rng.uniform(-1, 1, (4, n)), 2)
    b = np.round(rng.uniform(-1, 1, 4), 2)
    c = np.round(rng.uniform(-1, 1, n), 2)
    x = cp.Variable(n)
    p = cp.Problem(cp.Minimize(cp.log_sum_exp(A @ x + b) + 0.1 * cp.sum_squares(x) + c @ x),
                   [cp.sum_squares(x - 0.5) <= 1, cp.sum(x) == 0.8, x >= -0.2])
    fun = solve(p)
    rows.append(dict(A=lst(A), b=lst(b), c=lst(c), fun=fun, x=lst(x.value), ball=float(np.squeeze(p.constraints[0].dual_value))))
out["convex"] = rows

# RobustConvexOptimization: uncertain rows (p in ball / box / polytope), exact counterparts
rows = []
for _ in range(4):
    n = 3
    a = np.round(rng.uniform(0.5, 2, n), 2)
    rho = float(np.round(rng.uniform(0.1, 0.6), 2))
    c = np.round(rng.uniform(0.5, 2, n), 2)
    V = np.round(a + rng.uniform(-0.4, 0.4, (4, n)), 2)
    x = cp.Variable(n)
    f = cp.sum_squares(x) / 2 - c @ x
    case = dict(a=lst(a), rho=rho, c=lst(c), vertices=lst(V))
    for name, cons in dict(
        ball=[a @ x + rho * cp.norm(x) <= 1],
        box=[a @ x + rho * cp.norm(x, 1) <= 1],
        polytope=[V @ x <= 1],
    ).items():
        case[name] = dict(fun=solve(cp.Problem(cp.Minimize(f), cons)), x=lst(x.value))
    rows.append(case)
out["robust"] = rows

# LinearFractionalOptimization by Dinkelbach iteration on HiGHS linear programs
rows = []
while len(rows) < 6:
    n = int(rng.integers(2, 5))
    a = rng.integers(-3, 5, (3, n)).astype(float)
    b = rng.integers(2, 12, 3).astype(float)
    alpha, beta = np.round(rng.uniform(-3, 3, n), 1), float(np.round(rng.uniform(-2, 2), 1))
    gamma, delta = np.round(rng.uniform(0.1, 2, n), 1), float(np.round(rng.uniform(0.5, 2), 1))
    x = np.zeros(n)
    lam = beta / delta
    for _ in range(60):
        r = linprog(alpha - lam * gamma, a, b, bounds=[(0, 5)] * n)
        x = r.x
        new = (alpha @ x + beta) / (gamma @ x + delta)
        if abs(new - lam) < 1e-15:
            break
        lam = new
    rows.append(dict(alpha=lst(alpha), beta=beta, gamma=lst(gamma), delta=delta, a=lst(a), b=lst(b), fun=float(lam)))
out["fractional"] = rows

# fminimax / fgoalattain: epigraph form in cvxpy (convex objectives |M x - q| and squares)
rows = []
for _ in range(5):
    n, m = int(rng.integers(2, 4)), 4
    M = np.round(rng.uniform(-2, 2, (m, n)), 2)
    q = np.round(rng.uniform(-2, 2, m), 2)
    goal = np.round(rng.uniform(-1, 1, m), 2)
    weight = np.round(rng.uniform(0.5, 2, m), 2)
    x = cp.Variable(n)
    F = cp.square(M @ x - q)
    box = [x >= -1, x <= 1, cp.sum(x) <= 0.5]
    minimax = solve(cp.Problem(cp.Minimize(cp.max(F)), box))
    xm = lst(x.value)
    L = M @ x - q
    absolute = solve(cp.Problem(cp.Minimize(cp.maximum(cp.max(cp.abs(L[:2])), cp.max(L[2:]))), box))
    g = cp.Variable()
    attain = solve(cp.Problem(cp.Minimize(g),
                              box + [F[i] - weight[i] * g <= goal[i] for i in range(m)]))
    both = cp.Problem(cp.Minimize(g), box + [L[i] - weight[i] * g <= goal[i] for i in range(m)]
                      + [-L[i] - weight[i] * g <= -goal[i] for i in range(2)])
    rows.append(dict(M=lst(M), q=lst(q), goal=lst(goal), weight=lst(weight), minimax=minimax, x=xm,
                     absolute=absolute, attain=attain, equality=solve(both)))
out["minimax"] = rows

out["engines"] = dict(cvxpy=cp.__version__, clarabel=clarabel.__version__, scipy=scipy.__version__,
                      numpy=np.__version__)
Path(__file__).with_suffix(".json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
print({k: len(v) for k, v in out.items()})
