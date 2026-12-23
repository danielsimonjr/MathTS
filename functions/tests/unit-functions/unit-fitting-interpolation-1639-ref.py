"""Reference values for #1639 (units through data and matrix routines).

Pint turns every quantity into coherent SI numbers, NumPy / SciPy run the routine on those
numbers, and the results are stored in SI. The MathTS call gets the Units and must agree after
conversion to SI. Run: python unit-fitting-interpolation-1639-ref.py
"""

import json
from pathlib import Path

import numpy as np
import pint
import scipy
from scipy import integrate, interpolate, linalg, optimize, stats

u = pint.UnitRegistry()


def si(values, units):
    return np.array([u.Quantity(v, n).to_base_units().magnitude for v, n in zip(values, units)])


def tolist(v):
    return np.asarray(v, dtype=float).tolist()


# Samples with mixed prefixes and unit systems; the x are times, the y are lengths.
X = ([0, 500, 1, 2, 3.5, 5], ["s", "ms", "s", "s", "s", "s"])
Y = ([10, 0.35, 90, 2.1, 9, 400], ["cm", "m", "cm", "m", "ft", "cm"])
Q = ([250, 1.2, 4], ["ms", "s", "s"])
x, y, q = si(*X), si(*Y), si(*Q)
ref = {
    "engine": {"numpy": np.__version__, "scipy": scipy.__version__, "pint": pint.__version__},
    "x": X,
    "y": Y,
    "q": Q,
}

ref["linear"] = tolist(np.interp(q, x, y))
ref["pchip"] = tolist(interpolate.PchipInterpolator(x, y)(q))
ref["natural"] = tolist(interpolate.CubicSpline(x, y, bc_type="natural")(q))
ref["notaknot"] = tolist(interpolate.CubicSpline(x, y)(q))
ref["makima"] = tolist(interpolate.Akima1DInterpolator(x, y, method="makima")(q))
ref["nearest"] = tolist(interpolate.interp1d(x, y, kind="nearest")(q))
ref["lagrange"] = tolist(interpolate.BarycentricInterpolator(x, y)(q))
slopes = ([10, 20, 1, 0.5, 40, 30], ["cm/s", "cm/s", "m/s", "m/s", "cm/s", "cm/s"])
ref["slopes"] = slopes
# One polynomial through every value and slope: each node twice, the slope at the second place.
ref["hermite"] = tolist(
    interpolate.KroghInterpolator(np.repeat(x, 2), np.ravel(np.column_stack([y, si(*slopes)])))(q)
)
ref["akima"] = tolist(interpolate.Akima1DInterpolator(x, y)(q))
# interp1d with a fill value in y units, and interp1 with extrapolation.
ref["fill"] = tolist(
    interpolate.interp1d(x, y, bounds_error=False, fill_value=(0.01, 25.4e-3))([-1, 6])
)
ref["extrapolate"] = tolist(interpolate.interp1d(x, y, fill_value="extrapolate")([-1, 6]))
ref["period"] = tolist(np.interp([5.75, -0.25], x, y, period=6))

lin = stats.linregress(x, y)
ref["linregress"] = {
    "slope": lin.slope,
    "intercept": lin.intercept,
    "rValue": lin.rvalue,
    "pValue": lin.pvalue,
    "stdErr": lin.stderr,
    "interceptStdErr": lin.intercept_stderr,
}
coef, cov = np.polyfit(x, y, 2, cov=True)
ref["polyfit"] = {"coef": tolist(coef), "cov": [tolist(r) for r in cov]}
sigma = si([1, 2, 1, 3, 2, 5], ["cm"] * 6)
wcoef, wcov = np.polyfit(x, y, 2, w=1 / sigma, cov="unscaled")
_, wres, *_ = np.polyfit(x, y, 2, w=1 / sigma, full=True)
ref["polyfitWeighted"] = {
    "coef": tolist(wcoef),
    "cov": [tolist(r) for r in wcov],
    "rss": tolist(wres),
}
xhat = (x - x.mean()) / x.std(ddof=1)
ref["polyfitNormalized"] = {
    "coef": tolist(np.polyfit(xhat, y, 2)),
    "mu": [x.mean(), x.std(ddof=1)],
}

