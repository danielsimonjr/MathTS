"""Reference values for the nonlinear regression, fit-object and named-curve tests.

Engine: SciPy least_squares, polished by Gauss-Newton steps with a complex-step
Jacobian (exact to rounding); confidence limits from the covariance
s^2 (J'J)^-1 and SciPy's t, F and chi2 quantiles; statsmodels OLS for the
statistics of the linear case; derivatives and integrals from SymPy/mpmath.

Run: python curve-regression-ref.py   (writes curve-regression-ref.json)
"""

import json
import pathlib

import mpmath
import numpy as np
import scipy
import statsmodels
import statsmodels.api as sm
import sympy as sp
from scipy import optimize, stats

rng = np.random.default_rng(1643)


def jac(f, b):
    b = np.asarray(b, dtype=complex)
    cols = []
    for k in range(len(b)):
        c = b.copy()
        c[k] += 1e-30j
        cols.append(np.imag(f(c)) / 1e-30)
    return np.array(cols).T


def lsq(f, y, b0, w=None):
    """Least-squares parameters with inference. f(b) returns the model values."""
    w = np.ones(len(y)) if w is None else np.asarray(w, float)
    root = np.sqrt(w)
    res = optimize.least_squares(
        lambda b: root * (f(b) - y),
        b0,
        x_scale="jac",
        xtol=1e-15,
        ftol=1e-15,
        gtol=1e-15,
    )
    b = res.x
    for _ in range(30):
        J = root[:, None] * jac(f, b)
        b = b - np.linalg.lstsq(J, root * (np.real(f(b)) - y), rcond=None)[0]
    J = root[:, None] * jac(f, b)
    r = root * (y - np.real(f(b)))
    dof = len(y) - len(b)
    mse = float(r @ r / dof)
    q, rr = np.linalg.qr(J)
    ri = np.linalg.inv(rr)
    cov = mse * ri @ ri.T
    return dict(b=b, cov=cov, mse=mse, sse=float(r @ r), dof=dof, J=J, r=r)


def limits(fit, level=0.95):
    half = stats.t.ppf((1 + level) / 2, fit["dof"]) * np.sqrt(np.diag(fit["cov"]))
    return [fit["b"] - half, fit["b"] + half]


def delta(fit, J0, level, simultaneous=False, observation=False, p=None):
    var = np.einsum("ij,jk,ik->i", J0, fit["cov"], J0) + (fit["mse"] if observation else 0)
    if simultaneous:
        factor = np.sqrt(p * stats.f.ppf(level, p, fit["dof"]))
    else:
        factor = stats.t.ppf((1 + level) / 2, fit["dof"])
    return factor * np.sqrt(var)


def clean(v):
    if isinstance(v, dict):
        return {k: clean(e) for k, e in v.items()}
    if isinstance(v, (list, tuple, np.ndarray)):
        return [clean(e) for e in v]
    if isinstance(v, (np.floating, mpmath.mpf, sp.Float)):
        return float(v)
    if isinstance(v, np.integer):
        return int(v)
    return v


out = {}

# --- nlinfit / nlparci / nlpredci / fitnlm: Hougen-type model with 3 predictors ---------------
X = np.array(
    [
        [470, 300, 10], [285, 80, 10], [470, 300, 120], [470, 80, 120], [470, 80, 10], [100, 190, 10],
        [100, 80, 65], [470, 190, 65], [100, 300, 54], [100, 300, 120], [100, 80, 120], [285, 300, 10],
        [285, 190, 120],
    ],
    float,
)
y = np.array([8.55, 3.79, 4.82, 0.02, 2.75, 14.39, 2.54, 4.35, 13.0, 8.5, 0.05, 11.32, 3.13])


def hougen(b, X=X):
    return (b[0] * X[:, 1] - X[:, 2] / b[4]) / (1 + b[1] * X[:, 0] + b[2] * X[:, 1] + b[3] * X[:, 2])


