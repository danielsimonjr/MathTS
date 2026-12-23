"""Reference values for polynomial regression, NIPALS, local regression and data screening.

Engines: statsmodels OLS (coefficients, t tests, VIF, PRESS, influence), NumPy eigh/SVD for the
principal components, SciPy's t quantile for the Grubbs critical values. Mathcad is not
available, so local regression is written out here from its definition (tricube weights, local
polynomial of degree 1 or 2).

Run: python regression-tables-ref.py   (writes regression-tables-ref.json)
"""

import json
import pathlib

import numpy as np
import scipy
import statsmodels
import statsmodels.api as sm
from scipy import stats

rng = np.random.default_rng(16430)


def clean(v):
    if isinstance(v, dict):
        return {k: clean(e) for k, e in v.items()}
    if isinstance(v, (list, tuple, np.ndarray)):
        return [clean(e) for e in v]
    if isinstance(v, np.floating):
        v = float(v)
    if isinstance(v, np.integer):
        return int(v)
    return None if isinstance(v, float) and np.isnan(v) else v


out = {"versions": dict(numpy=np.__version__, scipy=scipy.__version__, statsmodels=statsmodels.__version__)}

# --- polyfit, polycoeff, polyfitc, polyfitstat -----------------------------------------------------
X = np.round(rng.uniform(-1, 2, (14, 2)), 3)
y = np.round(3 + X[:, 0] - 2 * X[:, 1] + 0.7 * X[:, 0] * X[:, 1] + 0.4 * X[:, 1] ** 2 + 0.2 * rng.standard_normal(14), 3)
a, b = X.T
one = np.ones(14)
designs = {
    "2": (["1", "A", "B", "AA", "AB", "BB"], np.column_stack([one, a, b, a * a, a * b, b * b])),
    "A B; AB, BB": (["1", "A", "B", "AB", "BB"], np.column_stack([one, a, b, a * b, b * b])),
    # Without a constant.
    "matrix": (["A", "B", "AAB"], np.column_stack([a, b, a * a * b])),
}
out["poly"] = dict(X=X, y=y, cases={})
for name, (labels, D) in designs.items():
    m = sm.OLS(y, D).fit()
    inf = m.get_influence()
    ci = m.conf_int(0.1)
    has = labels[0] == "1"
    press = float(np.sum(inf.resid_press**2))
    total = m.centered_tss if has else m.uncentered_tss
    # VIF = 1 / (1 - R^2) of the auxiliary regression of a column on the others; R^2 is about the
    # mean only when the model has a constant.
    vif = []
    for k in range(D.shape[1]):
        if has and k == 0:
            vif.append(np.nan)
            continue
        aux = sm.OLS(D[:, k], np.delete(D, k, axis=1)).fit()
        vif.append((aux.centered_tss if has else aux.uncentered_tss) / aux.ssr)
    out["poly"]["cases"][name] = dict(
        labels=labels, coef=m.params, se=m.bse, low=ci[:, 0], high=ci[:, 1], t=m.tvalues, p=m.pvalues, vif=vif,
        r2=m.rsquared, adj=m.rsquared_adj, pred=1 - press / total, press=press, s=np.sqrt(m.scale),
        anova=[[m.df_model, m.ess, m.mse_model, m.fvalue, m.f_pvalue], [m.df_resid, m.ssr, m.mse_resid],
               [m.df_model + m.df_resid, total, total / (m.df_model + m.df_resid)]],
        leverage=inf.hat_matrix_diag, studentized=inf.resid_studentized_internal,
        rStudent=inf.resid_studentized_external, cooks=inf.cooks_distance[0], dffits=inf.dffits[0],
    )
x1 = np.arange(8.0)
y1 = np.round(1 + x1 - 0.2 * x1**2 + 0.1 * rng.standard_normal(8), 3)
out["poly"]["single"] = dict(x=x1, y=y1, coef=sm.OLS(y1, np.column_stack([x1**0, x1, x1**2])).fit().params)

# --- NIPALS ---------------------------------------------------------------------------------------------
Z = np.round(rng.standard_normal((12, 5)) @ np.diag([4, 2.5, 1.5, 0.8, 0.4]) @ rng.standard_normal((5, 5)), 3)
out["pca"] = dict(data=Z)
for name, S in (("scaled", Z.std(axis=0, ddof=1)), ("raw", np.ones(5))):
    C = (Z - Z.mean(axis=0)) / S
    u, s, vt = np.linalg.svd(C, full_matrices=False)
    ev = s**2 / 11
    out["pca"][name] = dict(eigenvalues=ev, variance=np.cumsum(ev) / ev.sum(), loadings=vt.T, scores=u * s)

# --- Local regression ----------------------------------------------------------------------------------


def loess(P, v, at, span, degree):
    n, d = P.shape
    q = min(n, int(np.floor(n * span + 1e-5)))
    res = []
    for x0 in at:
        dist = np.linalg.norm(P - x0, axis=1)
        h = np.sort(dist)[q - 1] * (span ** (1 / d) if span > 1 else 1)
        w = np.where(dist < h, (1 - np.minimum(dist / h, 1) ** 3) ** 3, 0)
        U = P - x0
        cols = [np.ones(n), *U.T]
        if degree == 2:
            cols += [U[:, i] * U[:, j] for i in range(d) for j in range(i, d)]
        A = np.sqrt(w)[:, None] * np.column_stack(cols)
        res.append(np.linalg.lstsq(A, np.sqrt(w) * v, rcond=None)[0][0])
    return res


xl = np.sort(np.round(rng.uniform(0, 10, 25), 3))
yl = np.round(np.sin(xl) + 0.1 * rng.standard_normal(25), 3)
at = np.array([0.5, 3.3, 7.77, 11])
P2 = np.round(rng.uniform(0, 3, (30, 2)), 3)
v2 = np.round(np.sin(P2[:, 0]) * P2[:, 1] + 0.05 * rng.standard_normal(30), 3)
at2 = np.array([[1, 1], [0.4, 2.5], [2.2, 1.7]])
out["loess"] = dict(
    x=xl, y=yl, at=at, x2=P2, y2=v2, at2=at2,
    cases=[dict(span=s, degree=g, one=loess(xl[:, None], yl, at[:, None], s, g), two=loess(P2, v2, at2, s, g))
           for s, g in ((0.75, 2), (0.5, 1), (1.6, 2))],
)

# --- Outliers ------------------------------------------------------------------------------------------
v = np.array([199.31, 199.53, 200.19, 200.82, 201.92, 201.95, 202.18, 245.57])  # NIST e-Handbook 1.3.5.17.1
long = np.round(np.concatenate([rng.standard_normal(40), [9.5, -8.0]]), 3)
out["outliers"] = []
for data in (v, long, np.array([1.0, 2, 3, 4, 100])):
    n = len(data)
    g = np.abs(data - data.mean()) / data.std(ddof=1)
    crit = {}
    for alpha in (0.05, 0.01):
        t = stats.t.isf(alpha / (2 * n), n - 2)
        crit[str(alpha)] = (n - 1) / np.sqrt(n) * np.sqrt(t * t / (n - 2 + t * t))
    out["outliers"].append(dict(data=data, statistic=g, critical=crit))

path = pathlib.Path(__file__).with_suffix(".json")
path.write_text(json.dumps(clean(out), indent=1) + "\n")