# Decay y = a exp(-t/tau): a in cm, tau in ms, start values in other prefixes.
T = ([0, 100, 200, 0.3, 0.5, 0.8], ["ms", "ms", "ms", "s", "s", "s"])
D = ([50, 0.37, 28.2, 20.1, 0.113, 5.1], ["cm", "m", "cm", "cm", "m", "cm"])
t, d = si(*T), si(*D)
ds = si([5, 5, 4, 3, 2, 1], ["mm"] * 6)


def decay(t, a, tau):
    return a * np.exp(-t / tau)


popt, pcov = optimize.curve_fit(decay, t, d, p0=[0.4, 0.2], ftol=1e-15, xtol=1e-15, gtol=1e-15)
wopt, wpcov = optimize.curve_fit(
    decay, t, d, p0=[0.4, 0.2], sigma=ds, absolute_sigma=True, ftol=1e-15, xtol=1e-15, gtol=1e-15
)
bopt, _ = optimize.curve_fit(
    decay,
    t,
    d,
    p0=[0.4, 0.2],
    bounds=([0, 0], [0.45, 1]),
    ftol=1e-15,
    xtol=1e-15,
    gtol=1e-15,
)
resid = decay(t, *popt) - d
ref["decay"] = {
    "t": T,
    "d": D,
    "popt": tolist(popt),
    "pcov": [tolist(r) for r in pcov],
    "sigmaPopt": tolist(wopt),
    "sigmaPcov": [tolist(r) for r in wpcov],
    "boundedPopt": tolist(bopt),
    "residualNorm": float(np.linalg.norm(resid)),
}

# Linear systems: a stiffness matrix with N/m, N and N m entries, and a common right-hand side.
K = np.array([[12e3, 6e3, 0.0], [6e3, 8e3, 2e3], [0.0, 2e3, 5e3]])  # N/m, N, N m (SI)
F = np.array([1500.0, 200.0, 30.0])
ref["stiffness"] = tolist(linalg.solve(K, F))
A = np.array([[1.0, 0.0], [1.0, 1.0], [1.0, 2.0], [1.0, 3.5]])
rhs = si([0, 1, 380, 7], ["m", "m", "cm", "m"])
ref["lstsq"] = tolist(np.linalg.lstsq(A, rhs, rcond=None)[0])
ref["lstsqResidual"] = float(np.linalg.lstsq(A, rhs, rcond=None)[1][0])
ref["lusolve"] = tolist(linalg.solve([[2, 1], [1, 3]], [5, 10]))
ref["lsolve"] = tolist(linalg.solve_triangular([[2, 0], [1, 3]], [5, 10], lower=True))

vec = si([3, 400, 12], ["m", "cm", "ft"])
ref["norms"] = {
    str(p): float(np.linalg.norm(vec, p)) for p in (1, 2, 3, float("inf"), float("-inf"))
}

# Rounding in the unit as written, and the floored modulo of Python.
ref["rounding"] = [
    [v, float(np.ceil(v)), float(np.floor(v)), float(np.trunc(v))] for v in (5.2, -5.7, 0.4, 7.0)
]
ref["mod"] = [
    [a, b, float(np.mod(a, b))] for a, b in ((5, 3), (-5, 3), (5, -3), (7.5, 2), (570, 100))
]

# Newton cooling, stiff methods, minutes against seconds.
sol = integrate.solve_ivp(
    lambda t, T: -0.01 * (T - 293.15), (0, 120), [353.15], method="Radau", rtol=1e-12, atol=1e-12
)
ref["cooling"] = float(sol.y[0, -1])

Path(__file__).with_name("unit-fitting-interpolation-1639-ref.json").write_text(
    json.dumps(ref, indent=1) + "\n"
)
