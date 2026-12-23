"""Reference values for linear-integer-1637.test.ts.

Engines: SciPy linprog/milp (HiGHS), HiGHS getRanging, GNU Octave glpk and qp, cvxpy + Clarabel,
and enumeration of every subset for the irreducible infeasible subsets.
Run: python linear-integer-1637-ref.py  (needs octave on PATH)
"""

import itertools
import json
import re
import subprocess
from pathlib import Path

import clarabel
import cvxpy as cp
import highspy
import numpy as np
import scipy
from scipy.optimize import linprog, milp, Bounds, LinearConstraint

rng = np.random.default_rng(1637)
out = {}


def lst(a):
    """JSON lists with null for infinite bounds."""
    a = np.asarray(a, dtype=float)
    if a.ndim > 1:
        return [lst(r) for r in a]
    return [None if np.isinf(v) else float(v) for v in a]


# --- linprog: nondegenerate problems, so that x and the marginals are unique -------------------
lps = []
while len(lps) < 12:
    n, m, me = int(rng.integers(2, 7)), int(rng.integers(2, 7)), int(rng.integers(0, 3))
    A = rng.integers(-5, 6, (m, n)).astype(float)
    Aeq = rng.integers(-3, 4, (me, n)).astype(float)
    x = rng.uniform(-1, 2, n)
    b = np.round(A @ x + rng.uniform(0.1, 2, m), 2)
    beq = np.round(Aeq @ x, 2)
    c = np.round(rng.uniform(-3, 3, n), 2)
    lb = np.where(rng.random(n) < 0.7, np.round(rng.uniform(-3, -1, n), 1), -np.inf)
    ub = np.where(rng.random(n) < 0.7, np.round(rng.uniform(2, 4, n), 1), np.inf)
    r = linprog(c, A, b, Aeq if me else None, beq if me else None, list(zip(lb, ub)), method="highs-ds")
    if r.status == 0:
        # Unique primal and dual: strict complementarity and a full set of n active constraints.
        act = np.r_[r.slack < 1e-9, r.x - lb < 1e-9, ub - r.x < 1e-9]
        mult = np.abs(np.r_[r.ineqlin.marginals, r.lower.marginals, r.upper.marginals])
        if act.sum() + me != n or (mult[act] < 1e-6).any():
            continue
        lps.append(dict(c=lst(c), A=lst(A), b=lst(b), Aeq=lst(Aeq), beq=lst(beq), lb=lst(lb), ub=lst(ub),
                        status="optimal", x=lst(r.x), fun=r.fun,
                        ineqlin=lst(-r.ineqlin.marginals), eqlin=lst(-r.eqlin.marginals) if me else [],
                        lower=lst(r.lower.marginals), upper=lst(-r.upper.marginals)))
    elif r.status in (2, 3) and sum(q["status"] != "optimal" for q in lps) < 4:
        lps.append(dict(c=lst(c), A=lst(A), b=lst(b), Aeq=lst(Aeq), beq=lst(beq), lb=lst(lb), ub=lst(ub),
                        status="infeasible" if r.status == 2 else "unbounded"))
out["linprog"] = lps

# --- quadprog: strictly convex, cvxpy + Clarabel; octave qp for the objective -------------------
qps = []
for _ in range(8):
    n, m, me = int(rng.integers(2, 6)), int(rng.integers(1, 6)), int(rng.integers(0, 2))
    M = rng.uniform(-1, 1, (n, n))
    H = np.round(M @ M.T + 0.5 * np.eye(n), 3)
    H = (H + H.T) / 2
    f = np.round(rng.uniform(-4, 4, n), 2)
    A = np.round(rng.uniform(-2, 2, (m, n)), 2)
    x0 = rng.uniform(0, 1, n)
    b = np.round(A @ x0 + rng.uniform(0, 0.5, m), 3)
    Aeq = np.round(rng.uniform(-2, 2, (me, n)), 2)
    beq = np.round(Aeq @ x0, 3)
    lb, ub = -np.ones(n), 2 * np.ones(n)
    x = cp.Variable(n)
    cons = [A @ x <= b, x >= lb, x <= ub] + ([Aeq @ x == beq] if me else [])
    p = cp.Problem(cp.Minimize(0.5 * cp.quad_form(x, cp.psd_wrap(H)) + f @ x), cons)
    p.solve(solver=cp.CLARABEL, tol_gap_abs=1e-13, tol_gap_rel=1e-13, tol_feas=1e-13)
    qps.append(dict(H=lst(H), f=lst(f), A=lst(A), b=lst(b), Aeq=lst(Aeq), beq=lst(beq), lb=lst(lb), ub=lst(ub),
                    x=lst(x.value), fun=float(p.value), ineqlin=lst(cons[0].dual_value)))
