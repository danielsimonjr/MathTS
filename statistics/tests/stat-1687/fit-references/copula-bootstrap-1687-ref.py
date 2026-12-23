"""Reference values of copulafit and bootci (#1687).

The copula densities are written from their definitions (Nelsen 2006) in 30-digit arithmetic; the
estimates are roots of the gradient of the log-likelihood, and the limits come from its second
derivative. The points and the bootstrap replicates are drawn here with NumPy, so no input or
expected value comes from MathTS.

Run: python copula-bootstrap-1687-ref.py   (writes copula-bootstrap-1687-ref.json)
"""

import json
import pathlib

import mpmath as mp
import numpy as np
import scipy
from scipy import stats
from scipy.stats._resampling import _bca_interval

mp.mp.dps = 30
H = mp.mpf(10) ** -8
Z = mp.sqrt(2) * mp.erfinv(1 - mp.mpf("0.1"))  # alpha = 0.1
rng = np.random.default_rng(1687)


def out(v):
    if isinstance(v, (list, tuple, np.ndarray)):
        return [out(w) for w in v]
    return float(v)


def elliptical_points(R, n, nu=None):
    x = rng.multivariate_normal(np.zeros(len(R)), R, size=n)
    if nu:
        x = x * np.sqrt(nu / rng.chisquare(nu, size=n))[:, None]
        return np.round(stats.t.cdf(x, nu), 6)
    return np.round(stats.norm.cdf(x), 6)


# --- one parameter: densities of two coordinates, and Clayton for any number ---
def clayton(u, a):
    d = len(u)
    s = mp.fsum(v**-a for v in u) - d + 1
    lead = mp.fsum(mp.log(1 + k * a) for k in range(d))
    return lead - (a + 1) * mp.fsum(mp.log(v) for v in u) - (d + 1 / a) * mp.log(s)


def frank(u, a):
    x, y = u
    e = mp.expm1(-a)
    bottom = e + mp.expm1(-a * x) * mp.expm1(-a * y)
    return mp.log(-a * e * mp.exp(-a * (x + y)) / bottom**2)


def gumbel(u, a):
    x, y = (-mp.log(v) for v in u)
    s = x**a + y**a
    t = s ** (1 / a)
    return (-t + x + y + (a - 1) * mp.log(x * y) + (1 / a - 2) * mp.log(s) + mp.log(t + a - 1))


def frailty_points(family, a, n, d=2):
    e = rng.exponential(size=(n, d))
    if family == "Clayton":
        v = rng.gamma(1 / a, size=(n, 1))
        return np.round((1 + e / v) ** (-1 / a), 6)
    if family == "Frank":
        v = rng.logseries(-np.expm1(-a), size=(n, 1))
        return np.round(-np.log1p(np.exp(-e / v) * np.expm1(-a)) / a, 6)
    s = stats.levy_stable.rvs(1 / a, 1, scale=np.cos(np.pi / 2 / a) ** a, size=(n, 1), random_state=rng)
    return np.round(np.exp(-((e / s) ** (1 / a))), 6)


one = []
for family, density, a, d in (
    ("Clayton", clayton, 1.5, 2), ("Clayton", clayton, 2.0, 3),
    ("Frank", frank, 4.0, 2), ("Gumbel", gumbel, 1.8, 2),
):
    u = frailty_points(family, a, 60, d)
    points = [[mp.mpf(float(v)) for v in row] for row in u]
    f = lambda t: -mp.fsum(density(row, t) for row in points)
    g = lambda t: mp.diff(f, t)
    t = mp.findroot(g, mp.mpf(a), tol=1e-30, verify=False)
    assert abs(g(t)) < 1e-12
    se = 1 / mp.sqrt(mp.diff(f, t, 2))
    one.append({"family": family, "u": out(u), "param": out(t), "paramci": out([t - Z * se, t + Z * se]),
                "nll": out(f(t))})
u = np.column_stack([one[2]["u"]])
u[:, 1] = np.round(1 - u[:, 1], 6)  # the Frank copula is symmetric: c(u, 1 - v; a) = c(u, v; -a)
one.append({"family": "Frank", "u": out(u), "param": -one[2]["param"],
            "paramci": [-one[2]["paramci"][1], -one[2]["paramci"][0]], "nll": one[2]["nll"]})


# --- elliptical copulas ---
def t_cdf(x, nu):
    tail = mp.betainc(nu / 2, mp.mpf(1) / 2, 0, nu / (nu + x * x), regularized=True) / 2
    return tail if x < 0 else 1 - tail


