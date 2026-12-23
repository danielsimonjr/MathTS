"""Reference values for nlmefit and nlmefitsa.

1. MATLAB is not available. The documentation of nlmefit publishes results for the indomethacin
   data (R dataset Indometh); they are stated in the test.
2. Models with random effects that enter linearly have an exact Gaussian marginal likelihood. It is
   maximized here with SciPy (ML) and compared with statsmodels MixedLM (ML and REML) for the
   linear model.
3. A model with one nonlinear random effect: the likelihood integral is computed with a dense
   Gauss-Hermite rule and maximized with SciPy; the FO and the FOCE objective are written out
   from their definitions.

Run: python mixed-effects-ref.py   (writes mixed-effects-ref.json)
"""

import json
import pathlib

import numpy as np
import scipy
import statsmodels
import statsmodels.api as sm
from scipy import optimize

rng = np.random.default_rng(164300)


def clean(v):
    if isinstance(v, dict):
        return {k: clean(e) for k, e in v.items()}
    if isinstance(v, (list, tuple, np.ndarray)):
        return [clean(e) for e in v]
    if isinstance(v, np.generic):
        return v.item()
    return v


def maximize(f, x0):
    """Nelder-Mead to 1e-5, then Newton steps with difference quotients of order 4."""
    x = optimize.minimize(
        lambda q: -f(q), np.asarray(x0, float), method="Nelder-Mead",
        options=dict(xatol=1e-5, fatol=1e-9, maxiter=4000, adaptive=True),
    ).x
    n = len(x)
    c = {-2: 1 / 12, -1: -8 / 12, 1: 8 / 12, 2: -1 / 12}
    h = 2e-3 * np.maximum(np.abs(x), 0.1)
    E = np.diag(h)
    for _ in range(4):
        grad = np.array([sum(w * f(x + k * E[i]) for k, w in c.items()) for i in range(n)])
        hess = np.zeros((n, n))
        f0 = f(x)
        for i in range(n):
            hess[i, i] = f(x + E[i]) + f(x - E[i]) - 2 * f0
            for j in range(i):
                hess[i, j] = hess[j, i] = (
                    f(x + E[i] + E[j]) - f(x + E[i] - E[j]) - f(x - E[i] + E[j]) + f(x - E[i] - E[j])
                ) / 4
        x = x - np.linalg.solve(hess, grad) * h
    return x, f(x)


out = {"versions": dict(numpy=np.__version__, scipy=scipy.__version__, statsmodels=statsmodels.__version__)}
t = np.array([0.25, 0.5, 1, 2, 3, 5, 8])
groups = 8


def gauss(r, V):
    s, ld = np.linalg.slogdet(V)
    return -0.5 * (len(r) * np.log(2 * np.pi) + ld + r @ np.linalg.solve(V, r))


# --- Linear mixed model: random intercept and slope ----------------------------------------------------
b = rng.standard_normal((groups, 2)) @ np.array([[1.0, 0.2], [0, 0.3]])
Y = np.round([3 + b[i, 0] + (0.8 + b[i, 1]) * t + 0.3 * rng.standard_normal(7) for i in range(groups)], 3)
g = np.repeat(np.arange(groups), 7)
Z = sm.add_constant(np.tile(t, groups))
lin = dict(t=t, Y=Y)
for name, reml in (("ml", False), ("reml", True)):
    m = sm.MixedLM(Y.ravel(), Z, g, exog_re=Z).fit(reml=reml, method=["powell", "bfgs"], gtol=1e-10)
    lin[name] = dict(beta=m.fe_params, psi=m.cov_re, mse=m.scale, logl=m.llf, se=np.sqrt(np.diag(m.cov_params()))[:2] )
# The same maximum with a direct search, more accurate than MixedLM's stopping rule.
D = np.column_stack([np.ones(7), t])


def linear(q, cov):
    L = np.array([[q[2], 0], [q[3], q[4]]]) if cov else np.diag(q[2:4])
    V = D @ L @ L.T @ D.T + np.exp(q[-1]) * np.eye(7)
    return sum(gauss(y - D @ q[:2], V) for y in Y)


for name, cov in (("full", True), ("diagonal", False)):
    q, f = maximize(lambda q: linear(q, cov), [3, 0.8, 1, *([0.1] if cov else []), 0.3, np.log(0.09)])
    L = np.array([[q[2], 0], [q[3], q[4]]]) if cov else np.diag(q[2:4])
    lin[name] = dict(beta=q[:2], psi=L @ L.T, mse=np.exp(q[-1]), logl=f)