fit = lsq(hougen, y, [1.25, 0.06, 0.04, 0.11, 1.19])
at = np.array([[200.0, 150, 50], [300, 250, 30]])
J0 = jac(lambda b: hougen(b, at), fit["b"])
out["hougen"] = dict(
    X=X, y=y, start=[1, 0.05, 0.02, 0.1, 2], beta=fit["b"], cov=fit["cov"], mse=fit["mse"],
    ci=limits(fit), ci90=limits(fit, 0.9), at=at, pred=hougen(fit["b"], at),
    curve=delta(fit, J0, 0.95),
    observation=delta(fit, J0, 0.95, observation=True),
    # The Jacobian does not span the constant: p + 1 for new observations.
    curveSim=delta(fit, J0, 0.95, True, False, 5),
    observationSim=delta(fit, J0, 0.95, True, True, 6),
)

# Weighted exponential decay with offset, one predictor.
x = np.linspace(0, 6, 15)
ye = 3 * np.exp(-0.8 * x) + 0.5 + np.round(0.1 * rng.standard_normal(15), 3)
w = np.round(rng.uniform(0.5, 2, 15), 3)
decay = lambda b, x=x: b[0] * np.exp(-b[1] * x) + b[2]
fit = lsq(decay, ye, [3, 1, 0], w)
n, p = 15, 3
ybar = np.sum(w * ye) / np.sum(w)
sst = float(np.sum(w * (ye - ybar) ** 2))
sse = fit["sse"]
logl = -0.5 * (n * np.log(2 * np.pi * sse / n) + n - np.sum(np.log(w)))
Fstat = ((sst - sse) / 2) / fit["mse"]
J = fit["J"]
hat = np.einsum("ij,jk,ik->i", J, fit["cov"] / fit["mse"], J)


def profile(value, k=1):
    """Log-likelihood with coefficient k fixed."""
    free = [i for i in range(3) if i != k]

    def f(c):
        b = [None] * 3
        b[k] = value
        for i, e in zip(free, c):
            b[i] = e
        return decay(b)

    s = lsq(f, ye, fit["b"][free], w)["sse"]
    return -0.5 * (n * np.log(2 * np.pi * s / n) + n - np.sum(np.log(w)))


drop = stats.chi2.ppf(0.95, 1) / 2
lo = optimize.brentq(lambda v: profile(v) - (logl - drop), fit["b"][1] - 0.5, fit["b"][1], xtol=1e-14)
hi = optimize.brentq(lambda v: profile(v) - (logl - drop), fit["b"][1], fit["b"][1] + 0.7, xtol=1e-14)
values = [0.6, 0.8, 1.0]
grid = np.array([0.5, 2.5, 7.0])
J0 = jac(lambda b: decay(b, grid), fit["b"])
se = np.sqrt(np.diag(fit["cov"]))
out["decay"] = dict(
    x=x, y=ye, w=w, beta=fit["b"], se=se, cov=fit["cov"], sse=sse, sst=sst, mse=fit["mse"], logl=logl,
    pvalue=2 * stats.t.sf(np.abs(fit["b"] / se), fit["dof"]),
    r2=1 - sse / sst, adj=1 - (sse / (n - p)) / (sst / (n - 1)),
    aic=-2 * logl + 2 * p, bic=-2 * logl + np.log(n) * p,
    aicc=-2 * logl + 2 * p + 2 * p * (p + 1) / (n - p - 1), caic=-2 * logl + p * (np.log(n) + 1),
    F=Fstat, pF=stats.f.sf(Fstat, 2, n - p), leverage=hat, ci=limits(fit), grid=grid,
    pred=decay(fit["b"], grid), curve=delta(fit, J0, 0.95), observation=delta(fit, J0, 0.95, observation=True),
    # A constant is in the span of the Jacobian: p in both cases.
    curveSim=delta(fit, J0, 0.95, True, False, 3), observationSim=delta(fit, J0, 0.95, True, True, 3),
    profileAt=values, profile=[profile(v) for v in values], profileCI=[lo, hi],
)

# Linear model in fitnlm = statsmodels OLS.
xo = np.arange(1.0, 11)
yo = np.round(2 + 0.7 * xo + 0.3 * rng.standard_normal(10), 3)
ols = sm.OLS(yo, sm.add_constant(xo)).fit()
infl = ols.get_influence()
out["ols"] = dict(
    x=xo, y=yo, params=ols.params, bse=ols.bse, tvalues=ols.tvalues, pvalues=ols.pvalues, llf=ols.llf,
    aic=ols.aic, bic=ols.bic, fvalue=ols.fvalue, fp=ols.f_pvalue, r2=ols.rsquared, adj=ols.rsquared_adj,
    cooks=infl.cooks_distance[0], studentized=infl.resid_studentized_external,
    standardized=infl.resid_studentized_internal,
)