def t_logpdf(x, nu):
    return (mp.loggamma((nu + 1) / 2) - mp.loggamma(nu / 2) - mp.log(nu * mp.pi) / 2
            - (nu + 1) / 2 * mp.log1p(x * x / nu))


cache = {}


def t_scores(u, nu):
    if nu not in cache:
        rows = []
        for row in u:
            r = []
            for v in row:
                x = mp.mpf(stats.t.ppf(v, float(nu)))
                for _ in range(3):
                    x -= (t_cdf(x, nu) - mp.mpf(float(v))) / mp.exp(t_logpdf(x, nu))
                r.append(x)
            rows.append(r)
        cache[nu] = rows
    return cache[nu]


def correlation(rho, d):
    R, k = mp.eye(d), 0
    for i in range(d):
        for j in range(i):
            R[i, j] = R[j, i] = rho[k]
            k += 1
    return R


def quadratic(x, K):
    d = K.rows
    return mp.fsum(K[i, j] * x[i] * x[j] for i in range(d) for j in range(d))


def t_nll(u, nu, rho):
    d = u.shape[1]
    R = correlation(rho, d)
    K, det = R**-1, mp.det(R)
    joint = mp.loggamma((nu + d) / 2) - mp.loggamma(nu / 2) - d * mp.log(nu * mp.pi) / 2 - mp.log(det) / 2
    return -mp.fsum(
        joint - (nu + d) / 2 * mp.log1p(quadratic(x, K) / nu) - mp.fsum(t_logpdf(v, nu) for v in x)
        for x in t_scores(u, nu)
    )


def normal_nll(x, rho):
    d = len(x[0])
    R = correlation(rho, d)
    K, det = R**-1, mp.det(R)
    return mp.fsum(mp.log(det) / 2 + (quadratic(r, K) - mp.fsum(v * v for v in r)) / 2 for r in x)


def slopes(f, p, h=H):
    g = []
    for i in range(len(p)):
        a, b = list(p), list(p)
        a[i] += h
        b[i] -= h
        g.append((f(*a) - f(*b)) / (2 * h))
    return g


def inside(p):
    """Whether the last 1 or 3 entries are the correlations of a positive definite matrix."""
    rho = list(p)[len(p) - (3 if len(p) >= 3 else 1):]
    d = 3 if len(rho) == 3 else 2
    return max(abs(r) for r in rho) < 1 and mp.det(correlation(rho, d)) > 0 and p[0] > -1


def decreases(f, p, q):
    return f(*list(q)) <= f(*list(p)) + mp.mpf(10) ** -12


def newton(f, p):
    """Newton iteration with a difference Jacobian; the gradient is what decides."""
    p, k = mp.matrix(p), len(p)
    for _ in range(30):
        g = mp.matrix(slopes(f, list(p)))
        if max(abs(v) for v in g) < 1e-14:
            return list(p)
        J = mp.matrix(k, k)
        for j in range(k):
            q = list(p)
            q[j] += mp.mpf(10) ** -6
            gq = slopes(f, q)
            for i in range(k):
                J[i, j] = (gq[i] - g[i]) / mp.mpf(10) ** -6
        step, scale = mp.lu_solve(J, g), mp.mpf(1)
        # Newton steps far from the root can leave the correlation matrices.
        while (k > 1 and not inside(p - scale * step)) or not decreases(f, p, p - scale * step):
            scale /= 2
            assert scale > 1e-6
        p = p - scale * step
    raise ArithmeticError("no convergence")


def full(rho, d):
    R = correlation(rho, d)
    return [[R[i, j] for j in range(d)] for i in range(d)]


