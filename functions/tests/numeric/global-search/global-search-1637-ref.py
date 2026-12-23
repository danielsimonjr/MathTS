"""Reference values for the global-search tests of issue #1637.

Engine: SciPy. Deterministic methods (brute, the constrained local solvers) are compared directly.
For random searches the reference is the global minimum itself: a fine grid over the box, then a
polish of the 50 best grid points with Nelder-Mead or SLSQP. Pareto references are closed forms.
Run: python global-search-1637-ref.py
"""

import json
from pathlib import Path

import numpy as np
import scipy
from scipy.optimize import (Bounds, LinearConstraint, NonlinearConstraint, brute, differential_evolution,
                            direct, dual_annealing, minimize, shgo)

FUNCTIONS = {
    "rastrigin": (lambda x: sum(v * v - 10 * np.cos(2 * np.pi * v) + 10 for v in x), [(-5.12, 5.0), (-4.5, 5.12)]),
    "ackley": (lambda x: -20 * np.exp(-0.2 * np.sqrt(np.mean(np.square(x)))) - np.exp(np.mean(np.cos(2 * np.pi * np.asarray(x))))
               + 20 + np.e, [(-7.0, 9.0), (-8.0, 7.0)]),
    "eggholder": (lambda x: -(x[1] + 47) * np.sin(np.sqrt(abs(x[0] / 2 + x[1] + 47)))
                  - x[0] * np.sin(np.sqrt(abs(x[0] - x[1] - 47))), [(-512.0, 512.0), (-512.0, 512.0)]),
    "branin": (lambda x: (x[1] - 5.1 / (4 * np.pi**2) * x[0] ** 2 + 5 / np.pi * x[0] - 6) ** 2
               + 10 * (1 - 1 / (8 * np.pi)) * np.cos(x[0]) + 10, [(-5.0, 10.0), (0.0, 15.0)]),
    "camel": (lambda x: (4 - 2.1 * x[0] ** 2 + x[0] ** 4 / 3) * x[0] ** 2 + x[0] * x[1] + (-4 + 4 * x[1] ** 2) * x[1] ** 2,
              [(-3.0, 3.0), (-2.0, 2.0)]),
    "wave": (lambda x: np.cos(14.5 * x[0] - 0.3) + (x[1] + 0.2) * x[1] + (x[0] + 0.2) * x[0], [(-3.0, 3.0), (-3.0, 3.0)]),
}

out = {"functions": {}}
for name, (f, box) in FUNCTIONS.items():
    axes = [np.linspace(lo, hi, 401) for lo, hi in box]
    grid = np.array([[f((a, b)) for b in axes[1]] for a in axes[0]])
    order = np.argsort(grid, axis=None)[:50]
    best = (np.inf, None)
    for k in order:
        i, j = np.unravel_index(k, grid.shape)
        r = minimize(f, [axes[0][i], axes[1][j]], method="Nelder-Mead", bounds=box,
                     options=dict(xatol=1e-12, fatol=1e-14, maxiter=4000))
        if r.fun < best[0]:
            best = (float(r.fun), r.x.tolist())
    # The best SciPy global method must agree with the reference, and none may go below it.
    checks = {
        "dual_annealing": dual_annealing(f, box, rng=1).fun,
        "shgo": shgo(f, box, n=200, iters=3, sampling_method="sobol").fun,
        "differential_evolution": differential_evolution(f, box, rng=1, popsize=40, tol=1e-9, atol=1e-10, maxiter=3000).fun,
    }
    assert abs(min(checks.values()) - best[0]) < 1e-7, (name, best, checks)
    out["functions"][name] = dict(box=box, fun=best[0], x=best[1])

# direct: the locally biased and the original variant
out["direct"] = []
for name in ("branin", "camel", "rastrigin"):
    f, box = FUNCTIONS[name]
    for biased in (True, False):
        r = direct(f, box, locally_biased=biased, maxfun=4000, maxiter=2000, vol_tol=0, len_tol=1e-4)
        out["direct"].append(dict(name=name, biased=biased, fun=float(r.fun), nfev=int(r.nfev), x=r.x.tolist()))

# brute: grid minimum, grid values
f, _ = FUNCTIONS["branin"]
x0, fval, grid, jout = brute(f, (slice(-5, 10, 0.75), (0, 15)), Ns=12, full_output=True, finish=None)
out["brute"] = dict(x=x0.tolist(), fun=float(fval), values=np.round(jout, 12).tolist())

# Constrained problems with Bounds, LinearConstraint and NonlinearConstraint
rosen = lambda x: 100 * (x[1] - x[0] ** 2) ** 2 + (1 - x[0]) ** 2
quad = lambda x: (x[0] - 2) ** 2 + (x[1] - 1) ** 2 + x[2] ** 2 * (1 + x[0] ** 2)
cases = dict(
    disk=(rosen, [0.1, 0.1], None, [NonlinearConstraint(lambda x: x[0] ** 2 + x[1] ** 2, -np.inf, 1)]),
    band=(rosen, [0.0, 0.0], Bounds([0, -0.5], [1, 2]),
          [LinearConstraint([[1, 2], [2, 1]], [-np.inf, 1], [1, 1]),
           NonlinearConstraint(lambda x: [x[0] ** 2 + x[1], x[0] ** 2 - x[1]], -np.inf, 1)]),
    range=(quad, [1.0, 1.0, 1.0], Bounds(0, 1.5),
           [LinearConstraint([1, 1, 1], 1.0, 2.0), NonlinearConstraint(lambda x: x[0] * x[1], 0.25, 0.5)]),
)
out["constrained"] = {}
for name, (f, x0, bounds, cons) in cases.items():
    r = minimize(f, x0, method="SLSQP", bounds=bounds, constraints=cons, options=dict(ftol=1e-15, maxiter=1000))
    assert r.success, r.message
    out["constrained"][name] = dict(fun=float(r.fun), x=r.x.tolist())

# Differential evolution with a constraint and with integrality
r = differential_evolution(rosen, [(0, 2), (0, 2)], constraints=NonlinearConstraint(lambda x: x[0] + x[1], -np.inf, 1.9), rng=1)
out["deConstrained"] = dict(fun=float(r.fun), x=r.x.tolist())
r = differential_evolution(lambda x: (x[0] - 2.4) ** 2 + (x[1] - 0.3) ** 2 + x[0] * x[1], [(0, 5), (0, 5)],
                           integrality=[True, False], rng=1, tol=1e-12)
out["deInteger"] = dict(fun=float(r.fun), x=r.x.tolist())

out["engines"] = dict(scipy=scipy.__version__, numpy=np.__version__)
Path(__file__).with_suffix(".json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
print({k: (v["fun"], v["x"]) for k, v in out["functions"].items()}, out["direct"], out["constrained"], out["deConstrained"], out["deInteger"])