# --- Library models -------------------------------------------------------------------------------
xl = np.linspace(0.2, 6, 30)
noise = np.round(0.02 * rng.standard_normal(30), 4)
library = {
    "poly2": (lambda b, x=xl: b[0] * x**2 + b[1] * x + b[2], [0.5, -2, 1]),
    "exp1": (lambda b, x=xl: b[0] * np.exp(b[1] * x), [4, -0.6]),
    "exp2": (lambda b, x=xl: b[0] * np.exp(b[1] * x) + b[2] * np.exp(b[3] * x), [3, -0.2, 4, -2.5]),
    "power2": (lambda b, x=xl: b[0] * x ** b[1] + b[2], [1.5, 1.4, 2]),
    "gauss1": (lambda b, x=xl: b[0] * np.exp(-(((x - b[1]) / b[2]) ** 2)), [3, 2.5, 1.2]),
    "sin1": (lambda b, x=xl: b[0] * np.sin(b[1] * x + b[2]), [2, 1.7, 0.4]),
    "fourier1": (lambda b, x=xl: b[0] + b[1] * np.cos(b[3] * x) + b[2] * np.sin(b[3] * x), [1, 2, -1, 1.3]),
    "rat11": (lambda b, x=xl: (b[0] * x + b[1]) / (x + b[2]), [3, 1, 2]),
    "weibull": (lambda b, x=xl: b[0] * b[1] * x ** (b[1] - 1) * np.exp(-b[0] * x ** b[1]), [0.3, 1.8]),
}
out["library"] = dict(x=xl, cases={})
for name, (f, truth) in library.items():
    yl = f(np.array(truth, float)) + noise
    fit = lsq(f, yl, truth)
    g = np.array([0.7, 3.3])
    J0 = jac(lambda b: f(b, g), fit["b"])
    sstl = float(np.sum((yl - yl.mean()) ** 2))
    out["library"]["cases"][name] = dict(
        y=yl, coeffs=fit["b"], ci=limits(fit), sse=fit["sse"], r2=1 - fit["sse"] / sstl,
        adj=1 - fit["mse"] / (sstl / 29), rmse=np.sqrt(fit["mse"]),
        predObservation=[f(fit["b"], g) - delta(fit, J0, 0.9, observation=True),
                         f(fit["b"], g) + delta(fit, J0, 0.9, observation=True)],
        predFunctional=[f(fit["b"], g) - delta(fit, J0, 0.95), f(fit["b"], g) + delta(fit, J0, 0.95)],
    )

# Derivatives and integrals of fit objects at fixed coefficients.
t = sp.symbols("t")
R = sp.Rational
objects = {
    "poly3": ([2, -1, R(1, 2), 4], 2 * t**3 - t**2 + t / 2 + 4),
    "exp2": ([2, R(-1, 2), 1, R(1, 4)], 2 * sp.exp(-t / 2) + sp.exp(t / 4)),
    "power2": ([2, R(3, 2), 1], 2 * t ** R(3, 2) + 1),
    "gauss1": ([3, 1, 2], 3 * sp.exp(-(((t - 1) / 2) ** 2))),
    "sin2": ([1, 2, 3, R(1, 2), 1, -1], sp.sin(2 * t + 3) + sp.sin(t - 1) / 2),
    "fourier1": ([1, 2, 3, R(1, 2)], 1 + 2 * sp.cos(t / 2) + 3 * sp.sin(t / 2)),
    "rat12": ([1, 2, 3, 4], (t + 2) / (t**2 + 3 * t + 4)),
    "weibull": ([R(1, 2), 2], t * sp.exp(-(t**2) / 2)),
    "a*log(x)+b/x": ([2, 3], 2 * sp.log(t) + 3 / t),
}
pts = [R(1, 2), 1, R(5, 2)]
out["objects"] = {}
for name, (c, e) in objects.items():
    F = sp.lambdify(t, e, "mpmath")
    out["objects"][name] = dict(
        coeffs=[float(v) for v in c], x=[float(v) for v in pts],
        f=[float(e.subs(t, v)) for v in pts], fx=[float(sp.diff(e, t).subs(t, v)) for v in pts],
        fxx=[float(sp.diff(e, t, 2).subs(t, v)) for v in pts],
        F=[mpmath.quad(F, [1, mpmath.mpf(float(v))]) for v in pts],
    )