def restricted(q):
    """Restricted likelihood: the likelihood at the GLS estimate and the determinant term."""
    L = np.array([[q[0], 0], [q[1], q[2]]])
    V = D @ L @ L.T @ D.T + np.exp(q[3]) * np.eye(7)
    W = np.linalg.solve(V, D)
    A = groups * D.T @ W
    beta = np.linalg.solve(A, sum(W.T @ y for y in Y))
    return sum(gauss(y - D @ beta, V) for y in Y) - np.linalg.slogdet(A)[1] / 2 + np.log(2 * np.pi)


q, f = maximize(restricted, [1, 0.1, 0.3, np.log(0.09)])
L = np.array([[q[0], 0], [q[1], q[2]]])
lin["restricted"] = dict(psi=L @ L.T, mse=np.exp(q[3]), logl=f)
out["linear"] = lin

# --- Random effects linear, rate constant fixed: exact likelihood ------------------------------------------
Y2 = np.round([(5 + 1.0 * rng.standard_normal()) * np.exp(-0.6 * t) + 1 + 0.4 * rng.standard_normal() + 0.1 * rng.standard_normal(7) for _ in range(groups)], 3)


def partial(q):
    A = np.column_stack([np.exp(-q[1] * t), np.ones(7)])
    V = A @ np.diag(np.array(q[3:5]) ** 2) @ A.T + np.exp(q[5]) * np.eye(7)
    return sum(gauss(y - q[0] * A[:, 0] - q[2], V) for y in Y2)


q, f = maximize(partial, [5, 0.6, 1, 1, 0.4, np.log(0.01)])
out["partial"] = dict(t=t, Y=Y2, beta=q[:3], sd=np.abs(q[3:5]), mse=np.exp(q[5]), logl=f)

# --- One nonlinear random effect: y = a exp(-exp(b + u) t) ----------------------------------------------------
u = 0.5 * rng.standard_normal(groups)
Y3 = np.round([5 * np.exp(-np.exp(-0.5 + u[i]) * t) + 0.15 * rng.standard_normal(7) for i in range(groups)], 3)
model = lambda a, e: a * np.exp(-np.exp(e)[..., None] * t)
xh, wh = np.polynomial.hermite_e.hermegauss(60)
wh = wh / wh.sum()


GRID = np.linspace(-4, 4, 161)


def mode(q, y):
    """Minimizer of the penalized sum of squares: a grid, then Gauss-Newton and Newton steps."""
    s2, sd = np.exp(q[3]), abs(q[2])
    v = GRID[np.argmin(np.sum((y - model(q[0], q[1] + sd * GRID)) ** 2, axis=1) / s2 + GRID**2)]
    for _ in range(12):
        k = np.exp(q[1] + sd * v)
        m = q[0] * np.exp(-k * t)
        d1, d2 = -m * k * t * sd, m * k * t * sd * sd * (k * t - 1)
        r = y - m
        v -= (-(r @ d1) / s2 + v) / ((d1 @ d1 - r @ d2) / s2 + 1)
    return v


def exact(q):
    """Adaptive rule: centre and width from the mode and the curvature of the integrand."""
    s2, total = np.exp(q[3]), 0
    for y in Y3:
        v0 = mode(q, y)
        e = q[1] + abs(q[2]) * v0
        d = model(q[0], np.array(e)) * -np.exp(e) * t * abs(q[2])
        c = 1 / np.sqrt(1 + d @ d / s2)
        v = v0 + c * xh
        lp = -0.5 * np.sum((y - model(q[0], q[1] + abs(q[2]) * v)) ** 2, axis=1) / s2 - 0.5 * v**2 + 0.5 * xh**2
        top = lp.max()
        total += top + np.log(wh @ np.exp(lp - top)) + np.log(c) - 3.5 * np.log(2 * np.pi * s2)
    return total


def fo(q):
    e = np.array(q[1])
    d = model(q[0], e) * -np.exp(e) * t * q[2]
    V = np.outer(d, d) + np.exp(q[3]) * np.eye(7)
    return sum(gauss(y - model(q[0], e), V) for y in Y3)


def foce(q):
    s2, total = np.exp(q[3]), 0
    for y in Y3:
        v = mode(q, y)
        e = np.array(q[1] + abs(q[2]) * v)
        m = model(q[0], e)
        d = m * -np.exp(e) * t * abs(q[2])
        total += -0.5 * ((y - m) @ (y - m) / s2 + v * v + np.log(1 + d @ d / s2) + 7 * np.log(2 * np.pi * s2))
    return total


start = [5, -0.5, 0.5, np.log(0.02)]
single = dict(t=t, Y=Y3)
for name, f in (("exact", exact), ("fo", fo), ("foce", foce)):
    q, v = maximize(f, start)
    single[name] = dict(beta=q[:2], sd=abs(q[2]), mse=np.exp(q[3]), logl=v)
out["single"] = single

path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(clean(out), indent=1) + "\n")