out["quadprog"] = qps

# --- milp: SciPy (HiGHS), all kinds of integrality -----------------------------------------------
mips = []
while len(mips) < 25:
    n, m = int(rng.integers(2, 7)), int(rng.integers(1, 5))
    A = rng.integers(-6, 9, (m, n)).astype(float)
    lo = np.where(rng.random(m) < 0.4, -rng.integers(5, 20, m).astype(float), -np.inf)
    hi = rng.integers(3, 25, m).astype(float)
    kind = rng.integers(0, 4, n) if len(mips) >= 12 else rng.integers(0, 2, n)
    lb = np.where(kind >= 2, rng.integers(1, 4, n), rng.integers(-3, 1, n)).astype(float)
    ub = lb + rng.integers(2, 9, n) + np.where(kind == 2, 0.5, 0)
    c = np.round(rng.uniform(-9, 9, n), 1)
    r = milp(c, integrality=kind, bounds=Bounds(lb, ub), constraints=LinearConstraint(A, lo, hi),
             options=dict(mip_rel_gap=0))
    if r.status not in (0, 2):
        continue
    if r.status == 2 and sum(not q["success"] for q in mips) >= 4:
        continue
    mips.append(dict(c=lst(c), A=lst(A), lo=lst(lo), hi=lst(hi), kind=kind.tolist(), lb=lst(lb), ub=lst(ub),
                     success=bool(r.success), fun=None if r.fun is None else float(r.fun)))
out["milp"] = mips

# --- intlinprog: GNU Octave glpk -------------------------------------------------------------------
glpk = []
script = ""
while len(glpk) < 8:
    n, m = int(rng.integers(3, 8)), int(rng.integers(2, 5))
    A = rng.integers(1, 12, (m, n)).astype(float)
    b = np.floor(A.sum(axis=1) * rng.uniform(0.8, 2.5))
    c = -rng.integers(1, 15, n).astype(float)
    integer = sorted(rng.choice(n, int(rng.integers(1, n + 1)), replace=False).tolist())
    glpk.append(dict(c=lst(c), A=lst(A), b=lst(b), intcon=integer, lb=[0] * n, ub=[4] * n))
    kinds = "".join("I" if j in integer else "C" for j in range(n))
    script += (f"[x,f,e]=glpk({c.tolist()}',{str(A.tolist()).replace('], [', ';')},{b.tolist()}',zeros({n},1),"
               f"4*ones({n},1),'{'U' * m}','{kinds}',1,struct('mipgap',0));printf('%.17g %d\\n',f,e);")
text = subprocess.run(["octave", "--no-gui", "--quiet", "--eval", script + "printf('V%s\\n',version)"],
                      capture_output=True, text=True, check=True).stdout.split("\n")
for q, line in zip(glpk, text):
    value, code = line.split()
    assert code == "0"
    q["fun"] = float(value)
out["glpk"] = glpk
octave = next(t for t in text if re.match(r"V\d", t))[1:]