# Surface: poly21 against lstsq; derivatives and the integral from SymPy.
xs, ys = [v.ravel() for v in np.meshgrid(np.linspace(-1, 2, 5), np.linspace(0, 1, 4))]
zs = np.round(1 + xs - 2 * ys + 0.5 * xs**2 + 0.3 * xs * ys + 0.05 * rng.standard_normal(20), 4)
design = np.column_stack([np.ones(20), xs, ys, xs**2, xs * ys])
fit = lsq(lambda b: design @ b, zs, np.zeros(5))
J0 = np.array([[1, 0.5, 0.25, 0.25, 0.125]])
u, v = sp.symbols("u v")
b = [sp.Float(e, 20) for e in fit["b"]]
S = b[0] + b[1] * u + b[2] * v + b[3] * u**2 + b[4] * u * v
half = delta(fit, J0, 0.95, observation=True)
pred = J0 @ fit["b"]
pt = {u: 0.5, v: 0.25}
out["surface"] = dict(
    x=xs, y=ys, z=zs, coeffs=fit["b"], ci=limits(fit), pred=[pred[0] - half[0], pred[0] + half[0]],
    grad=[float(sp.diff(S, a).subs(pt)) for a in (u, v)],
    second=[float(sp.diff(S, *a).subs(pt)) for a in ((u, u), (u, v), (v, v))],
    integral=float(sp.integrate(S, (u, 0, 1), (v, 0, 2))),
)

# --- Named curves (Mathcad); the models are written out here ----------------------------------------
xn = np.arange(1, 13) / 2
eps = np.round(0.05 * rng.standard_normal(12), 3)
named = {
    "expfit": (lambda b, x=xn: b[0] * np.exp(b[1] * x) + b[2], [4, -0.7, 1]),
    "logfit": (lambda b, x=xn: b[0] * np.log(x + b[1]) + b[2], [2, 1.5, -1]),
    "lnfit": (lambda b, x=xn: b[0] * np.log(x) + b[1], [2, 3]),
    "pwrfit": (lambda b, x=xn: b[0] * x ** b[1] + b[2], [1.5, 1.6, -2]),
    "lgsfit": (lambda b, x=xn: b[0] / (1 + b[1] * np.exp(-b[2] * x)), [10, 12, 1.3]),
    "sinfit": (lambda b, x=xn: b[0] * np.sin(x + b[1]) + b[2], [2, 0.6, 1]),
}
out["named"] = dict(x=xn, cases={})
for name, (f, truth) in named.items():
    yn = f(np.array(truth, float)) + eps
    fit = lsq(f, yn, truth)
    out["named"]["cases"][name] = dict(y=yn, coeffs=fit["b"], limits=np.array(limits(fit, 0.9)).T)

fgen = lambda b, x=xn: b[0] * x / (b[1] + x) + b[2]
yg = fgen(np.array([5, 2, 0.5])) + eps
sig = np.round(rng.uniform(0.5, 1.5, 12), 3)
fit = lsq(fgen, yg, [5, 2, 0.5])
fitw = lsq(fgen, yg, [5, 2, 0.5], 1 / sig**2)
# Bound c >= 0.75 with the free optimum below it: the bound is active.
assert fit["b"][2] < 0.75
fitb = lsq(lambda b: fgen([b[0], b[1], 0.75]), yg, [5, 2])
out["general"] = dict(
    x=xn, y=yg, Stdy=sig, coeffs=fit["b"], cov=fit["cov"], rmse=np.sqrt(fit["mse"]),
    limits=np.array(limits(fit, 0.95)).T, weighted=fitw["b"], weightedLimits=np.array(limits(fitw, 0.9)).T,
    bounded=[*fitb["b"], 0.75],
)
B = np.column_stack([np.sin(xn), np.cos(xn), xn])
out["linfit"] = dict(x=xn, y=yg, coeffs=np.linalg.lstsq(B, yg, rcond=None)[0])