R3 = np.array([[1, 0.6, -0.3], [0.6, 1, 0.2], [-0.3, 0.2, 1]])
gaussian, student = [], []
for R in (np.array([[1, 0.7], [0.7, 1]]), R3):
    d = len(R)
    start = [mp.mpf(R[i, j]) for i in range(d) for j in range(i)]
    u = elliptical_points(R, 40)
    x = [[mp.sqrt(2) * mp.erfinv(2 * mp.mpf(float(v)) - 1) for v in row] for row in u]
    scores = np.corrcoef(stats.norm.ppf(u), rowvar=False)
    rho = newton(lambda *p: normal_nll(x, p), [mp.mpf(scores[i, j]) for i in range(d) for j in range(i)])
    gaussian.append({"u": out(u), "rho": out(full(rho, d)), "nll": out(normal_nll(x, rho)),
                     "approximate": out(scores)})
    u = elliptical_points(R, 40, 3)
    cache.clear()
    p = newton(lambda nu, *r: t_nll(u, nu, r), [mp.mpf(3), *start])
    cache.clear()
    # Profile information of ln nu from the inverse of the full Hessian.
    h, k = mp.mpf(10) ** -6, len(p)
    f = lambda s, *r: t_nll(u, mp.exp(s), r)
    q = [mp.log(p[0]), *p[1:]]
    HH = mp.matrix(k, k)
    for j in range(k):
        a, b = list(q), list(q)
        a[j] += h
        b[j] -= h
        ga, gb = slopes(f, a), slopes(f, b)
        for i in range(k):
            HH[i, j] = (ga[i] - gb[i]) / (2 * h)
    se = mp.sqrt((HH**-1)[0, 0])
    tau = [[stats.kendalltau(u[:, i], u[:, j]).statistic for j in range(d)] for i in range(d)]
    ranks = np.sin(np.pi * np.array(tau) / 2)
    flat = [mp.mpf(ranks[i, j]) for i in range(d) for j in range(i)]
    cache.clear()
    [nu] = newton(lambda nu: t_nll(u, nu, flat), [p[0]])
    student.append({"u": out(u), "rho": out(full(p[1:], d)), "nu": out(p[0]), "nll": out(t_nll(u, *p[:1], p[1:])),
                    "nuci": out([p[0] * mp.exp(-Z * se), p[0] * mp.exp(Z * se)]),
                    "approximate": {"rho": out(ranks), "nu": out(nu), "nll": out(t_nll(u, nu, flat))}})

# --- bootci ---
x = np.array([0.7, 1.3, 2.2, 2.9, 3.1, 4.6, 5.0, 5.8, 7.7, 9.4, 11.2, 14.5])
samples = x[rng.integers(0, len(x), size=(199, len(x)))]
replicates = samples.mean(axis=1)
errors = samples.std(axis=1, ddof=1) / np.sqrt(len(x))
alpha, stat, own = 0.1, x.mean(), x.std(ddof=1) / np.sqrt(len(x))
hazen = lambda v, q: np.percentile(v, 100 * np.asarray(q), method="hazen")
half = stats.norm.isf(alpha / 2) * replicates.std(ddof=1)
center = 2 * stat - replicates.mean()
z0 = stats.norm.ppf(stats.percentileofscore(replicates, stat, "mean") / 100)
z = stats.norm.ppf(alpha / 2)
levels = _bca_interval((x,), lambda v, axis=-1: np.mean(v, axis=axis), -1, alpha / 2, replicates, None, np)[:2]
pivot = hazen((replicates - stat) / errors, [1 - alpha / 2, alpha / 2])
boot = {
    "x": out(x), "replicates": out(replicates), "errors": out(errors), "own": out(own), "stat": out(stat), "alpha": alpha,
    "norm": out([center - half, center + half]),
    "per": out(hazen(replicates, [alpha / 2, 1 - alpha / 2])),
    "cper": out(hazen(replicates, stats.norm.cdf([2 * z0 + z, 2 * z0 - z]))),
    "bca": out(hazen(replicates, [float(np.squeeze(v)) for v in levels])),
    "stud": out(stat - pivot * own),
}

# Points for which the t copula likelihood grows with nu to its Gaussian limit.
u = elliptical_points(np.array([[1, 0.6], [0.6, 1]]), 40)
while True:
    x = [stats.t.ppf(u, nu) for nu in (0.5, 1, 2, 4, 8, 16, 64, 256, 1024, 16384)]
    f = [
        max(
            (stats.multivariate_t(shape=[[1, r], [r, 1]], df=nu).logpdf(v) - stats.t.logpdf(v, nu).sum(axis=1)).sum()
            for r in np.linspace(0.2, 0.95, 151)
        )
        for v, nu in zip(x, (0.5, 1, 2, 4, 8, 16, 64, 256, 1024, 16384))
    ]
    if np.all(np.diff(f) > 0):
        break
    u = elliptical_points(np.array([[1, 0.6], [0.6, 1]]), 40)
light = u

path = pathlib.Path(__file__).with_name("copula-bootstrap-1687-ref.json")
engines = {"mpmath": mp.__version__, "numpy": np.__version__, "scipy": scipy.__version__}
with path.open("w") as handle:
    json.dump({"engines": engines, "one": one, "gaussian": gaussian, "student": student, "light": out(light), "boot": boot}, handle)
    handle.write("\n")