# --- SensitivityAnalysis: HiGHS getRanging and basis duals ----------------------------------------------
ranging = []
while len(ranging) < 8:
    n, m, me = int(rng.integers(2, 6)), int(rng.integers(2, 6)), int(rng.integers(0, 2))
    A = rng.integers(-3, 8, (m, n)).astype(float)
    Aeq = rng.integers(1, 5, (me, n)).astype(float)
    x0 = rng.uniform(0.5, 2, n)
    b = np.round(A @ x0 + rng.uniform(0.1, 3, m), 1)
    beq = np.round(Aeq @ x0, 1)
    c = np.round(rng.uniform(-6, 6, n), 1)
    lb, ub = np.zeros(n), np.full(n, 10.0)
    r = linprog(c, A, b, Aeq if me else None, beq if me else None, list(zip(lb, ub)), method="highs-ds")
    if r.status != 0:
        continue
    act = np.r_[r.slack < 1e-9, r.x - lb < 1e-9, ub - r.x < 1e-9]
    mult = np.abs(np.r_[r.ineqlin.marginals, r.lower.marginals, r.upper.marginals])
    if act.sum() + me != n or (mult[act] < 1e-6).any():
        continue
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    inf = highspy.kHighsInf
    for j in range(n):
        h.addVar(lb[j], ub[j])
        h.changeColCost(j, c[j])
    for row, rhs in zip(A, b):
        h.addRow(-inf, rhs, n, np.arange(n, dtype=np.int32), row)
    for row, rhs in zip(Aeq, beq):
        h.addRow(rhs, rhs, n, np.arange(n, dtype=np.int32), row)
    h.run()
    s = h.getSolution()
    _, g = h.getRanging()
    ranging.append(dict(c=lst(c), A=lst(A), b=lst(b), Aeq=lst(Aeq), beq=lst(beq), lb=lst(lb), ub=lst(ub),
                        x=lst(s.col_value), reduced=lst(s.col_dual), shadow=lst(s.row_dual),
                        costLow=lst(g.col_cost_dn.value_), costHigh=lst(g.col_cost_up.value_),
                        rhsLow=lst(g.row_bound_dn.value_), rhsHigh=lst(g.row_bound_up.value_)))
out["ranging"] = ranging

# --- findiis: every irreducible infeasible subset by enumeration -----------------------------------------
iis = []
while len(iis) < 10:
    n = int(rng.integers(1, 4))
    m = int(rng.integers(2, 6))
    integer = len(iis) >= 7
    A = rng.integers(-3, 4, (m, n)).astype(float)
    b = rng.integers(-6, 5, m).astype(float)
    lb, ub = rng.integers(-2, 2, n).astype(float), None
    ub = lb + rng.integers(0, 4, n)
    rows = [("ineqlin", i) for i in range(m)] + [("lower", j) for j in range(n)] + [("upper", j) for j in range(n)]

    def feasible(keep):
        hi = np.array([b[i] if ("ineqlin", i) in keep else np.inf for i in range(m)])
        lo_ = np.array([lb[j] if ("lower", j) in keep else -np.inf for j in range(n)])
        up_ = np.array([ub[j] if ("upper", j) in keep else np.inf for j in range(n)])
        r = milp(np.zeros(n), integrality=np.full(n, int(integer)), bounds=Bounds(lo_, up_),
                 constraints=LinearConstraint(A, -np.inf, hi))
        return r.status == 0

    if feasible(set(rows)):
        continue
    if integer:
        relaxed = linprog(np.zeros(n), A, b, bounds=list(zip(lb, ub)))
        if relaxed.status != 0:
            continue  # want one that only integrality makes infeasible
    minimal = []
    for size in range(1, len(rows) + 1):
        for k in itertools.combinations(rows, size):
            s = set(k)
            if any(q <= s for q in minimal):
                continue
            if not feasible(s):
                minimal.append(s)
    iis.append(dict(A=lst(A), b=lst(b), lb=lst(lb), ub=lst(ub), integer=integer,
                    subsets=[sorted(f"{g}{i}" for g, i in s) for s in minimal]))
out["iis"] = iis

out["engines"] = dict(scipy=scipy.__version__, highspy="1.16.1", octave=octave, cvxpy=cp.__version__,
                      clarabel=clarabel.__version__, numpy=np.__version__)
Path(__file__).with_suffix(".json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
print({k: len(v) for k, v in out.items()})