# Two variables with replicates.
XX = np.array([[1, 2], [2, 1], [3, 5], [4, 4], [5, 1], [0.5, 3]], float)
YY = np.array([[2.1, 2.0], [1.4, np.nan], [6.6, 6.9], [6.1, 6.0], [2.2, 2.5], [1.4, 1.2]])
idx, col = np.nonzero(~np.isnan(YY))
fm = lambda b: b[0] * XX[idx, 0] ** b[1] * XX[idx, 1] ** b[2]
fit = lsq(fm, YY[idx, col], [1, 0.5, 1])
out["multidfit"] = dict(X=XX, Y=[[None if np.isnan(v) else v for v in r] for r in YY], coeffs=fit["b"])

# Median-median line from its definition with exact fractions of the group medians.
medfit = []
for size in (6, 7, 8, 11):
    xm = np.sort(np.round(rng.uniform(0, 10, size), 2))
    ym = np.round(1 + 2 * xm + rng.standard_normal(size), 2)
    k, rest = divmod(size, 3)
    outer = k + (rest == 2)
    g = [slice(0, outer), slice(outer, size - outer), slice(size - outer, size)]
    mx = [np.median(xm[s]) for s in g]
    my = [np.median(ym[s]) for s in g]
    slope = (my[2] - my[0]) / (mx[2] - mx[0])
    order = rng.permutation(size)
    medfit.append(dict(x=xm[order], y=ym[order], line=[(sum(my) - slope * sum(mx)) / 3, slope]))
out["medfit"] = medfit

# --- Rational functions -------------------------------------------------------------------------------
xr = np.linspace(0, 10, 21)
rat = lambda m: lambda b, x=xr: np.polyval(b[: m + 1][::-1], x) / (
    1 + sum(c * x ** (k + 1) for k, c in enumerate(b[m + 1 :]))
)
yr = rat(1)(np.array([1, 2, 0.3, 0.05])) + np.round(0.02 * rng.standard_normal(21), 4)
sr = np.round(rng.uniform(0.01, 0.03, 21), 4)
fit = lsq(rat(1), yr, [1, 2, 0.3, 0.05])
fitw = lsq(rat(1), yr, [1, 2, 0.3, 0.05], 1 / sr**2)
# Bound p1 <= 1.95 with the free optimum above it: the bound is active.
assert fit["b"][1] > 1.95
fitb = lsq(lambda b: rat(1)([b[0], 1.95, b[1], b[2]]), yr, [1, 0.27, 0.045])
out["rational"] = dict(
    x=xr, y=yr, Stdy=sr, rows=np.column_stack([fit["b"], *limits(fit)]),
    weighted=np.column_stack([fitw["b"], *limits(fitw, 0.8)]), bounded=[fitb["b"][0], 1.95, *fitb["b"][1:]],
)

# Data whose free fit has a pole between the points; best pole-free fit by a dense search over
# the roots of the denominator outside [0, 10] (and complex pairs), polished by Nelder-Mead.
yp = np.array([1, 1.2, 1.5, 1.9, 2.6, 4.1, 9.0, -8.5, -3.6, -2.2, -1.5, -1.2, -1, -0.8, -0.7, -0.6, -0.55, -0.5, -0.45, -0.4, -0.38])


def constrained(c, margin=1e-3):
    """SSE of the best numerator (order 1) for the denominator 1 + c x; None with a pole."""
    # denominator on u in [0,1] scaled to unit mean plus the margin of the documentation
    q = c[0] * (1 - xr / 10) + c[1] * xr / 10
    q = q / ((c[0] + c[1]) / 2) + margin
    A = np.column_stack([1 / q, xr / q])
    r = A @ np.linalg.lstsq(A, yp, rcond=None)[0] - yp
    return float(r @ r)


best = min(
    (constrained([np.cos(a) ** 2, np.sin(a) ** 2]) for a in np.concatenate([np.linspace(0, np.pi / 2, 20001), np.geomspace(1e-9, 1e-2, 4000), np.pi / 2 - np.geomspace(1e-9, 1e-2, 4000)])),
)
free = lsq(rat(1), yp, [1, -0.05, -0.3])
out["pole"] = dict(x=xr, y=yp, free=free["b"], freeSse=free["sse"], poleFreeSse=best)

out["versions"] = dict(
    numpy=np.__version__, scipy=scipy.__version__, statsmodels=statsmodels.__version__, sympy=sp.__version__,
    mpmath=mpmath.__version__,
)
path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(clean(out), indent=1) + "\n")
